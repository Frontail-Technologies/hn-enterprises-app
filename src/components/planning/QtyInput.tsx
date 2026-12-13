import { StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/components/ui/AppText";

import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";

/** Small numeric quantity box (white, placeholder 0) with an optional unit suffix ("m"). */
export function QtyInput({
  value,
  onChangeText,
  unit,
  editable = true,
  label,
  width = 84,
}: {
  value: string;
  onChangeText: (value: string) => void;
  unit?: string;
  editable?: boolean;
  /** Accessibility label. */
  label: string;
  width?: number;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.box,
        { width, backgroundColor: editable ? colors.card : colors.background, borderColor: colors.border },
      ]}
    >
      <TextInput
        value={value}
        onChangeText={onChangeText}
        editable={editable}
        keyboardType="decimal-pad"
        placeholder="0"
        placeholderTextColor={colors.muted}
        accessibilityLabel={label}
        style={[styles.input, { color: colors.text }]}
      />
      {unit ? <Text style={[styles.unit, { color: colors.muted }]}>{unit}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    height: 38,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
  },
  input: { ...typography.body, flex: 1, textAlign: "center", padding: 0 },
  unit: { ...typography.caption, marginLeft: 2 },
});
