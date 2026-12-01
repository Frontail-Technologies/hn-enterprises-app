import { router } from "expo-router";
import { Calendar, ChevronRight, History, Lock, X } from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { FieldIcon } from "@/components/icons/FieldIcons";
import { STATUS_COLOR, STATUS_LABEL, StatusIcon, type FilingStatus } from "@/components/planning/PlanningIcons";
import { AppHeader } from "@/components/shared/AppHeader";
import { NoProjectsState, useHasNoProjects } from "@/components/shared/NoProjectsState";
import { PlanningDateNav } from "@/components/shared/PlanningDateNav";
import { SimpleSelect } from "@/components/shared/SimpleSelect";
import { ErrorState } from "@/components/ui/ErrorState";
import { SCREEN_INSET, Screen } from "@/components/ui/Screen";
import { Sheet } from "@/components/ui/Sheet";
import { Skeleton } from "@/components/ui/Skeleton";
import { StickyHeaderGroup } from "@/components/ui/StickyHeaderGroup";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { guardNavigation } from "@/lib/navigation";
import { useProjectDprsQuery, useProjectPlansQuery, useProjectsQuery } from "@/queries";
import type { ProjectDpr, ProjectPlan } from "@/services/planning.service";
import { toDateKey } from "@/utils/date";
import { formatDate } from "@/utils/format";

const HISTORY_DAYS = 14;

function shiftDate(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T00:00:00`);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

const planStatus = (plan: ProjectPlan | undefined): FilingStatus => plan?.status ?? "not_filed";
const dprStatus = (dpr: ProjectDpr | undefined): FilingStatus =>
  !dpr ? "not_filed" : dpr.status === "draft" ? "draft" : dpr.status === "approved" ? "approved" : "submitted";

/** Why the DPR can't be filed yet (it opens once the day's plan is approved). */
function dprLockedReason(planStatusValue: string | undefined) {
  if (planStatusValue === "approved") return null;
  if (planStatusValue === "sent_back") return "Plan sent back";
  return "After plan approval";
}

/**
 * DPR / Planning, kept simple: two boxes for the day (Planning and DPR) and
 * the past days in a sheet.
 */
export default function PlanningOverviewScreen() {
  const { colors } = useTheme();
  const today = toDateKey(new Date());
  const [date, setDate] = useState(today);
  const [dateOpen, setDateOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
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
  const history = { projectId, from: shiftDate(today, -(HISTORY_DAYS - 1)), to: today };
  const historyPlans = useProjectPlansQuery(history);
  const historyDprs = useProjectDprsQuery(history);

  const plan = plansQuery.data?.[0];
  const dpr = dprsQuery.data?.[0];
  const isLoading = projectsQuery.isLoading || plansQuery.isLoading || dprsQuery.isLoading;
  const isError = plansQuery.isError || dprsQuery.isError;
  const isToday = date === today;
  const locked = dpr ? null : dprLockedReason(plan?.status);

  const refresh = useCallback(async () => {
    await Promise.all([plansQuery.refetch(), dprsQuery.refetch(), historyPlans.refetch(), historyDprs.refetch()]);
  }, [plansQuery, dprsQuery, historyPlans, historyDprs]);

  const open = (pathname: "/planning/plan" | "/planning/dpr") =>
    guardNavigation(() => router.push({ pathname, params: { projectId, projectName: project?.name ?? "", date } }));

  const historyRows = useMemo(() => {
    const plans = new Map((historyPlans.data ?? []).map((row) => [row.date, row]));
    const dprs = new Map((historyDprs.data ?? []).map((row) => [row.date, row]));
    return Array.from({ length: HISTORY_DAYS }, (_, index) => {
      const rowDate = shiftDate(today, -index);
      return { date: rowDate, plan: plans.get(rowDate), dpr: dprs.get(rowDate) };
    });
  }, [historyPlans.data, historyDprs.data, today]);

  return (
    <Screen
      scroll
      tabBarAware
      edges={["bottom"]}
      contentStyle={styles.screen}
      revealContent={false}
      onRefresh={refresh}
      onBackgroundPress={() => setDateOpen(false)}
    >
      <StickyHeaderGroup>
        <AppHeader
          title="DPR / Planning"
          subtitle={[isToday ? "Today" : formatDate(date), projects.length === 1 ? project?.name : null].filter(Boolean).join(" · ")}
          actions={
            dateOpen
              ? undefined
              : [
                  { key: "history", icon: History, accessibilityLabel: "Past days", onPress: () => setHistoryOpen(true) },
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
      ) : isLoading || !project ? (
        <View style={styles.boxes}>
          <View style={styles.box}>
            <Skeleton height={190} borderRadius={radius.card} />
          </View>
          <View style={styles.box}>
            <Skeleton height={190} borderRadius={radius.card} />
          </View>
        </View>
      ) : (
        <View style={styles.boxes}>
          <DayBox icon="plan" title="Planning" status={planStatus(plan)} onPress={() => open("/planning/plan")} />
          <DayBox icon="dpr" title="DPR" status={dprStatus(dpr)} locked={locked} onPress={() => open("/planning/dpr")} />
        </View>
      )}

      <Sheet visible={historyOpen} onClose={() => setHistoryOpen(false)} title="Past days" snapPoints={["70%"]} sentryName="PlanningHistory">
        <View style={styles.historyHead}>
          <Text style={[styles.historyHeadText, styles.historyDay, { color: colors.muted }]}>Day</Text>
          <Text style={[styles.historyHeadText, styles.historyCol, { color: colors.muted }]}>Plan</Text>
          <Text style={[styles.historyHeadText, styles.historyCol, { color: colors.muted }]}>DPR</Text>
          <View style={styles.chevronSpace} />
        </View>
        {historyRows.map((row) => (
          <Pressable
            key={`${row.date}-${row.plan?.status ?? "-"}-${row.dpr?.status ?? "-"}`}
            onPress={() => {
              setDate(row.date);
              setHistoryOpen(false);
            }}
            style={({ pressed }) => [
              styles.historyRow,
              { borderBottomColor: colors.border },
              row.date === date && { backgroundColor: colors.softOrange },
              pressed && { opacity: 0.75 },
            ]}
          >
            <Text style={[styles.historyDate, { color: colors.text }]}>{row.date === today ? "Today" : formatDate(row.date)}</Text>
            <HistoryDot status={planStatus(row.plan)} />
            <HistoryDot status={dprStatus(row.dpr)} />
            <ChevronRight size={16} color={colors.muted} />
          </Pressable>
        ))}
      </Sheet>
    </Screen>
  );
}

/** One big box: illustration, title, and the day's status (or why it's locked). */
function DayBox({
  icon,
  title,
  status,
  locked,
  onPress,
}: {
  icon: "plan" | "dpr";
  title: string;
  status: FilingStatus;
  locked?: string | null;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const tone = STATUS_COLOR[status];
  return (
    <Pressable
      onPress={onPress}
      disabled={Boolean(locked)}
      accessibilityRole="button"
      accessibilityLabel={`${title}: ${locked ?? STATUS_LABEL[status]}`}
      style={({ pressed }) => [
        styles.box,
        styles.boxInner,
        { backgroundColor: colors.card },
        locked ? styles.boxLocked : null,
        pressed ? styles.pressed : null,
      ]}
    >
      <FieldIcon name={icon} ink={colors.accent} accent={colors.primary} paper={colors.card} size={72} />
      <Text style={[styles.boxTitle, { color: colors.text }]}>{title}</Text>
      {locked ? (
        <View style={[styles.pill, { backgroundColor: colors.softSlate }]} collapsable={false}>
          <Lock size={12} color={colors.muted} />
          <Text style={[styles.pillText, { color: colors.muted }]}>{locked}</Text>
        </View>
      ) : (
        <View style={[styles.pill, { backgroundColor: `${tone}1f` }]} collapsable={false}>
          <StatusIcon status={status} size={14} />
          <Text style={[styles.pillText, { color: tone }]}>{STATUS_LABEL[status]}</Text>
        </View>
      )}
    </Pressable>
  );
}

/** History: just the status icon (faint when nothing was filed). */
function HistoryDot({ status }: { status: FilingStatus }) {
  return (
    <View style={[styles.historyCol, status === "not_filed" && { opacity: 0.45 }]} collapsable={false}>
      <StatusIcon status={status} size={20} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.md },
  headerAction: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  expandedRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  expandedContent: { flex: 1, minWidth: 0 },
  projectRow: { flexDirection: "row", paddingTop: spacing.sm, paddingHorizontal: SCREEN_INSET.compact },
  boxes: { flexDirection: "row", gap: spacing.sm },
  box: { flex: 1 },
  boxInner: {
    minHeight: 190,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  boxLocked: { opacity: 0.6 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  boxTitle: { ...typography.bodyMedium, fontSize: 17 },
  pill: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3 },
  pillText: { ...typography.caption, fontSize: 11 },
  historyHead: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: spacing.sm, paddingBottom: spacing.xs },
  historyHeadText: { ...typography.caption, fontSize: 11, letterSpacing: 0.5, textTransform: "uppercase" },
  historyDay: { flex: 1 },
  historyCol: { width: 40, alignItems: "center", textAlign: "center" },
  chevronSpace: { width: 16 },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
  },
  historyDate: { ...typography.body, fontSize: 14, flex: 1 },
});
