import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/AppText';

import { WorkIcon } from '@/components/icons';
import { statWorkIcon } from '@/components/icons/statIconMap';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { Card } from '@/components/ui/Card';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useTheme } from '@/context/ThemeContext';
import { guardNavigation } from '@/lib/navigation';
import type { SupervisorStatTone } from '@/services/mobileStats';
import { formatCompactStatValue } from '@/utils/format';

export function formatStatValue(value: string) {
  const [primary] = value.split('/');
  // Shared stat-card overflow rule (R2): a raw large count (e.g. 125000)
  // must never be the thing that breaks this card's layout - compact it.
  return formatCompactStatValue(primary?.trim() || value);
}

type StatSummaryCardProps = {
  id: string;
  label: string;
  value: string;
  tone: SupervisorStatTone;
  /** Project filter to carry into the detail list. */
  projectId?: string;
};

export function StatSummaryCard({ id, label, value, tone, projectId }: StatSummaryCardProps) {
  const { colors } = useTheme();
  const accentColor = getAccentColor(tone, colors);

  return (
    <AnimatedPressable
      onPress={() => guardNavigation(() => router.push({ pathname: '/stats/[type]', params: projectId ? { type: id, projectId } : { type: id } }))}
      scaleTo={0.99}
      style={styles.pressable}
    >
      <Card style={styles.card}>
        {/* Same icon and colour for this work on every screen. */}
        <View style={styles.top}>
          <WorkIcon name={statWorkIcon(id)} size={28} />
          <Text
            style={[styles.value, { color: accentColor }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {formatStatValue(value)}
          </Text>
        </View>
        {/* Label pinned to the bottom so labels line up across the grid. */}
        <Text style={[styles.label, { color: colors.muted }]} numberOfLines={2}>
          {label}
        </Text>
      </Card>
    </AnimatedPressable>
  );
}

function getAccentColor(tone: SupervisorStatTone, colors: ReturnType<typeof useTheme>['colors']) {
  if (tone === 'red') return colors.red;
  if (tone === 'green') return colors.green;
  if (tone === 'orange') return colors.primary;
  return colors.blue;
}


const styles = StyleSheet.create({
  // Sizing comes entirely from the parent StatGrid cell (flex: 1 +
  // minWidth: 0) - no fixed/percentage width here, so this card can never
  // be the thing that overflows a narrow screen.
  pressable: {
    flex: 1,
    minWidth: 0,
  },
  card: {
    flex: 1,
    minHeight: 106,
    justifyContent: 'space-between',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.sm,
  },
  top: {
    gap: spacing.xs,
  },
  label: {
    ...typography.label,
    fontSize: 11,
    lineHeight: 14,
  },
  value: {
    width: '100%',
    flexShrink: 1,
    fontFamily: typography.h1.fontFamily,
    fontSize: 24,
    lineHeight: 28,
    fontVariant: ['tabular-nums'],
  },
});
