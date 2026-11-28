import { useMemo, useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { SimpleSelect } from "@/components/shared/SimpleSelect";
import { usePlumbersOptionsQuery } from "@/queries";
import { plumberLabel } from "@/services/plumbers.service";

const NONE = "";
const NAME_PREFIX = "name:";

/**
 * Plumber / labour for a plan or DPR task, picked from the project's people
 * (falls back to everyone the user may pick when the project has nobody
 * added yet). Older entries that only have a typed name keep showing it.
 */
export function WorkerPicker({
  projectId,
  worker,
  plumberId,
  onChange,
  disabled,
  style,
}: {
  projectId: string;
  worker: string;
  plumberId?: string;
  onChange: (next: { worker: string; plumberId?: string }) => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const [open, setOpen] = useState(false);
  const projectQuery = usePlumbersOptionsQuery({ projectId }, { enabled: Boolean(projectId) });
  const projectEmpty = projectQuery.isSuccess && projectQuery.data.length === 0;
  const allQuery = usePlumbersOptionsQuery({}, { enabled: !projectId || projectEmpty });
  const query = projectId && !projectEmpty ? projectQuery : allQuery;

  const options = useMemo(() => {
    const people = [...(query.data ?? [])].sort(
      (a, b) => (a.category === b.category ? a.name.localeCompare(b.name) : a.category === "plumber" ? -1 : 1),
    );
    const list = [{ value: NONE, label: "None" }, ...people.map((person) => ({ value: person.id, label: plumberLabel(person) }))];
    // A typed name from before the picker existed, or someone no longer on the project.
    if (worker && !people.some((person) => person.id === plumberId)) {
      list.push({ value: plumberId ?? `${NAME_PREFIX}${worker}`, label: worker });
    }
    return list;
  }, [query.data, worker, plumberId]);

  const value = plumberId ?? (worker ? `${NAME_PREFIX}${worker}` : NONE);

  return (
    <View style={[styles.wrap, style]}>
      <SimpleSelect
        label="Plumber / Labour"
        value={value}
        options={options}
        open={open}
        onOpenChange={setOpen}
        onChange={(next) => {
          if (next === NONE) onChange({ worker: "", plumberId: undefined });
          else if (next.startsWith(NAME_PREFIX)) onChange({ worker: next.slice(NAME_PREFIX.length), plumberId: undefined });
          else {
            const person = query.data?.find((item) => item.id === next);
            onChange({ worker: person?.name ?? worker, plumberId: next });
          }
        }}
        searchable
        compact
        disabled={disabled}
        loading={query.isLoading}
        error={query.isError}
        onRetry={() => void query.refetch()}
        emptyLabel="Nobody added to this project yet"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
  },
});
