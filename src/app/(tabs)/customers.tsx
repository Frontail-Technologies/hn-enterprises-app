import { CUSTOMER_STAGES, customerStage } from "@/constants/customerStages";
import { FlashList } from "@shopify/flash-list";
import { router, type Href } from "expo-router";
import { guardNavigation } from "@/lib/navigation";
import { ChevronLeft, Map as MapIcon, Search, SlidersHorizontal, UserPlus, X } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, View, RefreshControl, ScrollView } from "react-native";
import { Text } from "@/components/ui/AppText";

import { AppHeader } from "@/components/shared/AppHeader";
import { PAGINATION_OVERLAY_SPACE, PaginationOverlay } from "@/components/shared/PaginationOverlay";
import { ScrollableTable } from "@/components/shared/ScrollableTable";
import { TableFilterSheet } from "@/components/shared/TableFilterSheet";
import { TableSkeleton } from "@/components/shared/TableSkeleton";
import { NoProjectsState, useHasNoProjects } from "@/components/shared/NoProjectsState";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { customerGridColumns } from "@/constants/customers";
import { spacing } from "@/constants/spacing";
import { tableDividers, tableMetrics, tableText } from "@/constants/table";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { useCustomersGrid } from "@/hooks/useCustomersGrid";
import type { CustomerGridColumnKey, CustomerGridRow } from "@/types/customers";
import { formatCount } from "@/utils/format";

const EM_DASH = "—";

const CUSTOMER_TABLE_COLUMNS = customerGridColumns.filter((column) => column.key !== "status");

const CUSTOMER_TABLE_WIDTH = CUSTOMER_TABLE_COLUMNS.reduce(
  (total, column) => total + column.width,
  0,
);

export default function CustomersScreen() {
  const { colors, isDark } = useTheme();
  const dividers = tableDividers(colors, isDark);
  const {
    search,
    setSearch,
    stage: stageFilter,
    setStage: setStageFilter,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage,
    loadMore,
    refetch,
    total,
    filteredRows,
    openCustomer,
    draftFilters,
    activeColumn,
    pendingValues,
    filterSearch,
    setFilterSearch,
    activeValues,
    openFilter,
    closeFilter,
    togglePendingValue,
    applyFilter,
    clearFilter,
    commitFilters,
    discardDraft,
    resetAllFilters,
    activeFilterCount,
  } = useCustomersGrid();

  const noProjects = useHasNoProjects();
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  // Pull down on the list to reload it.
  const [refreshing, setRefreshing] = useState(false);
  const pullToRefresh = async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  };
  const hasQueryOrFilter = search.trim().length > 0 || activeFilterCount > 0 || Boolean(stageFilter);
  const showSpinner = filteredRows.length > 0 && isFetchingNextPage;
  const showRetry = filteredRows.length > 0 && !isFetchingNextPage && isError && hasNextPage;
  const showPaginationFooter = showSpinner || showRetry;

  return (
    <Screen tabBarAware edges={[]} contentStyle={styles.screen} revealContent={false}>
      <AppHeader
        title="Customers"
        actions={
          searchOpen
            ? undefined
            : [
                {
                  key: 'add',
                  icon: UserPlus,
                  accessibilityLabel: 'Add customer',
                  onPress: () => guardNavigation(() => router.push('/customers/new' as Href)),
                },
                {
                  key: 'search',
                  icon: Search,
                  accessibilityLabel: 'Search customers',
                  onPress: () => setSearchOpen(true),
                },
                {
                  key: 'map',
                  icon: MapIcon,
                  accessibilityLabel: 'Customers on map',
                  onPress: () => guardNavigation(() => router.push('/map' as Href)),
                },
                {
                  key: 'filter',
                  icon: SlidersHorizontal,
                  accessibilityLabel: 'Filter customers',
                  active: activeFilterCount > 0,
                  onPress: () => setFilterMenuOpen(true),
                },
              ]
        }
        bottomContent={
          searchOpen ? (
            <View style={styles.toolbar}>
              {/* Collapses the row without clearing - the query stays
                  active in the background exactly as if the row were still
                  expanded. Clearing is the Input's own rightIcon below. */}
              <Pressable onPress={() => setSearchOpen(false)} style={styles.collapseButton}>
                <ChevronLeft size={20} color="#FFFFFF" />
              </Pressable>
              <View style={styles.searchWrap}>
                <Input
                  autoFocus
                  // Tapping anywhere else (keyboard closes) folds the search row away; the query stays applied.
                  onBlur={() => setSearchOpen(false)}
                  placeholder="Search customer, BP/TR, mobile or meter no."
                  value={search}
                  onChangeText={setSearch}
                  leftIcon={<Search size={18} color={colors.muted} />}
                  rightIcon={search ? <X size={16} color={colors.muted} /> : undefined}
                  onRightIconPress={() => setSearch('')}
                />
              </View>
            </View>
          ) : undefined
        }
      />

      <Text style={[styles.resultText, { color: colors.muted }]}>
        {isLoading ? "Loading customers…" : formatCount(filteredRows.length, total, "customers")}
      </Text>

      {/* The stage colours, and a stage filter: tap one to show only those customers, tap again for all. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.legendScroll} contentContainerStyle={styles.legend}>
        {CUSTOMER_STAGES.filter((item) => item.key !== "billed").map((item) => {
          const active = stageFilter === item.key;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setStageFilter(active ? null : item.key)}
              style={[styles.legendItem, { borderColor: active ? item.color : "transparent", backgroundColor: active ? `${item.color}22` : "transparent" }]}
            >
              <View style={[styles.legendDot, { backgroundColor: item.color }]} />
              <Text style={[styles.legendText, { color: active ? colors.text : colors.muted, fontWeight: active ? "600" : "400" }]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.tableCard}>
        {isLoading ? (
          <TableSkeleton
            columnWidths={CUSTOMER_TABLE_COLUMNS.map((column) => column.width)}
            rowHeight={tableMetrics.rowHeight}
            headerHeight={tableMetrics.headerHeight}
          />
        ) : isError && filteredRows.length === 0 ? (
          <ErrorState title="Couldn't load customers" description="Check your connection and try again." onRetry={refetch} />
        ) : filteredRows.length === 0 && noProjects ? (
          <NoProjectsState fill />
        ) : filteredRows.length === 0 ? (
          <EmptyState
            fill
            illustration="customers"
            title={hasQueryOrFilter ? "No matching customers" : "No customers yet"}
            description={
              hasQueryOrFilter
                ? "Try changing or clearing your search and filters."
                : "Customers assigned to you will appear here."
            }
          />
        ) : (
          <ScrollableTable
            listMode
            minWidth={CUSTOMER_TABLE_WIDTH}
            header={
              <View
                style={[
                  styles.headerRow,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderBottomColor: dividers.header,
                  },
                ]}
              >
                {CUSTOMER_TABLE_COLUMNS.map((column, index) => (
                  <View
                    key={column.key}
                    style={[
                      styles.cell,
                      index < CUSTOMER_TABLE_COLUMNS.length - 1 &&
                        styles.cellDivider,
                      { width: column.width, borderRightColor: dividers.vertical },
                    ]}
                  >
                    <Text
                      style={[styles.headerText, { color: colors.muted }]}
                      numberOfLines={1}
                    >
                      {column.label}
                    </Text>
                  </View>
                ))}
              </View>
            }
          >
            <FlashList
              // Renders well ahead of the scroll, so a fast fling shows rows, not blank space.
              drawDistance={1200}
              style={styles.bodyScroll}
              nestedScrollEnabled
              showsVerticalScrollIndicator
              data={filteredRows}
              keyExtractor={(row) => row.id}
              renderItem={({ item: row }) => (
                <CustomerTableRow
                  row={row}
                  onOpen={openCustomer}
                  verticalDivider={dividers.vertical}
                />
              )}
              contentContainerStyle={showPaginationFooter ? styles.listContentWithFooter : styles.listContent}
              onEndReachedThreshold={0.4}
              onEndReached={loadMore}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => void pullToRefresh()}
                  tintColor={colors.primaryDark}
                  colors={[colors.primaryDark]}
                  progressBackgroundColor={colors.card}
                />
              }
            />
          </ScrollableTable>
        )}

        {/* Sibling of the horizontally-scrollable ScrollableTable, not a
            child of it - stays centered on the device viewport regardless
            of horizontal scroll position (see PaginationOverlay). */}
        <PaginationOverlay
          isFetchingNextPage={showSpinner}
          showRetry={showRetry}
          onRetry={loadMore}
        />
      </View>

      <TableFilterSheet
        visible={filterMenuOpen}
        onClose={() => {
          discardDraft();
          setFilterMenuOpen(false);
        }}
        onApply={() => {
          commitFilters();
          setFilterMenuOpen(false);
        }}
        columns={customerGridColumns}
        filters={draftFilters}
        onClearAll={() => {
          resetAllFilters();
          setFilterMenuOpen(false);
        }}
        activeColumn={activeColumn}
        activeValues={activeValues}
        pendingValues={pendingValues}
        filterSearch={filterSearch}
        onOpenColumnFilter={openFilter}
        onSearchChange={setFilterSearch}
        onToggleValue={togglePendingValue}
        onCloseColumnFilter={closeFilter}
        onClearColumnFilter={clearFilter}
        onApplyColumnFilter={applyFilter}
      />
    </Screen>
  );
}

const EMPHASIZED_COLUMN_STYLE: Partial<Record<CustomerGridColumnKey, keyof typeof styles>> = {
  trBpNo: "bpText",
  customerName: "nameText",
};

function CustomerTableRow({
  row,
  onOpen,
  verticalDivider,
}: {
  row: CustomerGridRow;
  onOpen: (row: CustomerGridRow) => void;
  verticalDivider: string;
}) {
  const { colors } = useTheme();
  const stage = customerStage(row.stage);

  return (
    <Pressable
      disabled={!row.canOpen}
      onPress={() => onOpen(row)}
      style={({ pressed }) => [
        styles.dataRow,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
          opacity: !row.canOpen ? 0.6 : pressed ? 0.62 : 1,
        },
      ]}
    >
      {stage ? (
        <>
          {/* Work stage: tint over the row and a stripe on its left edge. */}
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: `${stage.color}38` }]} />
          <View pointerEvents="none" style={[styles.stageStripe, { backgroundColor: stage.color }]} />
        </>
      ) : null}
      {CUSTOMER_TABLE_COLUMNS.map((column, index) => {
        const emphasized = EMPHASIZED_COLUMN_STYLE[column.key];

        return (
          <View
            key={column.key}
            style={[
              styles.cell,
              index < CUSTOMER_TABLE_COLUMNS.length - 1 && styles.cellDivider,
              { width: column.width, borderRightColor: verticalDivider },
            ]}
          >
            <Text
              style={[
                emphasized ? styles[emphasized] : styles.cellText,
                { color: emphasized ? colors.text : colors.muted },
              ]}
              numberOfLines={1}
            >
              {row[column.key] || EM_DASH}
            </Text>
          </View>
        );
      })}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stageStripe: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 5,
  },
  // flexGrow 0: a horizontal ScrollView would otherwise take the column's spare height.
  legendScroll: {
    flexGrow: 0,
  },
  legend: {
    gap: spacing.xs,
    paddingVertical: 2,
    paddingRight: spacing.md,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 11,
  },
  screen: {
    flex: 1,
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  collapseButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  searchWrap: {
    flex: 1,
    minWidth: 0,
  },
  resultText: {
    ...typography.caption,
  },
  tableCard: {
    flex: 1,
  },
  bodyScroll: {
    flex: 1,
  },
  headerRow: {
    flexDirection: "row",
    height: tableMetrics.headerHeight,
    borderBottomWidth: 1,
  },
  headerText: {
    ...tableText.header,
  },
  dataRow: {
    flexDirection: "row",
    height: tableMetrics.rowHeight,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cell: {
    justifyContent: "center",
    paddingHorizontal: tableMetrics.cellPaddingH,
  },
  cellDivider: {
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  bpText: {
    ...tableText.medium,
  },
  nameText: {
    ...tableText.primary,
  },
  cellText: {
    ...tableText.secondary,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: spacing.md,
  },
  listContentWithFooter: {
    flexGrow: 1,
    paddingBottom: spacing.md + PAGINATION_OVERLAY_SPACE,
  },
});
