import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/AppText';

import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { SectionHeader } from '@/components/shared/SectionHeader';
import { StatGrid, useStatGridColumns } from '@/components/shared/StatGrid';
import { complaintStatusLabels } from '@/constants/complaints';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useTheme } from '@/context/ThemeContext';
import { guardNavigation } from '@/lib/navigation';
import { useComplaintStatusCountsQuery } from '@/queries';
import type { ComplaintStatus } from '@/services/complaints.service';
import { formatCompactCount } from '@/utils/format';

const STATUS_ORDER: ComplaintStatus[] = ['open', 'in_progress', 'resolved', 'closed'];

// Semantic count color only (R3) - Open reads as urgent (red), In Progress
// as informational (blue), Resolved as done (green); Closed stays neutral.
function statusColor(status: ComplaintStatus, colors: ReturnType<typeof useTheme>['colors']) {
  if (status === 'open') return colors.red;
  if (status === 'in_progress') return colors.blue;
  if (status === 'resolved') return colors.green;
  return colors.muted;
}

// Always exactly 4 statuses - only ever 2 (narrow phones) or 4 (everything
// else) columns, since 4 doesn't divide evenly into 3.
const COMPLAINT_GRID_COLUMN_OPTIONS = { narrow: 2, phone: 4, tablet: 4, largeTablet: 4 };

export function OpenComplaintsSection() {
  const { colors } = useTheme();
  const { data, isLoading, isError, refetch } = useComplaintStatusCountsQuery();
  const columns = useStatGridColumns(COMPLAINT_GRID_COLUMN_OPTIONS);

  return (
    <View style={styles.quickSection}>
      <SectionHeader title="Complaints" onPress={() => guardNavigation(() => router.push('/complaints'))} />
      {isLoading ? (
        <StatGrid
          items={STATUS_ORDER}
          columns={columns}
          keyExtractor={(status) => status}
          renderItem={() => (
            <Card style={styles.card}>
              <Skeleton width={28} height={22} />
              <Skeleton width="80%" height={12} />
            </Card>
          )}
        />
      ) : isError ? (
        <ErrorState compact title="Couldn't load complaint counts" onRetry={refetch} />
      ) : (
        <StatGrid
          items={STATUS_ORDER}
          columns={columns}
          keyExtractor={(status) => status}
          renderItem={(status) => (
            <AnimatedPressable
              scaleTo={0.99}
              style={styles.pressable}
              onPress={() =>
                guardNavigation(() => router.push({ pathname: '/complaints', params: { status } }))
              }
            >
              <Card style={styles.card}>
                <Text
                  style={[styles.count, { color: statusColor(status, colors) }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.6}
                >
                  {formatCompactCount(data?.[status] ?? 0)}
                </Text>
                <Text style={[typography.label, styles.label, { color: colors.muted }]} numberOfLines={2}>
                  {complaintStatusLabels[status]}
                </Text>
              </Card>
            </AnimatedPressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  quickSection: {
    gap: spacing.md,
  },
  pressable: {
    flex: 1,
    minWidth: 0,
  },
  // Count at the top, label pinned to the bottom, so labels line up across
  // cards whether they take one line or two.
  card: {
    flex: 1,
    minHeight: 78,
    justifyContent: 'space-between',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.sm,
  },
  count: {
    ...typography.h2,
    flexShrink: 1,
    fontSize: 20,
    lineHeight: 24,
    fontVariant: ['tabular-nums'],
  },
  label: {
    fontSize: 11,
    lineHeight: 14,
  },
});
