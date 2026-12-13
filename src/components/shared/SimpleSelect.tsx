import { Check, ChevronDown, Search } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { Keyboard, Modal, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useTheme } from '@/context/ThemeContext';
import { EmptyState } from '../ui/EmptyState';
import { ErrorState } from '../ui/ErrorState';
import { FLOATING_FIELD_HEIGHT, FloatingLabel } from '../ui/FloatingLabel';
import { Input } from '../ui/Input';
import { Sheet } from '../ui/Sheet';
import { Skeleton } from '../ui/Skeleton';

type SimpleSelectOption<T extends string> = {
  label: string;
  value: T;
};

type SimpleSelectProps<T extends string> = {
  label: string;
  /** Red star after the label (mandatory field). */
  required?: boolean;
  value: T;
  options: SimpleSelectOption<T>[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (value: T) => void;
  searchable?: boolean;
  disabled?: boolean;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  emptyLabel?: string;
  compact?: boolean;
  borderless?: boolean;
};

export function SimpleSelect<T extends string>({
  label,
  required = false,
  value,
  options,
  open,
  onOpenChange,
  onChange,
  searchable = false,
  disabled = false,
  loading = false,
  error = false,
  onRetry,
  emptyLabel,
  compact = false,
  borderless = false,
}: SimpleSelectProps<T>) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const selected = options.find((option) => option.value === value);
  const shown = selected?.label ?? value;

  const visibleOptions = useMemo(() => {
    if (!searchable) return options;
    const normalized = query.trim().toLowerCase();
    if (!normalized) return options;
    return options.filter((option) => option.label.toLowerCase().includes(normalized));
  }, [options, query, searchable]);

  // Short lists open as a dropdown under the field; long or searchable ones as a sheet.
  const asDropdown = !searchable && !loading && !error && options.length > 0 && options.length <= DROPDOWN_MAX_OPTIONS;
  const triggerRef = useRef<View>(null);
  const [anchor, setAnchor] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const handleOpenChange = (nextOpen: boolean) => {
    // Opening a list puts away the keyboard of the field that was being typed in.
    if (nextOpen) Keyboard.dismiss();
    if (!nextOpen) {
      setQuery('');
      setMenuHeight(0);
    }
    if (nextOpen && asDropdown && triggerRef.current) {
      triggerRef.current.measureInWindow((x, y, width, height) => {
        setAnchor({ x, y, width, height });
        onOpenChange(true);
      });
      return;
    }
    onOpenChange(nextOpen);
  };

  // Measured once drawn (labels may wrap to two lines); until then it's hidden.
  const [menuHeight, setMenuHeight] = useState(0);
  // At least DROPDOWN_MIN_WIDTH wide (small triggers such as Appearance), kept
  // inside the screen edges.
  const menuWidth = anchor ? Math.min(Math.max(anchor.width, DROPDOWN_MIN_WIDTH), window.width - 2 * DROPDOWN_EDGE) : 0;
  const menuLeft = anchor
    ? anchor.x + menuWidth <= window.width - DROPDOWN_EDGE
      ? anchor.x
      : Math.max(DROPDOWN_EDGE, Math.min(anchor.x + anchor.width, window.width - DROPDOWN_EDGE) - menuWidth)
    : 0;
  // Below the field, or above it when there isn't room; never past the status
  // bar or the gesture bar.
  const spaceBottom = window.height - insets.bottom - DROPDOWN_EDGE;
  const below = anchor ? anchor.y + anchor.height + 4 : 0;
  const menuTop = anchor
    ? below + menuHeight <= spaceBottom
      ? below
      : Math.max(insets.top + DROPDOWN_EDGE, Math.min(anchor.y - menuHeight - 4, spaceBottom - menuHeight))
    : 0;

  return (
    <>
      <Pressable
        ref={triggerRef}
        disabled={disabled}
        onPress={() => handleOpenChange(true)}
        style={({ pressed }) => [
          styles.trigger,
          compact && styles.triggerCompact,
          {
            backgroundColor: disabled ? colors.background : colors.card,
            borderColor: open && !compact ? colors.primary : colors.border,
            borderWidth: borderless ? 0 : open && !compact ? 1.5 : 1,
          },
          pressed && !disabled && { opacity: 0.82 },
        ]}
      >
        {compact ? (
          <Text style={[styles.compactValue, { color: disabled ? colors.muted : colors.text }]} numberOfLines={1}>
            {selected?.label ?? value}
          </Text>
        ) : (
          <View style={styles.triggerCopy}>
            <Text style={[styles.value, { color: disabled ? colors.muted : colors.text }]} numberOfLines={1}>
              {shown}
            </Text>
          </View>
        )}
        <ChevronDown size={17} color={open ? colors.primary : colors.muted} />
        {compact ? null : (
          <FloatingLabel
            label={label}
            required={required}
            raised={Boolean(shown) || open}
            color={open ? colors.primary : colors.muted}
          />
        )}
      </Pressable>

      {asDropdown ? (
        <Modal visible={open && Boolean(anchor)} transparent animationType="fade" onRequestClose={() => handleOpenChange(false)} statusBarTranslucent>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => handleOpenChange(false)} accessibilityLabel="Close list" />
          {anchor ? (
            <View
              onLayout={(event) => setMenuHeight(event.nativeEvent.layout.height)}
              style={[
                styles.menu,
                {
                  top: menuTop,
                  left: menuLeft,
                  width: menuWidth,
                  maxHeight: window.height - insets.top - insets.bottom - 2 * DROPDOWN_EDGE,
                  opacity: menuHeight ? 1 : 0,
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              {options.map((option) => {
                const active = option.value === value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => {
                      onChange(option.value);
                      handleOpenChange(false);
                    }}
                    style={({ pressed }) => [
                      styles.menuRow,
                      active && { backgroundColor: colors.softOrange },
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <Text style={[styles.optionText, { color: active ? colors.primary : colors.text }]} numberOfLines={2}>
                      {option.label}
                    </Text>
                    {active ? <Check size={17} color={colors.primary} /> : null}
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </Modal>
      ) : null}

      <Sheet
        visible={open && !asDropdown}
        onClose={() => handleOpenChange(false)}
        title={label}
        snapPoints={searchable ? ['70%'] : undefined}
      >
        {loading ? (
          <View style={styles.stateBlock}>
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} height={50} borderRadius={radius.sm} />
            ))}
          </View>
        ) : error ? (
          <ErrorState title="Couldn't load options" description="Check your connection and try again." onRetry={onRetry} />
        ) : options.length === 0 ? (
          <EmptyState title={emptyLabel ?? 'No options available'} />
        ) : (
        <View style={styles.optionsWrap}>
          {searchable ? (
            <Input
              placeholder={`Search ${label.toLowerCase()}`}
              value={query}
              onChangeText={setQuery}
              leftIcon={<Search size={18} color={colors.muted} />}
            />
          ) : null}
          {visibleOptions.length === 0 ? (
            <EmptyState title="No matching options" description="Try a different search." />
          ) : (
            <View style={styles.options}>
              {visibleOptions.map((option) => {
                const active = option.value === value;

                return (
                  <Pressable
                    key={option.value}
                    onPress={() => {
                      onChange(option.value);
                      handleOpenChange(false);
                    }}
                    style={({ pressed }) => [
                      styles.option,
                      { borderBottomColor: colors.border, backgroundColor: active ? colors.softOrange : 'transparent' },
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <Text style={[styles.optionText, { color: active ? colors.primary : colors.text }]} numberOfLines={2}>
                      {option.label}
                    </Text>
                    {active ? <Check size={18} color={colors.primary} /> : null}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
        )}
      </Sheet>
    </>
  );
}

/** Lists up to this long (and not searchable) open as a dropdown, longer ones as a sheet. */
const DROPDOWN_MAX_OPTIONS = 6;
const DROPDOWN_ROW_HEIGHT = 46;
const DROPDOWN_MIN_WIDTH = 200;
/** Gap kept between the dropdown and the screen edges / system bars. */
const DROPDOWN_EDGE = 8;

const styles = StyleSheet.create({
  menu: {
    position: 'absolute',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.input,
    paddingVertical: 4,
    overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#0F172A', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.14, shadowRadius: 14 },
      android: { elevation: 8 },
      default: {},
    }),
  },
  menuRow: {
    minHeight: DROPDOWN_ROW_HEIGHT,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 14,
  },
  trigger: {
    minHeight: FLOATING_FIELD_HEIGHT,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    borderRadius: radius.input,
    paddingHorizontal: 14,
  },
  triggerCompact: {
    minHeight: 42,
    paddingHorizontal: spacing.md,
  },
  triggerCopy: {
    flex: 1,
    gap: 2,
  },
  compactValue: {
    ...typography.label,
    flex: 1,
    fontSize: 13,
  },
  label: {
    ...typography.caption,
    fontSize: 11,
    lineHeight: 14,
  },
  value: {
    ...typography.body,
    fontSize: 15,
  },
  optionsWrap: {
    gap: spacing.sm,
  },
  options: {
    gap: 0,
  },
  stateBlock: {
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  option: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.sm,
  },
  optionText: {
    ...typography.body,
    flex: 1,
  },
});
