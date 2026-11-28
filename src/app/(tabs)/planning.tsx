import { router, type Href } from "expo-router";
import { Calendar, ChevronRight, ClipboardList, FileText, Map as MapIcon, Users, X } from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";

import { PlanningEmptyIllustration, STATUS_COLOR, STATUS_LABEL, StatusIcon, type FilingStatus } from "@/components/planning/PlanningIcons";
import { AppHeader } from "@/components/shared/AppHeader";
import { NoProjectsState, useHasNoProjects } from "@/components/shared/NoProjectsState";
import { PlanningDateNav } from "@/components/shared/PlanningDateNav";
import { SimpleSelect } from "@/components/shared/SimpleSelect";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Screen } from "@/components/ui/Screen";
import { Skeleton } from "@/components/ui/Skeleton";
import { StickyHeaderGroup } from "@/components/ui/StickyHeaderGroup";
import { dprTaskTemplates } from "@/constants/dprTasks";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { guardNavigation } from "@/lib/navigation";
import { useProjectDprsQuery, useProjectPlansQuery, useProjectsQuery } from "@/queries";
import type { ProjectDpr, ProjectPlan } from "@/services/planning.service";
import { toDateKey } from "@/utils/date";
import { formatDate } from "@/utils/format";

const HISTORY_DAYS = 7;
const TASK_LABEL = new Map<string, string>(dprTaskTemplates.map((task) => [task.id, task.label]));

function shiftDate(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T00:00:00`);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

const planStatus = (plan: ProjectPlan | undefined): FilingStatus => plan?.status ?? "not_filed";
const dprStatus = (dpr: ProjectDpr | undefined): FilingStatus =>
  !dpr ? "not_filed" : dpr.status === "draft" ? "draft" : dpr.status === "approved" ? "approved" : "submitted";
const sumQty = (values: (string | undefined)[]) => values.reduce((sum, value) => sum + (Number(value) || 0), 0);

/**
 * DPR / Planning: for one project and day, the morning plan and the evening
 * DPR (one each per supervisor), plus the last week of that project.
 */
export default function PlanningOverviewScreen() {
  const { colors } = useTheme();
  const [date, setDate] = useState(() => toDateKey(new Date()));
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

  const refresh = useCallback(() => {
    void plansQuery.refetch();
    void dprsQuery.refetch();
    void historyPlans.refetch();
    void historyDprs.refetch();
  }, [plansQuery, dprsQuery, historyPlans, historyDprs]);

  const open = (pathname: "/planning/plan" | "/planning/dpr", forDate = date) =>
    guardNavigation(() => router.push({ pathname, params: { projectId, projectName: project?.name ?? "", date: forDate } }));

  const historyRows = useMemo(() => {
    const plans = new Map((historyPlans.data ?? []).map((row) => [row.date, row]));
    const dprs = new Map((historyDprs.data ?? []).map((row) => [row.date, row]));
    return Array.from({ length: HISTORY_DAYS }, (_, index) => {
      const rowDate = shiftDate(date, -index);
      return { date: rowDate, plan: plans.get(rowDate), dpr: dprs.get(rowDate) };
    });
  }, [historyPlans.data, historyDprs.data, date]);

  return (
    <Screen scroll={false} tabBarAware edges={["bottom"]} contentStyle={styles.screen} revealContent={false}>
      <StickyHeaderGroup>
        <AppHeader
          title="DPR / Planning"
          subtitle={`${project?.name ?? ""}${project ? " · " : ""}${formatDate(date)}`}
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
        <ErrorState onRetry={refresh} />
      ) : (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.body}
          refreshControl={
            <RefreshControl
              refreshing={plansQuery.isRefetching || dprsQuery.isRefetching}
              onRefresh={refresh}
              tintColor={colors.primaryDark}
              colors={[colors.primaryDark]}
              progressBackgroundColor={colors.card}
            />
          }
        >
          {isLoading ? (
            <>
              <Skeleton height={150} borderRadius={radius.sm} />
              <Skeleton height={150} borderRadius={radius.sm} />
            </>
          ) : !project ? (
            <EmptyState icon={<PlanningEmptyIllustration size={44} />} title="Choose a project" />
          ) : (
            <>
              <PlanCard plan={plan} onOpen={() => open("/planning/plan")} />
              <DprCard dpr={dpr} plan={plan} onOpen={() => open("/planning/dpr")} />

              <Text style={[styles.sectionTitle, { color: colors.muted }]}>LAST {HISTORY_DAYS} DAYS</Text>
              <View style={[styles.historyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {historyRows.map((row, index) => (
                  <Pressable
                    key={row.date}
                    onPress={() => setDate(row.date)}
                    style={({ pressed }) => [
                      styles.historyRow,
                      index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
                      row.date === date && { backgroundColor: colors.softOrange },
                      pressed && { opacity: 0.75 },
                    ]}
                  >
                    <Text style={[styles.historyDate, { color: colors.text }]}>{formatDate(row.date)}</Text>
                    <HistoryPill label="Plan" status={planStatus(row.plan)} />
                    <HistoryPill label="DPR" status={dprStatus(row.dpr)} />
                    <ChevronRight size={16} color={colors.muted} />
                  </Pressable>
                ))}
              </View>
            </>
          )}
        </ScrollView>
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
        <Text style={[styles.cardTitle, { color: colors.text }]}>{title}</Text>
        <View style={[styles.pill, { backgroundColor: `${tone}1f` }]}>
          <StatusIcon status={status} size={18} />
          <Text style={[styles.pillText, { color: tone }]}>{STATUS_LABEL[status]}</Text>
        </View>
      </View>
      {children}
      {action}
    </View>
  );
}

function TaskSummary({ rows, empty }: { rows: { id: string; text: string }[]; empty: string }) {
  const { colors } = useTheme();
  if (!rows.length) return <Text style={[typography.caption, { color: colors.muted }]}>{empty}</Text>;
  return (
    <View style={styles.taskWrap}>
      {rows.map((row) => (
        <View key={row.id} style={[styles.taskChip, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <Text style={[styles.taskChipText, { color: colors.text }]}>{row.text}</Text>
        </View>
      ))}
    </View>
  );
}

function PlanCard({ plan, onOpen }: { plan: ProjectPlan | undefined; onOpen: () => void }) {
  const { colors } = useTheme();
  const status = planStatus(plan);
  const rows = (plan?.tasks ?? []).filter((task) => task.qty).map((task) => ({ id: task.id, text: `${TASK_LABEL.get(task.id) ?? task.id}: ${task.qty}` }));
  return (
    <CardShell
      icon={<ClipboardList size={18} color={colors.primary} />}
      title="Today's plan"
      status={status}
      action={
        <Button
          label={!plan ? "Fill plan" : status === "approved" ? "View plan" : status === "sent_back" ? "Fix & resubmit" : "Edit plan"}
          variant={plan ? "outline" : "primary"}
          onPress={onOpen}
        />
      }
    >
      {status === "sent_back" && plan?.reviewNote ? (
        <Text style={[typography.caption, { color: STATUS_COLOR.sent_back }]}>Sent back: {plan.reviewNote}</Text>
      ) : null}
      <TaskSummary rows={rows} empty="No plan filed for this day yet." />
      <Text style={[typography.caption, { color: colors.muted }]}>Total planned: {sumQty((plan?.tasks ?? []).map((task) => task.qty))}</Text>
    </CardShell>
  );
}

function DprCard({ dpr, plan, onOpen }: { dpr: ProjectDpr | undefined; plan: ProjectPlan | undefined; onOpen: () => void }) {
  const { colors } = useTheme();
  const status = dprStatus(dpr);
  const rows = (dpr?.tasks ?? [])
    .filter((task) => task.doneQty || task.plannedQty)
    .map((task) => ({ id: task.id, text: `${TASK_LABEL.get(task.id) ?? task.id}: ${task.doneQty || 0}/${task.plannedQty || 0}` }));
  const planned = dpr ? sumQty(dpr.tasks.map((task) => task.plannedQty)) : sumQty((plan?.tasks ?? []).map((task) => task.qty));
  const done = sumQty((dpr?.tasks ?? []).map((task) => task.doneQty));
  return (
    <CardShell
      icon={<FileText size={18} color={colors.primary} />}
      title="DPR"
      status={status}
      action={<Button label={dpr ? "Edit DPR" : "Fill DPR"} variant={dpr ? "outline" : "primary"} onPress={onOpen} />}
    >
      <TaskSummary rows={rows} empty="No DPR filed for this day yet." />
      <View style={styles.dprMeta}>
        <Text style={[typography.caption, { color: colors.muted }]}>
          Done {done} / Planned {planned}
        </Text>
        <View style={styles.manpower}>
          <Users size={14} color={colors.muted} />
          <Text style={[typography.caption, { color: colors.muted }]}>{dpr?.manpower.length ?? 0} working</Text>
        </View>
      </View>
    </CardShell>
  );
}

function HistoryPill({ label, status }: { label: string; status: FilingStatus }) {
  const tone = STATUS_COLOR[status];
  return (
    <View style={[styles.historyPill, { backgroundColor: `${tone}1a` }]}>
      <StatusIcon status={status} size={16} />
      <Text style={[styles.historyPillText, { color: tone }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: spacing.sm },
  flex: { flex: 1 },
  // Room under the last card so it clears the tab bar.
  body: { gap: spacing.md, paddingBottom: spacing.xl * 3 },
  headerAction: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  expandedRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  expandedContent: { flex: 1, minWidth: 0 },
  projectRow: { flexDirection: "row", paddingTop: spacing.xs },
  card: { gap: spacing.sm, borderWidth: 1, borderRadius: radius.md, padding: spacing.md },
  cardHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  cardIcon: { width: 34, height: 34, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  cardTitle: { ...typography.bodyMedium, fontSize: 16, flex: 1 },
  pill: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: radius.pill, paddingLeft: 3, paddingRight: spacing.sm, paddingVertical: 2 },
  pillText: { ...typography.caption, fontSize: 12 },
  taskWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  taskChip: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 3 },
  taskChipText: { ...typography.caption, fontSize: 11 },
  dprMeta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  manpower: { flexDirection: "row", alignItems: "center", gap: 4 },
  sectionTitle: { ...typography.caption, fontSize: 11, letterSpacing: 0.6, marginTop: spacing.xs },
  historyCard: { borderWidth: 1, borderRadius: radius.md, overflow: "hidden" },
  historyRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: 10 },
  historyDate: { ...typography.caption, fontSize: 13, flex: 1 },
  historyPill: { flexDirection: "row", alignItems: "center", gap: 3, borderRadius: radius.pill, paddingLeft: 2, paddingRight: 8, paddingVertical: 2 },
  historyPillText: { ...typography.caption, fontSize: 11 },
});
