import { router } from 'expo-router';
import { ChevronRight, ClipboardList, FileText, Info, ReceiptText, TriangleAlert, UserRound, Wrench } from 'lucide-react-native';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/AppText';

import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useTheme } from '@/context/ThemeContext';
import { guardNavigation } from '@/lib/navigation';
import { activityDisplayCategory, activityRoute, type ActivityDisplayCategory } from '@/lib/activity-presentation';
import type { ActivityEntry } from '@/types/activity';
import { getRelativeTime } from '@/utils/date';

const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, ' ').trim();

/**
 * The description only when it adds something: the backend often repeats the
 * title and the customer ("Survey updated for NAME (BP)").
 */
function usefulDescription(item: ActivityEntry) {
  const text = item.description?.trim();
  if (!text) return null;
  const lower = normalize(text);
  if (lower.startsWith(normalize(item.title))) return null;
  if (item.customer?.name && lower.includes(normalize(item.customer.name))) return null;
  return text;
}

/** "NAME · BP" (customer), else the useful description. */
function subjectLine(item: ActivityEntry) {
  if (item.customer) {
    return [item.customer.name, item.customer.trBpNumber].filter(Boolean).join(' · ');
  }
  return usefulDescription(item);
}

/** "Arbaz · Project" (+ "for X" when done on someone's behalf). */
function whoWhereLine(item: ActivityEntry) {
  const who = item.actor?.name
    ? item.onBehalfOf?.name && item.onBehalfOf.name !== item.actor.name
      ? `${item.actor.name} for ${item.onBehalfOf.name}`
      : item.actor.name
    : null;
  return [who, item.project?.name].filter(Boolean).join(' · ');
}

/**
 * One activity: what happened, to whom, by whom and where, in three short
 * lines. Tapping opens the details (full text, exact time, changed sections)
 * with a button to the record.
 */
function ActivityListItemView({ item }: { item: ActivityEntry }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const category = activityDisplayCategory(item.type);
  const tone = getCategoryTone(category, colors);
  const subject = subjectLine(item);
  const whoWhere = whoWhereLine(item);

  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={({ pressed }) => pressed && { opacity: 0.75 }}>
        <View style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.iconWrap, { backgroundColor: tone.background }]}>
            <CategoryIcon category={category} color={tone.color} />
          </View>
          <View style={styles.copy}>
            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={[styles.time, { color: colors.muted }]}>{getRelativeTime(item.occurredAt)}</Text>
            </View>
            {subject ? (
              <Text style={[styles.subject, { color: colors.text }]} numberOfLines={1}>
                {subject}
              </Text>
            ) : null}
            {whoWhere ? (
              <Text style={[styles.meta, { color: colors.muted }]} numberOfLines={1}>
                {whoWhere}
              </Text>
            ) : null}
          </View>
          <ChevronRight size={16} color={colors.muted} style={styles.chevron} />
        </View>
      </Pressable>
      {open ? <ActivityDetailSheet item={item} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

const METADATA_LABEL: Record<string, string> = {
  sections: 'Sections changed',
  section: 'Section',
  completed: 'Marked complete',
  changeSummary: 'Changes',
  changedFields: 'Fields changed',
  count: 'Records',
  amount: 'Amount',
  status: 'Status',
  category: 'Category',
  stage: 'Stage',
  remarks: 'Remarks',
};

const humanize = (key: string) => METADATA_LABEL[key] ?? key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());

/** Readable value for a metadata field, or null when it isn't worth showing (ids, nested objects). */
function metadataValue(key: string, value: unknown): string | null {
  if (/id$|ids$/i.test(key) || key === 'mode') return null;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return key === 'amount' ? `₹${value.toLocaleString('en-IN')}` : String(value);
  if (typeof value === 'string') return value.trim() ? value.replace(/_/g, ' ') : null;
  if (Array.isArray(value) && value.every((part) => typeof part === 'string' || typeof part === 'number')) {
    return value.length ? value.map((part) => String(part).replace(/_/g, ' ')).join(', ') : null;
  }
  return null;
}

function ActivityDetailSheet({ item, onClose }: { item: ActivityEntry; onClose: () => void }) {
  const { colors } = useTheme();
  const route = activityRoute(item);
  const description = item.description?.trim();
  const rows: { label: string; value: string }[] = [];
  if (item.customer) rows.push({ label: 'Customer', value: [item.customer.name, item.customer.trBpNumber].filter(Boolean).join(' · ') });
  if (item.project?.name) rows.push({ label: 'Project', value: item.project.name });
  if (item.actor?.name) rows.push({ label: 'Done by', value: item.actor.name });
  if (item.onBehalfOf?.name && item.onBehalfOf.name !== item.actor?.name) rows.push({ label: 'On behalf of', value: item.onBehalfOf.name });
  rows.push({ label: 'When', value: `${formatExact(item.occurredAt)} (${getRelativeTime(item.occurredAt)})` });
  for (const [key, value] of Object.entries(item.metadata ?? {})) {
    const text = metadataValue(key, value);
    if (text) rows.push({ label: humanize(key), value: text });
  }

  return (
    <Sheet
      visible
      onClose={onClose}
      title={item.title}
      sentryName="activity-detail"
      footer={
        route ? (
          <Button
            label="Open"
            onPress={() => {
              onClose();
              guardNavigation(() => router.push(route));
            }}
          />
        ) : undefined
      }
    >
      <View style={styles.sheetBody}>
        {description ? <Text style={[typography.body, { color: colors.text }]}>{description}</Text> : null}
        <View style={[styles.detailCard, { borderColor: colors.border }]}>
          {rows.map((row, index) => (
            <View
              key={`${row.label}-${index}`}
              style={[styles.detailRow, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}
            >
              <Text style={[styles.detailLabel, { color: colors.muted }]}>{row.label}</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>{row.value}</Text>
            </View>
          ))}
        </View>
      </View>
    </Sheet>
  );
}

function formatExact(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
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
  if (category === 'DPR') return { color: colors.green, background: colors.softGreen };
  if (category === 'Expense') return { color: colors.green, background: colors.softGreen };
  if (category === 'Complaint') return { color: colors.red, background: colors.softRed };
  if (category === 'System') return { color: colors.muted, background: colors.softSlate };
  return { color: colors.primary, background: colors.softOrange };
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  iconWrap: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  title: { ...typography.bodyMedium, fontSize: 14, lineHeight: 19, flex: 1 },
  time: { ...typography.caption, fontSize: 11 },
  subject: { ...typography.label, fontSize: 13, lineHeight: 17 },
  meta: { ...typography.caption, fontSize: 12, lineHeight: 16 },
  chevron: { marginLeft: -4 },
  sheetBody: { gap: spacing.md, paddingBottom: spacing.md },
  detailCard: { borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: spacing.md },
  detailRow: { paddingVertical: spacing.sm, gap: 2 },
  detailLabel: { ...typography.caption, fontSize: 11 },
  detailValue: { ...typography.body, fontSize: 14 },
});

/** Memoised: list rows re-render only when their entry changes. */
export const ActivityListItem = memo(ActivityListItemView);
