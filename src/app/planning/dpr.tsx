import { router } from "expo-router";
import { ArrowLeft, CheckCircle2, Users } from "lucide-react-native";
import { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/components/ui/AppText";

import { WorkerIcon, WorkIcon, type WorkIconKey } from "@/components/icons";
import { QtyInput } from "@/components/planning/QtyInput";
import { TaskWorkersPicker } from "@/components/planning/TaskWorkersPicker";
import { AppHeader } from "@/components/shared/AppHeader";
import { EvidenceUploader } from "@/components/shared/EvidenceUploader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { Skeleton } from "@/components/ui/Skeleton";
import { dprTaskTemplates } from "@/constants/dprTasks";
import { radius, spacing } from "@/constants/spacing";
import { tableText } from "@/constants/table";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { useDprForm } from "@/hooks/useDprForm";
import { usePlumbersOptionsQuery } from "@/queries";
import { formatDate } from "@/utils/format";

const UNIT = new Map<string, string | undefined>(dprTaskTemplates.map((task) => [task.id, task.unit]));

/** The project's DPR for a day: per task planned vs done, delay reason and who worked; manpower, remarks, photos. */
export default function DprScreen() {
  const { colors } = useTheme();
  const {
    projectId,
    projectName,
    date,
    isLoading,
    hasPlan,
    planApproved,
    planStatus,
    items,
    updateItem,
    updateWorkers,
    manpower,
    togglePerson,
    remarks,
    setRemarks,
    evidence,
    setEvidence,
    evidenceLoadToken,
    tasksFilled,
    submitting,
    canSubmit,
    handleSubmit,
  } = useDprForm();
  const peopleQuery = usePlumbersOptionsQuery({ projectId }, { enabled: Boolean(projectId) });
  const people = useMemo(
    () =>
      [...(peopleQuery.data ?? [])].sort((a, b) =>
        a.category === b.category ? a.name.localeCompare(b.name) : a.category === "plumber" ? -1 : 1,
      ),
    [peopleQuery.data],
  );

  const onSubmit = async () => {
    const ok = await handleSubmit();
    if (ok) router.back();
  };

  return (
    <Screen
      scroll
      revealContent={false}
      edges={["bottom"]}
      contentStyle={styles.screen}
      bottomAccessory={
        <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <Button
            label={submitting ? "Submitting…" : "Submit DPR"}
            icon={<CheckCircle2 size={17} color="#FFFFFF" />}
            onPress={() => void onSubmit()}
            loading={submitting}
            disabled={!canSubmit || !planApproved}
            size="default"
            style={styles.footerButton}
          />
        </View>
      }
    >
      <AppHeader
        title="DPR"
        subtitle={formatDate(date)}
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

      {projectName ? (
        <View style={styles.info}>
          <Text style={[styles.infoTitle, { color: colors.text }]} numberOfLines={2}>
            {projectName}
          </Text>
          <Text style={[typography.caption, { color: colors.muted }]}>Daily progress for {formatDate(date)}</Text>
        </View>
      ) : null}

      {isLoading ? (
        <View style={styles.skeletonBlock}>
          <Skeleton height={220} borderRadius={radius.sm} />
          <Skeleton height={80} borderRadius={radius.sm} />
        </View>
      ) : (
        <View style={styles.stack}>
          {!planApproved ? (
            <View style={[styles.note, { backgroundColor: `${colors.amber}14`, borderColor: `${colors.amber}55` }]}>
              <Text style={[typography.caption, { color: colors.text }]}>
                {!hasPlan
                  ? "No plan filed for this day. File the plan first; the DPR can be submitted once it is approved."
                  : planStatus === "sent_back"
                    ? "The plan for this day was sent back. Fix and resubmit it; the DPR can be submitted once it is approved."
                    : "The plan for this day is waiting for approval. You can look at the DPR, but submit opens once the plan is approved."}
              </Text>
            </View>
          ) : null}

          <View style={[styles.taskList, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {items.map((item, index) => (
              <View
                key={item.id}
                style={[styles.taskRow, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}
              >
                <View style={styles.taskTop}>
                  <WorkIcon name={item.id as WorkIconKey} size={22} />
                  <Text style={[styles.taskLabel, { color: colors.text }]} numberOfLines={2}>
                    {item.label}
                  </Text>
                </View>
                <View style={styles.qtyRow}>
                  <View style={styles.qtyField}>
                    <Text style={[styles.qtyLabel, { color: colors.muted }]}>Planned</Text>
                    <QtyInput
                      value={item.plannedQty}
                      onChangeText={(value) => updateItem(item.id, "plannedQty", value)}
                      unit={UNIT.get(item.id)}
                      label={`${item.label} planned`}
                      width={96}
                    />
                  </View>
                  <View style={styles.qtyField}>
                    <Text style={[styles.qtyLabel, { color: colors.muted }]}>Done</Text>
                    <QtyInput
                      value={item.doneQty}
                      onChangeText={(value) => updateItem(item.id, "doneQty", value)}
                      unit={UNIT.get(item.id)}
                      label={`${item.label} done`}
                      width={96}
                    />
                  </View>
                  <View style={[styles.qtyField, styles.delayField]}>
                    <Text style={[styles.qtyLabel, { color: colors.muted }]}>Delay reason</Text>
                    <TextInput
                      value={item.delayReason}
                      onChangeText={(value) => updateItem(item.id, "delayReason", value)}
                      placeholder="If short"
                      placeholderTextColor={colors.muted}
                      style={[styles.delayInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
                    />
                  </View>
                </View>
                <TaskWorkersPicker
                  taskLabel={item.label}
                  workers={item.workers}
                  people={people}
                  peopleLoading={peopleQuery.isLoading}
                  onChange={(workers) => updateWorkers(item.id, workers)}
                />
              </View>
            ))}
          </View>

          <View style={[styles.manpowerCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sectionHead}>
              <View style={styles.manpowerTitle}>
                <Users size={16} color={colors.primary} />
                <Text style={[styles.manpowerHeading, { color: colors.text }]}>Manpower</Text>
              </View>
              <Text style={[typography.caption, { color: colors.muted }]}>{manpower.length} working today</Text>
            </View>
            <Text style={[typography.caption, { color: colors.muted }]}>
              Filled from the tasks above. Tap to add or remove anyone else.
            </Text>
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
                        { backgroundColor: on ? colors.softOrange : colors.background, borderColor: on ? colors.primary : colors.border },
                      ]}
                    >
                      <WorkerIcon category={person.category} size={14} />
                      <Text style={[styles.personText, { color: colors.text }]}>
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
        </View>
      )}
    </Screen>
  );
}

function BackButton() {
  return (
    <Pressable onPress={() => router.back()} hitSlop={8} style={styles.headerButton} accessibilityLabel="Go back">
      <ArrowLeft size={22} color="#FFFFFF" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Real View (not a Fragment) so the gap applies between these blocks.
  stack: { gap: spacing.md },
  screen: { gap: spacing.md },
  headerButton: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  countBadge: {
    minHeight: 30,
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.18)",
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
  },
  countBadgeText: { ...tableText.header, color: "#FFFFFF", fontSize: 13 },
  info: { gap: 2, paddingHorizontal: spacing.xs },
  infoTitle: { ...typography.bodyMedium, fontSize: 16, lineHeight: 22 },
  skeletonBlock: { gap: spacing.md },
  note: { borderWidth: 1, borderRadius: radius.sm, padding: spacing.sm },
  taskList: { borderRadius: radius.md, overflow: "hidden" },
  taskRow: { gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  taskTop: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  taskLabel: { ...typography.bodyMedium, fontSize: 14, flex: 1 },
  qtyRow: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
  qtyField: { gap: 3 },
  delayField: { flex: 1, minWidth: 0 },
  qtyLabel: { ...typography.caption, fontSize: 11 },
  delayInput: { height: 38, borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: spacing.sm, ...typography.caption, fontSize: 13 },
  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  manpowerCard: { gap: spacing.sm, borderRadius: radius.md, padding: spacing.md },
  manpowerTitle: { flexDirection: "row", alignItems: "center", gap: 6 },
  manpowerHeading: { ...typography.bodyMedium, fontSize: 15 },
  peopleWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  personChip: { flexDirection: "row", alignItems: "center", gap: 4, borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5 },
  personText: { ...typography.caption, fontSize: 13 },
  footer: { flexDirection: "row", gap: spacing.sm, borderTopWidth: 1, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  footerButton: { flex: 1, minWidth: 0, width: "auto" },
});
