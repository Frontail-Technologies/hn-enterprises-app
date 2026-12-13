import { useState } from 'react';
import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { Plus, Trash2 } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/AppText';

import { EvidenceUploader } from '@/components/shared/EvidenceUploader';
import { FormStateBanner } from '@/components/shared/FormStateBanner';
import { QuantityFieldRow } from '@/components/shared/QuantityFieldRow';
import { SectionBodySkeleton } from '@/components/shared/SectionBodySkeleton';
import { SectionFormFooter } from '@/components/shared/SectionFormFooter';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Sheet } from '@/components/ui/Sheet';
import { Input } from '@/components/ui/Input';
import { spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useDraftForm } from '@/hooks/useDraftForm';
import { useFittingMaterialsQuery, useMdpeMaterialsQuery, useUpdateFittingsAccessoriesMutation } from '@/queries';
import { materialKey, materialQty } from '@/utils/fittings';
import { isEvidenceDirty } from '@/utils/evidenceSnapshot';
import { normalizeError } from '@/utils/normalizeError';
import type { CustomerRecord } from '@/types/customers';
import type { EvidenceFile } from '@/types/evidence';

export function useFittingsAccessoriesPanel(customer: CustomerRecord, onRefetch?: () => Promise<void>) {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const updateFittingsAccessoriesMutation = useUpdateFittingsAccessoriesMutation(customer.id);
  const fallback = customer.fittingsAccessories ?? { materials: {}, fittingsOneAndHalfInch: '', fittingsTwoInch: '', remarks: '', evidence: [] as EvidenceFile[] };
  const { evidence: fallbackEvidenceRaw, ...fallbackValues } = { remarks: '', ...fallback };
  const fallbackEvidence = fallbackEvidenceRaw ?? [];
  const { values, updateField, clearDraft, draftState, loadingDraft, isDirty: valuesDirty } = useDraftForm(`customer:${customer.id}:fittings-list`, fallbackValues);
  const [evidence, setEvidence] = useState<EvidenceFile[]>(fallbackEvidence);
  const [initialEvidence, setInitialEvidence] = useState<EvidenceFile[]>(fallbackEvidence);
  const [picking, setPicking] = useState(false);
  const isDirty = valuesDirty || isEvidenceDirty(evidence, initialEvidence);
  const materials = values.materials ?? {};
  const names = Object.keys(materials).sort((a, b) => a.localeCompare(b));

  const setQty = (name: string, qty: string) => updateField('materials', { ...materials, [name]: qty });
  const remove = (name: string) => {
    const next = { ...materials };
    delete next[name];
    updateField('materials', next);
  };

  const submit = async () => {
    if (!isDirty) return;

    try {
      const updated = await updateFittingsAccessoriesMutation.mutateAsync({
        materials,
        fittingsOneAndHalfInch: values.fittingsOneAndHalfInch,
        fittingsTwoInch: values.fittingsTwoInch,
        evidence,
      });
      setInitialEvidence(updated.fittingsAccessories?.evidence ?? []);
      await clearDraft();
      await onRefetch?.();
      showToast('Fittings submitted', 'success');
    } catch (error) {
      console.error('[FittingsAccessoriesPanel] submit failed', { customerId: customer.id, evidenceCount: evidence.length, error });
      const message = normalizeError(error, 'Unable to submit fittings');
      showToast(message, 'error');
    }
  };

  const content = loadingDraft ? (
    <SectionBodySkeleton />
  ) : (
    <View style={styles.sections}>
      <FormStateBanner state={draftState} />

      <Card style={styles.formCard}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Fittings & Accessories</Text>
        {names.length ? (
          names.map((name) => (
            <View key={name} style={styles.materialRow}>
              <View style={styles.materialQty}>
                <QuantityFieldRow label={name} value={materials[name] ?? ''} onChangeText={(value) => setQty(name, value)} />
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${name}`} onPress={() => remove(name)} hitSlop={8} style={styles.removeButton}>
                <Trash2 size={18} color={colors.red} />
              </Pressable>
            </View>
          ))
        ) : (
          <Text style={[typography.caption, { color: colors.muted }]}>No fittings yet. Add them from the stock list.</Text>
        )}
        <Button label="Add material" variant="outline" icon={<Plus size={18} color={colors.text} />} onPress={() => setPicking(true)} />
      </Card>

      <Card style={styles.formCard}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Other</Text>
        <QuantityFieldRow label="1.5 inch fittings quantity" value={values.fittingsOneAndHalfInch} onChangeText={(value) => updateField('fittingsOneAndHalfInch', value)} />
        <QuantityFieldRow label="2 inch fittings quantity" value={values.fittingsTwoInch} onChangeText={(value) => updateField('fittingsTwoInch', value)} />
      </Card>

      <Card style={styles.formCard}>
        <Input label="Remarks" value={values.remarks ?? ''} onChangeText={(value) => updateField('remarks', value)} />
        <EvidenceUploader
          title="Fittings Evidence"
          initialFiles={fallbackEvidence}
          module="customers"
          recordId={customer.id}
          onChange={setEvidence}
          deferUpload
        />
      </Card>

      <MaterialPickerSheet
        visible={picking}
        taken={names}
        onClose={() => setPicking(false)}
        onPick={(name) => {
          setPicking(false);
          if (!materialQty(materials, name)) updateField('materials', { ...materials, [name]: '1' });
        }}
      />
    </View>
  );

  const footer = (
    <SectionFormFooter onSubmit={submit} isSubmitting={updateFittingsAccessoriesMutation.isPending} disabled={!isDirty} />
  );

  return { content, footer };
}

/** Pick a stock material (search by name). `kind` "mdpe": the MDPE fittings list. */
export function MaterialPickerSheet({ visible, taken, onClose, onPick, kind = 'gi' }: { visible: boolean; taken: string[]; onClose: () => void; onPick: (name: string) => void; kind?: 'gi' | 'mdpe' }) {
  const { colors } = useTheme();
  const [search, setSearch] = useState('');
  const gi = useFittingMaterialsQuery(kind === 'gi');
  const mdpe = useMdpeMaterialsQuery(kind === 'mdpe');
  const { data = [], isLoading, isError } = kind === 'mdpe' ? mdpe : gi;
  const takenKeys = new Set(taken.map(materialKey));
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = data.filter((item) => !takenKeys.has(materialKey(item.name)) && words.every((word) => item.name.toLowerCase().includes(word)));

  return (
    <Sheet visible={visible} onClose={onClose} title="Add material" snapPoints={['85%']} sentryName="FittingMaterialPicker">
      <View style={styles.pickerBody}>
        <BottomSheetTextInput
          value={search}
          onChangeText={setSearch}
          placeholder={kind === 'mdpe' ? 'Search (saddle 63, coupler 32...)' : 'Search (tee, nipple 3/4, gutka...)'}
          placeholderTextColor={colors.muted}
          style={[styles.search, { color: colors.text, borderColor: colors.border, backgroundColor: colors.card }]}
        />
        {isLoading ? (
          <Text style={[typography.caption, { color: colors.muted }]}>Loading the stock list...</Text>
        ) : isError ? (
          <Text style={[typography.caption, { color: colors.red }]}>Could not load the stock list.</Text>
        ) : rows.length ? (
          rows.map((item) => (
            <Pressable key={item.id} accessibilityRole="button" onPress={() => onPick(item.name)} style={[styles.pickRow, { borderColor: colors.border }]}>
              <Text style={[typography.body, { color: colors.text }]}>{item.name}</Text>
              <Text style={[typography.caption, { color: colors.muted }]}>{[item.category, item.unit].filter(Boolean).join(' · ')}</Text>
            </Pressable>
          ))
        ) : (
          <Text style={[typography.caption, { color: colors.muted }]}>Nothing found in the stock list.</Text>
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  sections: {
    gap: spacing.md,
  },
  formCard: {
    gap: spacing.md,
    padding: spacing.sm,
  },
  materialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  materialQty: {
    flex: 1,
  },
  removeButton: {
    padding: spacing.xs,
  },
  pickerBody: {
    gap: spacing.xs,
    paddingBottom: spacing.xl,
  },
  search: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.xs,
  },
  pickRow: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.sm,
    gap: 2,
  },
  sectionTitle: {
    ...typography.bodyMedium,
    fontSize: 16,
    lineHeight: 21,
  },
});
