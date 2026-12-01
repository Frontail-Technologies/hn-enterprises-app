import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { SimpleSelect } from "@/components/shared/SimpleSelect";
import { StickyFooter } from "@/components/shared/StickyFooter";
import { Button } from "@/components/ui/Button";
import { FullScreenForm } from "@/components/ui/FullScreenForm";
import { Input } from "@/components/ui/Input";
import { spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { queryKeys, useMasterValuesQuery, useProjectsQuery } from "@/queries";
import { usePlumbersOptionsQuery } from "@/queries/plumbers.queries";
import { createFieldCustomer } from "@/services/customers.service";
import { normalizeError } from "@/utils/normalizeError";

type Draft = {
  projectId: string;
  trBpNumber: string;
  customerName: string;
  mobileNumber: string;
  fullAddress: string;
  connectionType: string;
  houseType: string;
  scheme: string;
  plumberId: string;
};

type SelectKey = "project" | "connection" | "house" | "scheme" | "plumber";

const EMPTY: Draft = {
  projectId: "",
  trBpNumber: "",
  customerName: "",
  mobileNumber: "",
  fullAddress: "",
  connectionType: "",
  houseType: "",
  scheme: "",
  plumberId: "",
};

/** Add a customer from the field. The admin panel shows who added it. */
export default function AddCustomerScreen() {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const [openSelect, setOpenSelect] = useState<SelectKey | null>(null);
  const [saving, setSaving] = useState(false);

  const { data: projects = [] } = useProjectsQuery();
  const { data: connectionTypes = [] } = useMasterValuesQuery("Connection Types");
  const { data: houseTypes = [] } = useMasterValuesQuery("House Types");
  const { data: schemes = [] } = useMasterValuesQuery("Schemes");
  // One project: it's the only choice, so it's picked already.
  const projectId = draft.projectId || (projects.length === 1 ? projects[0]!.id : "");
  const { data: plumbers = [] } = usePlumbersOptionsQuery({ projectId, category: "plumber" }, { enabled: Boolean(projectId) });

  const projectOptions = useMemo(
    () => projects.map((project) => ({ label: project.code ? `${project.name} (${project.code})` : project.name, value: project.id })),
    [projects],
  );
  const asOptions = (values: string[]) => values.map((value) => ({ label: value, value }));

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  };
  const selectProps = (key: SelectKey) => ({
    open: openSelect === key,
    onOpenChange: (open: boolean) => setOpenSelect(open ? key : null),
  });

  const save = async () => {
    const next: Partial<Record<keyof Draft, string>> = {};
    if (!projectId) next.projectId = "Choose the project";
    if (!draft.customerName.trim()) next.customerName = "Customer name is required";
    const digits = draft.mobileNumber.replace(/\D/g, "");
    if (draft.mobileNumber.trim() && digits.length !== 10) next.mobileNumber = "Enter a 10-digit mobile number";
    setErrors(next);
    if (Object.keys(next).length) {
      showToast("Please fill the required fields", "error");
      return;
    }

    setSaving(true);
    try {
      const created = await createFieldCustomer({
        projectId,
        trBpNumber: draft.trBpNumber.trim() || undefined,
        customerName: draft.customerName.trim(),
        mobileNumber: digits || undefined,
        fullAddress: draft.fullAddress.trim() || undefined,
        connectionType: draft.connectionType || undefined,
        houseType: draft.houseType || undefined,
        scheme: draft.scheme || undefined,
        plumberId: draft.plumberId || undefined,
      });
      await queryClient.invalidateQueries({ queryKey: queryKeys.customers.all });
      showToast("Customer added", "success");
      router.replace({ pathname: "/customers/[id]", params: { id: created.id, name: created.customerName, trBp: created.trBpNumber } });
    } catch (error) {
      showToast(normalizeError(error, "Couldn't add the customer"), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <FullScreenForm
      title="Add Customer"
      onBack={() => router.back()}
      footer={
        <StickyFooter>
          <Button label="Add Customer" loading={saving} onPress={() => void save()} />
        </StickyFooter>
      }
    >
      <View style={styles.form}>
        <Text style={[typography.caption, { color: colors.muted }]}>
          The customer is added to your project. The office can see that you added it.
        </Text>

        {projects.length === 1 ? (
          <Input label="Project" value={projectOptions[0]?.label ?? ""} editable={false} />
        ) : (
          <View style={styles.field}>
            <SimpleSelect
              label="Project"
              required
              value={draft.projectId}
              options={projectOptions}
              onChange={(value) => {
                set("projectId", value);
                set("plumberId", "");
              }}
              searchable
              emptyLabel="You are not on any project"
              {...selectProps("project")}
            />
            {errors.projectId ? <Text style={[typography.caption, { color: colors.red }]}>{errors.projectId}</Text> : null}
          </View>
        )}

        <View style={styles.field}>
          <Input
            label="BP / TR Number"
            value={draft.trBpNumber}
            onChangeText={(value) => set("trBpNumber", value)}
            autoCapitalize="characters"
            error={errors.trBpNumber}
          />
          <Text style={[typography.caption, { color: colors.muted }]}>
            Don&apos;t have it yet? Leave it empty - a temporary ID (TEMP-APP-...) is given and the office replaces it later.
          </Text>
        </View>
        <Input
          label="Customer Name"
          required
          value={draft.customerName}
          onChangeText={(value) => set("customerName", value)}
          autoCapitalize="words"
          error={errors.customerName}
        />
        <Input
          label="Mobile Number"
          value={draft.mobileNumber}
          onChangeText={(value) => set("mobileNumber", value)}
          keyboardType="phone-pad"
          maxLength={14}
          error={errors.mobileNumber}
        />
        <Input
          label="Address"
          value={draft.fullAddress}
          onChangeText={(value) => set("fullAddress", value)}
          multiline
        />

        <SimpleSelect
          label="Connection Type"
          value={draft.connectionType}
          options={asOptions(connectionTypes)}
          onChange={(value) => set("connectionType", value)}
          emptyLabel="No connection types set up"
          {...selectProps("connection")}
        />
        <SimpleSelect
          label="House Type"
          value={draft.houseType}
          options={asOptions(houseTypes)}
          onChange={(value) => set("houseType", value)}
          emptyLabel="No house types set up"
          {...selectProps("house")}
        />
        <SimpleSelect
          label="Scheme"
          value={draft.scheme}
          options={asOptions(schemes)}
          onChange={(value) => set("scheme", value)}
          emptyLabel="No schemes set up"
          {...selectProps("scheme")}
        />
        <SimpleSelect
          label="Plumber (optional)"
          value={draft.plumberId}
          options={plumbers.map((plumber) => ({ label: plumber.name, value: plumber.id }))}
          onChange={(value) => set("plumberId", value)}
          searchable
          emptyLabel={projectId ? "No plumbers on this project" : "Choose the project first"}
          {...selectProps("plumber")}
        />
      </View>
    </FullScreenForm>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md, paddingBottom: spacing.lg },
  field: { gap: spacing.xs },
});
