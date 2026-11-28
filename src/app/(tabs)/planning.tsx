import { router, type Href } from "expo-router";
import { Calendar, ChevronRight, ClipboardList, FileText, Map as MapIcon, Users, X } from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { EmptyIllustration, WorkIcon, type WorkIconKey } from "@/components/icons";
import { STATUS_COLOR, STATUS_LABEL, StatusIcon, type FilingStatus } from "@/components/planning/PlanningIcons";
import { AppHeader } from "@/components/shared/AppHeader";
import { NoProjectsState, useHasNoProjects } from "@/components/shared/NoProjectsState";
import { PlanningDateNav } from "@/components/shared/PlanningDateNav";
import { SimpleSelect } from "@/components/shared/SimpleSelect";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { SCREEN_INSET, Screen } from "@/components/ui/Screen";
import { Skeleton } from "@/components/ui/Skeleton";
import { StickyHeaderGroup } from "@/components/ui/StickyHeaderGroup";
import { taskQtyText } from "@/constants/dprTasks";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { guardNavigation } from "@/lib/navigation";
import { useProjectDprsQuery, useProjectPlansQuery, useProjectsQuery } from "@/queries";
import type { ProjectDpr, ProjectPlan } from "@/services/planning.service";
import { toDateKey } from "@/utils/date";
import { formatDate } from "@/utils/format";

const HISTORY_DAYS = 7;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function shiftDate(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T00:00:00`);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

/** "25 Nov" from yyyy-MM-dd. */
function shortDate(dateKey: string) {
  const [, month, day] = dateKey.split("-").map(Number);
  return `${day} ${MONTHS[(month ?? 1) - 1] ?? ""}`;
}

const planStatus = (plan: ProjectPlan | undefined): FilingStatus => plan?.status ?? "not_filed";
const dprStatus = (dpr: ProjectDpr | undefined): FilingStatus =>
  !dpr ? "not_filed" : dpr.status === "draft" ? "draft" : dpr.status === "approved" ? "approved" : "submitted";

/**
 * DPR / Planning: for one project and day, the morning plan and the evening
 * DPR (one each per supervisor), plus the last week of that project.
 */
export default function PlanningOverviewScreen() {
  const { colors } = useTheme();
  const today = toDateKey(new Date());
  const [date, setDate] = useState(today);
  const [dateOpen, setDateOpen] = useState(false);
  const [chosenProjectId, setProjectId] = useState("");
  const [projectOpen, setProjectOpen] = useState(false);
  const hasNoProjects = useHasNoProjects();

  const projectsQuery = useProjectsQuery();
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);
  // One project: it's the one. Several: the chosen one while it's still on the list, else the first.
  const project = projects.find((item) => item.id === chosenProjectId) ?? projects[0];
  const projectId = project?.id ?? "";

  const day = { projectId, date };
  const plansQuery = useProjectPlansQuery(day);
  const dprsQuery = useProjectDprsQuery(day);
  const history = { projectId, from: shiftDate(date, -(HISTORY_DAYS - 1)), to: date };
  const historyPlans = useProjectPlansQuery(history);
  const historyDprs = useProjectDprsQuery(history);

  const plan = plansQuery.data?.[0];
  const dpr = dprsQuery.data?.[0];
  const isLoading = projectsQuery.isLoading || plansQuery.isLoading || dprsQuery.isLoading;
  const isError = plansQuery.isError || dprsQuery.isError;
  const isToday = date === today;

  const refresh = useCallback(async () => {
    await Promise.all([plansQuery.refetch(), dprsQuery.refetch(), historyPlans.refetch(), historyDprs.refetch()]);
  }, [plansQuery, dprsQuery, historyPlans, historyDprs]);

  const open = (pathname: "/planning/plan" | "/planning/dpr") =>
    guardNavigation(() => router.push({ pathname, params: { projectId, projectName: project?.name ?? "", date } }));

  const historyRows = useMemo(() => {
    const plans = new Map((historyPlans.data ?? []).map((row) => [row.date, row]));
    const dprs = new Map((historyDprs.data ?? []).map((row) => [row.date, row]));
    return Array.from({ length: HISTORY_DAYS }, (_, index) => {
      const rowDate = shiftDate(date, -index);
      return { date: rowDate, plan: plans.get(rowDate), dpr: dprs.get(rowDate) };
    });
  }, [historyPlans.data, historyDprs.data, date]);

  return (
    <Screen scroll tabBarAware edges={["bottom"]} contentStyle={styles.screen} revealContent={false} onRefresh={refresh}>
      <StickyHeaderGroup>
        <AppHeader
          title="DPR / Planning"
          subtitle={isToday ? `Today · ${formatDate(date)}` : formatDate(date)}
          actions={
            dateOpen
              ? undefined
              : [
                  {
                    key: "map",
                    icon: MapIcon,
                    accessibilityLabel: "Customers on map",
                    onPress: () => guardNavigation(() => router.push("/map" as Href)),
                  },
                  { key: "date", icon: Calendar, accessibilityLabel: "Change date", onPress: () => setDateOpen(true) },
                ]
          }
          bottomContent={
            dateOpen ? (
              <View style={styles.expandedRow}>
                <View style={styles.expandedContent}>
                  <PlanningDateNav date={date} onChange={setDate} />
                </View>
                <Pressable onPress={() => setDateOpen(false)} style={styles.headerAction} accessibilityLabel="Close date">
                  <X size={20} color="#FFFFFF" />
                </Pressable>
              </View>
            ) : undefined
          }
        />
        {projects.length > 1 ? (
          // Same side inset as the body below, so the dropdown lines up with the cards.
          <View style={styles.projectRow}>
            <SimpleSelect
              label="Project"
              value={projectId}
              options={projects.map((item) => ({ label: item.name, value: item.id }))}
              open={projectOpen}
              onOpenChange={setProjectOpen}
              onChange={setProjectId}
              searchable
              compact
            />
          </View>
        ) : null}
      </StickyHeaderGroup>

      {hasNoProjects ? (
        <NoProjectsState fill />
      ) : isError ? (
        <ErrorState onRetry={() => void refresh()} />
      ) : isLoading ? (
        <View style={styles.stack}>
          <Skeleton height={150} borderRadius={radius.md} />
          <Skeleton height={150} borderRadius={radius.md} />
        </View>
      ) : !project ? (
        <View style={styles.emptyBlock}>
          <EmptyIllustration kind="noProject" size={96} />
          <Text style={[typography.bodyMedium, { color: colors.text }]}>Choose a project</Text>
        </View>
      ) : (
        <View style={styles.stack}>
          {projects.length === 1 ? (
            <Text style={[styles.projectName, { color: colors.text }]} numberOfLines={1}>
              {project.name}
            </Text>
          ) : null}

          <PlanCard key={`plan-${date}-${plan?.id ?? "none"}-${plan?.status ?? ""}`} plan={plan} title={isToday ? "Today's plan" : `Plan · ${shortDate(date)}`} onOpen={() => open("/planning/plan")} />
          <DprCard key={`dpr-${date}-${dpr?.id ?? "none"}-${dpr?.status ?? ""}`} dpr={dpr}
            planStatus={plan?.status}
            title={isToday ? "Today's DPR" : `DPR · ${shortDate(date)}`}
            onOpen={() => open("/planning/dpr")}
          />

          <Text style={[styles.sectionTitle, { color: colors.muted }]}>Last {HISTORY_DAYS} days</Text>
          <View style={[styles.historyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {historyRows.map((row, index) => (
              <Pressable
                key={`${row.date}-${row.plan?.status ?? "-"}-${row.dpr?.status ?? "-"}`}
                onPress={() => setDate(row.date)}
                style={({ pressed }) => [
                  styles.historyRow,
                  index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
                  row.date === date && { backgroundColor: colors.softOrange },
                  pressed && { opacity: 0.75 },
                ]}
              >
                <Text style={[styles.historyDate, { color: colors.text }]}>
                  {row.date === today ? "Today" : formatDate(row.date)}
                </Text>
                <HistoryPill label="Plan" status={planStatus(row.plan)} />
                <HistoryPill label="DPR" status={dprStatus(row.dpr)} />
                <ChevronRight size={16} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </Screen>
  );
}

function CardShell({
  icon,
  title,
  status,
  children,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  status: FilingStatus;
  children: React.ReactNode;
  action: React.ReactNode;
}) {
  const { colors } = useTheme();
  const tone = STATUS_COLOR[status];
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.cardHead}>
        <View style={[styles.cardIcon, { backgroundColor: colors.softOrange }]}>{icon}</View>
        <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={1}>
          {title}
        </Text>
        <View style={[styles.pill, { backgroundColor: `${tone}1f` }]}>
          <StatusIcon status={status} size={18} />
          <Text style={[styles.pillText, { color: tone }]}>{STATUS_LABEL[status]}</Text>
        </View>
      </View>
      {children}
      <View style={styles.cardAction} collapsable={false}>{action}</View>
    </View>
  );
}

/** Small illustration + line for a card that has nothing filed yet. */
function CardEmpty({ kind, text }: { kind: "plan" | "dpr"; text: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.cardEmpty} collapsable={false}>
      <EmptyIllustration kind={kind} size={64} />
      <Text style={[typography.caption, styles.cardEmptyText, { color: colors.muted }]}>{text}</Text>
    </View>
  );
}

/** Task chips with the task's own icon: "GI 12", "Laying 80 m", "Conversion 5/6". */
function TaskChips({ rows }: { rows: { id: string; text: string }[] }) {
  const { colors } = useTheme();
  return (
    <View style={styles.taskWrap} collapsable={false}>
      {rows.map((row) => (
        <View key={row.id} style={[styles.taskChip, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <WorkIcon name={row.id as WorkIconKey} size={14} />
          <Text style={[styles.taskChipText, { color: colors.text }]}>{row.text}</Text>
        </View>
      ))}
    </View>
  );
}

function PlanCard({ plan, title, onOpen }: { plan: ProjectPlan | undefined; title: string; onOpen: () => void }) {
  const { colors } = useTheme();
  const status = planStatus(plan);
  const rows = (plan?.tasks ?? []).filter((task) => task.qty).map((task) => ({ id: task.id, text: taskQtyText(task.id, task.qty ?? "") }));
  return (
    <CardShell
      icon={<ClipboardList size={18} color={colors.primary} />}
      title={title}
      status={status}
      action={
        <Button
          label={!plan ? "Fill plan" : status === "approved" ? "View plan" : status === "sent_back" ? "Fix & resubmit" : "Edit plan"}
          variant={plan ? "outline" : "primary"}
          size="compact"
          fullWidth={false}
          onPress={onOpen}
        />
      }
    >
      {status === "sent_back" && plan?.reviewNote ? (
        <Text style={[typography.caption, { color: STATUS_COLOR.sent_back }]}>Sent back: {plan.reviewNote}</Text>
      ) : null}
      {!plan ? <CardEmpty kind="plan" text="No plan filed for this day yet." /> : rows.length ? <TaskChips rows={rows} /> : null}
    </CardShell>
  );
}

/** Why the DPR can't be filed yet (it opens once the day's plan is approved). */
function dprLockedReason(planStatus: string | undefined) {
  if (!planStatus) return "File the plan first. The DPR opens once the plan is approved.";
  if (planStatus === "sent_back") return "The plan was sent back. Fix and resubmit it; the DPR opens once it is approved.";
  if (planStatus !== "approved") return "Waiting for plan approval. The DPR opens once it is approved.";
  return null;
}

function DprCard({
  dpr,
  planStatus,
  title,
  onOpen,
}: {
  dpr: ProjectDpr | undefined;
  planStatus: string | undefined;
  title: string;
  onOpen: () => void;
}) {
  const { colors } = useTheme();
  const locked = dpr ? null : dprLockedReason(planStatus);
  const status = dprStatus(dpr);
  const rows = (dpr?.tasks ?? [])
    .filter((task) => task.doneQty || task.plannedQty)
    .map((task) => ({ id: task.id, text: taskQtyText(task.id, `${task.doneQty || 0}/${task.plannedQty || 0}`) }));
  return (
    <CardShell
      icon={<FileText size={18} color={colors.primary} />}
      title={title}
      status={status}
      action={
        <Button
          label={dpr ? "Edit DPR" : "Fill DPR"}
          variant={dpr ? "outline" : "primary"}
          size="compact"
          fullWidth={false}
          disabled={Boolean(locked)}
          onPress={onOpen}
        />
      }
    >
      {!dpr ? (
        <CardEmpty kind="dpr" text={locked ?? "No DPR filed for this day yet."} />
      ) : (
        <>
          {rows.length ? <TaskChips rows={rows} /> : null}
          <View style={styles.manpower} collapsable={false}>
            <Users size={14} color={colors.muted} />
            <Text style={[typography.caption, { color: colors.muted }]}>{dpr.manpower.length} working</Text>
          </View>
        </>
      )}
    </CardShell>
  );
}

function HistoryPill({ label, status }: { label: string; status: FilingStatus }) {
  const { colors } = useTheme();
  const filed = status !== "not_filed";
  const tone = STATUS_COLOR[status];
  return (
    <View
      style={[
        styles.historyPill,
        filed ? { backgroundColor: `${tone}1f`, borderColor: `${tone}55` } : { backgroundColor: "transparent", borderColor: colors.border },
      ]}
    >
      {filed ? <StatusIcon status={status} size={16} /> : null}
      <Text style={[styles.historyPillText, { color: filed ? tone : colors.muted, opacity: filed ? 1 : 0.7 }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // Real View (not a Fragment) so the gap applies between these blocks.
  stack: { gap: spacing.md },
  screen: { gap: spacing.md },
  headerAction: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  expandedRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  expandedContent: { flex: 1, minWidth: 0 },
  projectRow: { flexDirection: "row", paddingTop: spacing.sm, paddingHorizontal: SCREEN_INSET.compact },
  projectName: { ...typography.bodyMedium, fontSize: 15, paddingHorizontal: spacing.xs },
  emptyBlock: { alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xxl },
  card: { gap: spacing.sm, borderWidth: 1, borderRadius: radius.md, padding: spacing.md },
  cardHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  cardIcon: { width: 32, height: 32, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  cardTitle: { ...typography.bodyMedium, fontSize: 15, flex: 1 },
  cardAction: { flexDirection: "row", justifyContent: "flex-end" },
  cardEmpty: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  cardEmptyText: { flex: 1 },
  pill: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: radius.pill, paddingLeft: 3, paddingRight: spacing.sm, paddingVertical: 2 },
  pillText: { ...typography.caption, fontSize: 12 },
  taskWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  taskChip: { flexDirection: "row", alignItems: "center", gap: 4, borderWidth: 1, borderRadius: radius.pill, paddingLeft: 5, paddingRight: spacing.sm, paddingVertical: 3 },
  taskChipText: { ...typography.caption, fontSize: 12 },
  manpower: { flexDirection: "row", alignItems: "center", gap: 4 },
  sectionTitle: { ...typography.caption, fontSize: 11, letterSpacing: 0.6, textTransform: "uppercase", marginTop: spacing.xs, paddingHorizontal: spacing.xs },
  historyCard: { borderWidth: 1, borderRadius: radius.md, overflow: "hidden" },
  historyRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: 10 },
  historyDate: { ...typography.caption, fontSize: 13, flex: 1 },
  historyPill: { flexDirection: "row", alignItems: "center", gap: 3, borderWidth: 1, borderRadius: radius.pill, paddingLeft: 3, paddingRight: 8, paddingVertical: 2, minHeight: 22 },
  historyPillText: { ...typography.caption, fontSize: 11 },
});
