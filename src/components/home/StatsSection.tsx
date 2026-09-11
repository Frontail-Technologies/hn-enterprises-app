import { router } from 'expo-router';
import { ClipboardCheck } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { SectionHeader } from '@/components/shared/SectionHeader';
import { StatGrid, useStatGridColumns } from '@/components/shared/StatGrid';
import { StatSummaryCard } from '@/components/shared/StatSummaryCard';
import { StatsGridSkeleton } from '@/components/shared/StatsGridSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { spacing } from '@/constants/spacing';
import { statIcons } from '@/constants/statIcons';
import { guardNavigation } from '@/lib/navigation';
import { useSupervisorStatsQuery } from '@/queries';

const SUMMARY_CARD_LIMIT = 6;

export function StatsSection() {
  const columns = useStatGridColumns();
  const { data: stats = [], isLoading, isError, refetch } = useSupervisorStatsQuery();
  const summaryCards = stats.slice(0, SUMMARY_CARD_LIMIT).map((stat) => ({
    ...stat,
    icon: statIcons[stat.id] ?? ClipboardCheck,
  }));

  return (
    <View style={styles.quickSection}>
      <SectionHeader
        title="Work Stats"
        actionLabel="View more"
        onPress={() => guardNavigation(() => router.push('/stats'))}
      />
      {isLoading ? (
        <StatsGridSkeleton />
      ) : isError ? (
        <ErrorState compact title="Couldn't load stats" description="Check your connection and try again." onRetry={refetch} />
      ) : (
        <StatGrid
          items={summaryCards}
          columns={columns}
          keyExtractor={(item) => item.label}
          renderItem={(item) => <StatSummaryCard {...item} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  quickSection: {
    gap: spacing.md,
  },
});
