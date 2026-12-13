import {
  Children,
  PropsWithChildren,
  ReactNode,
  isValidElement,
  useCallback,
  useMemo,
  useState,
} from "react";
import {
  Keyboard,
  LayoutChangeEvent,
  Platform,
  RefreshControl,
  StyleProp,
  StyleSheet,
  TouchableWithoutFeedback,
  View,
  ViewStyle,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Edge, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { pagePadding, spacing } from "@/constants/spacing";
import { ScrollIntoViewProvider } from "@/context/ScrollIntoViewContext";
import { useTheme } from "@/context/ThemeContext";
import { useResponsive } from "@/hooks/useResponsive";
import { Reveal, getChildFlexStyle } from "./Reveal";

type ContentInset = "page" | "compact" | "none";

const CONTENT_INSET: Record<ContentInset, number> = {
  page: pagePadding,
  compact: 8,
  none: 0,
};

/**
 * Horizontal inset of a screen's body, for content that sits in the sticky
 * header group (e.g. a filter under the AppHeader) so it lines up with the body.
 */
export const SCREEN_INSET = CONTENT_INSET;

/**
 * Space under the last item of a scrolling tab screen so it clears the bottom
 * tab bar comfortably (same idea as udharipay's getTabBarInset).
 */
export const TAB_BAR_CONTENT_SPACE = spacing.xxl * 2;

type ScreenProps = PropsWithChildren<{
  scroll?: boolean;
  edges?: Edge[];
  contentStyle?: StyleProp<ViewStyle>;
  contentInset?: ContentInset;
  refreshable?: boolean;
  onRefresh?: () => void | Promise<void>;
  tabBarAware?: boolean;
  /** A tap on the page background (not on a button / input), e.g. to close a header row. */
  onBackgroundPress?: () => void;
  stickyHeader?: boolean;
  bottomAccessory?: ReactNode;
  revealContent?: boolean;
}>;

export function Screen({
  children,
  scroll = false,
  edges = ["top", "bottom"],
  contentStyle,
  contentInset = "compact",
  refreshable = true,
  onRefresh,
  tabBarAware,
  onBackgroundPress,
  stickyHeader = true,
  bottomAccessory,
  revealContent = true,
}: ScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [footerHeight, setFooterHeight] = useState(0);
  // Scrolling tab screens: room under the last item. Non-scrolling ones host
  // their own list (FlashList / ScrollView), which owns its bottom space, so
  // the body adds none: padding there showed as a band that cut the list off.
  const tabBarAwarePadding = tabBarAware ? TAB_BAR_CONTENT_SPACE : 0;
  // Tablets: the body keeps a readable width, centred (the header stays full width). Full-bleed
  // screens (inset "none": map, camera) keep the whole width.
  const { width, contentMaxWidth } = useResponsive();
  const tabletInset = contentMaxWidth && contentInset !== "none" ? (width - contentMaxWidth) / 2 : 0;
  const horizontalInset = Math.max(CONTENT_INSET[contentInset], tabletInset);

  const contentChildren = useMemo(() => Children.toArray(children), [children]);
  const shouldStickFirstChild =
    stickyHeader && isHeaderLike(contentChildren[0]);
  const headerChild = shouldStickFirstChild ? contentChildren[0] : null;
  const bodyChildren = shouldStickFirstChild
    ? contentChildren.slice(1)
    : contentChildren;

  const safeEdges = edges.filter((edge) => {
    if (tabBarAware && edge === "bottom") return false;
    // A footer paints the area behind the gesture bar itself (no two-tone strip).
    if (bottomAccessory && edge === "bottom") return false;
    if (shouldStickFirstChild && edge === "top") return false;
    return true;
  });

  const scrollBottomPadding = Math.max(
    tabBarAwarePadding,
    bottomAccessory ? footerHeight + spacing.lg : 0,
  );
  const bottomPadding = scroll ? scrollBottomPadding : 0;

  const revealedChildren = useMemo(
    () =>
      revealContent
        ? bodyChildren.map((child, i) => (
            <Reveal
              // The child's own key (from Children.toArray) stays the same when a
              // sibling above appears / disappears; an index key would hand a
              // mounted wrapper to a different child.
              key={isValidElement(child) && child.key != null ? child.key : i}
              index={i}
              style={getChildFlexStyle(child)}
            >
              {child}
            </Reveal>
          ))
        : bodyChildren,
    [bodyChildren, revealContent],
  );

  const canRefresh = refreshable && Boolean(onRefresh);
  const handleRefresh = useCallback(async () => {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }, [onRefresh]);

  const handleFooterLayout = useCallback((event: LayoutChangeEvent) => {
    setFooterHeight(event.nativeEvent.layout.height);
  }, []);


  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={safeEdges}
    >
      <View style={styles.flex}>
        {headerChild ? <View>{headerChild}</View> : null}
        {/* The keyboard-aware scroll view scrolls focused inputs into view itself. */}
        <ScrollIntoViewProvider value={null}>
          {scroll ? (
            // Tap-outside-to-dismiss (canonical RN pattern): wrapping the
            // whole ScrollView means a tap anywhere in the visible scroll
            // area (including empty space below short content) that isn't
            // claimed by a touchable child closes the keyboard. A tap on a
            // real Button/Input is claimed by that child first -
            // keyboardShouldPersistTaps="handled" below lets it fire
            // immediately, with no swallowed first tap.
            <TouchableWithoutFeedback
              onPress={() => {
                Keyboard.dismiss();
                onBackgroundPress?.();
              }}
              accessible={false}
            >
              <KeyboardAwareScrollView
                bottomOffset={spacing.xl}
                style={styles.flex}
                contentContainerStyle={[
                  styles.growContent,
                  { paddingHorizontal: horizontalInset },
                  shouldStickFirstChild && styles.headerGap,
                  contentStyle,
                  bottomPadding > 0 && { paddingBottom: bottomPadding },
                ]}
                refreshControl={
                  canRefresh ? (
                    <RefreshControl
                      refreshing={refreshing}
                      onRefresh={handleRefresh}
                      tintColor={colors.primaryDark}
                      colors={[colors.primaryDark]}
                      progressBackgroundColor={colors.card}
                    />
                  ) : undefined
                }
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
              >
                {revealedChildren}
              </KeyboardAwareScrollView>
            </TouchableWithoutFeedback>
          ) : (
            // No TouchableWithoutFeedback here (unlike the `scroll` branch
            // above): this View is a bare passthrough for content that
            // manages its own gestures/scrolling (e.g. the Customer
            // workspace's PagerView + per-page ScrollView). Unlike
            // ScrollView, a third-party native view like PagerView does not
            // participate in RN's JS responder system, so any ancestor that
            // claims the responder (as Touchable* does on touch-start)
            // starves its native pan/scroll recognizers of touches - this
            // silently broke both pager swipe and nested-page scrolling.
            <View
              style={[
                styles.flex,
                { paddingHorizontal: horizontalInset },
                shouldStickFirstChild && styles.headerGap,
                contentStyle,
                bottomPadding > 0 && { paddingBottom: bottomPadding },
              ]}
            >
              {revealedChildren}
            </View>
          )}
        </ScrollIntoViewProvider>
        {bottomAccessory ? (
          <View
            onLayout={handleFooterLayout}
            style={
              edges.includes("bottom")
                ? { paddingBottom: insets.bottom, backgroundColor: colors.surface }
                : undefined
            }
          >
            {bottomAccessory}
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

function isHeaderLike(child: ReactNode) {
  if (!isValidElement(child)) return false;
  const type = child.type as { isStickyHeader?: boolean } | null;
  return type?.isStickyHeader === true;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  headerGap: {
    paddingTop: spacing.md,
  },
  growContent: {
    flexGrow: 1,
  },
});
