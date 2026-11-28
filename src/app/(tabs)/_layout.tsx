import { Tabs, useSegments } from "expo-router";
import { useEffect, useRef } from "react";
import {
  BackHandler,
  type ColorValue,
  Platform,
  type PressableProps,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";

import { TabBarIcon, type TabIconName } from "@/components/icons/TabIcons";
import { AnimatedPressable } from "@/components/ui/AnimatedPressable";
import { radius } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { queryClient, queryKeys } from "@/queries";
import { customersService } from "@/services/customers.service";
import { expensesApi } from "@/services/expenses.service";

const PREFETCH_PAGE_SIZE = 100;

const ROOT_TABS = ["home", "attendance", "customers", "planning", "expenses"];

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const authGuard = useAuthGuard();
  const { showToast } = useToast();
  const segments = useSegments();
  const lastBackPressAt = useRef(0);

  useEffect(() => {
    if (Platform.OS !== "android") return undefined;

    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        const isRootTab =
          segments[0] === "(tabs)" && ROOT_TABS.includes(String(segments[1]));

        if (!isRootTab) return false;

        const now = Date.now();

        if (now - lastBackPressAt.current < 2000) {
          BackHandler.exitApp();
          return true;
        }

        lastBackPressAt.current = now;
        showToast("Press back again to exit", "subtle");
        return true;
      },
    );

    return () => subscription.remove();
  }, [segments, showToast]);

  if (authGuard.blocked) return authGuard.element;

  return (
    <Tabs
      detachInactiveScreens={false}
      screenOptions={{
        headerShown: false,
        lazy: false,
        tabBarButton: TabButton,
        tabBarHideOnKeyboard: true,
        // Label in the same brand colour as the filled active icon.
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        sceneStyle: { backgroundColor: colors.background },
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          borderTopLeftRadius: radius.navTop,
          borderTopRightRadius: radius.navTop,
          overflow: "hidden",
          height: 74 + insets.bottom,
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 12),
        },
        animation: "fade",
        tabBarItemStyle: styles.tabItem,
        tabBarIconStyle: styles.tabIcon,
        tabBarLabelStyle: {
          ...typography.caption,
          fontSize: 11,
          lineHeight: 14,
          marginTop: 3,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused} name="home" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="attendance"
        options={{
          title: "Attendance",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused} name="attendance" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="customers"
        listeners={{
          tabPress: () => {
            void queryClient.prefetchInfiniteQuery({
              queryKey: queryKeys.customers.infiniteList(undefined),
              queryFn: ({ pageParam }) =>
                customersService.listPage({ page: pageParam as number, limit: PREFETCH_PAGE_SIZE }),
              initialPageParam: 1,
            });
          },
        }}
        options={{
          title: "Customers",
          href: "/customers",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused} name="customers" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="planning"
        options={{
          title: "DPR/Planning",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused} name="planning" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="expenses"
        listeners={{
          tabPress: () => {
            void queryClient.prefetchInfiniteQuery({
              queryKey: queryKeys.expenses.infiniteList({}),
              queryFn: ({ pageParam }) =>
                expensesApi.listPage({ page: pageParam as number, limit: PREFETCH_PAGE_SIZE }),
              initialPageParam: 1,
            });
          },
        }}
        options={{
          title: "Expenses",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused} name="expenses" color={color} />
          ),
        }}
      />
      <Tabs.Screen name="more" options={{ href: null }} />
    </Tabs>
  );
}

type TabButtonProps = Pick<
  PressableProps,
  "children" | "onLongPress" | "onPress" | "accessibilityLabel" | "testID"
> & {
  accessibilityState?: {
    selected?: boolean;
  };
};

function TabButton({
  children,
  onPress,
  onLongPress,
  accessibilityLabel,
  accessibilityState,
  testID,
}: TabButtonProps) {
  return (
    <AnimatedPressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={accessibilityState}
      android_ripple={{ color: "transparent", borderless: false }}
      onLongPress={onLongPress}
      onPress={onPress}
      scaleTo={1}
      opacityTo={0.6}
      style={styles.tabButton}
      testID={testID}
    >
      {children}
    </AnimatedPressable>
  );
}

const TAB_ICON_TRANSITION_MS = 180;

/**
 * Tab icon: outline at normal size when idle; filled in the brand colour and
 * bigger when active.
 */
function TabIcon({ focused, name, color }: { focused?: boolean; name: TabIconName; color: ColorValue }) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    const target = focused ? 1 : 0;
    // Springy pop when a tab becomes active, a quick settle when it is left.
    progress.value = reduceMotion
      ? target
      : focused
        ? withSpring(target, { damping: 11, stiffness: 240, mass: 0.7 })
        : withTiming(target, { duration: TAB_ICON_TRANSITION_MS });
  }, [focused, reduceMotion, progress]);

  // Icon: normal size when idle; the active one grows (23px -> ~28px) and lifts a little.
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -3 * progress.value }, { scale: 1 + progress.value * 0.22 }],
  }));
  // Soft brand-coloured glow that blooms behind the active icon.
  const glowStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: -3 * progress.value }, { scale: 0.4 + progress.value * 0.6 }],
  }));
  // Outline fades out while the filled shape fades in.
  const filledStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const outlineStyle = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));

  return (
    <View style={styles.iconWrap} collapsable={false}>
      <Animated.View style={[styles.glow, { backgroundColor: colors.softOrange }, glowStyle]} />
      <Animated.View style={iconStyle} collapsable={false}>
        <Animated.View style={outlineStyle} collapsable={false}>
          <TabBarIcon name={name} active={false} color={String(color)} cutColor={colors.card} size={23} />
        </Animated.View>
        <Animated.View style={[styles.iconLayer, filledStyle]} collapsable={false}>
          <TabBarIcon name={name} active color={colors.primary} cutColor={colors.softOrange} size={23} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabItem: {
    height: 58,
    paddingVertical: 0,
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  tabIcon: {
    marginTop: 0,
  },
  iconWrap: {
    width: 44,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  glow: {
    position: "absolute",
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  iconLayer: {
    position: "absolute",
    top: 0,
    left: 0,
  },
});
