import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  Keyboard,
  Pressable,
  StyleSheet,
  View,
  type TextInputProps,
} from "react-native";
import { Text } from "@/components/ui/AppText";

import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { addMonths, toDateKey } from "@/utils/date";
import { formatDate } from "@/utils/format";
import { FLOATING_FIELD_HEIGHT, FloatingLabel } from "./FloatingLabel";
import { InlineFieldError } from "./InlineFieldError";
import { Sheet } from "./Sheet";

type DateFieldProps = Omit<
  TextInputProps,
  "placeholderTextColor" | "onChange"
> & {
  label: string;
  value?: string;
  required?: boolean;
  error?: string;
  onChangeText?: (value: string) => void;
  /** yyyy-MM-dd; days outside are greyed out and can't be picked. */
  minDate?: string;
  maxDate?: string;
};

const weekDays = ["S", "M", "T", "W", "T", "F", "S"];

export function DateField({
  label,
  value,
  required,
  error,
  editable = true,
  onChangeText,
  minDate,
  maxDate,
}: DateFieldProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() =>
    getInitialMonth(value),
  );
  const days = useMemo(() => buildMonthDays(visibleMonth), [visibleMonth]);

  return (
    <View style={styles.wrapper}>
      <Pressable
        disabled={!editable}
        onPress={() => {
          // Put away the keyboard of the field that was being typed in.
          Keyboard.dismiss();
          setOpen(true);
        }}
        style={({ pressed }) => [
          styles.inputRow,
          {
            backgroundColor: editable ? colors.card : colors.background,
            borderColor: error ? colors.red : open ? colors.primary : colors.border,
            borderWidth: error || open ? 1.5 : 1,
          },
          pressed && editable ? { opacity: 0.82 } : null,
        ]}
      >
        <Text
          style={[
            styles.inputText,
            {
              color: value
                ? editable
                  ? colors.text
                  : colors.muted
                : colors.muted,
            },
          ]}
        >
          {value ? formatDate(value) : ""}
        </Text>
        <CalendarDays
          size={18}
          color={editable ? colors.primary : colors.muted}
        />
        <FloatingLabel
          label={label}
          required={required}
          raised={Boolean(value) || open}
          color={error ? colors.red : open ? colors.primary : colors.muted}
        />
      </Pressable>
      <InlineFieldError message={error} />

      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        <View style={styles.picker}>
          <View style={styles.monthHeader}>
            <Pressable
              onPress={() =>
                setVisibleMonth((current) => addMonths(current, -1))
              }
              style={styles.navButton}
            >
              <ChevronLeft size={20} color={colors.text} />
            </Pressable>
            <Text style={[styles.monthTitle, { color: colors.text }]}>
              {new Intl.DateTimeFormat("en-IN", {
                month: "long",
                year: "numeric",
              }).format(visibleMonth)}
            </Text>
            <Pressable
              onPress={() =>
                setVisibleMonth((current) => addMonths(current, 1))
              }
              style={styles.navButton}
            >
              <ChevronRight size={20} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.weekRow}>
            {weekDays.map((day, index) => (
              <Text
                key={`${day}-${index}`}
                style={[styles.weekDay, { color: colors.muted }]}
              >
                {day}
              </Text>
            ))}
          </View>

          <View style={styles.daysGrid}>
            {days.map((day, index) => {
              const key = day ? toDateKey(day) : `empty-${index}`;
              const active = Boolean(day && value === toDateKey(day));
              const outside = Boolean(day && ((minDate && key < minDate) || (maxDate && key > maxDate)));

              return (
                <Pressable
                  key={key}
                  disabled={!day || outside}
                  onPress={() => {
                    if (!day) return;
                    onChangeText?.(toDateKey(day));
                    setOpen(false);
                  }}
                  style={[
                    styles.dayCell,
                    {
                      backgroundColor: active ? colors.primary : colors.card,
                      borderColor: active ? colors.primary : colors.border,
                    },
                    outside ? styles.dayOutside : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      { color: active ? "#FFFFFF" : colors.text },
                    ]}
                  >
                    {day ? day.getDate() : ""}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Sheet>
    </View>
  );
}

function getInitialMonth(value?: string) {
  const parsed = value ? new Date(value) : new Date();
  if (Number.isNaN(parsed.getTime())) return new Date();
  return new Date(parsed.getFullYear(), parsed.getMonth(), 1);
}

function buildMonthDays(month: Date) {
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  const lastDay = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const days: (Date | null)[] = Array.from(
    { length: firstDay.getDay() },
    () => null,
  );

  for (let day = 1; day <= lastDay.getDate(); day += 1) {
    days.push(new Date(month.getFullYear(), month.getMonth(), day));
  }

  while (days.length % 7 !== 0) {
    days.push(null);
  }

  return days;
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  label: {
    ...typography.label,
    fontSize: 14,
    lineHeight: 18,
  },
  inputRow: {
    minHeight: FLOATING_FIELD_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.input,
    paddingHorizontal: 14,
  },
  inputText: {
    ...typography.body,
    flex: 1,
  },
  picker: {
    gap: spacing.md,
  },
  monthHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  navButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  monthTitle: {
    ...typography.bodyMedium,
    fontSize: 16,
    lineHeight: 21,
  },
  weekRow: {
    flexDirection: "row",
  },
  weekDay: {
    ...typography.caption,
    width: `${100 / 7}%`,
    textAlign: "center",
  },
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 0,
  },
  dayCell: {
    width: `${100 / 7}%`,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  dayText: {
    ...typography.label,
  },
  dayOutside: {
    opacity: 0.3,
  },
});
