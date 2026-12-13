import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, CheckCircle2, ClipboardList, Undo2 } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/AppText";

import { WorkIcon, type WorkIconKey } from "@/components/icons";
import { QtyInput } from "@/components/planning/QtyInput";
import { TaskWorkersPicker } from "@/components/planning/TaskWorkersPicker";
import { AppHeader } from "@/components/shared/AppHeader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { Skeleton } from "@/components/ui/Skeleton";
import { dprTaskTemplates } from "@/constants/dprTasks";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { successHaptic } from "@/lib/haptics";
import { usePlumbersOptionsQuery, useProjectPlansQuery, useUpsertProjectPlanMutation } from "@/queries";
import type { ProjectPlan, ProjectTaskWorker } from "@/services/planning.service";
import { formatDate } from "@/utils/format";
import { normalizeError } from "@/utils/normalizeError";

type TaskDraft = { qty: string; workers: ProjectTaskWorker[] };
type DraftMap = Record<string, TaskDraft>;

const workersKey = (rows: ProjectTaskWorker[]) =>
  rows
    .map((row) => row.plumberId ?? `name:${row.name}`)
    .sort()
    .join("|");

const draftFromPlan = (plan: ProjectPlan | undefined): DraftMap =>
  Object.fromEntries(
    dprTaskTemplates.map((task) => {
      const saved = plan?.tasks.find((item) => item.id === task.id);
      return [task.id, { qty: saved?.qty ?? "", workers: saved?.workers ?? [] }];
    }),
  );

const sameDraft = (a: DraftMap, b: DraftMap) =>
  dprTaskTemplates.every(
    (task) =>
      (a[task.id]?.qty ?? "") === (b[task.id]?.qty ?? "") &&
      workersKey(a[task.id]?.workers ?? []) === workersKey(b[task.id]?.workers ?? []),
  );

/**
 * The project's plan for a day: per task the planned quantity and who works
 * on it, plus remarks. Saving sends it for approval (again, after a
 * send-back); an approved plan is final. Also opened from the "Plan sent
 * back" notification (projectId, projectName, date).
 */
export default function PlanScreen() {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const { user } = useAuth();
  const { projectId, projectName, date } = useLocalSearchParams<{ projectId: string; projectName?: string; date: string }>();

  const plansQuery = useProjectPlansQuery({ projectId, date }, { enabled: Boolean(projectId && date && user?.id) });
  const peopleQuery = usePlumbersOptionsQuery({ projectId }, { enabled: Boolean(projectId) });
  const upsertPlan = useUpsertProjectPlanMutation();
  const plan = plansQuery.data?.[0];
  const people = useMemo(
    () =>
      [...(peopleQuery.data ?? [])].sort((a, b) =>
        a.category === b.category ? a.name.localeCompare(b.name) : a.category === "plumber" ? -1 : 1,
      ),
    [peopleQuery.data],
  );

  // Edits on top of the saved plan (null = nothing changed yet), so a refetch never wipes typing.
  const [draft, setDraft] = useState<DraftMap | null>(null);
  const [draftRemarks, setDraftRemarks] = useState<string | null>(null);
  const saved = useMemo(() => draftFromPlan(plan), [plan]);
  const tasks = draft ?? saved;
  const remarks = draftRemarks ?? plan?.remarks ?? "";

  const locked = plan?.status === "approved";
  const isDirty =
    (draft !== null && !sameDraft(draft, saved)) || (draftRemarks !== null && draftRemarks !== (plan?.remarks ?? ""));
  const title = projectName || plan?.projectName || "Project";

  const setTask = (id: string, patch: Partial<TaskDraft>) => setDraft({ ...tasks, [id]: { ...tasks[id], ...patch } });

  const handleSave = async () => {
    if (!isDirty || locked) return;
    try {
      await upsertPlan.mutateAsync({
        projectId,
        date,
        tasks: dprTaskTemplates.map((task) => ({
          id: task.id,
          qty: (tasks[task.id]?.qty ?? "").trim() || undefined,
          workers: tasks[task.id]?.workers?.length ? tasks[task.id].workers : undefined,
        })),
        remarks: remarks.trim() || undefined,
      });
      successHaptic();
      showToast(plan?.status === "sent_back" ? "Plan sent for approval again" : "Plan saved", "success");
      router.back();
    } catch (error) {
      showToast(normalizeError(error, "Unable to save plan"), "error");
    }
  };

  return (
    <Screen
      scroll
      revealContent={false}
      edges={["bottom"]}
      contentStyle={styles.screen}
      bottomAccessory={
        <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <Button
            label={locked ? "Approved, can't be changed" : plan?.status === "sent_back" ? "Save & resubmit" : "Save plan"}
            onPress={() => void handleSave()}
            loading={upsertPlan.isPending}
            disabled={!isDirty || locked}
            size="default"
            style={styles.footerButton}
          />
        </View>
      }
    >
      <AppHeader title="Work Planning" subtitle={formatDate(date)} left={<BackButton />} />

      <View style={styles.info}>
        <Text style={[styles.infoTitle, { color: colors.text }]} numberOfLines={2}>
          {title}
        </Text>
        <Text style={[typography.caption, { color: colors.muted }]}>Plan for {formatDate(date)}</Text>
      </View>

      {!plansQuery.isLoading && plan ? <PlanReviewBanner plan={plan} /> : null}

      {plansQuery.isLoading ? (
        <View style={styles.skeletonBlock}>
          <Skeleton height={220} borderRadius={radius.sm} />
        </View>
      ) : (
        <View style={styles.stack}>
          <View style={[styles.taskList, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {dprTaskTemplates.map((task, index) => (
              <View
                key={task.id}
                style={[styles.taskRow, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}
              >
                <View style={styles.taskTop}>
                  <WorkIcon name={task.id as WorkIconKey} size={22} />
                  <Text style={[styles.taskLabel, { color: colors.text }]} numberOfLines={2}>
                    {task.label}
                  </Text>
                  <QtyInput
                    value={tasks[task.id]?.qty ?? ""}
                    onChangeText={(value) => setTask(task.id, { qty: value })}
                    unit={task.unit}
                    editable={!locked}
                    label={`${task.label} planned quantity`}
                  />
                </View>
                <TaskWorkersPicker
                  taskLabel={task.label}
                  workers={tasks[task.id]?.workers ?? []}
                  people={people}
                  peopleLoading={peopleQuery.isLoading}
                  onChange={(workers) => setTask(task.id, { workers })}
                  disabled={locked}
                />
              </View>
            ))}
          </View>

          <Input
            label="Remarks"
            value={remarks}
            onChangeText={setDraftRemarks}
            editable={!locked}
            placeholder="Anything the admin should know about today's plan"
            multiline
          />
        </View>
      )}
    </Screen>
  );
}

/** Where the plan stands with the admin: waiting, approved (locked) or sent back with a reason. */
function PlanReviewBanner({ plan }: { plan: ProjectPlan }) {
  const { colors } = useTheme();
  const status = plan.status;
  const tone = status === "approved" ? colors.green : status === "sent_back" ? colors.red : colors.primary;
  const title =
    status === "approved"
      ? `Approved${plan.reviewedByName ? ` by ${plan.reviewedByName}` : ""}`
      : status === "sent_back"
        ? `Sent back${plan.reviewedByName ? ` by ${plan.reviewedByName}` : ""}`
        : "Waiting for approval";
  const Icon = status === "sent_back" ? Undo2 : status === "approved" ? CheckCircle2 : ClipboardList;
  const detail =
    status === "sent_back"
      ? plan.reviewNote || "Fix the plan and save it again to resubmit."
      : status === "approved"
        ? "This plan is final and can't be changed."
        : "Your admin will approve it or send it back.";

  return (
    <View style={[styles.banner, { backgroundColor: `${tone}14`, borderColor: `${tone}55` }]}>
      <Icon size={18} color={tone} />
      <View style={styles.bannerCopy}>
        <Text style={[styles.bannerTitle, { color: tone }]}>{title}</Text>
        <Text style={[typography.caption, { color: colors.text }]}>{detail}</Text>
      </View>
    </View>
  );
}

function BackButton() {
  return (
    <Pressable onPress={() => router.back()} hitSlop={8} style={styles.headerButton} accessibilityLabel="Go back">
      <ArrowLeft size={22} color="#FFFFFF" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Real View (not a Fragment) so the gap applies between these blocks.
  stack: { gap: spacing.md },
  screen: { gap: spacing.md },
  headerButton: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  info: { gap: 2, paddingHorizontal: spacing.xs },
  infoTitle: { ...typography.bodyMedium, fontSize: 16, lineHeight: 22 },
  skeletonBlock: { gap: spacing.md },
  taskList: { borderRadius: radius.md, overflow: "hidden" },
  taskRow: { gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  taskTop: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  taskLabel: { ...typography.bodyMedium, fontSize: 14, flex: 1 },
  banner: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, borderWidth: 1, borderRadius: radius.sm, padding: spacing.md },
  bannerCopy: { flex: 1, minWidth: 0, gap: 2 },
  bannerTitle: { ...typography.bodyMedium, fontSize: 14 },
  footer: { flexDirection: "row", gap: spacing.sm, borderTopWidth: 1, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  footerButton: { flex: 1, minWidth: 0, width: "auto" },
});
