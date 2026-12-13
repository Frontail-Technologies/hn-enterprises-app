import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { ArrowLeft, SlidersHorizontal, X } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/AppText';

import { ActivityListItem } from '@/components/shared/ActivityListItem';
import { AppHeader } from '@/components/shared/AppHeader';
import { RecentActivitySkeleton } from '@/components/shared/RecentActivitySkeleton';
import { SimpleSelect } from '@/components/shared/SimpleSelect';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Screen } from '@/components/ui/Screen';
import { activityDateFilters, activityTypeFilters } from '@/constants/activity';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useTheme } from '@/context/ThemeContext';
import { useActivityListFilters } from '@/hooks/useActivityListFilters';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { useActivityInfiniteQuery } from '@/queries';
import type { ActivityEntry } from '@/types/activity';

export default function ActivityScreen() {
  const { colors } = useTheme();
  const authGuard = useAuthGuard();
  const [filterOpen, setFilterOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const {
    dateFilter,
    setDateFilter,
    typeFilter,
    setTypeFilter,
    dateSelectOpen,
    setDateSelectOpen,
    typeSelectOpen,
    setTypeSelectOpen,
    serverParams,
    hasFilter,
  } = useActivityListFilters();

  const {
    data,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useActivityInfiniteQuery(serverParams);

  const activity = useMemo<ActivityEntry[]>(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data],
  );

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  if (authGuard.blocked) return authGuard.element;

  return (
    <Screen scroll={false} edges={['bottom']} contentStyle={styles.screen} revealContent={false}>
      <AppHeader
        title="Recent Activity"
        left={<BackButton />}
        actions={
          filterOpen
            ? undefined
            : [
                {
                  key: 'filter',
                  icon: SlidersHorizontal,
                  accessibilityLabel: 'Filter activity',
                  active: hasFilter,
                  onPress: () => setFilterOpen(true),
                },
              ]
        }
        bottomContent={
          filterOpen ? (
            <View style={styles.filtersRow}>
              <SimpleSelect
                label="Date"
                value={dateFilter}
                options={activityDateFilters}
                open={dateSelectOpen}
                onOpenChange={setDateSelectOpen}
                onChange={setDateFilter}
              />
              <SimpleSelect
                label="Type"
                value={typeFilter}
                options={activityTypeFilters}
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
        data={activity}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ActivityListItem item={item} />}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        onEndReachedThreshold={0.4}
        onEndReached={loadMore}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primaryDark}
            colors={[colors.primaryDark]}
            progressBackgroundColor={colors.card}
          />
        }
        ListHeaderComponent={isLoading ? <RecentActivitySkeleton /> : null}
        ListEmptyComponent={
          isLoading ? null : isError ? (
            <ErrorState fill title="Couldn't load activity" description="Check your connection and try again." onRetry={() => void refetch()} />
          ) : (
            <EmptyState fill title={hasFilter ? 'No matching activity' : 'No recent activity'} />
          )
        }
        ListFooterComponent={
          !isLoading && activity.length > 0 ? (
            isFetchingNextPage ? (
              <View style={styles.loadMoreRow}>
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            ) : isError && hasNextPage ? (
              <Pressable
                onPress={loadMore}
                style={({ pressed }) => [
                  styles.loadMoreRow,
                  { borderWidth: 1, borderColor: colors.border },
                  pressed && { opacity: 0.72 },
                ]}
              >
                <Text style={[typography.label, { color: colors.primary }]}>Retry</Text>
              </Pressable>
            ) : null
          ) : null
        }
        contentContainerStyle={styles.listContent}
      />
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
    paddingBottom: spacing.xl,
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
  filtersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: spacing.xl,
  },
  loadMoreRow: {
    minHeight: 44,
    marginTop: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
});
