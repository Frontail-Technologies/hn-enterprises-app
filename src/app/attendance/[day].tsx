import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Clock3, ClipboardList, MapPin } from 'lucide-react-native';
import { useCallback } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/AppText';

import { AppHeader } from '@/components/shared/AppHeader';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { Screen } from '@/components/ui/Screen';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useTheme } from '@/context/ThemeContext';
import { useAttendanceDayQuery } from '@/queries';
import { toDateKey } from '@/utils/date';
import { formatDate } from '@/utils/format';

const STATUS_LABEL: Record<string, string> = {
  present: 'Present',
  absent: 'Absent',
  late: 'Late',
  half_day: 'Half Day',
  leave: 'Leave',
};

export default function AttendanceDayDetailScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ day?: string; date?: string; status?: string }>();
  const { data: record = null, isLoading: loading, isError, refetch } = useAttendanceDayQuery(params.date);
  const isToday = params.date === toDateKey(new Date());
  const onRefresh = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const status = record ? (STATUS_LABEL[record.status] ?? 'Not Marked') : 'Not Marked';
  const isAbsent = status === 'Absent' || status === 'Not Marked';
  const checkInTime = record?.checkInAt
    ? new Date(record.checkInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;
  const checkOutTime = record?.checkOutAt
    ? new Date(record.checkOutAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;
  const location = record?.checkOutLocation ?? record?.checkInLocation ?? undefined;
  const locationLabel = location
    ? (location.address ?? `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}`)
    : 'Not captured';

  return (
    <Screen scroll edges={['bottom']} contentStyle={styles.screen} onRefresh={onRefresh}>
      <AppHeader
        title={isToday ? "Today's Attendance" : 'Attendance Detail'}
        left={
          <Pressable onPress={() => router.back()} hitSlop={8} style={styles.backButton}>
            <ArrowLeft size={22} color="#FFFFFF" />
          </Pressable>
        }
      />

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : isError ? (
        <ErrorState title="Couldn't load attendance" description="Check your connection and try again." onRetry={() => void refetch()} />
      ) : (
        <View style={styles.content}>
          <Card elevated style={styles.detailCard}>
            <Text style={[styles.dateTitle, { color: colors.text }]}>{formatDate(params.date) || (params.day ? `Day ${params.day}` : '-')}</Text>

            <View style={[styles.statusPill, { backgroundColor: getStatusSoftColor(status, colors) }]}>
              <Text style={[styles.statusText, { color: getStatusColor(status, colors) }]}>{status}</Text>
            </View>

            <DetailRow
              icon={<Clock3 size={18} color={colors.accent} />}
              label="Check-in Time"
              value={isAbsent ? '-' : (checkInTime ?? 'Pending')}
            />
            <DetailRow
              icon={<Clock3 size={18} color={colors.accent} />}
              label="Check-out Time"
              value={isAbsent ? '-' : (checkOutTime ?? 'Pending')}
            />
            <DetailRow
              icon={<MapPin size={18} color={colors.accent} />}
              label="Current Location"
              value={isAbsent ? '-' : locationLabel}
            />
          </Card>

          <Card style={styles.detailCard}>
            <View style={styles.planHeader}>
              <ClipboardList size={19} color={colors.primary} />
              <Text style={[styles.planTitle, { color: colors.text }]}>Attendance Remarks</Text>
            </View>
            <Text style={[typography.body, { color: colors.text }]}>
              {record?.remarks || (isAbsent ? 'Attendance was not marked for this date.' : 'No remarks added.')}
            </Text>
          </Card>
        </View>
      )}
    </Screen>
  );
}

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  const { colors } = useTheme();

  return (
    <View style={[styles.detailRow, { borderTopColor: colors.border }]}>
      {icon}
      <Text style={[styles.detailLabel, { color: colors.muted }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

function getStatusColor(status: string, colors: ReturnType<typeof useTheme>['colors']) {
  if (status === 'Absent') return colors.red;
  if (status === 'Late') return colors.primary;
  if (status === 'Half Day') return colors.amber;
  if (status === 'Leave') return colors.blue;
  return colors.green;
}

function getStatusSoftColor(status: string, colors: ReturnType<typeof useTheme>['colors']) {
  if (status === 'Absent') return colors.softRed;
  if (status === 'Late') return colors.softOrange;
  if (status === 'Half Day') return colors.softOrange;
  if (status === 'Leave') return colors.softBlue;
  return '#DCFCE7';
}

const styles = StyleSheet.create({
  screen: {
    paddingBottom: 104,
  },
  backButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loading: {
    minHeight: 240,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    marginTop: spacing.lg,
    gap: spacing.lg,
  },
  detailCard: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.xl,
  },
  dateTitle: {
    ...typography.bodyMedium,
    fontSize: 16,
    lineHeight: 22,
  },
  statusPill: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  statusText: {
    ...typography.bodyMedium,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderTopWidth: 1,
    paddingTop: spacing.md,
  },
  detailLabel: {
    flex: 1,
    ...typography.caption,
  },
  detailValue: {
    flex: 1,
    textAlign: 'right',
    ...typography.bodyMedium,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  planTitle: {
    ...typography.bodyMedium,
  },
});
