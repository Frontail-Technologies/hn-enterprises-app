import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/AppText";
import { Camera } from "expo-camera";
import { Image } from "expo-image";
import { AlertTriangle, Sparkles } from "lucide-react-native";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Sheet } from "@/components/ui/Sheet";
import { Switch } from "@/components/ui/Switch";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { processEvidenceImage } from "@/services/imageProcessing";
import { MeterCamera, type CapturedPhoto } from "./MeterCamera";
import { scanMeterPhoto, type MeterScanConfidence, type MeterScanResult } from "@/services/customers.service";
import { normalizeError } from "@/utils/normalizeError";

export type AppliedMeterScan = {
  meterNo: string;
  meterReading: string;
  meterType: string;
  regulatorNo: string;
  regulatorPressure: string;
  /** Set when the user keeps the photo as evidence. */
  photo?: { uri: string; mimeType: string; capturedAt: string };
};

type Draft = { meterNo: string; meterReading: string; meterType: string; regulatorNo: string; regulatorPressure: string };

/**
 * "Scan meter with AI": take a photo, the server reads meter no / reading /
 * type / regulator no, the user checks them in a sheet and applies them.
 */
export function AiMeterScan({ customerId, onApply }: { customerId: string; onApply: (values: AppliedMeterScan) => void }) {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState<{ uri: string; mimeType: string; capturedAt: string } | null>(null);
  const [result, setResult] = useState<MeterScanResult | null>(null);
  const [draft, setDraft] = useState<Draft>({ meterNo: "", meterReading: "", meterType: "", regulatorNo: "", regulatorPressure: "" });
  const [keepPhoto, setKeepPhoto] = useState(true);

  const [cameraOpen, setCameraOpen] = useState(false);

  const scan = async () => {
    try {
      const permission = await Camera.requestCameraPermissionsAsync();
      if (!permission.granted) {
        showToast("Allow camera access to scan the meter", "error");
        return;
      }
      setCameraOpen(true);
    } catch (error) {
      showToast(normalizeError(error, "Couldn't open the camera"), "error");
    }
  };

  const read = async (asset: CapturedPhoto) => {
    setCameraOpen(false);
    setBusy(true);
    try {
      const processed = await processEvidenceImage(asset.uri, { width: asset.width, height: asset.height });
      const shot = { uri: processed.uri, mimeType: processed.mimeType, capturedAt: new Date().toISOString() };
      const scanned = await scanMeterPhoto(shot, customerId);
      setPhoto(shot);
      setResult(scanned);
      setDraft({
        meterNo: scanned.meterNo,
        meterReading: scanned.reading,
        meterType: scanned.meterType,
        regulatorNo: scanned.regulatorNo,
        regulatorPressure: scanned.regulatorPressure ?? "",
      });
      setKeepPhoto(true);
    } catch (error) {
      showToast(normalizeError(error, "Couldn't scan the meter - please type the values in"), "error");
    } finally {
      setBusy(false);
    }
  };

  const close = () => {
    setResult(null);
    setPhoto(null);
  };

  const apply = () => {
    onApply({ ...draft, photo: keepPhoto && photo ? photo : undefined });
    close();
    showToast("Meter values filled - check and submit", "success");
  };

  const hint = (confidence: MeterScanConfidence, value: string) =>
    !value ? "Not readable in the photo" : confidence === "high" ? undefined : "Not fully sure - please check";

  const duplicate = result?.duplicate;

  return (
    <>
      <Button
        label={busy ? "Reading meter..." : "Scan meter with AI"}
        variant="outline"
        icon={<Sparkles size={18} color={colors.primary} />}
        onPress={() => void scan()}
        loading={busy}
        disabled={busy}
        fullWidth
      />

      <MeterCamera
        visible={cameraOpen}
        onCapture={(asset) => void read(asset)}
        onClose={() => setCameraOpen(false)}
        onError={(error) => {
          setCameraOpen(false);
          showToast(normalizeError(error, "Couldn't take the photo - please try again"), "error");
        }}
      />

      <Sheet
        visible={Boolean(result)}
        onClose={close}
        title="Check the scanned values"
        description="Edit anything that's wrong, then use them."
        sentryName="AiMeterScan"
        footer={
          <View style={styles.footer}>
            <Button label="Retake" variant="outline" onPress={() => { close(); void scan(); }} style={styles.footerButton} />
            <Button label="Use values" onPress={apply} style={styles.footerButton} />
          </View>
        }
      >
        {photo ? <Image source={{ uri: photo.uri }} style={[styles.photo, { backgroundColor: colors.surfaceMuted }]} contentFit="cover" /> : null}

        {duplicate ? (
          <View style={[styles.banner, { backgroundColor: colors.softOrange, borderColor: colors.amber }]}>
            <AlertTriangle size={16} color={colors.amber} />
            <Text style={[typography.caption, styles.bannerText, { color: colors.text }]}>
              {duplicate.otherProject
                ? "This meter number is already on a customer in another project."
                : `This meter number is already on ${duplicate.name || "another customer"}${duplicate.trBpNumber ? ` (${duplicate.trBpNumber})` : ""}.`}
            </Text>
          </View>
        ) : null}

        <Field label="Meter Number" value={draft.meterNo} hint={result ? hint(result.confidence.meterNo, result.meterNo) : undefined}
          onChange={(meterNo) => setDraft((current) => ({ ...current, meterNo }))} />
        <Field label="Meter Reading (black + red wheels)" value={draft.meterReading} keyboardType="number-pad"
          hint={result ? hint(result.confidence.reading, result.reading) : undefined}
          onChange={(value) => setDraft((current) => ({ ...current, meterReading: value.replace(/\D/g, "").slice(0, 8) }))} />
        <Field label="Meter Type" value={draft.meterType} hint={result && !result.meterType ? "Not found - pick it in the form" : undefined}
          onChange={(meterType) => setDraft((current) => ({ ...current, meterType }))} />
        <Field label="Regulator Number" value={draft.regulatorNo}
          hint={result?.regulatorNo && result.confidence.regulatorNo !== "high" ? "Not fully sure - please check" : undefined}
          onChange={(regulatorNo) => setDraft((current) => ({ ...current, regulatorNo }))} />
        <Field label="Regulator Pressure" value={draft.regulatorPressure}
          hint={result && !result.regulatorPressure ? "Not on the photo - 21 mbar stays unless you change it" : undefined}
          onChange={(regulatorPressure) => setDraft((current) => ({ ...current, regulatorPressure }))} />

        {result?.notes ? <Text style={[typography.caption, { color: colors.muted }]}>{result.notes}</Text> : null}

        <View style={styles.switchRow}>
          <Text style={[typography.body, { color: colors.text, flex: 1 }]}>Add this photo to the meter photos</Text>
          <Switch value={keepPhoto} onValueChange={setKeepPhoto} />
        </View>
      </Sheet>
    </>
  );
}

function Field({
  label,
  value,
  hint,
  onChange,
  keyboardType,
}: {
  label: string;
  value: string;
  hint?: string;
  onChange: (value: string) => void;
  keyboardType?: "number-pad";
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.field}>
      <Input label={label} value={value} onChangeText={onChange} keyboardType={keyboardType} autoCapitalize="characters" />
      {hint ? <Text style={[typography.caption, { color: colors.amber }]}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  photo: {
    width: "100%",
    height: 160,
    borderRadius: radius.md,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  bannerText: {
    flex: 1,
  },
  field: {
    gap: spacing.xs,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  footer: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  footerButton: {
    flex: 1,
  },
});
