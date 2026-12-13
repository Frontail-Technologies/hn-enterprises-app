import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/AppText';

import { EvidenceUploader } from '@/components/shared/EvidenceUploader';
import { FormStateBanner } from '@/components/shared/FormStateBanner';
import { QuantityFieldRow } from '@/components/shared/QuantityFieldRow';
import { SectionBodySkeleton } from '@/components/shared/SectionBodySkeleton';
import { SectionFormFooter } from '@/components/shared/SectionFormFooter';
import { Card } from '@/components/ui/Card';
import { DateField } from '@/components/ui/DateField';
import { Input } from '@/components/ui/Input';
import { spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useDraftForm } from '@/hooks/useDraftForm';
import { useUpdateGiMeasurementsMutation } from '@/queries';
import { isEvidenceDirty } from '@/utils/evidenceSnapshot';
import { normalizeError } from '@/utils/normalizeError';
import type { CustomerRecord } from '@/types/customers';
import type { EvidenceFile } from '@/types/evidence';

export function useGiMeasurementsPanel(customer: CustomerRecord, onRefetch?: () => Promise<void>) {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const updateGiMeasurementsMutation = useUpdateGiMeasurementsMutation(customer.id);
  const gi = customer.giMeasurements ?? {
    tfToRegulator: '',
    inlet: '',
    outlet: '',
    totalGiPipeHalfInch: '',
    giPipeThreeQuarterInch: '',
    giPipeOneInch: '',
    giPipeOneAndHalfInch: '',
    giPipeTwoInch: '',
  };
  const [evidence, setEvidence] = useState<EvidenceFile[]>(gi.evidence ?? []);
  const [initialEvidence, setInitialEvidence] = useState<EvidenceFile[]>(gi.evidence ?? []);
  const { values, updateField, clearDraft, draftState, loadingDraft, isDirty: valuesDirty } = useDraftForm(`customer:${customer.id}:gi`, {
    tfToRegulator: gi.tfToRegulator,
    inlet: gi.inlet,
    outlet: gi.outlet,
    totalGiPipeHalfInch: gi.totalGiPipeHalfInch,
    giPipeThreeQuarterInch: gi.giPipeThreeQuarterInch,
    giPipeOneInch: gi.giPipeOneInch,
    giPipeOneAndHalfInch: gi.giPipeOneAndHalfInch,
    giPipeTwoInch: gi.giPipeTwoInch,
    giTestingDate: gi.giTestingDate ?? '',
    giTestTime1: gi.giTestTime1 ?? '',
    giTestPressure1: gi.giTestPressure1 ?? '',
    giTestTime2: gi.giTestTime2 ?? '',
    giTestPressure2: gi.giTestPressure2 ?? '',
    giTestTime3: gi.giTestTime3 ?? '',
    giTestPressure3: gi.giTestPressure3 ?? '',
    giTestTime4: gi.giTestTime4 ?? '',
    giTestPressure4: gi.giTestPressure4 ?? '',
    commonRiserLength: gi.commonRiserLength ?? '',
    commonRiserHouses: gi.commonRiserHouses ?? '',
    commonRiserPerHouse: gi.commonRiserPerHouse ?? '',
    extraGiAbove10Metres: customer.isolationFittings.extraGiAbove10Metres ?? '',
    remarks: '',
  });
  const isDirty = valuesDirty || isEvidenceDirty(evidence, initialEvidence);

  const submit = async () => {
    if (!isDirty) return;

    try {
      const updated = await updateGiMeasurementsMutation.mutateAsync( {
        tfToRegulator: values.tfToRegulator,
        inlet: values.inlet,
        outlet: values.outlet,
        totalGiPipeHalfInch: values.totalGiPipeHalfInch,
        giPipeThreeQuarterInch: values.giPipeThreeQuarterInch,
        giPipeOneInch: values.giPipeOneInch,
        giPipeOneAndHalfInch: values.giPipeOneAndHalfInch,
        giPipeTwoInch: values.giPipeTwoInch,
        giTestingDate: values.giTestingDate,
        giTestTime1: values.giTestTime1,
        giTestPressure1: values.giTestPressure1,
        giTestTime2: values.giTestTime2,
        giTestPressure2: values.giTestPressure2,
        giTestTime3: values.giTestTime3,
        giTestPressure3: values.giTestPressure3,
        giTestTime4: values.giTestTime4,
        giTestPressure4: values.giTestPressure4,
        commonRiserLength: values.commonRiserLength,
        commonRiserHouses: values.commonRiserHouses,
        commonRiserPerHouse: values.commonRiserPerHouse,
        evidence,
        approvalStatus: 'submitted',
      });
      setInitialEvidence(updated.giMeasurements.evidence ?? []);
      await clearDraft();
      await onRefetch?.();
      showToast('GI measurements submitted', 'success');
    } catch (error) {
      console.error('[GiMeasurementsPanel] submit failed', { customerId: customer.id, evidenceCount: evidence.length, error });
      const message = normalizeError(error, 'Unable to submit GI measurements');
      showToast(message, 'error');
    }
  };

  const content = loadingDraft ? (
    <SectionBodySkeleton />
  ) : (
    <View style={styles.sections}>
      <FormStateBanner state={draftState} />

      <Card style={styles.formCard}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Connection Measurements</Text>
        <QuantityFieldRow label="TF to Regulator" unit="Meter" value={values.tfToRegulator} onChangeText={(value) => updateField('tfToRegulator', value)} />
        <QuantityFieldRow label="Inlet" unit="Meter" value={values.inlet} onChangeText={(value) => updateField('inlet', value)} />
        <QuantityFieldRow label="Outlet" unit="Meter" value={values.outlet} onChangeText={(value) => updateField('outlet', value)} />
        <QuantityFieldRow label="Extra GI above 10 metres" unit="Meter" value={values.extraGiAbove10Metres} onChangeText={(value) => updateField('extraGiAbove10Metres', value)} />
      </Card>

      <Card style={styles.formCard}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Standard Sizes</Text>
        <QuantityFieldRow label="GI Pipe 1/2 inch" unit="Meter" value={values.totalGiPipeHalfInch} onChangeText={(value) => updateField('totalGiPipeHalfInch', value)} />
        <QuantityFieldRow label="GI Pipe 3/4 inch" unit="Meter" value={values.giPipeThreeQuarterInch} onChangeText={(value) => updateField('giPipeThreeQuarterInch', value)} />
        <QuantityFieldRow label="GI Pipe 1 inch" unit="Meter" value={values.giPipeOneInch} onChangeText={(value) => updateField('giPipeOneInch', value)} />
      </Card>

      <Card style={styles.formCard}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Large Sizes</Text>
        <QuantityFieldRow label="GI Pipe 1.5 inch" unit="Meter" value={values.giPipeOneAndHalfInch} onChangeText={(value) => updateField('giPipeOneAndHalfInch', value)} />
        <QuantityFieldRow label="GI Pipe 2 inch" unit="Meter" value={values.giPipeTwoInch} onChangeText={(value) => updateField('giPipeTwoInch', value)} />
      </Card>

      <Card style={styles.formCard}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Pressure Testing</Text>
        <DateField label="GI Testing Date" value={values.giTestingDate} onChangeText={(value) => updateField('giTestingDate', value)} />
        {([1, 2, 3, 4] as const).map((n) => (
          <View key={n} style={styles.pair}>
            <View style={styles.pairItem}>
              <Input label={`Time ${n}`} placeholder="10:00 AM" value={values[`giTestTime${n}`]} onChangeText={(value) => updateField(`giTestTime${n}`, value)} />
            </View>
            <View style={styles.pairItem}>
              <Input label={`Pressure ${n}`} placeholder="2.2 kg/cm2" value={values[`giTestPressure${n}`]} onChangeText={(value) => updateField(`giTestPressure${n}`, value)} />
            </View>
          </View>
        ))}
      </Card>

      <Card style={styles.formCard}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Common Riser</Text>
        <QuantityFieldRow label="Riser length (regulator outlet to last point)" unit="Meter" value={values.commonRiserLength} onChangeText={(value) => updateField('commonRiserLength', value)} />
        <QuantityFieldRow label="Houses on this riser" unit="Nos" value={values.commonRiserHouses} onChangeText={(value) => updateField('commonRiserHouses', value)} />
        <QuantityFieldRow label="Riser length per house" unit="Meter" value={values.commonRiserPerHouse} onChangeText={(value) => updateField('commonRiserPerHouse', value)} />
      </Card>

      <Card style={styles.formCard}>
        <Input label="Remarks" value={values.remarks} onChangeText={(value) => updateField('remarks', value)} />
        <EvidenceUploader
          title="GI Photos"
          initialFiles={gi.evidence}
          module="customers"
          recordId={customer.id}
          onChange={setEvidence}
          deferUpload
        />
      </Card>
    </View>
  );

  const footer = (
    <SectionFormFooter onSubmit={submit} isSubmitting={updateGiMeasurementsMutation.isPending} disabled={!isDirty} />
  );

  return { content, footer };
}

const styles = StyleSheet.create({
  sections: {
    gap: spacing.md,
  },
  formCard: {
    gap: spacing.md,
    padding: spacing.sm,
  },
  pair: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  pairItem: {
    flex: 1,
  },
  sectionTitle: {
    ...typography.bodyMedium,
    fontSize: 16,
    lineHeight: 21,
  },
});
