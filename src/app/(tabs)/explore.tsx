import { router, type Href } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/AppText";

import { ExploreIcon, type ExploreIconName } from "@/components/icons/ExploreIcons";
import { AppHeader } from "@/components/shared/AppHeader";
import { Screen } from "@/components/ui/Screen";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useNotifications } from "@/context/NotificationsContext";
import { useTheme } from "@/context/ThemeContext";
import { guardNavigation } from "@/lib/navigation";

type Tile = { icon: ExploreIconName; label: string; href: Href };

/** Everything that isn't a bottom tab, one tap away. */
const TILES: Tile[] = [
  { icon: "field", label: "Field Activity", href: "/field" as Href },
  { icon: "map", label: "Map", href: "/map" as Href },
  { icon: "customers", label: "Customers", href: "/customers" },
  { icon: "complaints", label: "Complaints", href: "/complaints" as Href },
  { icon: "stats", label: "Stats", href: "/stats" as Href },
  { icon: "attendance", label: "Attendance", href: "/attendance" as Href },
  { icon: "activity", label: "Activity", href: "/activity" as Href },
  { icon: "notifications", label: "Notifications", href: "/notifications" as Href },
];

export default function ExploreScreen() {
  const { colors } = useTheme();
  const { unreadCount } = useNotifications();

  return (
    <Screen scroll tabBarAware edges={["bottom"]} refreshable={false} revealContent={false} contentStyle={styles.screen}>
      <AppHeader title="Explore" />
      <View style={styles.grid}>
        {TILES.map((tile) => {
          const badge = tile.icon === "notifications" && unreadCount ? unreadCount : 0;
          return (
            <Pressable
              key={tile.label}
              // navigate (not push): an already-open screen is reused instead of stacking a new copy.
              onPress={() => guardNavigation(() => router.navigate(tile.href))}
              accessibilityRole="button"
              accessibilityLabel={tile.label}
              style={({ pressed }) => [styles.tile, { backgroundColor: colors.card }, pressed && styles.pressed]}
            >
              <ExploreIcon name={tile.icon} ink={colors.accent} accent={colors.primary} paper={colors.card} />
              <Text style={[styles.label, { color: colors.text }]} numberOfLines={1}>
                {tile.label}
              </Text>
              {badge ? (
                <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                  <Text style={styles.badgeText}>{badge > 99 ? "99+" : badge}</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: spacing.md,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.sm,
  },
  tile: {
    width: "48.8%",
    aspectRatio: 1.18,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.card,
    paddingHorizontal: spacing.sm,
    // A little more room under the label than above the icon.
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },
  label: {
    ...typography.bodyMedium,
    fontSize: 14,
  },
  badge: {
    position: "absolute",
    top: spacing.sm,
    right: spacing.sm,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
});
