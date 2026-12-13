import { ReactNode, useState } from 'react';
import { Pressable, StyleSheet, TextInputProps, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/AppText';
import { BottomSheetTextInput, useBottomSheetInternal } from '@gorhom/bottom-sheet';

import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useTheme } from '@/context/ThemeContext';
import { useScrollIntoViewOnFocus } from '@/hooks/useScrollIntoViewOnFocus';
import { FLOATING_FIELD_HEIGHT, FloatingLabel } from './FloatingLabel';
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

const FIELD_HEIGHT = FLOATING_FIELD_HEIGHT;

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
  const { ref, onFocus: scrollOnFocus } = useScrollIntoViewOnFocus();
  const [isFocused, setIsFocused] = useState(false);
  const insideSheet = useBottomSheetInternal(true) !== null;

  const floating = Boolean(label) && floatingLabel;
  const hasValue = Boolean(rest.value ?? rest.defaultValue);
  const raised = isFocused || hasValue;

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

        {floating && label ? (
          <FloatingLabel
            label={label}
            required={required}
            raised={raised}
            color={accent}
            left={leftIcon ? 40 : 10}
            multiline={multiline}
          />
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
});
