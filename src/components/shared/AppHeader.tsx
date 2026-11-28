import { StatusBar } from "expo-status-bar";
import { ReactNode, useEffect, useState } from "react";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { LucideIcon } from "lucide-react-native";
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { useReducedMotion } from "@/hooks/useReducedMotion";

import { AnimatedPressable } from "@/components/ui/AnimatedPressable";
import { pagePadding, radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useAppHeaderBackground } from "@/hooks/useAppHeaderBackground";

export type AppHeaderAction = {
  key: string;
  icon: LucideIcon;
  onPress: () => void;
  accessibilityLabel: string;
  active?: boolean;
};

type AppHeaderProps = {
  title: string;
  subtitle?: string;
  left?: ReactNode;
  right?: ReactNode;
  actions?: AppHeaderAction[];
  bottomContent?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function AppHeader({
  title,
  subtitle,
  left,
  right,
  actions,
  bottomContent,
  style,
}: AppHeaderProps) {
  const headerBackground = useAppHeaderBackground();
  const insets = useSafeAreaInsets();

  return (
    <>
      <StatusBar style="light" />
      {/* No layout / exiting animations here: on the new architecture they crash
          ("The specified child already has a parent") when the screen goes away
          while one is running, e.g. router.back() right after a DPR submit. */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: headerBackground,
            paddingTop: insets.top + spacing.lg,
          },
          style,
        ]}
      >
        <View style={styles.titleArea} collapsable={false}>
        <View style={styles.titleRow}>
          {left ? <View style={styles.sideAction}>{left}</View> : null}
          <View style={styles.left}>
            <View style={styles.titleWrap}>
              <Text
                style={[typography.h1, styles.title, { color: "#FFFFFF" }]}
                numberOfLines={1}
              >
                {title}
              </Text>
              {subtitle ? (
                <Text
                  style={[
                    typography.caption,
                    { color: "rgba(255, 255, 255, 0.82)" },
                  ]}
                  numberOfLines={1}
                >
                  {subtitle}
                </Text>
              ) : null}
            </View>
          </View>
          {actions?.length || right ? (
            <View style={styles.actionsRow}>
              {actions?.map(({ key, icon: Icon, onPress, accessibilityLabel, active }) => (
                <AnimatedPressable
                  key={key}
                  onPress={onPress}
                  accessibilityRole="button"
                  accessibilityLabel={accessibilityLabel}
                  hitSlop={6}
                  scaleTo={1}
                  style={styles.actionButton}
                >
                  <Icon size={20} color="#FFFFFF" />
                  {active ? <View style={styles.actionDot} /> : null}
                </AnimatedPressable>
              ))}
              {right ? <View style={styles.rightAction}>{right}</View> : null}
            </View>
          ) : null}
        </View>
        <HeaderOverlay content={bottomContent} background={headerBackground} />
        </View>
      </View>
    </>
  );
}

const OVERLAY_MS = 180;

/**
 * The search box / date picker / filter row: it covers the title row (same
 * height, header colour) instead of pushing the header taller, and fades +
 * slides in / out. Only opacity and a small translate are animated, so nothing
 * re-lays out (no jitter). No Reanimated layout / exiting animations: those
 * crash on the new architecture when a screen goes away mid-animation. While
 * closing, the last content stays drawn so it can fade out.
 */
function HeaderOverlay({ content, background }: { content?: ReactNode; background: string }) {
  const reduceMotion = useReducedMotion();
  const open = Boolean(content);
  const [kept, setKept] = useState<ReactNode>(content);
  if (content && content !== kept) setKept(content);
  if (!content && kept && reduceMotion) setKept(undefined);

  const progress = useSharedValue(open ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      progress.value = open ? 1 : 0;
      return;
    }
    progress.value = withTiming(open ? 1 : 0, { duration: OVERLAY_MS, easing: Easing.out(Easing.cubic) }, (finished) => {
      if (finished && !open) runOnJS(setKept)(undefined);
    });
  }, [open, reduceMotion, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * -8 }],
  }));

  const visible = content ?? kept;
  if (!visible) return null;

  return (
    <Animated.View
      style={[styles.overlay, { backgroundColor: background }, style]}
      pointerEvents={open ? "auto" : "none"}
      collapsable={false}
    >
      {visible}
    </Animated.View>
  );
}

AppHeader.displayName = "AppHeader";
AppHeader.isStickyHeader = true;

const styles = StyleSheet.create({
  header: {
    minHeight: 76,
    paddingHorizontal: pagePadding,
    paddingBottom: spacing.md,
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
    zIndex: 10,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  titleArea: {
    position: "relative",
    // Tall enough for the search box / date row that covers it (no title subtitle on some screens).
    minHeight: 50,
    justifyContent: "center",
  },
  overlay: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  sideAction: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  rightAction: {
    minHeight: 40,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  actionButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  actionDot: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
  },
  left: {
    minWidth: 0,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  titleWrap: {
    minWidth: 0,
    flex: 1,
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
  },
});
