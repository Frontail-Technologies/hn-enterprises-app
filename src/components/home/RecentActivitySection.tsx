import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ActivityListItem } from '@/components/shared/ActivityListItem';
import { RecentActivitySkeleton } from '@/components/shared/RecentActivitySkeleton';
import { SectionHeader } from '@/components/shared/SectionHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { spacing } from '@/constants/spacing';
import { guardNavigation } from '@/lib/navigation';
import { useRecentActivityQuery } from '@/queries';

const RECENT_ACTIVITY_LIMIT = 4;

export function RecentActivitySection() {
  const { data: recentActivity = [], isLoading } = useRecentActivityQuery(RECENT_ACTIVITY_LIMIT);

  return (
    <View style={styles.quickSection}>
      <SectionHeader title="Recent Activity" onPress={() => guardNavigation(() => router.push('/activity'))} />
      {isLoading ? (
        <RecentActivitySkeleton />
      ) : recentActivity.length ? (
        <View style={styles.list}>
          {recentActivity.map((item) => (
            <ActivityListItem key={item.id} item={item} />
          ))}
        </View>
      ) : (
        <EmptyState compact title="No activity yet" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  quickSection: {
    gap: spacing.md,
  },
  list: {
    gap: spacing.sm,
  },
});
