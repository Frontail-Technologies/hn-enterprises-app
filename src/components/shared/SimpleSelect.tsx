import { Check, ChevronDown, Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';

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

  const handleOpenChange = (nextOpen: boolean) => {
    // Opening a list puts away the keyboard of the field that was being typed in.
    if (nextOpen) Keyboard.dismiss();
    if (!nextOpen) setQuery('');
    onOpenChange(nextOpen);
  };

  return (
    <>
      <Pressable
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

      <Sheet
        visible={open}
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

const styles = StyleSheet.create({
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
