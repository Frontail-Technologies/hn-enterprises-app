import { FlashList } from "@shopify/flash-list";
import { router, type Href } from "expo-router";
import { Calendar, ChevronLeft, ChevronRight, ClipboardList, FileText, Map as MapIcon, Search, X } from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import PagerView from "react-native-pager-view";

import { AppHeader } from "@/components/shared/AppHeader";
import { PlanningDateNav } from "@/components/shared/PlanningDateNav";
import { SectionTabBar } from "@/components/shared/SectionTabBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { StickyHeaderGroup } from "@/components/ui/StickyHeaderGroup";
import { Skeleton } from "@/components/ui/Skeleton";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { useSwipeableTabs } from "@/hooks/useSwipeableTabs";
import { guardNavigation } from "@/lib/navigation";
import { ProjectCustomerList } from "@/components/planning/ProjectCustomerList";
import { ErrorState } from "@/components/ui/ErrorState";
import { useProjectOverviewQuery } from "@/queries";
import type { ProjectOverviewRow } from "@/services/planning.service";
import { filterForMode, type StatusFilter } from "@/utils/planningStatus";
import { toDateKey } from "@/utils/date";
import { formatCount } from "@/utils/format";

type Mode = "work" | "dpr";

const MODE_TABS = [
  { key: "work", label: "Work Planning", icon: ClipboardList },
  { key: "dpr", label: "DPR", icon: FileText },
];

const MODE_KEYS = MODE_TABS.map((tab) => tab.key);

function filterProjects(rows: ProjectOverviewRow[] | undefined, search: string) {
  const allRows = rows ?? [];
  const query = search.trim().toLowerCase();
  if (!query) return allRows;
  return allRows.filter((row) => row.projectName.toLowerCase().includes(query));
}

/**
 * DPR / Planning: the user's projects for a day (done / total customers).
 * Someone on a single project sees that project's customers straight away.
 */
export default function PlanningOverviewScreen() {
  const { colors } = useTheme();
  const {
    activeKey: activeTab,
    pagerRef,
    initialIndex,
    onPageSelected,
    isMounted,
    selectTab: setActiveTab,
  } = useSwipeableTabs(MODE_KEYS);
  const mode = activeTab as Mode;
  const [date, setDate] = useState(() => toDateKey(new Date()));
  const [search, setSearch] = useState("");
  const [dateOpen, setDateOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  // Kept while switching Work Planning <-> DPR (falls back to All where it doesn't exist).
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const workQuery = useProjectOverviewQuery(date, "work");
  const dprQuery = useProjectOverviewQuery(date, "dpr");
  const projects = workQuery.data ?? dprQuery.data;
  // One project: no project list, the customers are the list.
  const singleProject = projects?.length === 1 ? projects[0] : null;

  const filteredWorkRows = useMemo(() => filterProjects(workQuery.data, search), [workQuery.data, search]);
  const filteredDprRows = useMemo(() => filterProjects(dprQuery.data, search), [dprQuery.data, search]);
  const activeRowCount = mode === "work" ? filteredWorkRows.length : filteredDprRows.length;
  const activeTotalCount = mode === "work" ? (workQuery.data?.length ?? 0) : (dprQuery.data?.length ?? 0);

  const openProject = useCallback(
    (project: ProjectOverviewRow, projectMode: Mode) => {
      guardNavigation(() =>
        router.push({
          pathname: "/planning/project",
          params: { mode: projectMode, projectId: project.projectId, projectName: project.projectName, date, status: statusFilter },
        }),
      );
    },
    [date, statusFilter],
  );

  const hasFilter = Boolean(search.trim());

  const renderPage = (pageMode: Mode) => {
    const query = pageMode === "work" ? workQuery : dprQuery;
    if (singleProject) {
      return (
        <ProjectCustomerList
          projectId={singleProject.projectId}
          projectName={singleProject.projectName}
          mode={pageMode}
          date={date}
          search={search}
          statusFilter={filterForMode(pageMode, statusFilter)}
          onStatusFilterChange={setStatusFilter}
        />
      );
    }
    return (
      <PlanningProjectList
        mode={pageMode}
        isLoading={query.isLoading}
        isError={query.isError}
        rows={pageMode === "work" ? filteredWorkRows : filteredDprRows}
        hasFilter={hasFilter}
        onPressProject={(project) => openProject(project, pageMode)}
        refreshing={query.isRefetching}
        onRefresh={query.refetch}
      />
    );
  };

  return (
    <Screen scroll={false} tabBarAware edges={["bottom"]} contentStyle={styles.screen} revealContent={false}>
      <StickyHeaderGroup>
        <AppHeader
          title="DPR / Planning"
          subtitle={singleProject ? singleProject.projectName : formatCount(activeRowCount, activeTotalCount, "projects")}
          actions={
            dateOpen || searchOpen
              ? undefined
              : [
                  {
                    key: "map",
                    icon: MapIcon,
                    accessibilityLabel: "Customers on map",
                    onPress: () => guardNavigation(() => router.push("/map" as Href)),
                  },
                  {
                    key: "date",
                    icon: Calendar,
                    accessibilityLabel: "Change date",
                    onPress: () => setDateOpen(true),
                  },
                  {
                    key: "search",
                    icon: Search,
                    accessibilityLabel: singleProject ? "Search customers" : "Search projects",
                    active: Boolean(search.trim()),
                    onPress: () => setSearchOpen(true),
                  },
                ]
          }
          bottomContent={
            dateOpen ? (
              <View style={styles.expandedRow}>
                <View style={styles.expandedContent}>
                  <PlanningDateNav date={date} onChange={setDate} />
                </View>
                <Pressable onPress={() => setDateOpen(false)} style={styles.headerAction}>
                  <X size={20} color="#FFFFFF" />
                </Pressable>
              </View>
            ) : searchOpen ? (
              <View style={styles.expandedRow}>
                {/* Collapses without clearing - the query stays applied in
                    the background; clearing is the Input's own rightIcon. */}
                <Pressable onPress={() => setSearchOpen(false)} style={styles.headerAction}>
                  <ChevronLeft size={20} color="#FFFFFF" />
                </Pressable>
                <View style={styles.expandedContent}>
                  <Input
                    autoFocus
                    placeholder={singleProject ? "Search customer or TR/BP..." : "Search project..."}
                    value={search}
                    onChangeText={setSearch}
                    leftIcon={<Search size={18} color={colors.muted} />}
                    rightIcon={search ? <X size={16} color={colors.muted} /> : undefined}
                    onRightIconPress={() => setSearch("")}
                  />
                </View>
              </View>
            ) : undefined
          }
        />

        <SectionTabBar tabs={MODE_TABS} activeKey={mode} onChange={setActiveTab} fullWidth surface />
      </StickyHeaderGroup>

      <PagerView ref={pagerRef} style={styles.pager} initialPage={initialIndex} onPageSelected={onPageSelected}>
        <View key="work" style={styles.page}>
          {isMounted("work") ? renderPage("work") : null}
        </View>

        <View key="dpr" style={styles.page}>
          {isMounted("dpr") ? renderPage("dpr") : null}
        </View>
      </PagerView>
    </Screen>
  );
}

function PlanningProjectList({
  mode,
  isLoading,
  isError,
  rows,
  hasFilter,
  onPressProject,
  refreshing,
  onRefresh,
}: {
  mode: Mode;
  isLoading: boolean;
  isError: boolean;
  rows: ProjectOverviewRow[];
  hasFilter: boolean;
  onPressProject: (project: ProjectOverviewRow) => void;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const { colors } = useTheme();
  if (isLoading) {
    return (
      <View style={styles.skeletonList}>
        {[1, 2, 3, 4].map((key) => (
          <Skeleton key={key} height={56} borderRadius={radius.sm} />
        ))}
      </View>
    );
  }
  if (isError) {
    return (
      <View style={styles.emptyFill}>
        <ErrorState onRetry={onRefresh} />
      </View>
    );
  }
  if (rows.length === 0) {
    return (
      <View style={styles.emptyFill}>
        <EmptyState
          fill
          title={hasFilter ? "No matching projects" : "You're not added to any project yet."}
          description={hasFilter ? "Try a different search." : "Ask your admin to add you to a project."}
          icon={mode === "work" ? <ClipboardList size={22} color={colors.primary} /> : <FileText size={22} color={colors.primary} />}
        />
      </View>
    );
  }
  return (
    <FlashList
      style={styles.flex}
      data={rows}
      keyExtractor={(item) => item.projectId}
      renderItem={({ item }) => <ProjectRow row={item} onPress={() => onPressProject(item)} />}
      ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primaryDark} colors={[colors.primaryDark]} progressBackgroundColor={colors.card} />
      }
      contentContainerStyle={styles.listContent}
    />
  );
}

function ProjectRow({ row, onPress }: { row: ProjectOverviewRow; onPress: () => void }) {
  const { colors } = useTheme();
  const tone = row.status === "done" ? colors.green : row.status === "partial" ? colors.amber : colors.muted;
  const label = row.status === "done" ? "Done" : row.status === "partial" ? "Partial" : "Pending";

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: colors.card, borderColor: colors.border }, pressed && { opacity: 0.78 }]}
    >
      <View style={styles.rowInfo}>
        <Text style={[styles.siteName, { color: colors.text }]} numberOfLines={2}>
          {row.projectName}
        </Text>
        <Text style={[styles.projectName, { color: colors.muted }]} numberOfLines={1}>
          {row.totalCustomers} customers
        </Text>
      </View>
      <View style={styles.rowStatus}>
        <Text style={[styles.countText, { color: colors.text }]}>
          {row.completedCustomers}/{row.totalCustomers}
        </Text>
        <View style={[styles.statusPill, { backgroundColor: `${tone}22` }]}>
          <Text style={[styles.statusText, { color: tone }]}>{label}</Text>
        </View>
      </View>
      <ChevronRight size={18} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    gap: spacing.sm,
    paddingBottom: spacing.xl,
  },
  pager: {
    flex: 1,
  },
  page: {
    flex: 1,
  },
  emptyFill: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  headerAction: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  expandedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  expandedContent: {
    flex: 1,
    minWidth: 0,
  },
  skeletonList: {
    gap: spacing.sm,
  },
  listContent: {
    paddingBottom: spacing.md,
  },
  row: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  rowInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  siteName: {
    ...typography.bodyMedium,
    fontSize: 15,
    lineHeight: 20,
  },
  projectName: {
    ...typography.caption,
    fontSize: 12,
  },
  rowStatus: {
    alignItems: "flex-end",
    gap: 4,
  },
  countText: {
    ...typography.caption,
    fontSize: 12,
    fontFamily: typography.bodyMedium.fontFamily,
  },
  statusPill: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  statusText: {
    ...typography.caption,
    fontSize: 11,
  },
});
