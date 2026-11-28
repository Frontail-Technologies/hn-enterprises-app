import { router } from "expo-router";
import { ArrowLeft, CheckCircle2, Users } from "lucide-react-native";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { AppHeader } from "@/components/shared/AppHeader";
import { EvidenceUploader } from "@/components/shared/EvidenceUploader";
import { ScrollableTable } from "@/components/shared/ScrollableTable";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { Skeleton } from "@/components/ui/Skeleton";
import { radius, spacing } from "@/constants/spacing";
import { tableDividers, tableMetrics, tableText } from "@/constants/table";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { useDprForm } from "@/hooks/useDprForm";
import { usePlumbersOptionsQuery } from "@/queries";
import { formatDate } from "@/utils/format";

const DPR_COL_WIDTH = {
  task: 158,
  planned: 84,
  done: 92,
  delay: 160,
};

const DPR_TABLE_WIDTH = Object.values(DPR_COL_WIDTH).reduce((total, width) => total + width, 0);

/** The project's DPR for a day: planned vs done per task, who worked, remarks and photos. */
export default function DprScreen() {
  const { colors, isDark } = useTheme();
  const dividers = tableDividers(colors, isDark);
  const {
    projectId,
    projectName,
    date,
    isLoading,
    hasPlan,
    items,
    updateItem,
    manpower,
    togglePerson,
    remarks,
    setRemarks,
    evidence,
    setEvidence,
    evidenceLoadToken,
    totals,
    tasksFilled,
    submitting,
    canSubmit,
    handleSubmit,
  } = useDprForm();
  const peopleQuery = usePlumbersOptionsQuery({ projectId }, { enabled: Boolean(projectId) });
  const people = [...(peopleQuery.data ?? [])].sort((a, b) =>
    a.category === b.category ? a.name.localeCompare(b.name) : a.category === "plumber" ? -1 : 1,
  );

  const inputStyle = { backgroundColor: colors.card, borderColor: colors.border, color: colors.text };

  const onSubmit = async () => {
    const ok = await handleSubmit();
    if (ok) router.back();
  };

  return (
    <Screen
      scroll
      edges={["bottom"]}
      contentStyle={styles.screen}
      bottomAccessory={
        <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <Button
            label={submitting ? "Submitting…" : "Submit DPR"}
            icon={<CheckCircle2 size={17} color="#FFFFFF" />}
            onPress={() => void onSubmit()}
            loading={submitting}
            disabled={!canSubmit}
            style={styles.footerButton}
          />
        </View>
      }
    >
      <AppHeader
        title="DPR"
        subtitle={[projectName, formatDate(date)].filter(Boolean).join(" · ")}
        left={<BackButton />}
        right={
          isLoading ? null : (
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>
                {tasksFilled}/{items.length}
              </Text>
            </View>
          )
        }
      />

      {isLoading ? (
        <View style={styles.skeletonBlock}>
          <Skeleton height={18} width={120} />
          <Skeleton height={220} borderRadius={radius.sm} />
          <Skeleton height={80} borderRadius={radius.sm} />
        </View>
      ) : (
        <>
          {!hasPlan ? (
            <View style={[styles.note, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
              <Text style={[typography.caption, { color: colors.muted }]}>
                No plan filed for this day, so fill the planned quantities yourself.
              </Text>
            </View>
          ) : null}

          <View style={styles.sectionHead}>
            <Text style={[styles.sectionLabel, { color: colors.muted }]}>Work Details</Text>
            <Text style={[typography.caption, { color: colors.muted }]}>
              Done {totals.done} / Planned {totals.planned}
            </Text>
          </View>
          <View>
            <ScrollableTable
              minWidth={DPR_TABLE_WIDTH}
              header={
                <View style={[styles.tableHeader, { backgroundColor: colors.surfaceMuted, borderBottomColor: dividers.header }]}>
                  <HeaderCell label="Task" width={DPR_COL_WIDTH.task} divider={dividers.vertical} color={colors.muted} />
                  <HeaderCell label="Planned" width={DPR_COL_WIDTH.planned} divider={dividers.vertical} color={colors.muted} />
                  <HeaderCell label="Done" width={DPR_COL_WIDTH.done} divider={dividers.vertical} color={colors.muted} />
                  <HeaderCell label="Delay Reason" width={DPR_COL_WIDTH.delay} color={colors.muted} />
                </View>
              }
            >
              {items.map((item) => (
                <View key={item.id} style={[styles.tableRow, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
                  <View style={[styles.cell, styles.cellDivider, { width: DPR_COL_WIDTH.task, borderRightColor: dividers.vertical }]}>
                    <Text style={[styles.taskText, { color: colors.text }]} numberOfLines={2}>
                      {item.label}
                    </Text>
                  </View>
                  <View style={[styles.cell, styles.cellDivider, { width: DPR_COL_WIDTH.planned, borderRightColor: dividers.vertical }]}>
                    <TextInput
                      value={item.plannedQty}
                      onChangeText={(value) => updateItem(item.id, "plannedQty", value)}
                      keyboardType="numeric"
                      placeholder="—"
                      placeholderTextColor={colors.muted}
                      style={[styles.cellInput, styles.cellInputCentered, inputStyle]}
                    />
                  </View>
                  <View style={[styles.cell, styles.cellDivider, { width: DPR_COL_WIDTH.done, borderRightColor: dividers.vertical }]}>
                    <TextInput
                      value={item.doneQty}
                      onChangeText={(value) => updateItem(item.id, "doneQty", value)}
                      keyboardType="numeric"
                      placeholder="—"
                      placeholderTextColor={colors.muted}
                      style={[styles.cellInput, styles.cellInputCentered, inputStyle]}
                    />
                  </View>
                  <View style={[styles.cell, { width: DPR_COL_WIDTH.delay }]}>
                    <TextInput
                      value={item.delayReason}
                      onChangeText={(value) => updateItem(item.id, "delayReason", value)}
                      placeholder="—"
                      placeholderTextColor={colors.muted}
                      style={[styles.cellInput, inputStyle]}
                    />
                  </View>
                </View>
              ))}
            </ScrollableTable>
          </View>

          <View style={[styles.manpowerCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sectionHead}>
              <View style={styles.manpowerTitle}>
                <Users size={16} color={colors.primary} />
                <Text style={[styles.manpowerHeading, { color: colors.text }]}>Manpower</Text>
              </View>
              <Text style={[typography.caption, { color: colors.muted }]}>{manpower.length} working today</Text>
            </View>
            {peopleQuery.isLoading ? (
              <Skeleton height={36} borderRadius={radius.sm} />
            ) : people.length === 0 ? (
              <Text style={[typography.caption, { color: colors.muted }]}>Nobody is added to this project yet. Ask your admin.</Text>
            ) : (
              <View style={styles.peopleWrap}>
                {people.map((person) => {
                  const on = manpower.some((row) => row.plumberId === person.id);
                  return (
                    <Pressable
                      key={person.id}
                      onPress={() => togglePerson({ plumberId: person.id, name: person.name, category: person.category })}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}
                      style={[
                        styles.personChip,
                        {
                          backgroundColor: on ? colors.primary : colors.background,
                          borderColor: on ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text style={[styles.personText, { color: on ? "#FFFFFF" : colors.text }]}>
                        {person.name}
                        {person.category === "labour" ? " (Labour)" : ""}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          <Input label="Remarks" value={remarks} onChangeText={setRemarks} placeholder="Add DPR remarks or issues" multiline />

          <EvidenceUploader
            key={`dpr-evidence-${evidenceLoadToken}`}
            title="DPR Photos"
            initialFiles={evidence}
            module="dpr"
            onChange={setEvidence}
          />
        </>
      )}
    </Screen>
  );
}

function BackButton() {
  return (
    <Pressable onPress={() => router.back()} style={styles.headerButton} accessibilityLabel="Go back">
      <ArrowLeft size={22} color="#FFFFFF" />
    </Pressable>
  );
}

function HeaderCell({ label, width, divider, color }: { label: string; width: number; divider?: string; color: string }) {
  return (
    <View style={[styles.cell, divider ? styles.cellDivider : null, { width, borderRightColor: divider }]}>
      <Text style={[styles.headerText, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.lg, paddingBottom: 116 },
  headerButton: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  countBadge: {
    minHeight: 30,
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.18)",
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
  },
  countBadgeText: { ...tableText.header, color: "#FFFFFF", fontSize: 13 },
  skeletonBlock: { gap: spacing.md },
  note: { borderWidth: 1, borderRadius: radius.sm, padding: spacing.sm },
  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  sectionLabel: { ...tableText.header },
  tableHeader: { flexDirection: "row", height: tableMetrics.headerHeight, borderBottomWidth: 1 },
  tableRow: { flexDirection: "row", minHeight: 52, borderBottomWidth: StyleSheet.hairlineWidth },
  cell: { justifyContent: "center", paddingHorizontal: tableMetrics.cellPaddingH, paddingVertical: spacing.xs },
  cellDivider: { borderRightWidth: StyleSheet.hairlineWidth },
  headerText: { ...tableText.header },
  taskText: { ...tableText.medium },
  cellInput: {
    width: "100%",
    minHeight: 36,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    ...tableText.secondary,
  },
  cellInputCentered: { textAlign: "center", textAlignVertical: "center" },
  manpowerCard: { gap: spacing.sm, borderWidth: 1, borderRadius: radius.sm, padding: spacing.md },
  manpowerTitle: { flexDirection: "row", alignItems: "center", gap: 6 },
  manpowerHeading: { ...typography.bodyMedium, fontSize: 15 },
  peopleWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  personChip: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 6 },
  personText: { ...typography.caption, fontSize: 13 },
  footer: { flexDirection: "row", gap: spacing.sm, borderTopWidth: 1, padding: spacing.md },
  footerButton: { flex: 1, minWidth: 0, width: "auto" },
});
