import { FlashList } from "@shopify/flash-list";
import { router } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";

import { FilterChip } from "@/components/shared/FilterChip";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { guardNavigation } from "@/lib/navigation";
import { usePlanningCustomersInfiniteQuery } from "@/queries";
import type { PlanningCustomerRow } from "@/services/planning.service";
import { STATUS_FILTERS, STATUS_LABEL, type PlanningMode, type StatusFilter } from "@/utils/planningStatus";
import { PlanningEmptyIllustration, STATUS_COLOR, StatusIcon } from "./PlanningIcons";

const ROW_HEIGHT = 58;
/** Space under the last row so it clears the tab bar and the screen edge. */
const LIST_BOTTOM_SPACE = spacing.xl * 3;

function useDebounced<T>(value: T, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/**
 * Customers for a day with their plan / DPR status, loaded a page at a time
 * as you scroll. Status chips (with counts) and search are applied on the
 * server, for one project or all of the user's projects.
 */
export function ProjectCustomerList({
  projectId,
  mode,
  date,
  search,
  statusFilter,
  onStatusFilterChange,
  showProject = false,
}: {
  /** Empty = all the user's projects. */
  projectId: string;
  mode: PlanningMode;
  date: string;
  search: string;
  statusFilter: StatusFilter;
  onStatusFilterChange: (filter: StatusFilter) => void;
  /** Show the project name on each row (when listing several projects). */
  showProject?: boolean;
}) {
  const { colors } = useTheme();
  const debouncedSearch = useDebounced(search);
  const query = usePlanningCustomersInfiniteQuery({ date, mode, projectId, status: statusFilter, search: debouncedSearch });
  const rows = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data]);
  const counts = query.data?.pages[0]?.counts ?? {};

  const openCustomer = (customer: PlanningCustomerRow) => {
    guardNavigation(() =>
      router.push({
        pathname: mode === "work" ? "/planning/plan" : "/planning/dpr",
        params: {
          customerId: customer.id,
          customerName: customer.customerName,
          trBpNumber: customer.trBpNumber,
          projectId: customer.projectId,
          projectName: customer.projectName,
          siteId: customer.siteId ?? "",
          date,
        },
      }),
    );
  };

  const filtered = Boolean(debouncedSearch.trim()) || statusFilter !== "all";

  return (
    <View style={styles.flex}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipsBar}>
        {STATUS_FILTERS[mode].map((item) => (
          <FilterChip
            key={item.key}
            label={counts[item.key] != null ? `${item.label} (${counts[item.key]})` : item.label}
            active={statusFilter === item.key}
            onPress={() => onStatusFilterChange(item.key)}
          />
        ))}
      </ScrollView>

      {query.isLoading ? (
        <View style={styles.skeletonList}>
          {[1, 2, 3, 4, 5, 6].map((key) => (
            <Skeleton key={key} height={ROW_HEIGHT} borderRadius={radius.sm} />
          ))}
        </View>
      ) : query.isError && rows.length === 0 ? (
        <View style={styles.flex}>
          <ErrorState onRetry={() => void query.refetch()} />
        </View>
      ) : rows.length === 0 ? (
        <View style={styles.flex}>
          <EmptyState
            fill
            icon={<PlanningEmptyIllustration size={44} />}
            title={filtered ? "No matching customers" : "No customers here yet."}
            description={filtered ? "Try a different search or status." : undefined}
          />
        </View>
      ) : (
        <FlashList
          style={styles.flex}
          data={rows}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <CustomerRow row={item} showProject={showProject} onPress={() => openCustomer(item)} />}
          ItemSeparatorComponent={() => <View style={{ height: spacing.xs }} />}
          onEndReachedThreshold={0.5}
          onEndReached={() => {
            if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
          }}
          ListFooterComponent={
            query.isFetchingNextPage ? (
              <View style={styles.footer}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : query.hasNextPage ? null : (
              <Text style={[styles.endText, { color: colors.muted }]}>
                {rows.length} customer{rows.length === 1 ? "" : "s"}
              </Text>
            )
          }
          refreshControl={
            <RefreshControl
              refreshing={query.isRefetching && !query.isFetchingNextPage}
              onRefresh={() => void query.refetch()}
              tintColor={colors.primaryDark}
              colors={[colors.primaryDark]}
              progressBackgroundColor={colors.card}
            />
          }
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
}

function CustomerRow({ row, showProject, onPress }: { row: PlanningCustomerRow; showProject: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const tone = STATUS_COLOR[row.status];
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: colors.card, borderColor: colors.border }, pressed && { opacity: 0.78 }]}
    >
      <StatusIcon status={row.status} size={30} />
      <View style={styles.rowInfo}>
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
          {row.customerName || "Unnamed customer"}
        </Text>
        <Text style={[styles.meta, { color: colors.muted }]} numberOfLines={1}>
          {row.trBpNumber || "-"}
          {showProject && row.projectName ? ` · ${row.projectName}` : ""}
        </Text>
      </View>
      <View style={[styles.statusPill, { backgroundColor: `${tone}1f` }]}>
        <Text style={[styles.statusText, { color: tone }]}>{STATUS_LABEL[row.status]}</Text>
      </View>
      <ChevronRight size={16} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  chipsBar: { flexGrow: 0 },
  chips: { gap: spacing.xs, paddingBottom: spacing.sm },
  skeletonList: { gap: spacing.xs },
  listContent: { paddingBottom: LIST_BOTTOM_SPACE },
  footer: { paddingVertical: spacing.lg, alignItems: "center" },
  endText: { ...typography.caption, textAlign: "center", paddingVertical: spacing.md },
  row: {
    minHeight: ROW_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
  },
  rowInfo: { flex: 1, minWidth: 0, gap: 1 },
  name: { ...typography.caption, fontSize: 14, fontFamily: typography.bodyMedium.fontFamily },
  meta: { ...typography.caption, fontSize: 11 },
  statusPill: { borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 3 },
  statusText: { ...typography.caption, fontSize: 11 },
});
