import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ArrowLeft, ClipboardCheck } from "lucide-react-native";
import { useCallback } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppHeader } from "@/components/shared/AppHeader";
import { StatGrid, useStatGridColumns } from "@/components/shared/StatGrid";
import { StatSummaryCard } from "@/components/shared/StatSummaryCard";
import { StatsGridSkeleton } from "@/components/shared/StatsGridSkeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Screen } from "@/components/ui/Screen";
import { spacing } from "@/constants/spacing";
import { statIcons } from "@/constants/statIcons";
import { queryKeys, useSupervisorStatsQuery } from "@/queries";

export default function AllStatsScreen() {
  const { data: stats = [], isLoading, isError, refetch } = useSupervisorStatsQuery();
  const columns = useStatGridColumns();
  const queryClient = useQueryClient();
  const onRefresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.stats.summary });
  }, [queryClient]);

  return (
    <Screen scroll edges={["bottom"]} contentStyle={styles.screen} onRefresh={onRefresh}>
      <AppHeader
        title="All Stats"
        subtitle="Supervisor work progress summary"
        left={<BackButton />}
      />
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
          renderItem={(stat) => <StatSummaryCard {...stat} icon={statIcons[stat.id] ?? ClipboardCheck} />}
        />
      )}
    </Screen>
  );
}

function BackButton() {
  return (
    <Pressable onPress={() => router.back()} style={styles.headerButton}>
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
