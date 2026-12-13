import type { AppColors } from '@/constants/colors';
import { AlertCircle, CheckCircle2, MapPin, XCircle } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/AppText';

import { EvidenceUploader } from '@/components/shared/EvidenceUploader';
import { FilterChip } from '@/components/shared/FilterChip';
import { SelectWithOther } from '@/components/shared/SelectWithOther';
import { SimpleSelect } from '@/components/shared/SimpleSelect';
import { FormStateBanner } from '@/components/shared/FormStateBanner';
import { RequiredLabel } from '@/components/shared/RequiredLabel';
import { SectionBodySkeleton } from '@/components/shared/SectionBodySkeleton';
import { SectionFormFooter } from '@/components/shared/SectionFormFooter';
import { Card } from '@/components/ui/Card';
import { DateField } from '@/components/ui/DateField';
import { Input } from '@/components/ui/Input';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useCurrentLocation } from '@/hooks/useCurrentLocation';
import { useDraftForm } from '@/hooks/useDraftForm';
import { useScrollIntoViewOnFocus } from '@/hooks/useScrollIntoViewOnFocus';
import { useMasterValuesQuery, useUpdateSurveyMutation } from '@/queries';
import { isEvidenceDirty } from '@/utils/evidenceSnapshot';
import { normalizeError } from '@/utils/normalizeError';
import { getRequiredFieldErrors } from '@/utils/validateRequired';
import type { CustomerRecord } from '@/types/customers';
import type { EvidenceFile } from '@/types/evidence';

const workableOptions = ['Workable', 'Partially Workable', 'Not Workable'] as const;

function splitGpsLocation(gpsLocation: string) {
  const [latitude = '', longitude = ''] = gpsLocation.split(',').map((part) => part.trim());
  return { latitude, longitude };
}

export function useSurveyPanel(customer: CustomerRecord, onRefetch?: () => Promise<void>) {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const { user } = useAuth();
  const updateSurveyMutation = useUpdateSurveyMutation(customer.id);
  const { captureLocation, loading } = useCurrentLocation();
  const survey = customer.survey ?? {
    surveyId: '',
    surveyDate: '',
    assignedSurveyor: '',
    workableStatus: 'Workable' as const,
    approvalStatus: 'Draft' as const,
    initialMeasurements: '',
    obstaclesRemarks: '',
    gpsLocation: '',
    photos: [],
  };
  const { latitude: initialLatitude, longitude: initialLongitude } = splitGpsLocation(survey.gpsLocation ?? '');
  const { values, updateField, clearDraft, draftState, loadingDraft, isDirty: valuesDirty } = useDraftForm(`customer:${customer.id}:survey`, {
    surveyDate: survey.surveyDate,
    latitude: initialLatitude,
    longitude: initialLongitude,
    workableStatus: survey.workableStatus,
    initialMeasurements: survey.initialMeasurements,
    siteAccessibility: survey.siteAccessibility ?? '',
    meterPlacement: survey.meterPlacement ?? '',
    pipelineRoute: survey.pipelineRoute ?? '',
    civilWorkRequired: survey.civilWorkRequired ?? '',
    obstaclesRemarks: survey.obstaclesRemarks,
    notes: survey.notes ?? '',
    reason: survey.reason ?? '',
    recommendedAction: survey.recommendedAction ?? '',
    expectedResolutionDate: survey.expectedResolutionDate ?? '',
  });
  const { ref: obstaclesRef, onFocus: obstaclesOnFocus } = useScrollIntoViewOnFocus();
  const [evidence, setEvidence] = useState<EvidenceFile[]>(survey.evidence ?? []);
  const [initialEvidence, setInitialEvidence] = useState<EvidenceFile[]>(survey.evidence ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [accessOpen, setAccessOpen] = useState(false);
  const { data: placements = [] } = useMasterValuesQuery('Meter Placements');
  const { data: routes = [] } = useMasterValuesQuery('Pipeline Routes');
  const { data: reasons = [] } = useMasterValuesQuery('Survey Reasons');
  const required = customer.sectionCompletion?.survey.requiredFields ?? [];
  const isDirty = valuesDirty || isEvidenceDirty(evidence, initialEvidence);

  const setField = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) => {
    updateField(key, value);
    if (errors[key as string]) setErrors((current) => ({ ...current, [key as string]: '' }));
  };

  const submit = async () => {
    if (!isDirty) return;

    const nextErrors = getRequiredFieldErrors(required, values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      showToast('Please fill all required fields', 'error');
      return;
    }
    try {
      const updated = await updateSurveyMutation.mutateAsync( {
        ...survey,
        ...values,
        // Customers no longer have a fixed supervisor (R1) - the surveyor is
        // whoever actually performs/submits the survey, not a customer-level
        // ownership field.
        assignedSurveyor: survey.assignedSurveyor || user?.name || "",
        gpsLocation: `${values.latitude}, ${values.longitude}`,
        evidence,
      });
      setInitialEvidence(updated.survey.evidence ?? []);
      await clearDraft();
      await onRefetch?.();
      showToast(survey.approvalStatus === 'Sent Back' ? 'Survey resubmitted' : 'Survey submitted', 'success');
    } catch (error) {
      console.error('[SurveyPanel] submit failed', { customerId: customer.id, evidenceCount: evidence.length, error });
      const message = normalizeError(error, 'Unable to submit survey');
      showToast(message, 'error');
    }
  };

  const captureGps = async () => {
    const nextLocation = await captureLocation();
    if (nextLocation) {
      updateField('latitude', nextLocation.latitude.toFixed(5));
      updateField('longitude', nextLocation.longitude.toFixed(5));
    }
  };

  const content = loadingDraft ? (
    <SectionBodySkeleton />
  ) : (
    <View style={styles.sections}>
      <FormStateBanner state={draftState} />

      {survey.sentBackRemarks ? (
        <Card style={styles.noticeCard}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Sent-back Remarks</Text>
          <Text style={[typography.body, { color: colors.muted }]}>{survey.sentBackRemarks}</Text>
        </Card>
      ) : null}

      <Card style={styles.formCard}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Survey Details</Text>
        <Input label="Survey ID" value={survey.surveyId} editable={false} />
        <DateField label="Survey Date" required={required.includes('surveyDate')} error={errors.surveyDate} value={values.surveyDate} onChangeText={(value) => setField('surveyDate', value)} />
        <Input label="Assigned Surveyor" value={survey.assignedSurveyor || user?.name || ""} editable={false} />
        <View style={styles.coordsRow}>
          <View style={styles.coordInput}>
            <Input
              label="Latitude"
              value={values.latitude}
              onChangeText={(value) => updateField('latitude', value)}
              keyboardType="numeric"
            />
          </View>
          <View style={styles.coordInput}>
            <Input
              label="Longitude"
              value={values.longitude}
              onChangeText={(value) => updateField('longitude', value)}
              keyboardType="numeric"
            />
          </View>
        </View>
        <Pressable
          onPress={captureGps}
          style={[styles.locationButton, { backgroundColor: colors.softOrange, borderColor: colors.primary }]}
        >
          <MapPin size={18} color={colors.primary} />
          <Text style={[styles.locationButtonText, { color: colors.primary }]}>
            {loading ? 'Capturing current location...' : 'Capture Current Location'}
          </Text>
        </Pressable>
      </Card>

      <Card style={styles.formCard}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Workable Assessment{required.includes('workableStatus') ? ' *' : ''}
        </Text>
        <View style={styles.optionGrid}>
          {workableOptions.map((option) => (
            <Pressable
              key={option}
              onPress={() => updateField('workableStatus', option)}
              style={[
                styles.workableCard,
                {
                  backgroundColor: getWorkableTone(option, colors).background,
                  borderColor: values.workableStatus === option ? getWorkableTone(option, colors).color : colors.border,
                },
              ]}
            >
              <WorkableIcon option={option} active={values.workableStatus === option} />
              <Text style={[styles.optionText, { color: getWorkableTone(option, colors).color }]}>
                {option}
              </Text>
            </Pressable>
          ))}
        </View>
        <SelectWithOther
          label="Reason"
          value={values.reason}
          options={reasons}
          onChange={(value) => updateField('reason', value)}
        />
        <Input
          label="Recommended Action"
          value={values.recommendedAction}
          onChangeText={(value) => updateField('recommendedAction', value)}
        />
        <DateField
          label="Expected Resolution Date"
          value={values.expectedResolutionDate}
          onChangeText={(value) => updateField('expectedResolutionDate', value)}
        />
      </Card>

      <Card style={styles.formCard}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Site Conditions</Text>
        <Input
          label="Initial Measurements"
          value={values.initialMeasurements}
          onChangeText={(value) => updateField('initialMeasurements', value)}
        />
        <SimpleSelect
          label="Site Accessibility"
          value={values.siteAccessibility}
          options={withCurrent(SITE_ACCESS_OPTIONS, values.siteAccessibility).map((option) => ({ label: option, value: option }))}
          open={accessOpen}
          onOpenChange={setAccessOpen}
          onChange={(value) => updateField('siteAccessibility', value)}
        />
        <SelectWithOther
          label="Meter Placement"
          value={values.meterPlacement}
          options={placements}
          onChange={(value) => updateField('meterPlacement', value)}
        />
        <SelectWithOther
          label="Pipeline Route"
          value={values.pipelineRoute}
          options={routes}
          onChange={(value) => updateField('pipelineRoute', value)}
        />
        <View style={styles.fieldGroup}>
          <RequiredLabel label="Civil Work Required" />
          <View style={styles.chipRow}>
            {(['Yes', 'No'] as const).map((option) => (
              <FilterChip
                key={option}
                label={option}
                active={values.civilWorkRequired === option}
                onPress={() => updateField('civilWorkRequired', values.civilWorkRequired === option ? '' : option)}
              />
            ))}
          </View>
        </View>
        <View style={styles.fieldGroup}>
          <RequiredLabel label="Obstacles / Remarks" />
          <TextInput
            ref={obstaclesRef}
            onFocus={obstaclesOnFocus}
            value={values.obstaclesRemarks}
            onChangeText={(value) => updateField('obstaclesRemarks', value)}
            multiline
            placeholder="Add obstacles or remarks..."
            placeholderTextColor={colors.muted}
            style={[styles.textArea, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
            textAlignVertical="top"
          />
        </View>
        <Input label="Notes" value={values.notes} onChangeText={(value) => updateField('notes', value)} />
      </Card>

      <Card style={styles.formCard}>
        <EvidenceUploader
          title="Site Photos"
          initialFiles={survey.evidence}
          module="customers"
          recordId={customer.id}
          onChange={setEvidence}
          deferUpload
        />
      </Card>
    </View>
  );

  const footer = (
    <SectionFormFooter
      onSubmit={submit}
      submitLabel={survey.approvalStatus === 'Sent Back' ? 'Resubmit' : 'Submit'}
      isSubmitting={updateSurveyMutation.isPending}
      disabled={!isDirty}
    />
  );

  return { content, footer };
}

function WorkableIcon({ option, active }: { option: (typeof workableOptions)[number]; active: boolean }) {
  const { colors } = useTheme();
  const tone = getWorkableTone(option, colors);
  const size = active ? 18 : 16;

  if (option === 'Workable') return <CheckCircle2 size={size} color={tone.color} />;
  if (option === 'Partially Workable') return <AlertCircle size={size} color={tone.color} />;
  return <XCircle size={size} color={tone.color} />;
}

function getWorkableTone(option: (typeof workableOptions)[number], colors: AppColors) {
  if (option === 'Workable') return { color: colors.green, background: colors.softGreen };
  if (option === 'Partially Workable') return { color: colors.primary, background: colors.softOrange };
  return { color: colors.red, background: colors.softRed };
}

/** Survey: how easy it is to reach the site. */
const SITE_ACCESS_OPTIONS = ['Easy', 'Moderate', 'Difficult', 'Not Accessible'];

/** Keep a saved value that isn't one of the options (older free text) selectable. */
function withCurrent(options: string[], current: string) {
  return current && !options.includes(current) ? [...options, current] : options;
}

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  sections: {
    gap: spacing.md,
  },
  formCard: {
    gap: spacing.md,
    padding: spacing.sm,
  },
  noticeCard: {
    gap: spacing.xs,
    padding: spacing.sm,
  },
  sectionTitle: {
    ...typography.bodyMedium,
    fontSize: 14,
    lineHeight: 18,
  },
  coordsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  coordInput: {
    flex: 1,
  },
  locationButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
  },
  locationButtonText: {
    ...typography.label,
  },
  optionGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  workableCard: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
  },
  optionText: {
    ...typography.label,
    fontSize: 9,
    lineHeight: 12,
    textAlign: 'center',
  },
  fieldGroup: {
    gap: spacing.xs,
  },
  textArea: {
    minHeight: 80,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm,
    ...typography.body,
    fontSize: 13,
  },
});
