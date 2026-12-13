import { Pencil } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/AppText';
import Svg, { Circle, Path } from 'react-native-svg';

import { usePipeEditForm } from '@/components/customer-sections/LmcPipeEditForm';
import { Sheet } from '@/components/ui/Sheet';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useTheme } from '@/context/ThemeContext';
import type { CustomerRecord, LmcPipeRecord } from '@/types/customers';
import { formatDate } from '@/utils/format';

export function useLmcPipelinePanel(customer: CustomerRecord, onRefetch?: () => Promise<void>) {
  const { colors } = useTheme();
  const [editingPipeId, setEditingPipeId] = useState<string | null>(null);

  const pipeForm = usePipeEditForm(customer, editingPipeId ?? '', () => setEditingPipeId(null), onRefetch);

  const content = (
    <>
      <Text style={[styles.caption, { color: colors.muted }]}>All pipe records by diameter</Text>
      <View style={styles.pipeList}>
        {customer.lmcPipelineWork.pipeRecords.map((pipe) => {
          const updated = latestDate(pipe);
          return (
            <Pressable
              key={pipe.id}
              onPress={() => setEditingPipeId(pipe.id)}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${pipe.pipeSize} pipe`}
              style={({ pressed }) => [styles.pipeCard, { backgroundColor: colors.card }, pressed && { opacity: 0.84 }]}
            >
              <PipeEndIcon ink={colors.accent} accent={colors.primary} />
              <View style={styles.pipeCopy}>
                <Text style={[styles.pipeTitle, { color: colors.text }]}>{pipe.pipeSize}</Text>
                <Text style={[styles.pipeMeta, { color: colors.muted }]}>
                  Length: {formatLength(pipe.lengthMetres)}
                </Text>
                <Text style={[styles.pipeMeta, { color: colors.muted }]}>
                  {updated ? `Updated: ${formatDate(updated)}` : 'No dates yet'}
                </Text>
              </View>
              <PipeStatusPill pipe={pipe} />
              <View style={styles.editIcon}>
                <Pencil size={17} color={colors.accent} />
              </View>
            </Pressable>
          );
        })}
      </View>

      <Sheet
        visible={Boolean(editingPipeId)}
        onClose={() => setEditingPipeId(null)}
        title={pipeForm.pipe ? `${pipeForm.pipe.pipeSize} Pipe` : 'Pipe'}
        footer={pipeForm.footer}
        sentryName="lmc_pipe_edit"
      >
        {pipeForm.content}
      </Sheet>
    </>
  );

  return { content, footer: undefined };
}

/** Latest of the laying / testing / purging dates (yyyy-MM-dd strings sort by date). */
function latestDate(pipe: LmcPipeRecord) {
  return [pipe.layingDate, pipe.testingDate, pipe.purgingDate].filter(Boolean).sort().at(-1) ?? '';
}

function formatLength(value: string) {
  const metres = Number(value);
  return Number.isFinite(metres) && value !== '' ? `${metres.toLocaleString('en-IN')} m` : '0 m';
}

/** Pipe seen end-on: blue pipe wall, orange inner bore, on a soft disc. */
function PipeEndIcon({ ink, accent }: { ink: string; accent: string }) {
  return (
    <Svg width={44} height={44} viewBox="0 0 44 44">
      <Circle cx={22} cy={22} r={21} fill={ink} fillOpacity={0.1} />
      <Path d="M8 26h12v8H8z" fill={ink} />
      <Circle cx={26} cy={20} r={11} fill={ink} />
      <Circle cx={26} cy={20} r={6.5} fill={accent} />
      <Circle cx={26} cy={20} r={3} fill="#FFFFFF" fillOpacity={0.85} />
    </Svg>
  );
}

function PipeStatusPill({ pipe }: { pipe: LmcPipeRecord }) {
  const { colors } = useTheme();
  const status = getPipeDisplayStatus(pipe);
  const tone = getPipeTone(status, colors);

  return (
    <View style={[styles.statusPill, { backgroundColor: tone.background }]}>
      <Text style={[styles.statusText, { color: tone.color }]}>{status}</Text>
    </View>
  );
}

function getPipeDisplayStatus(pipe: LmcPipeRecord) {
  if (
    pipe.layingStatus === 'Not Required' &&
    pipe.testingStatus === 'Not Required' &&
    pipe.purgingStatus === 'Not Required'
  ) {
    return 'Not Required';
  }
  if (pipe.purgingStatus === 'Completed') return 'Completed';
  if (pipe.testingStatus === 'Passed') return 'Testing Done';
  if (pipe.layingStatus === 'Completed') return 'Laying';
  if (pipe.layingStatus === 'In Progress') return 'In Progress';
  return 'Pending';
}

function getPipeTone(status: string, colors: ReturnType<typeof useTheme>['colors']) {
  if (status === 'Completed') return { color: colors.green, background: colors.softGreen };
  if (status === 'In Progress' || status === 'Testing Done') return { color: colors.accent, background: colors.softBlue };
  if (status === 'Laying' || status === 'Pending') return { color: colors.primary, background: colors.softOrange };
  return { color: colors.muted, background: colors.softSlate };
}

const styles = StyleSheet.create({
  caption: {
    ...typography.caption,
    fontSize: 12,
    marginBottom: spacing.sm,
  },
  pipeList: {
    gap: spacing.sm,
  },
  pipeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.card,
    paddingVertical: spacing.md,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
  },
  pipeCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  pipeTitle: {
    ...typography.bodyMedium,
    fontSize: 17,
    lineHeight: 22,
  },
  pipeMeta: {
    ...typography.caption,
    fontSize: 12,
    lineHeight: 16,
  },
  statusPill: {
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  statusText: {
    ...typography.caption,
    fontSize: 11,
    lineHeight: 14,
  },
  editIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
