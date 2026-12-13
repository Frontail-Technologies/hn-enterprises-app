import type { Ref } from 'react';
import { Text as RNText, TextInput as RNTextInput, type TextInputProps, type TextProps } from 'react-native';

/**
 * How far the phone's font size setting may enlarge the app's text. Above this the fixed line
 * heights clip text and headers, tab labels and buttons wrap or overflow; 1.3x still reads large.
 */
export const MAX_FONT_SCALE = 1.3;

/** React Native's Text with the app's font-size limit (used everywhere instead of react-native's). */
export function Text({ ref, ...props }: TextProps & { ref?: Ref<RNText> }) {
  return <RNText ref={ref} maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />;
}
// eslint-disable-next-line @typescript-eslint/no-redeclare -- the ref type, as react-native exports it
export type Text = RNText;

/** React Native's TextInput with the app's font-size limit. */
export function TextInput({ ref, ...props }: TextInputProps & { ref?: Ref<RNTextInput> }) {
  return <RNTextInput ref={ref} maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />;
}
// eslint-disable-next-line @typescript-eslint/no-redeclare -- the ref type, as react-native exports it
export type TextInput = RNTextInput;
