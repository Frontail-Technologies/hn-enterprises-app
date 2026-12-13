import { Check, Plus, X } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/AppText";

import { WorkerIcon } from "@/components/icons";
import { Sheet } from "@/components/ui/Sheet";
import { Skeleton } from "@/components/ui/Skeleton";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import type { ProjectTaskWorker } from "@/services/planning.service";
import { plumberLabel, type PlumberOption } from "@/services/plumbers.service";

const keyOf = (worker: ProjectTaskWorker) => worker.plumberId ?? `name:${worker.name.toLowerCase()}`;

/**
 * Plumbers / labour on one task: chosen ones as small chips, "+" opens a
 * sheet with the project's people (pick one or more).
 */
export function TaskWorkersPicker({
  taskLabel,
  workers,
  people,
  peopleLoading,
  onChange,
  disabled,
}: {
  taskLabel: string;
  workers: ProjectTaskWorker[];
  people: PlumberOption[];
  peopleLoading?: boolean;
  onChange: (workers: ProjectTaskWorker[]) => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const chosen = new Set(workers.map(keyOf));

  const toggle = (person: PlumberOption) => {
    const worker: ProjectTaskWorker = { plumberId: person.id, name: person.name, category: person.category };
    onChange(chosen.has(keyOf(worker)) ? workers.filter((row) => keyOf(row) !== keyOf(worker)) : [...workers, worker]);
  };

  return (
    <View style={styles.wrap}>
      {workers.map((worker) => (
        <View key={keyOf(worker)} style={[styles.chip, { backgroundColor: colors.softOrange, borderColor: `${colors.primary}33` }]}>
          <WorkerIcon category={worker.category} size={14} />
          <Text style={[styles.chipText, { color: colors.text }]} numberOfLines={1}>
            {worker.name}
          </Text>
          {disabled ? null : (
            <Pressable
              hitSlop={12}
              onPress={() => onChange(workers.filter((row) => keyOf(row) !== keyOf(worker)))}
              accessibilityLabel={`Remove ${worker.name}`}
            >
              <X size={12} color={colors.muted} />
            </Pressable>
          )}
        </View>
      ))}
      {disabled ? null : (
        <Pressable
          onPress={() => setOpen(true)}
          hitSlop={8}
          style={({ pressed }) => [styles.add, { borderColor: colors.border }, pressed && { opacity: 0.7 }]}
          accessibilityLabel={`Choose plumber or labour for ${taskLabel}`}
        >
          <Plus size={12} color={colors.primary} />
          <Text style={[styles.addText, { color: colors.primary }]}>{workers.length ? "Add" : "Plumber / Labour"}</Text>
        </Pressable>
      )}

      <Sheet visible={open} onClose={() => setOpen(false)} title={`${taskLabel}: who works on it`} snapPoints={["60%"]}>
        {peopleLoading ? (
          <View style={styles.list}>
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} height={44} borderRadius={radius.sm} />
            ))}
          </View>
        ) : people.length === 0 ? (
          <Text style={[typography.caption, { color: colors.muted }]}>Nobody is added to this project yet. Ask your admin.</Text>
        ) : (
          <View style={styles.list}>
            {people.map((person) => {
              const on = chosen.has(person.id);
              return (
                <Pressable
                  key={person.id}
                  onPress={() => toggle(person)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  style={[styles.option, { borderBottomColor: colors.border, backgroundColor: on ? colors.softOrange : "transparent" }]}
                >
                  <WorkerIcon category={person.category} size={20} />
                  <Text style={[styles.optionText, { color: colors.text }]}>{plumberLabel(person)}</Text>
                  {on ? <Check size={18} color={colors.primary} /> : null}
                </Pressable>
              );
            })}
          </View>
        )}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    maxWidth: 180,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingLeft: 6,
    paddingRight: 8,
    paddingVertical: 3,
  },
  chipText: { ...typography.caption, fontSize: 12, flexShrink: 1 },
  add: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    minHeight: 30,
  },
  addText: { ...typography.caption, fontSize: 12 },
  list: { gap: 0 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 48,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.sm,
  },
  optionText: { ...typography.body, flex: 1 },
});
