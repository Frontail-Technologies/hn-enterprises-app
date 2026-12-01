import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppHeader } from "@/components/shared/AppHeader";
import { StatGrid, useStatGridColumns } from "@/components/shared/StatGrid";
import { StatSummaryCard } from "@/components/shared/StatSummaryCard";
import { SimpleSelect } from "@/components/shared/SimpleSelect";
import { StatsGridSkeleton } from "@/components/shared/StatsGridSkeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Screen } from "@/components/ui/Screen";
import { spacing } from "@/constants/spacing";
import { queryKeys, useProjectsQuery, useSupervisorStatsQuery } from "@/queries";

export default function AllStatsScreen() {
  const [projectId, setProjectId] = useState("");
  const [projectOpen, setProjectOpen] = useState(false);
  const { data: projects = [] } = useProjectsQuery();
  const { data: stats = [], isLoading, isError, refetch } = useSupervisorStatsQuery(projectId || undefined);
  const columns = useStatGridColumns();
  const queryClient = useQueryClient();
  const onRefresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.stats.summary });
  }, [queryClient]);

  return (
    <Screen scroll edges={["bottom"]} contentStyle={styles.screen} onRefresh={onRefresh}>
      <AppHeader
        title="All Stats"
        subtitle="Work progress for your projects"
        left={<BackButton />}
      />
      {projects.length > 1 ? (
        <SimpleSelect
          label="Project"
          value={projectId}
          options={[{ label: "All projects", value: "" }, ...projects.map((project) => ({ label: project.name, value: project.id }))]}
          open={projectOpen}
          onOpenChange={setProjectOpen}
          onChange={setProjectId}
          searchable={projects.length > 6}
        />
      ) : null}
      {isLoading ? (
        <StatsGridSkeleton />
      ) : isError ? (
        <View style={styles.emptyFill}>
          <ErrorState fill title="Couldn't load stats" description="Check your connection and try again." onRetry={refetch} />
        </View>
      ) : !stats.length ? (
        <View style={styles.emptyFill}>
          <EmptyState fill title="No stats available" />
        </View>
      ) : (
        <StatGrid
          items={stats}
          columns={columns}
          keyExtractor={(stat) => stat.id}
          renderItem={(stat) => <StatSummaryCard {...stat} projectId={projectId || undefined} />}
        />
      )}
    </Screen>
  );
}

function BackButton() {
  return (
    <Pressable onPress={() => router.back()} hitSlop={8} style={styles.headerButton}>
      <ArrowLeft size={22} color="#FFFFFF" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: spacing.lg,
    paddingBottom: spacing.xl,
  },
  emptyFill: {
    flex: 1,
  },
  headerButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
});
