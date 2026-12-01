import { router, type Href } from "expo-router";
import { Calendar, ChevronRight, ClipboardList, FileText, Map as MapIcon, X } from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { EmptyIllustration } from "@/components/icons";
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

function shiftDate(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T00:00:00`);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

/** "25 Nov" from yyyy-MM-dd. */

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
    <Screen
      scroll
      tabBarAware
      edges={["bottom"]}
      contentStyle={styles.screen}
      revealContent={false}
      onRefresh={refresh}
      // Tap anywhere on the page to fold the date row away.
      onBackgroundPress={() => setDateOpen(false)}
    >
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
                <Pressable onPress={() => setDateOpen(false)} style={styles.headerAction} hitSlop={8} accessibilityLabel="Close date">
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
          <DayCard
            key={`day-${date}-${plan?.id ?? "none"}-${plan?.status ?? ""}-${dpr?.id ?? "none"}-${dpr?.status ?? ""}`}
            title={isToday ? "Today" : formatDate(date)}
            projectName={projects.length === 1 ? project.name : undefined}
            plan={plan}
            dpr={dpr}
            onOpenPlan={() => open("/planning/plan")}
            onOpenDpr={() => open("/planning/dpr")}
          />

          <View style={styles.historyHead}>
            <Text style={[styles.sectionTitle, { color: colors.muted }]}>Last {HISTORY_DAYS} days</Text>
            <View style={styles.historyLegend}>
              <Text style={[styles.legendText, { color: colors.muted }]}>Plan</Text>
              <Text style={[styles.legendText, { color: colors.muted }]}>DPR</Text>
            </View>
          </View>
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
                <HistoryDot status={planStatus(row.plan)} />
                <HistoryDot status={dprStatus(row.dpr)} />
                <ChevronRight size={16} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </Screen>
  );
}

/** Short one-line summary of task quantities: "GI 12 · Laying 80 m · +2 more". */
function summaryLine(parts: string[], max = 2) {
  if (!parts.length) return "";
  const shown = parts.slice(0, max).join(" · ");
  return parts.length > max ? `${shown} · +${parts.length - max} more` : shown;
}

/** Why the DPR can't be filed yet (it opens once the day's plan is approved). */
function dprLockedReason(planStatus: string | undefined) {
  if (!planStatus) return "Opens after the plan is approved";
  if (planStatus === "sent_back") return "Plan sent back. Opens after it is approved";
  if (planStatus !== "approved") return "Opens after the plan is approved";
  return null;
}

/**
 * The day in one card, as two steps: 1 Plan (morning) and 2 DPR (evening),
 * each one line of status / summary and a small button.
 */
function DayCard({
  title,
  projectName,
  plan,
  dpr,
  onOpenPlan,
  onOpenDpr,
}: {
  title: string;
  projectName?: string;
  plan: ProjectPlan | undefined;
  dpr: ProjectDpr | undefined;
  onOpenPlan: () => void;
  onOpenDpr: () => void;
}) {
  const { colors } = useTheme();
  const pStatus = planStatus(plan);
  const dStatus = dprStatus(dpr);
  const planParts = (plan?.tasks ?? []).filter((task) => task.qty).map((task) => taskQtyText(task.id, task.qty ?? ""));
  const dprParts = (dpr?.tasks ?? [])
    .filter((task) => task.doneQty || task.plannedQty)
    .map((task) => taskQtyText(task.id, `${task.doneQty || 0}/${task.plannedQty || 0}`));
  const locked = dpr ? null : dprLockedReason(plan?.status);

  const planLine =
    pStatus === "sent_back" && plan?.reviewNote
      ? `Sent back: ${plan.reviewNote}`
      : !plan
        ? "Add the tasks and quantities for the day" // the pill already says "Not filed"
        : summaryLine(planParts) || "No quantities";
  const dprLine = dpr ? [summaryLine(dprParts), `${dpr.manpower.length} working`].filter(Boolean).join(" · ") : (locked ?? "Add the work done and who worked");

  return (
    <View style={[styles.dayCard, { backgroundColor: colors.card, borderColor: colors.border }]} collapsable={false}>
      <View style={styles.dayHead}>
        <Text style={[styles.dayTitle, { color: colors.text }]}>{title}</Text>
        {projectName ? (
          <Text style={[styles.dayProject, { color: colors.muted }]} numberOfLines={1}>
            {projectName}
          </Text>
        ) : null}
      </View>
      <Step
        icon={<ClipboardList size={17} color={colors.primary} />}
        label="Plan"
        status={pStatus}
        line={planLine}
        lineTone={pStatus === "sent_back" ? STATUS_COLOR.sent_back : undefined}
        button={
          <Button
            label={!plan ? "Fill" : pStatus === "approved" ? "View" : pStatus === "sent_back" ? "Fix" : "Edit"}
            variant={plan ? "outline" : "primary"}
            size="compact"
            fullWidth={false}
            onPress={onOpenPlan}
          />
        }
      />
      <View style={[styles.stepDivider, { backgroundColor: colors.border }]} />
      <Step
        icon={<FileText size={17} color={colors.primary} />}
        label="DPR"
        status={dStatus}
        line={dprLine}
        button={
          <Button
            label={dpr ? "Edit" : "Fill"}
            variant={dpr ? "outline" : "primary"}
            size="compact"
            fullWidth={false}
            disabled={Boolean(locked)}
            onPress={onOpenDpr}
          />
        }
      />
    </View>
  );
}

function Step({
  icon,
  label,
  status,
  line,
  lineTone,
  button,
}: {
  icon: React.ReactNode;
  label: string;
  status: FilingStatus;
  line: string;
  lineTone?: string;
  button: React.ReactNode;
}) {
  const { colors } = useTheme();
  const tone = STATUS_COLOR[status];
  return (
    <View style={styles.step} collapsable={false}>
      <View style={[styles.stepIcon, { backgroundColor: colors.softOrange }]} collapsable={false}>
        {icon}
      </View>
      <View style={styles.stepCopy}>
        <View style={styles.stepTitleRow}>
          <Text style={[styles.stepLabel, { color: colors.text }]}>{label}</Text>
          <View style={[styles.pill, { backgroundColor: `${tone}1f` }]} collapsable={false}>
            <StatusIcon status={status} size={14} />
            <Text style={[styles.pillText, { color: tone }]}>{STATUS_LABEL[status]}</Text>
          </View>
        </View>
        <Text style={[styles.stepLine, { color: lineTone ?? colors.muted }]} numberOfLines={1}>
          {line}
        </Text>
      </View>
      <View collapsable={false}>{button}</View>
    </View>
  );
}

/** History: just the status icon (faint ring when nothing was filed). */
function HistoryDot({ status }: { status: FilingStatus }) {
  return (
    <View style={[styles.historyDot, status === "not_filed" && { opacity: 0.45 }]} collapsable={false}>
      <StatusIcon status={status} size={20} />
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
  dayCard: { borderRadius: radius.md, paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xs },
  dayHead: { flexDirection: "row", alignItems: "baseline", gap: spacing.sm, paddingBottom: spacing.xs },
  dayTitle: { ...typography.bodyMedium, fontSize: 15 },
  dayProject: { ...typography.caption, fontSize: 12, flex: 1 },
  step: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: spacing.sm },
  stepIcon: { width: 32, height: 32, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  stepCopy: { flex: 1, minWidth: 0, gap: 2 },
  stepTitleRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  stepLabel: { ...typography.bodyMedium, fontSize: 14 },
  stepLine: { ...typography.caption, fontSize: 12 },
  stepDivider: { height: StyleSheet.hairlineWidth, marginLeft: 40 },
  pill: { flexDirection: "row", alignItems: "center", gap: 3, borderRadius: radius.pill, paddingLeft: 2, paddingRight: 7, paddingVertical: 1 },
  pillText: { ...typography.caption, fontSize: 11 },
  historyHead: { flexDirection: "row", alignItems: "flex-end", marginTop: spacing.xs, paddingHorizontal: spacing.md },
  sectionTitle: { ...typography.caption, fontSize: 11, letterSpacing: 0.6, textTransform: "uppercase", flex: 1 },
  historyLegend: { flexDirection: "row", gap: 6, marginRight: 22 },
  legendText: { ...typography.caption, fontSize: 10, width: 28, textAlign: "center" },
  historyCard: { borderRadius: radius.md, overflow: "hidden" },
  historyRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: spacing.md, paddingVertical: 9 },
  historyDate: { ...typography.caption, fontSize: 13, flex: 1 },
  historyDot: { width: 28, alignItems: "center" },
});
