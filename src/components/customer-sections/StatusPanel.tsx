import { StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/AppText";

import { FormStateBanner } from "@/components/shared/FormStateBanner";
import { SectionBodySkeleton } from "@/components/shared/SectionBodySkeleton";
import { SectionFormFooter } from "@/components/shared/SectionFormFooter";
import { Card } from "@/components/ui/Card";
import { Switch } from "@/components/ui/Switch";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useDraftForm } from "@/hooks/useDraftForm";
import { useUpdateStatusFlagsMutation } from "@/queries";
import { normalizeError } from "@/utils/normalizeError";
import type { CustomerRecord, StatusFlags } from "@/types/customers";

/**
 * The customer's paper-work status, set from the site: job card done, JMR done, JMR submitted in
 * PBG. Saved in the Billing & Remarks section (only these three; bills, payment and remark stay as
 * they are) and sent for an admin's approval like every other section.
 */
export function useStatusPanel(customer: CustomerRecord, onRefetch?: () => Promise<void>) {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const mutation = useUpdateStatusFlagsMutation(customer.id);
  const saved: StatusFlags = {
    jobCardDone: /^(yes|true)$/i.test(customer.customerConnection.jobCardDone.trim()),
    jmrDone: Boolean(customer.billingCompletion?.jmrDone),
    jmrSubmittedInPbg: Boolean(customer.billingCompletion?.jmrSubmittedInPbg),
  };
  const { values, updateField, clearDraft, draftState, loadingDraft, isDirty } = useDraftForm(`customer:${customer.id}:status`, saved);

  const submit = async () => {
    if (!isDirty) return;
    try {
      await mutation.mutateAsync(values);
      await clearDraft();
      await onRefetch?.();
      showToast("Status submitted", "success");
    } catch (error) {
      showToast(normalizeError(error, "Unable to submit the status"), "error");
    }
  };

  const content = loadingDraft ? (
    <SectionBodySkeleton />
  ) : (
    <View style={styles.sections}>
      <FormStateBanner state={draftState} />
      <Card style={styles.formCard}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Status</Text>
        <ToggleRow label="Job Card Done" value={values.jobCardDone} onChange={(value) => updateField("jobCardDone", value)} />
        <ToggleRow label="JMR Done" value={values.jmrDone} onChange={(value) => updateField("jmrDone", value)} />
        <ToggleRow label="JMR Submitted in PBG" value={values.jmrSubmittedInPbg} onChange={(value) => updateField("jmrSubmittedInPbg", value)} />
      </Card>
    </View>
  );

  const footer = <SectionFormFooter onSubmit={submit} isSubmitting={mutation.isPending} disabled={!isDirty} />;

  return { content, footer };
}

function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.toggleRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.toggleText, { color: colors.text }]}>{label}</Text>
      <Switch value={value} onValueChange={onChange} />
    </View>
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
  sectionTitle: {
    ...typography.bodyMedium,
    fontSize: 14,
    lineHeight: 18,
  },
  toggleRow: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
  },
  toggleText: {
    ...typography.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
    flex: 1,
  },
});
