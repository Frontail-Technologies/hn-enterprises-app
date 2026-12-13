import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { ArrowLeft, SlidersHorizontal, X } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/AppText';

import { AppHeader } from '@/components/shared/AppHeader';
import { ComplaintBoxSkeleton } from '@/components/shared/ComplaintBoxSkeleton';
import { NotificationListItem } from '@/components/shared/NotificationListItem';
import { SimpleSelect } from '@/components/shared/SimpleSelect';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { notificationDateFilters, notificationTypeFilters } from '@/constants/notifications';
import { spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useNotifications } from '@/context/NotificationsContext';
import { useTheme } from '@/context/ThemeContext';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { useNotificationsList } from '@/hooks/useNotificationsList';
import { resolveNotificationRoute } from '@/lib/pushNotifications';
import type { Notification } from '@/types/notifications';
import { formatDate, formatTime } from '@/utils/format';

export default function NotificationsScreen() {
  const { colors } = useTheme();
  const authGuard = useAuthGuard();
  const [filterOpen, setFilterOpen] = useState(false);
  const { notifications: allNotifications, markAllAsRead, isLoading, isError, isRefetching, refetch } = useNotifications();
  const {
    notifications,
    selectedNotification,
    setSelectedNotification,
    dateFilter,
    setDateFilter,
    typeFilter,
    setTypeFilter,
    dateSelectOpen,
    setDateSelectOpen,
    typeSelectOpen,
    setTypeSelectOpen,
  } = useNotificationsList(allNotifications);

  const hasFilter = dateFilter !== 'All' || typeFilter !== 'All';

  /**
   * Uses the same route resolver as push-notification taps (R4/R8). When a
   * notification carries an actionable destination (customer/complaint/
   * expense/work), navigate straight there instead of just showing the
   * text-detail sheet. Notifications with no specific destination (general
   * announcements, whose route just points back at this same screen) keep
   * the existing detail-sheet behavior since there's nowhere useful to go.
   */
  const handleNotificationPress = (item: Notification) => {
    const href = resolveNotificationRoute(item);
    const pathname = typeof href === 'string' ? href : href.pathname;
    if (pathname && pathname !== '/notifications') {
      router.push(href);
      return;
    }
    setSelectedNotification(item);
  };

  if (authGuard.blocked) return authGuard.element;

  return (
    <Screen scroll={false} edges={['bottom']} contentStyle={styles.screen} revealContent={false}>
      <AppHeader
        title="Notifications"
        left={<BackButton />}
        actions={
          filterOpen
            ? undefined
            : [
                {
                  key: 'filter',
                  icon: SlidersHorizontal,
                  accessibilityLabel: 'Filter notifications',
                  active: hasFilter,
                  onPress: () => setFilterOpen(true),
                },
              ]
        }
        right={
          filterOpen ? undefined : (
            <Pressable onPress={markAllAsRead} hitSlop={10} style={styles.markAllButton}>
              <Text style={[typography.label, styles.markAllText]}>Mark all read</Text>
            </Pressable>
          )
        }
        bottomContent={
          filterOpen ? (
            <View style={styles.filtersRow}>
              <SimpleSelect
                label="Date"
                value={dateFilter}
                options={notificationDateFilters}
                open={dateSelectOpen}
                onOpenChange={setDateSelectOpen}
                onChange={setDateFilter}
              />
              <SimpleSelect
                label="Type"
                value={typeFilter}
                options={notificationTypeFilters}
                open={typeSelectOpen}
                onOpenChange={setTypeSelectOpen}
                onChange={setTypeFilter}
              />
              <Pressable onPress={() => setFilterOpen(false)} style={styles.headerAction} hitSlop={8}>
                <X size={20} color="#FFFFFF" />
              </Pressable>
            </View>
          ) : undefined
        }
      />

      <FlashList
        // Renders well ahead of the scroll, so a fast fling shows rows, not blank space.
        drawDistance={1200}
        style={styles.flex}
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <NotificationListItem item={item} onPress={handleNotificationPress} />}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching && !isLoading}
            onRefresh={() => void refetch()}
            tintColor={colors.primaryDark}
            colors={[colors.primaryDark]}
            progressBackgroundColor={colors.card}
          />
        }
        ListEmptyComponent={
          isLoading ? (
            <ComplaintBoxSkeleton />
          ) : isError ? (
            <ErrorState fill title="Couldn't load notifications" description="Check your connection and try again." onRetry={() => void refetch()} />
          ) : (
            <EmptyState
              fill
              illustration="notifications"
              title={hasFilter ? 'No matching notifications' : 'No notifications'}
              description={hasFilter ? 'Try changing or clearing your filters.' : "You're all caught up."}
            />
          )
        }
        contentContainerStyle={styles.listContent}
      />

      <Sheet
        visible={Boolean(selectedNotification)}
        onClose={() => setSelectedNotification(null)}
        title="Notification"
      >
        {selectedNotification ? (
          <View style={styles.sheetContent}>
            <View style={styles.sheetHeader}>
              <View style={[styles.categoryPill, { backgroundColor: colors.softOrange }]}>
                <Text style={[styles.categoryText, { color: colors.primary }]}>
                  {selectedNotification.category}
                </Text>
              </View>
              <Text style={[typography.caption, { color: colors.muted }]}>
                {formatDate(selectedNotification.createdAt)} : {formatTime(selectedNotification.createdAt)}
              </Text>
            </View>

            {selectedNotification.imageUrl ? (
              <Image
                source={{ uri: selectedNotification.imageUrl }}
                style={[styles.detailImage, { backgroundColor: colors.border }]}
                resizeMode="cover"
              />
            ) : null}

            <View style={[styles.detailBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.detailTitle, { color: colors.text }]}>{selectedNotification.title}</Text>
              <Text style={[styles.detailMessage, { color: colors.muted }]}>
                {selectedNotification.message}
              </Text>
            </View>
          </View>
        ) : null}
      </Sheet>
    </Screen>
  );
}

function BackButton() {
  return (
    <Pressable onPress={() => router.back()} style={styles.headerAction} hitSlop={8}>
      <ArrowLeft size={22} color="#FFFFFF" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: spacing.lg,
  },
  flex: {
    flex: 1,
  },
  headerAction: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markAllButton: {
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
  },
  markAllText: {
    color: '#FFFFFF',
  },
  filtersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: spacing.xl,
  },
  sheetContent: {
    gap: spacing.md,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  categoryPill: {
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
  },
  categoryText: {
    ...typography.label,
    fontSize: 11,
  },
  detailImage: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 8,
  },
  detailBox: {
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: 8,
    padding: spacing.md,
  },
  detailTitle: {
    ...typography.bodyMedium,
    fontSize: 16,
    lineHeight: 21,
  },
  detailMessage: {
    ...typography.body,
    lineHeight: 22,
  },
});
