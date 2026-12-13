import { router, type Href } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/AppText";

import { FieldIcon } from "@/components/icons/FieldIcons";
import { AppHeader } from "@/components/shared/AppHeader";
import { Screen } from "@/components/ui/Screen";
import { FIELD_SECTIONS } from "@/constants/fieldSections";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { guardNavigation } from "@/lib/navigation";

/** Field Activity: pick the work stage, then the customer; opens that customer on that stage. */
export default function FieldActivityScreen() {
  const { colors } = useTheme();

  return (
    <Screen scroll edges={["bottom"]} refreshable={false} revealContent={false} contentStyle={styles.screen}>
      <AppHeader
        title="Field Activity"
        subtitle="Pick the work, then the customer"
        left={
          <Pressable onPress={() => router.back()} style={styles.back} hitSlop={8} accessibilityLabel="Go back">
            <ArrowLeft size={22} color="#FFFFFF" />
          </Pressable>
        }
      />
      <View style={styles.grid}>
        {FIELD_SECTIONS.map((section) => (
          <Pressable
            key={section.key}
            onPress={() => guardNavigation(() => router.push({ pathname: "/field/[section]", params: { section: section.key } } as unknown as Href))}
            accessibilityRole="button"
            accessibilityLabel={section.label}
            style={({ pressed }) => [styles.tile, { backgroundColor: colors.card }, pressed && styles.pressed]}
          >
            <FieldIcon name={section.icon} ink={colors.accent} accent={colors.primary} paper={colors.card} size={52} />
            <Text style={[styles.label, { color: colors.text }]} numberOfLines={2}>
              {section.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.md },
  back: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.sm,
  },
  tile: {
    width: "48.8%",
    aspectRatio: 1.25,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.card,
    paddingHorizontal: spacing.sm,
  },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  label: { ...typography.bodyMedium, fontSize: 14, textAlign: "center" },
});
