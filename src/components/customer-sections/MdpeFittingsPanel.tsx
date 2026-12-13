import { useState } from "react";
import { Plus, Trash2 } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/AppText";

import { FormStateBanner } from "@/components/shared/FormStateBanner";
import { QuantityFieldRow } from "@/components/shared/QuantityFieldRow";
import { SectionBodySkeleton } from "@/components/shared/SectionBodySkeleton";
import { SectionFormFooter } from "@/components/shared/SectionFormFooter";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useDraftForm } from "@/hooks/useDraftForm";
import { useUpdateMdpeFittingsMutation } from "@/queries";
import { materialQty } from "@/utils/fittings";
import { normalizeError } from "@/utils/normalizeError";
import type { CustomerRecord } from "@/types/customers";

import { MaterialPickerSheet } from "./FittingsAccessoriesPanel";

/** MDPE fittings: a list of stock materials (saddles, tees, couplers... in mm) with qty. */
export function useMdpeFittingsPanel(
  customer: CustomerRecord,
  onRefetch?: () => Promise<void>,
) {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const updateMdpeFittingsMutation = useUpdateMdpeFittingsMutation(customer.id);
  const { values, updateField, clearDraft, draftState, loadingDraft, isDirty } =
    useDraftForm(`customer:${customer.id}:mdpe-list`, customer.mdpeFittings ?? { materials: {} });
  const [picking, setPicking] = useState(false);
  const materials = values.materials ?? {};
  const names = Object.keys(materials).sort((a, b) => a.localeCompare(b));

  const setQty = (name: string, qty: string) => updateField("materials", { ...materials, [name]: qty });
  const remove = (name: string) => {
    const next = { ...materials };
    delete next[name];
    updateField("materials", next);
  };

  const submit = async () => {
    if (!isDirty) return;

    try {
      await updateMdpeFittingsMutation.mutateAsync({ materials });
      await clearDraft();
      await onRefetch?.();
      showToast("MDPE fittings submitted", "success");
    } catch (error) {
      console.error("[MdpeFittingsPanel] submit failed", {
        customerId: customer.id,
        error,
      });
      const message = normalizeError(error, "Unable to submit MDPE fittings");
      showToast(message, "error");
    }
  };

  const content = loadingDraft ? (
    <SectionBodySkeleton />
  ) : (
    <View style={styles.sections}>
      <FormStateBanner state={draftState} />

      <Card style={styles.formCard}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>MDPE Fittings</Text>
        {names.length ? (
          names.map((name) => (
            <View key={name} style={styles.materialRow}>
              <View style={styles.materialQty}>
                <QuantityFieldRow label={name} value={materials[name] ?? ""} onChangeText={(value) => setQty(name, value)} />
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${name}`} onPress={() => remove(name)} hitSlop={8} style={styles.removeButton}>
                <Trash2 size={18} color={colors.red} />
              </Pressable>
            </View>
          ))
        ) : (
          <Text style={[typography.caption, { color: colors.muted }]}>No MDPE fittings yet. Add them from the stock list.</Text>
        )}
        <Button label="Add material" variant="outline" icon={<Plus size={18} color={colors.text} />} onPress={() => setPicking(true)} />
      </Card>

      <MaterialPickerSheet
        kind="mdpe"
        visible={picking}
        taken={names}
        onClose={() => setPicking(false)}
        onPick={(name) => {
          setPicking(false);
          if (!materialQty(materials, name)) updateField("materials", { ...materials, [name]: "1" });
        }}
      />
    </View>
  );

  const footer = (
    <SectionFormFooter
      onSubmit={submit}
      isSubmitting={updateMdpeFittingsMutation.isPending}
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
  materialRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  materialQty: {
    flex: 1,
  },
  removeButton: {
    padding: spacing.xs,
  },
  sectionTitle: {
    ...typography.bodyMedium,
    fontSize: 16,
    lineHeight: 21,
  },
});
