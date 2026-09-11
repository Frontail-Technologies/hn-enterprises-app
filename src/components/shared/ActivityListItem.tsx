import { router } from 'expo-router';
import { ClipboardList, FileText, Info, ReceiptText, TriangleAlert, UserRound, Wrench } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useTheme } from '@/context/ThemeContext';
import { guardNavigation } from '@/lib/navigation';
import {
  activityActorLabel,
  activityCustomerLabel,
  activityDisplayCategory,
  activityRoute,
  type ActivityDisplayCategory,
} from '@/lib/activity-presentation';
import type { ActivityEntry } from '@/types/activity';
import { getRelativeTime } from '@/utils/date';

export function ActivityListItem({ item }: { item: ActivityEntry }) {
  const { colors } = useTheme();
  const category = activityDisplayCategory(item.type);
  const tone = getCategoryTone(category, colors);
  const route = activityRoute(item);
  const customerLabel = activityCustomerLabel(item);
  const actorLabel = activityActorLabel(item);

  const body = (
    <View style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.iconWrap, { backgroundColor: tone.background }]}>
        <CategoryIcon category={category} color={tone.color} />
      </View>
      <View style={styles.copy}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {item.title}
        </Text>
        {item.description ? (
          <Text style={[styles.description, { color: colors.muted }]} numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}
        {customerLabel ? (
          <Text style={[styles.meta, { color: colors.text }]} numberOfLines={1}>
            {customerLabel}
          </Text>
        ) : null}
        <View style={styles.metaRow}>
          {actorLabel ? (
            <Text style={[styles.meta, { color: colors.muted }]} numberOfLines={1}>
              {actorLabel}
            </Text>
          ) : null}
          {item.project?.name ? (
            <Text style={[styles.meta, { color: colors.muted }]} numberOfLines={1}>
              · {item.project.name}
            </Text>
          ) : null}
        </View>
      </View>
      <Text style={[typography.caption, { color: colors.muted }]}>{getRelativeTime(item.occurredAt)}</Text>
    </View>
  );

  if (!route) return body;

  return (
    <Pressable
      onPress={() => guardNavigation(() => router.push(route))}
      style={({ pressed }) => pressed && { opacity: 0.7 }}
    >
      {body}
    </Pressable>
  );
}

function CategoryIcon({ category, color }: { category: ActivityDisplayCategory; color: string }) {
  if (category === 'Customer') return <UserRound size={18} color={color} />;
  if (category === 'Survey') return <FileText size={18} color={color} />;
  if (category === 'Work') return <Wrench size={18} color={color} />;
  if (category === 'DPR') return <ClipboardList size={18} color={color} />;
  if (category === 'Expense') return <ReceiptText size={18} color={color} />;
  if (category === 'Complaint') return <TriangleAlert size={18} color={color} />;
  return <Info size={18} color={color} />;
}

function getCategoryTone(category: ActivityDisplayCategory, colors: ReturnType<typeof useTheme>['colors']) {
  if (category === 'Survey') return { color: colors.accent, background: colors.softBlue };
  if (category === 'Customer') return { color: colors.accent, background: colors.softBlue };
  if (category === 'DPR') return { color: colors.green, background: '#DCFCE7' };
  if (category === 'Expense') return { color: colors.green, background: '#DCFCE7' };
  if (category === 'Complaint') return { color: '#B91C1C', background: '#FEE2E2' };
  if (category === 'System') return { color: colors.muted, background: '#F1F5F9' };
  return { color: colors.primary, background: colors.softOrange };
}

const styles = StyleSheet.create({
  row: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.md,
  },
  iconWrap: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...typography.bodyMedium,
    fontSize: 14,
    lineHeight: 19,
  },
  description: {
    ...typography.label,
    fontSize: 12,
    lineHeight: 17,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  meta: {
    ...typography.label,
    fontSize: 12,
    lineHeight: 16,
  },
});
