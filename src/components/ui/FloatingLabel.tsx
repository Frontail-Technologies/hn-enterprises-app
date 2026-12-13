import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { Text } from '@/components/ui/AppText';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { typography } from '@/constants/typography';
import { useTheme } from '@/context/ThemeContext';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/** Height of a single-line field box that uses a floating label. */
export const FLOATING_FIELD_HEIGHT = 50;
const LABEL_SIZE = 12; // raised
const REST_SCALE = 15 / LABEL_SIZE; // resting label reads like the field text

/**
 * Material-style label for a field box (Input, select, date): rests inside
 * the box like a placeholder and slides up onto the border when `raised`
 * (focused / open / has a value). Place it as the last child of the box.
 */
export function FloatingLabel({
  label,
  required,
  raised,
  color,
  left = 10,
  multiline,
}: {
  label: string;
  required?: boolean;
  raised: boolean;
  /** Text colour (muted / brand when active / red on error). */
  color: string;
  left?: number;
  multiline?: boolean;
}) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const lift = useSharedValue(raised ? 1 : 0);

  useEffect(() => {
    lift.value = withTiming(raised ? 1 : 0, { duration: reduceMotion ? 0 : 170, easing: Easing.out(Easing.cubic) });
  }, [raised, reduceMotion, lift]);

  const restY = multiline ? 15 : FLOATING_FIELD_HEIGHT / 2 - 9;
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(lift.value, [0, 1], [restY, -9]) },
      { scale: interpolate(lift.value, [0, 1], [REST_SCALE, 1]) },
    ],
  }));
  // Only a thin strip behind the text where it crosses the border (a notch),
  // not a box: above the border the page shows through, like Material.
  const notchStyle = useAnimatedStyle(() => ({ opacity: lift.value }));

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, { left }, animatedStyle]}>
      <Animated.View style={[styles.notch, { backgroundColor: colors.card }, notchStyle]} />
      <Text style={[styles.text, { color }]} numberOfLines={1}>
        {label}
        {required ? <Text style={{ color: colors.red }}> *</Text> : null}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    maxWidth: '86%',
    paddingHorizontal: 4,
    transformOrigin: 'left center',
  },
  notch: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 7.5,
    height: 4,
  },
  text: {
    ...typography.label,
    fontSize: LABEL_SIZE,
    lineHeight: 16,
  },
});
