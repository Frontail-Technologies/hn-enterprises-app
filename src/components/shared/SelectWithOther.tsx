import { useState } from "react";
import { View } from "react-native";

import { SimpleSelect } from "@/components/shared/SimpleSelect";
import { Input } from "@/components/ui/Input";
import { spacing } from "@/constants/spacing";

const OTHER = "__other__";

/**
 * A choice list plus "Other": picking Other (or a saved value that isn't on
 * the list, e.g. older free text) shows a text box for the custom value.
 * With no options at all (list not set up yet) it is just a text box.
 */
export function SelectWithOther({
  label,
  value,
  options,
  onChange,
  required,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  required?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [otherChosen, setOtherChosen] = useState(false);

  if (!options.length) {
    return <Input label={label} value={value} onChangeText={onChange} required={required} />;
  }

  const isCustom = Boolean(value) && !options.includes(value);
  const showText = otherChosen || isCustom;

  return (
    <View style={{ gap: spacing.sm }}>
      <SimpleSelect
        label={label}
        required={required}
        value={showText ? OTHER : value}
        options={[...options.map((option) => ({ label: option, value: option })), { label: "Other", value: OTHER }]}
        open={open}
        onOpenChange={setOpen}
        onChange={(next) => {
          if (next === OTHER) {
            setOtherChosen(true);
            if (!isCustom) onChange("");
            return;
          }
          setOtherChosen(false);
          onChange(next);
        }}
      />
      {showText ? <Input label={`${label} (other)`} value={value} onChangeText={onChange} autoFocus={!isCustom} /> : null}
    </View>
  );
}
