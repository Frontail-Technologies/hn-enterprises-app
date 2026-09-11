import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { radius, spacing } from '@/constants/spacing';
import { StatGrid, useStatGridColumns } from '@/components/shared/StatGrid';

const PLACEHOLDER_COUNT = 6;
const PLACEHOLDERS = Array.from({ length: PLACEHOLDER_COUNT }, (_, index) => index);

export function StatsGridSkeleton() {
  const columns = useStatGridColumns();

  return (
    <StatGrid
      items={PLACEHOLDERS}
      columns={columns}
      keyExtractor={(index) => String(index)}
      renderItem={() => (
        <Card style={styles.card}>
          <Skeleton width="80%" height={13} />
          <View style={styles.bottom}>
            <Skeleton width={40} height={22} />
            <Skeleton width={30} height={30} borderRadius={radius.sm} />
          </View>
        </Card>
      )}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 106,
    justifyContent: 'space-between',
    padding: spacing.sm,
    borderRadius: radius.sm,
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
});
