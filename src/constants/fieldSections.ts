import type { FieldIconName } from "@/components/icons/FieldIcons";
import type { CustomerSectionCompletion } from "@/types/customers";

/**
 * Field-work stages shown on Field Activity. `key` is the customer workspace
 * tab it opens (app/customers/[id].tsx FIXED_SECTIONS); `completion` is the
 * section-completion entry used for the Done / In progress chip.
 */
export type FieldSection = {
  key: string;
  label: string;
  icon: FieldIconName;
  completion?: keyof CustomerSectionCompletion;
};

export const FIELD_SECTIONS: FieldSection[] = [
  { key: "survey", label: "Survey", icon: "survey", completion: "survey" },
  { key: "gi-measurements", label: "GI Measurements", icon: "gi", completion: "giMeasurements" },
  { key: "isolation-regulators", label: "Isolation & Regulators", icon: "valve", completion: "valvesRegulators" },
  { key: "fittings-accessories", label: "Fittings", icon: "fittings", completion: "fittingsAccessories" },
  { key: "lmc", label: "LMC Pipeline", icon: "lmc", completion: "lmc" },
  { key: "civil-work", label: "Civil Work", icon: "civil", completion: "lmc" },
  { key: "mdpe-fittings", label: "MDPE Fittings", icon: "mdpe", completion: "mdpeFittings" },
  { key: "meter-commissioning", label: "Meter & Commissioning", icon: "meter", completion: "commissioning" },
  { key: "billing-remarks", label: "JMR / Billing", icon: "billing" },
  { key: "documents", label: "Photos / Documents", icon: "documents" },
];

export function findFieldSection(key: string | undefined) {
  return FIELD_SECTIONS.find((section) => section.key === key);
}
