import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, Search, X } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { ProjectCustomerList } from "@/components/planning/ProjectCustomerList";
import { AppHeader } from "@/components/shared/AppHeader";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { spacing } from "@/constants/spacing";
import { useTheme } from "@/context/ThemeContext";
import { formatDate } from "@/utils/format";
import { filterForMode, type PlanningMode, type StatusFilter } from "@/utils/planningStatus";

/** One project's customers for a day (opened from the Planning tab's project list). */
export default function ProjectPlanningScreen() {
  const params = useLocalSearchParams<{
    mode: PlanningMode;
    projectId: string;
    projectName?: string;
    date: string;
    status?: StatusFilter;
  }>();
  const mode: PlanningMode = params.mode === "dpr" ? "dpr" : "work";
  const { colors } = useTheme();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() => filterForMode(mode, params.status ?? "all"));

  return (
    <Screen scroll={false} edges={["bottom"]} contentStyle={styles.screen} revealContent={false}>
      <AppHeader
        title={params.projectName || "Project"}
        subtitle={`${mode === "work" ? "Work Planning" : "DPR"} · ${formatDate(params.date)}`}
        left={
          <Pressable onPress={() => router.back()} style={styles.headerButton} accessibilityLabel="Go back">
            <ArrowLeft size={22} color="#FFFFFF" />
          </Pressable>
        }
      />

      <View style={styles.searchBlock}>
        <Input
          placeholder="Search customer or TR/BP..."
          value={search}
          onChangeText={setSearch}
          leftIcon={<Search size={18} color={colors.muted} />}
          rightIcon={search ? <X size={16} color={colors.muted} /> : undefined}
          onRightIconPress={() => setSearch("")}
        />
      </View>

      <ProjectCustomerList
        projectId={params.projectId}
        projectName={params.projectName ?? ""}
        mode={mode}
        date={params.date}
        search={search}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    gap: spacing.sm,
    paddingBottom: spacing.xl,
  },
  headerButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  searchBlock: {
    paddingBottom: spacing.xs,
  },
});
