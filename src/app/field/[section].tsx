import { FlashList } from "@shopify/flash-list";
import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, ChevronRight, Search } from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/AppText";

import { FieldIcon } from "@/components/icons/FieldIcons";
import { AppHeader } from "@/components/shared/AppHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { findFieldSection, type FieldSection } from "@/constants/fieldSections";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { guardNavigation } from "@/lib/navigation";
import { useCustomerInfiniteListQuery } from "@/queries";
import type { CompletionStatus, CustomerRecord } from "@/types/customers";
import { dedupeById } from "@/utils/dedupeById";

const SEARCH_DEBOUNCE_MS = 350;

/** Customers for one field-work stage; a tap opens the customer on that stage's tab. */
export default function FieldSectionCustomersScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ section?: string }>();
  const section = findFieldSection(params.section);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const openingRef = useRef<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, isLoading, isError, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } = useCustomerInfiniteListQuery(
    debounced || undefined,
  );
  const customers = useMemo(() => dedupeById(data?.pages.flatMap((page) => page.customers) ?? []), [data]);

  const open = (customer: CustomerRecord) => {
    if (!section || openingRef.current === customer.id) return;
    openingRef.current = customer.id;
    guardNavigation(() =>
      router.push({
        pathname: "/customers/[id]",
        params: {
          id: customer.id,
          name: customer.customerConnection.customerName,
          trBp: customer.customerConnection.trBpNo,
          project: customer.projectName,
          section: section.key,
        },
      }),
    );
    setTimeout(() => {
      if (openingRef.current === customer.id) openingRef.current = null;
    }, 900);
  };

  return (
    <Screen scroll={false} edges={["bottom"]} revealContent={false} contentStyle={styles.screen}>
      <AppHeader
        title={section?.label ?? "Field Activity"}
        subtitle="Choose the customer"
        left={
          <Pressable onPress={() => router.back()} style={styles.back} hitSlop={8} accessibilityLabel="Go back">
            <ArrowLeft size={22} color="#FFFFFF" />
          </Pressable>
        }
      />

      <FlashList
        // Renders well ahead of the scroll, so a fast fling shows rows, not blank space.
        drawDistance={1200}
        data={customers}
        keyExtractor={(customer) => customer.id}
        keyboardShouldPersistTaps="handled"
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
        }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            {section ? (
              <View style={[styles.hero, { backgroundColor: colors.card }]}>
                <FieldIcon name={section.icon} ink={colors.accent} accent={colors.primary} paper={colors.card} size={56} />
                <Text style={[typography.label, styles.heroText, { color: colors.muted }]}>
                  Tap a customer to open their {section.label} page.
                </Text>
              </View>
            ) : null}
            <Input
              placeholder="Search name, BP / TR, mobile"
              value={search}
              onChangeText={setSearch}
              leftIcon={<Search size={18} color={colors.muted} />}
            />
            {isLoading ? <ActivityIndicator color={colors.primary} style={styles.loading} /> : null}
          </View>
        }
        renderItem={({ item }) => <CustomerRow customer={item} section={section} onPress={() => open(item)} />}
        ListEmptyComponent={
          isLoading ? null : isError ? (
            <ErrorState fill title="Couldn't load customers" description="Check your connection and try again." onRetry={refetch} />
          ) : (
            <EmptyState fill title="No customers found" description={debounced ? "Try another search." : "No customers yet."} />
          )
        }
        ListFooterComponent={
          isFetchingNextPage ? <ActivityIndicator color={colors.primary} style={styles.loading} /> : <View style={{ height: spacing.xl }} />
        }
        contentContainerStyle={styles.listContent}
      />
    </Screen>
  );
}

const STATUS_LABEL: Record<CompletionStatus, string> = {
  DONE: "Done",
  IN_PROGRESS: "In progress",
  NOT_STARTED: "Not started",
};

function CustomerRow({ customer, section, onPress }: { customer: CustomerRecord; section?: FieldSection; onPress: () => void }) {
  const { colors } = useTheme();
  const connection = customer.customerConnection;
  const status = section?.completion ? customer.sectionCompletion?.[section.completion]?.status : undefined;
  const tone =
    status === "DONE"
      ? { color: colors.green, background: colors.softGreen }
      : status === "IN_PROGRESS"
        ? { color: colors.primary, background: colors.softOrange }
        : { color: colors.muted, background: colors.softSlate };

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open ${connection.customerName}`}
      style={({ pressed }) => [styles.row, { backgroundColor: colors.card }, pressed && styles.pressed]}
    >
      <View style={styles.rowCopy}>
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
          {connection.customerName || "Unnamed customer"}
        </Text>
        <Text style={[typography.label, { color: colors.muted }]} numberOfLines={1}>
          {[connection.trBpNo, customer.projectName].filter(Boolean).join(" · ")}
        </Text>
        {connection.fullAddress ? (
          <Text style={[typography.caption, { color: colors.muted }]} numberOfLines={1}>
            {connection.fullAddress}
          </Text>
        ) : null}
      </View>
      {status ? (
        <View style={[styles.chip, { backgroundColor: tone.background }]}>
          <Text style={[styles.chipText, { color: tone.color }]}>{STATUS_LABEL[status]}</Text>
        </View>
      ) : null}
      <ChevronRight size={18} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.md },
  back: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  listContent: { paddingBottom: spacing.xl },
  headerBlock: { gap: spacing.md, marginBottom: spacing.md },
  hero: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  heroText: { flex: 1 },
  loading: { marginVertical: spacing.md },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderRadius: radius.card,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  pressed: { opacity: 0.75 },
  rowCopy: { flex: 1, gap: 2 },
  name: { ...typography.bodyMedium, fontSize: 15 },
  chip: { borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 3 },
  chipText: { ...typography.caption, fontSize: 11, fontWeight: "600" },
});
