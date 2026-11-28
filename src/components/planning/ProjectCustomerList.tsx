import { FlashList } from "@shopify/flash-list";
import { router } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";

import { FilterChip } from "@/components/shared/FilterChip";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { guardNavigation } from "@/lib/navigation";
import { useDprRecordsQuery, useProjectCustomersQuery, useSitePlansQuery } from "@/queries";
import type { ProjectCustomerRow } from "@/services/planning.service";
import {
  customerDayStatus,
  STATUS_FILTERS,
  STATUS_LABEL,
  type CustomerDayStatus,
  type PlanningMode,
  type StatusFilter,
} from "@/utils/planningStatus";

const ROW_HEIGHT = 46;

type Row = ProjectCustomerRow & { status: CustomerDayStatus };

/**
 * One project's customers for a day, with their plan / DPR status and status
 * chips. Used by the Planning tab (user on one project) and the project screen.
 */
export function ProjectCustomerList({
  projectId,
  projectName,
  mode,
  date,
  search,
  statusFilter,
  onStatusFilterChange,
}: {
  projectId: string;
  projectName: string;
  mode: PlanningMode;
  date: string;
  search: string;
  statusFilter: StatusFilter;
  onStatusFilterChange: (filter: StatusFilter) => void;
}) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const customersQuery = useProjectCustomersQuery(projectId);
  // Only the user's own plans / DPRs count for their list (same as the plan screen).
  const recordParams = { projectId, date, supervisorId: user?.id };
  const plansQuery = useSitePlansQuery(recordParams, { enabled: mode === "work" && Boolean(projectId && date && user?.id) });
  const dprsQuery = useDprRecordsQuery(recordParams, { enabled: mode === "dpr" && Boolean(projectId && date && user?.id) });
  const recordsQuery = mode === "work" ? plansQuery : dprsQuery;

  const rows = useMemo<Row[]>(() => {
    const planBy = new Map((plansQuery.data ?? []).map((plan) => [plan.customerId, plan]));
    const dprBy = new Map((dprsQuery.data ?? []).map((dpr) => [dpr.customerId, dpr]));
    const query = search.trim().toLowerCase();
    return (customersQuery.data ?? [])
      .filter(
        (customer) =>
          !query ||
          customer.customerName.toLowerCase().includes(query) ||
          customer.trBpNumber.toLowerCase().includes(query),
      )
      .map((customer) => ({ ...customer, status: customerDayStatus(mode, planBy.get(customer.id), dprBy.get(customer.id)) }));
  }, [customersQuery.data, plansQuery.data, dprsQuery.data, search, mode]);

  const counts = useMemo(() => {
    const result: Partial<Record<StatusFilter, number>> = { all: rows.length };
    rows.forEach((row) => {
      result[row.status] = (result[row.status] ?? 0) + 1;
    });
    return result;
  }, [rows]);

  const visible = statusFilter === "all" ? rows : rows.filter((row) => row.status === statusFilter);
  const isLoading = customersQuery.isLoading || recordsQuery.isLoading;
  const isError = customersQuery.isError || recordsQuery.isError;

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([customersQuery.refetch(), recordsQuery.refetch()]);
    } finally {
      setRefreshing(false);
    }
  };

  const openCustomer = (customer: Row) => {
    guardNavigation(() =>
      router.push({
        pathname: mode === "work" ? "/planning/plan" : "/planning/dpr",
        params: {
          customerId: customer.id,
          customerName: customer.customerName,
          trBpNumber: customer.trBpNumber,
          projectId: customer.projectId,
          projectName,
          siteId: customer.siteId ?? "",
          date,
        },
      }),
    );
  };

  return (
    <View style={styles.flex}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipsBar}>
        {STATUS_FILTERS[mode].map((item) => (
          <FilterChip
            key={item.key}
            label={counts[item.key] != null && !isLoading ? `${item.label} (${counts[item.key]})` : item.label}
            active={statusFilter === item.key}
            onPress={() => onStatusFilterChange(item.key)}
          />
        ))}
      </ScrollView>

      {isLoading ? (
        <View style={styles.skeletonList}>
          {[1, 2, 3, 4, 5, 6].map((key) => (
            <Skeleton key={key} height={ROW_HEIGHT} borderRadius={radius.sm} />
          ))}
        </View>
      ) : isError ? (
        <View style={styles.flex}>
          <ErrorState onRetry={() => void handleRefresh()} />
        </View>
      ) : visible.length === 0 ? (
        <View style={styles.flex}>
          <EmptyState
            fill
            title={search.trim() || statusFilter !== "all" ? "No matching customers" : "No customers in this project yet."}
            description={search.trim() || statusFilter !== "all" ? "Try a different search or status." : undefined}
          />
        </View>
      ) : (
        <FlashList
          style={styles.flex}
          data={visible}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <CustomerRow row={item} onPress={() => openCustomer(item)} />}
          ItemSeparatorComponent={() => <View style={{ height: spacing.xs }} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void handleRefresh()}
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

function CustomerRow({ row, onPress }: { row: Row; onPress: () => void }) {
  const { colors } = useTheme();
  const tone =
    row.status === "approved" || row.status === "reported"
      ? colors.green
      : row.status === "submitted"
        ? colors.primary
        : row.status === "sent_back"
          ? colors.red
          : colors.muted;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: colors.card, borderColor: colors.border }, pressed && { opacity: 0.78 }]}
    >
      <View style={styles.rowInfo}>
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
          {row.customerName || "Unnamed customer"}
        </Text>
        <Text style={[styles.bp, { color: colors.muted }]} numberOfLines={1}>
          TR/BP: {row.trBpNumber || "-"}
        </Text>
      </View>
      <View style={[styles.statusPill, { backgroundColor: `${tone}22` }]}>
        <Text style={[styles.statusText, { color: tone }]}>{STATUS_LABEL[row.status]}</Text>
      </View>
      <ChevronRight size={16} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  chipsBar: {
    flexGrow: 0,
  },
  chips: {
    gap: spacing.xs,
    paddingBottom: spacing.sm,
  },
  skeletonList: {
    gap: spacing.xs,
  },
  listContent: {
    paddingBottom: spacing.xl,
  },
  row: {
    minHeight: ROW_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  rowInfo: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  name: {
    ...typography.caption,
    fontSize: 13,
    fontFamily: typography.bodyMedium.fontFamily,
  },
  bp: {
    ...typography.caption,
    fontSize: 11,
  },
  statusPill: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  statusText: {
    ...typography.caption,
    fontSize: 11,
  },
});
