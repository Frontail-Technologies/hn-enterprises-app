import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, CheckCircle2, ClipboardList, Undo2 } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { AppHeader } from "@/components/shared/AppHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { Skeleton } from "@/components/ui/Skeleton";
import { dprTaskTemplates } from "@/constants/dprTasks";
import { radius, spacing } from "@/constants/spacing";
import { tableText } from "@/constants/table";
import { typography } from "@/constants/typography";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { successHaptic } from "@/lib/haptics";
import { useProjectPlansQuery, useUpsertProjectPlanMutation } from "@/queries";
import type { ProjectPlan } from "@/services/planning.service";
import { formatDate } from "@/utils/format";
import { normalizeError } from "@/utils/normalizeError";

type QtyMap = Record<string, string>;

const qtyFromPlan = (plan: ProjectPlan | undefined): QtyMap =>
  Object.fromEntries(dprTaskTemplates.map((task) => [task.id, plan?.tasks.find((item) => item.id === task.id)?.qty ?? ""]));

const sameQty = (a: QtyMap, b: QtyMap) => dprTaskTemplates.every((task) => (a[task.id] ?? "") === (b[task.id] ?? ""));

/**
 * The project's plan for a day: planned quantity per task and remarks. Saving
 * sends it for approval (again, after a send-back); an approved plan is final.
 * Also opened from the "Plan sent back" notification (projectId, projectName, date).
 */
export default function PlanScreen() {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const { user } = useAuth();
  const { projectId, projectName, date } = useLocalSearchParams<{ projectId: string; projectName?: string; date: string }>();

  const plansQuery = useProjectPlansQuery({ projectId, date }, { enabled: Boolean(projectId && date && user?.id) });
  const upsertPlan = useUpsertProjectPlanMutation();
  const plan = plansQuery.data?.[0];

  // Edits on top of the saved plan (null = nothing changed yet), so a refetch never wipes typing.
  const [draftQty, setDraftQty] = useState<QtyMap | null>(null);
  const [draftRemarks, setDraftRemarks] = useState<string | null>(null);
  const savedQty = useMemo(() => qtyFromPlan(plan), [plan]);
  const qty = draftQty ?? savedQty;
  const remarks = draftRemarks ?? plan?.remarks ?? "";

  const locked = plan?.status === "approved";
  const isDirty = (draftQty !== null && !sameQty(draftQty, savedQty)) || (draftRemarks !== null && draftRemarks !== (plan?.remarks ?? ""));
  const totalQty = dprTaskTemplates.reduce((sum, task) => sum + (Number(qty[task.id]) || 0), 0);
  const title = projectName || plan?.projectName || "Project";

  const setTaskQty = (id: string, value: string) => setDraftQty({ ...qty, [id]: value });

  const handleSave = async () => {
    if (!isDirty || locked) return;
    try {
      await upsertPlan.mutateAsync({
        projectId,
        date,
        tasks: dprTaskTemplates.map((task) => ({ id: task.id, qty: (qty[task.id] ?? "").trim() || undefined })),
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
      edges={["bottom"]}
      contentStyle={styles.screen}
      bottomAccessory={
        <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <Button
            label={locked ? "Approved - can't be changed" : plan?.status === "sent_back" ? "Save & resubmit" : "Save Plan"}
            onPress={() => void handleSave()}
            loading={upsertPlan.isPending}
            disabled={!isDirty || locked}
            style={styles.footerButton}
          />
        </View>
      }
    >
      <AppHeader title="Work Planning" subtitle={formatDate(date)} left={<BackButton />} />

      <Card style={styles.summaryCard}>
        <View style={[styles.summaryIcon, { backgroundColor: colors.softOrange }]}>
          <ClipboardList size={20} color={colors.primary} />
        </View>
        <View style={styles.summaryCopy}>
          <Text style={[styles.summaryTitle, { color: colors.text }]} numberOfLines={2}>
            {title}
          </Text>
          <Text style={[typography.caption, { color: colors.muted }]}>Planned for {formatDate(date)}</Text>
        </View>
        {plansQuery.isLoading ? null : <Text style={[styles.totalText, { color: colors.primary }]}>{totalQty}</Text>}
      </Card>

      {!plansQuery.isLoading && plan ? <PlanReviewBanner plan={plan} /> : null}

      {plansQuery.isLoading ? (
        <View style={styles.skeletonBlock}>
          <Skeleton height={220} borderRadius={radius.sm} />
        </View>
      ) : (
        <>
          <View style={[styles.workTable, { borderColor: colors.border }]}>
            <View style={[styles.workHeaderRow, { backgroundColor: colors.surfaceMuted, borderBottomColor: colors.border }]}>
              <Text style={[styles.workHeaderText, { color: colors.muted }]}>TASK</Text>
              <Text style={[styles.qtyHeaderText, { color: colors.muted }]}>PLANNED QTY</Text>
            </View>
            {dprTaskTemplates.map((task) => (
              <View key={task.id} style={[styles.workRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.workLabel, { color: colors.text }]} numberOfLines={2}>
                  {task.label}
                </Text>
                <TextInput
                  value={qty[task.id] ?? ""}
                  onChangeText={(value) => setTaskQty(task.id, value)}
                  editable={!locked}
                  keyboardType="numeric"
                  placeholder="-"
                  placeholderTextColor={colors.muted}
                  style={[styles.qtyInput, { backgroundColor: colors.surfaceMuted, borderColor: colors.border, color: colors.text }]}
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
        </>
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
    <Pressable onPress={() => router.back()} style={styles.headerButton} accessibilityLabel="Go back">
      <ArrowLeft size={22} color="#FFFFFF" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.lg, paddingBottom: 116 },
  headerButton: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  summaryCard: { minHeight: 78, flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: radius.sm },
  summaryIcon: { width: 42, height: 42, alignItems: "center", justifyContent: "center", borderRadius: radius.sm },
  summaryCopy: { flex: 1, minWidth: 0 },
  summaryTitle: { ...typography.bodyMedium, fontSize: 16, lineHeight: 22 },
  totalText: { fontFamily: typography.h1.fontFamily, fontSize: 27, lineHeight: 32 },
  skeletonBlock: { gap: spacing.md },
  workTable: { borderRadius: radius.sm, overflow: "hidden" },
  workHeaderRow: { height: 42, flexDirection: "row", alignItems: "center", gap: spacing.md, borderBottomWidth: 1, paddingHorizontal: spacing.md },
  workHeaderText: { flex: 1, ...tableText.header },
  qtyHeaderText: { width: 104, ...tableText.header, textAlign: "center" },
  workRow: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderBottomWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  workLabel: { flex: 1, ...typography.caption, fontSize: 12, lineHeight: 15 },
  qtyInput: {
    width: 104,
    minHeight: 36,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    textAlign: "center",
    textAlignVertical: "center",
    ...typography.body,
  },
  banner: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, borderWidth: 1, borderRadius: radius.sm, padding: spacing.md },
  bannerCopy: { flex: 1, minWidth: 0, gap: 2 },
  bannerTitle: { ...typography.bodyMedium, fontSize: 14 },
  footer: { flexDirection: "row", gap: spacing.sm, borderTopWidth: 1, padding: spacing.md },
  footerButton: { flex: 1, minWidth: 0, width: "auto" },
});
