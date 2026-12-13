import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/components/ui/AppText";

import { AiMeterScan, type AppliedMeterScan } from "@/components/scan/AiMeterScan";
import { SignaturePad, SignaturePreview } from "@/components/signature/SignaturePad";
import { Button } from "@/components/ui/Button";
import { EvidenceUploader } from "@/components/shared/EvidenceUploader";
import { FilterChip } from "@/components/shared/FilterChip";
import { FormStateBanner } from "@/components/shared/FormStateBanner";
import { InlineFieldError } from "@/components/ui/InlineFieldError";
import { MeterReadingInput } from "@/components/shared/MeterReadingInput";
import { RequiredLabel } from "@/components/shared/RequiredLabel";
import { SectionBodySkeleton } from "@/components/shared/SectionBodySkeleton";
import { SectionFormFooter } from "@/components/shared/SectionFormFooter";
import { SimpleSelect } from "@/components/shared/SimpleSelect";
import { Card } from "@/components/ui/Card";
import { DateField } from "@/components/ui/DateField";
import { Input } from "@/components/ui/Input";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useDraftForm } from "@/hooks/useDraftForm";
import {
  useMasterValuesQuery,
  useSaveCustomerSignatureMutation,
  useUpdateCommissioningConversionMutation,
} from "@/queries";
import { useScrollIntoViewOnFocus } from "@/hooks/useScrollIntoViewOnFocus";
import { isEvidenceDirty } from "@/utils/evidenceSnapshot";
import { normalizeError } from "@/utils/normalizeError";
import { getRequiredFieldErrors } from "@/utils/validateRequired";
import type { CustomerRecord, CustomerSignature } from "@/types/customers";
import type { EvidenceFile } from "@/types/evidence";

const DEFAULT_REGULATOR_PRESSURE = "21 mbar";

/** Conversion checklist (printed on the conversion report). */
const CHECKS = [
  { key: "checkLeakTest", label: "Leak test with soap solution - no leakage" },
  { key: "checkMeterFixed", label: "Meter & regulator fixed, isolation valve working" },
  { key: "checkApplianceHose", label: "Appliance valve, rubber hose & clamps fitted" },
  { key: "checkFlame", label: "Burner flame blue and steady" },
  { key: "checkBriefed", label: "Customer briefed on safe use of PNG" },
  { key: "checkEmergencyNo", label: "Emergency contact sticker given" },
  { key: "checkWarningPlate", label: "Warning plate fixed" },
] as const;
const ANSWERS = ["Yes", "No", "NA"] as const;

export function useMeterCommissioningPanel(
  customer: CustomerRecord,
  onRefetch?: () => Promise<void>,
) {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const updateCommissioningMutation = useUpdateCommissioningConversionMutation(
    customer.id,
  );
  const saveSignatureMutation = useSaveCustomerSignatureMutation(customer.id);
  const [signing, setSigning] = useState(false);
  const signature = customer.commissioningConversion?.customerSignature ?? null;

  /** Saved straight away, on its own: it doesn't wait for the form's Submit. */
  const saveSignature = async (next: CustomerSignature) => {
    try {
      await saveSignatureMutation.mutateAsync(next);
      setSigning(false);
      await onRefetch?.();
      showToast("Customer signature saved", "success");
    } catch (error) {
      showToast(normalizeError(error, "Couldn't save the signature - please try again"), "error");
    }
  };
  const [evidence, setEvidence] = useState<EvidenceFile[]>(
    customer.commissioningConversion?.evidence ?? [],
  );
  const [initialEvidence, setInitialEvidence] = useState<EvidenceFile[]>(
    customer.commissioningConversion?.evidence ?? [],
  );
  const meter = customer.commissioningConversion ?? {
    meterNo: "",
    installationDate: "",
    commissioningDate: "",
    conversionDate: "",
    regulatorPressure: "",
    regulatorNo: "",
    meterType: "",
    meterReading: "",
    nonConversionRemark: "",
    evidence: [],
  };
  const {
    values,
    updateField,
    clearDraft,
    draftState,
    loadingDraft,
    isDirty: valuesDirty,
  } = useDraftForm(`customer:${customer.id}:meter`, {
    ...meter,
    meterReading: meter.meterReading.replace(/\D/g, ""),
    rfcVisitDate: meter.rfcVisitDate ?? "",
    checkLeakTest: meter.checkLeakTest ?? "",
    checkMeterFixed: meter.checkMeterFixed ?? "",
    checkApplianceHose: meter.checkApplianceHose ?? "",
    checkFlame: meter.checkFlame ?? "",
    checkBriefed: meter.checkBriefed ?? "",
    checkEmergencyNo: meter.checkEmergencyNo ?? "",
    checkWarningPlate: meter.checkWarningPlate ?? "",
  });
  const isDirty = valuesDirty || isEvidenceDirty(evidence, initialEvidence);
  const { ref: remarkRef, onFocus: remarkOnFocus } = useScrollIntoViewOnFocus();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const required =
    customer.sectionCompletion?.commissioning.requiredFields ?? [];
  const { data: meterTypes = [] } = useMasterValuesQuery("Meter Types");
  const meterTypeOptions = useMemo(
    () => meterTypes.map((type) => ({ label: type, value: type })),
    [meterTypes],
  );
  const [meterTypeOpen, setMeterTypeOpen] = useState(false);
  const { data: regulatorPressures = [] } = useMasterValuesQuery("Regulator Pressures");
  const regulatorPressureOptions = useMemo(
    () => regulatorPressures.map((pressure) => ({ label: pressure, value: pressure })),
    [regulatorPressures],
  );
  // Almost every home gets 21 mbar: shown pre-selected and saved with the form unless changed.
  const pressureDefault = regulatorPressures.includes(DEFAULT_REGULATOR_PRESSURE) ? DEFAULT_REGULATOR_PRESSURE : "";
  const [pressureOpen, setPressureOpen] = useState(false);
  // The evidence list re-mounts with this list when a scan adds its photo.
  const [evidenceSeed, setEvidenceSeed] = useState<{ key: number; files: EvidenceFile[] }>({
    key: 0,
    files: meter.evidence ?? [],
  });

  const setField = <K extends keyof typeof values>(
    key: K,
    value: (typeof values)[K],
  ) => {
    updateField(key, value);
    if (errors[key as string])
      setErrors((current) => ({ ...current, [key as string]: "" }));
  };

  const applyScan = (scan: AppliedMeterScan) => {
    if (scan.meterNo) setField("meterNo", scan.meterNo);
    if (scan.meterReading) setField("meterReading", scan.meterReading);
    const type = meterTypes.find((item) => item.toLowerCase() === scan.meterType.toLowerCase());
    if (type) setField("meterType", type);
    if (scan.regulatorNo) updateField("regulatorNo", scan.regulatorNo);
    if (scan.regulatorPressure) updateField("regulatorPressure", scan.regulatorPressure);
    if (scan.photo) {
      const stamp = Date.now();
      const files: EvidenceFile[] = [
        ...evidence,
        {
          id: `meter-scan-${stamp}`,
          label: "Meter photo",
          fileName: `evidence-${stamp}-meter.jpg`,
          uri: scan.photo.uri,
          mimeType: scan.photo.mimeType,
          status: "Pending",
          capturedAt: scan.photo.capturedAt,
        },
      ];
      setEvidence(files);
      setEvidenceSeed((current) => ({ key: current.key + 1, files }));
    }
  };

  const submit = async () => {
    if (!isDirty) return;

    const nextErrors = getRequiredFieldErrors(required, values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      showToast("Please fill all required fields", "error");
      return;
    }
    try {
      const updated = await updateCommissioningMutation.mutateAsync({
        meterNo: values.meterNo,
        installationDate: values.installationDate,
        commissioningDate: values.commissioningDate,
        conversionDate: values.conversionDate,
        regulatorPressure: values.regulatorPressure || pressureDefault,
        regulatorNo: values.regulatorNo,
        meterType: values.meterType,
        meterReading: values.meterReading,
        nonConversionRemark: values.nonConversionRemark,
        rfcVisitDate: values.rfcVisitDate,
        checkLeakTest: values.checkLeakTest,
        checkMeterFixed: values.checkMeterFixed,
        checkApplianceHose: values.checkApplianceHose,
        checkFlame: values.checkFlame,
        checkBriefed: values.checkBriefed,
        checkEmergencyNo: values.checkEmergencyNo,
        checkWarningPlate: values.checkWarningPlate,
        evidence,
        approvalStatus: "submitted",
      });
      setInitialEvidence(updated.commissioningConversion?.evidence ?? []);
      await clearDraft();
      await onRefetch?.();
      showToast("Meter & commissioning submitted", "success");
    } catch (error) {
      console.error("[MeterCommissioningPanel] submit failed", {
        customerId: customer.id,
        evidenceCount: evidence.length,
        error,
      });
      const message = normalizeError(
        error,
        "Unable to submit meter & commissioning",
      );
      showToast(message, "error");
    }
  };

  const content = loadingDraft ? (
    <SectionBodySkeleton />
  ) : (
    <View style={styles.sections}>
      <FormStateBanner state={draftState} />

      <Card style={styles.formCard}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Meter Details
        </Text>
        <AiMeterScan customerId={customer.id} onApply={applyScan} />
        <Input
          label="Meter Number"
          required={required.includes("meterNo")}
          error={errors.meterNo}
          value={values.meterNo}
          onChangeText={(value) => setField("meterNo", value)}
        />
        <View style={styles.fieldGroup}>
          <SimpleSelect
            label="Meter Type"
            value={values.meterType}
            options={meterTypeOptions}
            open={meterTypeOpen}
            onOpenChange={setMeterTypeOpen}
            onChange={(value) => setField("meterType", value)}
            searchable
            emptyLabel="No meter types available"
          />
          <InlineFieldError message={errors.meterType} />
        </View>
        {regulatorPressureOptions.length ? (
          <SimpleSelect
            label="Regulator Pressure"
            value={values.regulatorPressure || pressureDefault}
            options={regulatorPressureOptions}
            open={pressureOpen}
            onOpenChange={setPressureOpen}
            onChange={(value) => updateField("regulatorPressure", value)}
            emptyLabel="No regulator pressures set up"
          />
        ) : (
          <Input
            label="Regulator Pressure"
            value={values.regulatorPressure}
            onChangeText={(value) => updateField("regulatorPressure", value)}
          />
        )}
        <Input
          label="Regulator Number"
          value={values.regulatorNo}
          onChangeText={(value) => updateField("regulatorNo", value)}
        />
        <View style={styles.fieldGroup}>
          <RequiredLabel
            label="Meter Reading"
            required={required.includes("meterReading")}
          />
          <MeterReadingInput
            value={values.meterReading}
            error={errors.meterReading}
            onChangeText={(value) => setField("meterReading", value)}
          />
        </View>
      </Card>

      <Card style={styles.formCard}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Important Dates
        </Text>
        <DateField
          label="Installation Date"
          required={required.includes("installationDate")}
          error={errors.installationDate}
          value={values.installationDate}
          onChangeText={(value) => setField("installationDate", value)}
        />
        <DateField
          label="Commissioning Date"
          required={required.includes("commissioningDate")}
          error={errors.commissioningDate}
          value={values.commissioningDate}
          onChangeText={(value) => setField("commissioningDate", value)}
        />
        <DateField
          label="Conversion Date"
          required={required.includes("conversionDate")}
          error={errors.conversionDate}
          value={values.conversionDate}
          onChangeText={(value) => setField("conversionDate", value)}
        />
        <DateField
          label="RFC Visit Date"
          value={values.rfcVisitDate}
          onChangeText={(value) => updateField("rfcVisitDate", value)}
        />
      </Card>

      <Card style={styles.formCard}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Conversion Checklist
        </Text>
        {CHECKS.map((check) => (
          <View key={check.key} style={styles.fieldGroup}>
            <Text style={[typography.body, { color: colors.text }]}>{check.label}</Text>
            <View style={styles.chips}>
              {ANSWERS.map((answer) => (
                <FilterChip
                  key={answer}
                  label={answer}
                  active={values[check.key] === answer}
                  onPress={() => updateField(check.key, values[check.key] === answer ? "" : answer)}
                />
              ))}
            </View>
          </View>
        ))}
      </Card>

      <Card style={styles.formCard}>
        <View style={styles.fieldGroup}>
          <RequiredLabel label="Non-Conversion Remark" />
          <TextInput
            ref={remarkRef}
            onFocus={remarkOnFocus}
            value={values.nonConversionRemark}
            onChangeText={(value) => updateField("nonConversionRemark", value)}
            multiline
            placeholder="Add non-conversion remark..."
            placeholderTextColor={colors.muted}
            style={[
              styles.textArea,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            textAlignVertical="top"
          />
        </View>
        <EvidenceUploader
          key={evidenceSeed.key}
          title="Meter Photo / Installation Photos"
          initialFiles={evidenceSeed.files}
          module="customers"
          recordId={customer.id}
          onChange={setEvidence}
          deferUpload
        />
      </Card>

      <Card style={styles.formCard}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Customer Signature
        </Text>
        {signature ? (
          <View style={styles.fieldGroup}>
            <SignaturePreview signature={signature} />
            <Text style={[typography.caption, { color: colors.muted }]}>
              {[signature.signerName || "Customer", signature.signedAt ? new Date(signature.signedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : ""]
                .filter(Boolean)
                .join(" · ")}
            </Text>
            <Button label="Sign again" variant="outline" onPress={() => setSigning(true)} />
          </View>
        ) : (
          <View style={styles.fieldGroup}>
            <Text style={[typography.caption, { color: colors.muted }]}>
              The customer signs on this phone once the connection is done.
            </Text>
            <Button label="Take customer signature" variant="outline" onPress={() => setSigning(true)} />
          </View>
        )}
        {signing ? (
          <SignaturePad
            visible={signing}
            defaultName={signature?.signerName || customer.customerConnection.customerName || ""}
            saving={saveSignatureMutation.isPending}
            onClose={() => setSigning(false)}
            onSave={(next) => void saveSignature(next)}
          />
        ) : null}
      </Card>
    </View>
  );

  const footer = (
    <SectionFormFooter
      onSubmit={submit}
      isSubmitting={updateCommissioningMutation.isPending}
      disabled={!isDirty}
    />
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
  sectionTitle: {
    ...typography.bodyMedium,
    fontSize: 16,
    lineHeight: 21,
  },
  fieldGroup: {
    gap: spacing.sm,
  },
  chips: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  textArea: {
    minHeight: 104,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    ...typography.body,
  },
});
