import { ReactNode, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { BottomSheetTextInput, useBottomSheetInternal } from '@gorhom/bottom-sheet';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useTheme } from '@/context/ThemeContext';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useScrollIntoViewOnFocus } from '@/hooks/useScrollIntoViewOnFocus';
import { InlineFieldError } from './InlineFieldError';

type InputProps = TextInputProps & {
  label?: string;
  required?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  onRightIconPress?: () => void;
  error?: string;
  /**
   * Material-style floating label (default when there's a label): the label
   * sits inside the box like a placeholder and slides up onto the border when
   * the field is focused or has a value. `false` keeps the label above the box.
   */
  floatingLabel?: boolean;
};

const FIELD_HEIGHT = 50;
const LABEL_SIZE = 12; // floated
const REST_SCALE = 15 / LABEL_SIZE; // resting label reads like the input text

export function Input({
  label,
  required,
  leftIcon,
  rightIcon,
  onRightIconPress,
  error,
  style,
  onFocus,
  onBlur,
  multiline,
  floatingLabel = true,
  placeholder,
  ...rest
}: InputProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const { ref, onFocus: scrollOnFocus } = useScrollIntoViewOnFocus();
  const [isFocused, setIsFocused] = useState(false);
  const insideSheet = useBottomSheetInternal(true) !== null;

  const floating = Boolean(label) && floatingLabel;
  const hasValue = Boolean(rest.value ?? rest.defaultValue);
  const raised = isFocused || hasValue;

  // 0 = resting inside the box, 1 = up on the border.
  const lift = useSharedValue(raised ? 1 : 0);
  useEffect(() => {
    lift.value = withTiming(raised ? 1 : 0, { duration: reduceMotion ? 0 : 170, easing: Easing.out(Easing.cubic) });
  }, [raised, reduceMotion, lift]);

  const restY = multiline ? 15 : FIELD_HEIGHT / 2 - 9;
  const labelStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(lift.value, [0, 1], [restY, -9]) },
      { scale: interpolate(lift.value, [0, 1], [REST_SCALE, 1]) },
    ],
  }));

  const accent = error ? colors.red : isFocused ? colors.primary : colors.muted;

  const fieldProps = {
    multiline,
    textAlignVertical: multiline ? ('top' as const) : undefined,
    style: [
      styles.input,
      multiline && styles.inputMultiline,
      floating && styles.inputFloating,
      { color: colors.text },
      leftIcon ? styles.inputWithLeftIcon : null,
      style,
    ],
    placeholderTextColor: colors.muted,
    // With a floating label the hint only shows once the label has moved up.
    placeholder: floating && !isFocused ? undefined : placeholder,
    onFocus: (event: Parameters<NonNullable<TextInputProps['onFocus']>>[0]) => {
      setIsFocused(true);
      if (!insideSheet) scrollOnFocus();
      onFocus?.(event);
    },
    onBlur: (event: Parameters<NonNullable<TextInputProps['onBlur']>>[0]) => {
      setIsFocused(false);
      onBlur?.(event);
    },
    ...rest,
  };

  return (
    <View style={[styles.wrapper, floating && styles.wrapperFloating]}>
      {label && !floating ? (
        <Text style={[styles.label, { color: colors.text }]}>
          {label}
          {required ? <Text style={{ color: colors.red }}> *</Text> : null}
        </Text>
      ) : null}
      <View
        style={[
          styles.inputRow,
          multiline && styles.inputRowMultiline,
          {
            backgroundColor: colors.card,
            borderColor: error ? colors.red : isFocused ? colors.primary : colors.border,
            borderWidth: error || isFocused ? 1.5 : 1,
          },
        ]}
      >
        {leftIcon ? <View style={styles.iconLeft}>{leftIcon}</View> : null}
        {insideSheet ? <BottomSheetTextInput {...fieldProps} /> : <TextInput ref={ref} {...fieldProps} />}
        {rightIcon ? (
          <Pressable style={styles.iconRight} onPress={onRightIconPress} hitSlop={6}>
            {rightIcon}
          </Pressable>
        ) : null}

        {floating ? (
          <Animated.View
            pointerEvents="none"
            style={[styles.floatingLabel, { left: leftIcon ? 40 : 10, backgroundColor: colors.card }, labelStyle]}
          >
            <Text style={[styles.floatingLabelText, { color: accent }]} numberOfLines={1}>
              {label}
              {required ? <Text style={{ color: colors.red }}> *</Text> : null}
            </Text>
          </Animated.View>
        ) : null}
      </View>
      <InlineFieldError message={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  // Room above the box for the raised label.
  wrapperFloating: {
    paddingTop: 2,
  },
  label: {
    ...typography.label,
    fontSize: 14,
    lineHeight: 18,
  },
  inputRow: {
    minHeight: FIELD_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.input,
  },
  inputRowMultiline: {
    minHeight: 92,
    alignItems: 'stretch',
  },
  input: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 14,
    ...typography.body,
  },
  inputFloating: {
    minHeight: FIELD_HEIGHT - 2,
  },
  inputMultiline: {
    minHeight: 88,
    paddingTop: 14,
    paddingBottom: 12,
  },
  inputWithLeftIcon: {
    paddingLeft: spacing.sm,
  },
  iconLeft: {
    paddingLeft: 14,
    width: 40,
  },
  iconRight: {
    alignSelf: 'stretch',
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingLabel: {
    position: 'absolute',
    top: 0,
    maxWidth: '86%',
    paddingHorizontal: 4,
    transformOrigin: 'left center',
  },
  floatingLabelText: {
    ...typography.label,
    fontSize: LABEL_SIZE,
    lineHeight: 16,
  },
});
