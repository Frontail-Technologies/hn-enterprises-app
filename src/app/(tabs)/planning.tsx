import { router, type Href } from "expo-router";
import { Calendar, ChevronLeft, ClipboardList, FileText, Map as MapIcon, Search, X } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import PagerView from "react-native-pager-view";

import { ProjectCustomerList } from "@/components/planning/ProjectCustomerList";
import { AppHeader } from "@/components/shared/AppHeader";
import { NoProjectsState, useHasNoProjects } from "@/components/shared/NoProjectsState";
import { PlanningDateNav } from "@/components/shared/PlanningDateNav";
import { SectionTabBar } from "@/components/shared/SectionTabBar";
import { SimpleSelect } from "@/components/shared/SimpleSelect";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { StickyHeaderGroup } from "@/components/ui/StickyHeaderGroup";
import { spacing } from "@/constants/spacing";
import { useTheme } from "@/context/ThemeContext";
import { useSwipeableTabs } from "@/hooks/useSwipeableTabs";
import { guardNavigation } from "@/lib/navigation";
import { useProjectsQuery } from "@/queries";
import { toDateKey } from "@/utils/date";
import { formatDate } from "@/utils/format";
import { filterForMode, type StatusFilter } from "@/utils/planningStatus";

type Mode = "work" | "dpr";

const MODE_TABS = [
  { key: "work", label: "Work Planning", icon: ClipboardList },
  { key: "dpr", label: "DPR", icon: FileText },
];

const MODE_KEYS = MODE_TABS.map((tab) => tab.key);
const ALL_PROJECTS = "all";

/**
 * DPR / Planning: customers for a day with their plan / DPR status, loaded as
 * you scroll. Filter by project (when on more than one), status and search.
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
  const [projectId, setProjectId] = useState("");
  const [projectOpen, setProjectOpen] = useState(false);
  const hasNoProjects = useHasNoProjects();

  const projectsQuery = useProjectsQuery();
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);
  const manyProjects = projects.length > 1;
  const projectName = projects.find((project) => project.id === projectId)?.name;
  const projectOptions = useMemo(
    () => [{ label: "All projects", value: ALL_PROJECTS }, ...projects.map((project) => ({ label: project.name, value: project.id }))],
    [projects],
  );

  const renderPage = (pageMode: Mode) =>
    hasNoProjects ? (
      <NoProjectsState fill />
    ) : (
      <ProjectCustomerList
        projectId={projectId}
        mode={pageMode}
        date={date}
        search={search}
        statusFilter={filterForMode(pageMode, statusFilter)}
        onStatusFilterChange={setStatusFilter}
        showProject={manyProjects && !projectId}
      />
    );

  return (
    <Screen scroll={false} tabBarAware edges={["bottom"]} contentStyle={styles.screen} revealContent={false}>
      <StickyHeaderGroup>
        <AppHeader
          title="DPR / Planning"
          subtitle={`${projectName ?? (manyProjects ? "All projects" : (projects[0]?.name ?? ""))} · ${formatDate(date)}`}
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
                    accessibilityLabel: "Search customers",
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
                    placeholder="Search customer or TR/BP..."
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

        {manyProjects ? (
          <View style={styles.projectRow}>
            <SimpleSelect
              label="Project"
              value={projectId || ALL_PROJECTS}
              options={projectOptions}
              open={projectOpen}
              onOpenChange={setProjectOpen}
              onChange={(value) => setProjectId(value === ALL_PROJECTS ? "" : value)}
              searchable
              compact
            />
          </View>
        ) : null}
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

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    gap: spacing.sm,
  },
  pager: {
    flex: 1,
  },
  page: {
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
  projectRow: {
    flexDirection: "row",
    paddingTop: spacing.xs,
  },
});
