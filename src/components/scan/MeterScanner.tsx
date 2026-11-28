import TextRecognition from "@react-native-ml-kit/text-recognition";
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from "expo-camera";
import { Camera, RotateCcw, ScanLine, X, Zap, ZapOff } from "lucide-react-native";
import { useRef, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { selectionHaptic, successHaptic } from "@/lib/haptics";
import { matchMeterType, readingCandidate, serialCandidates, serialFromCode, type OcrElement } from "@/utils/meterScan";

export type MeterScanResult = {
  serial: string;
  reading?: string;
  meterType?: string;
  /** Local photo of the meter, to add to the evidence (when kept). */
  photoUri?: string;
  /** When the photo / scan was taken (ISO). */
  capturedAt?: string;
};

type Mode = "meter" | "regulator";

const BARCODE_TYPES = ["qr", "code128", "code39", "code93", "ean13", "ean8", "datamatrix", "pdf417", "itf14", "upc_a"] as const;

/**
 * Full-screen camera for the Meter & Commissioning section. A barcode / QR on
 * the meter is read live; "Capture" reads the printed text (on the phone, ML
 * Kit, no internet) for the serial, the counter reading and the meter type.
 * Nothing is filled in until the supervisor checks the values and taps Use.
 */
export function MeterScanner({
  visible,
  mode,
  meterTypes = [],
  onClose,
  onUse,
}: {
  visible: boolean;
  mode: Mode;
  meterTypes?: string[];
  onClose: () => void;
  onUse: (result: MeterScanResult) => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [barcode, setBarcode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<null | {
    serial: string;
    candidates: string[];
    reading: string;
    meterType: string;
    photoUri?: string;
    capturedAt: string;
  }>(null);
  const [keepPhoto, setKeepPhoto] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setReview(null);
    setBarcode(null);
    setError(null);
    setBusy(false);
  };
  const close = () => {
    reset();
    onClose();
  };

  const onBarcode = (result: BarcodeScanningResult) => {
    const raw = result.data?.trim();
    if (!raw || review) return;
    // QR codes often carry several fields or a link: keep just the serial.
    const value = serialFromCode(raw);
    if (value === barcode) return;
    selectionHaptic();
    setBarcode(value);
  };

  const capture = async () => {
    if (!cameraRef.current || busy) return;
    setBusy(true);
    setError(null);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7, skipProcessing: false });
      if (!photo?.uri) throw new Error("No photo");
      const ocr = await TextRecognition.recognize(photo.uri);
      const elements: OcrElement[] = ocr.blocks.flatMap((block) =>
        block.lines.flatMap((line) => line.elements.map((element) => ({ text: element.text, height: element.frame?.height }))),
      );
      if (__DEV__) {
        // Raw OCR, to tune the parsing on real meters (dev builds only).
        console.log("[MeterScan] OCR_TEXT " + JSON.stringify(ocr.text));
        console.log("[MeterScan] OCR_ELEMENTS " + JSON.stringify(elements.map((e) => [e.text, Math.round(e.height ?? 0)])));
      }
      const candidates = serialCandidates(ocr.text);
      const serial = barcode ?? candidates[0] ?? "";
      setReview({
        serial,
        candidates: [barcode, ...candidates].filter((value): value is string => Boolean(value)).filter((value, i, all) => all.indexOf(value) === i).slice(0, 4),
        reading: mode === "meter" ? (readingCandidate(elements, ocr.text) ?? "") : "",
        meterType: mode === "meter" ? (matchMeterType(ocr.text, meterTypes) ?? "") : "",
        photoUri: photo.uri,
        capturedAt: new Date().toISOString(),
      });
      if (!serial) setError("Couldn't read a number. Fill it in or retake closer, with good light.");
      else successHaptic();
    } catch {
      setError("Couldn't read the photo. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const useBarcodeOnly = () => {
    if (!barcode) return;
    onUse({ serial: barcode, capturedAt: new Date().toISOString() });
    close();
  };

  const confirm = () => {
    if (!review) return;
    onUse({
      serial: review.serial.trim(),
      reading: review.reading.replace(/\D/g, "") || undefined,
      meterType: review.meterType || undefined,
      photoUri: keepPhoto ? review.photoUri : undefined,
      capturedAt: review.capturedAt,
    });
    close();
  };

  const title = mode === "meter" ? "Scan meter" : "Scan regulator";

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close} statusBarTranslucent>
      <View style={[styles.root, { backgroundColor: "#000" }]}>
        {!permission ? null : !permission.granted ? (
          <View style={[styles.permission, { paddingTop: insets.top + spacing.xl }]}>
            <Camera size={40} color="#fff" />
            <Text style={styles.permissionText}>Camera access is needed to scan the {mode}.</Text>
            <Button label="Allow camera" onPress={() => void requestPermission()} />
            <Button label="Cancel" variant="outline" onPress={close} />
          </View>
        ) : (
          <>
            <CameraView
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              facing="back"
              enableTorch={torch}
              barcodeScannerSettings={{ barcodeTypes: [...BARCODE_TYPES] }}
              onBarcodeScanned={review ? undefined : onBarcode}
            />

            {/* Top bar */}
            <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]}>
              <Pressable onPress={close} style={styles.roundButton} accessibilityLabel="Close">
                <X size={22} color="#fff" />
              </Pressable>
              <Text style={styles.title}>{title}</Text>
              <Pressable onPress={() => setTorch((on) => !on)} style={styles.roundButton} accessibilityLabel="Torch">
                {torch ? <Zap size={20} color="#facc15" /> : <ZapOff size={20} color="#fff" />}
              </Pressable>
            </View>

            {/* Aim frame */}
            {!review ? (
              <View pointerEvents="none" style={styles.frameWrap}>
                <View style={[styles.frame, { borderColor: barcode ? "#22c55e" : "rgba(255,255,255,0.9)" }]} />
                <Text style={styles.hint}>
                  {mode === "meter"
                    ? "Fit the meter's number plate and counter in the frame"
                    : "Fit the regulator's label or barcode in the frame"}
                </Text>
              </View>
            ) : null}

            {/* Bottom: capture, or the review sheet */}
            {!review ? (
              <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.lg }]}>
                {barcode ? (
                  <Pressable onPress={useBarcodeOnly} style={styles.barcodeChip}>
                    <ScanLine size={16} color="#16a34a" />
                    <Text style={styles.barcodeText} numberOfLines={1}>
                      QR / Barcode: {barcode}
                    </Text>
                    <Text style={styles.barcodeUse}>Use</Text>
                  </Pressable>
                ) : null}
                <Pressable onPress={() => void capture()} style={styles.shutter} accessibilityLabel="Capture and read">
                  {busy ? <ActivityIndicator color="#000" /> : <View style={styles.shutterInner} />}
                </Pressable>
                <Text style={styles.shutterHint}>{busy ? "Reading…" : "Capture to read the printed numbers"}</Text>
              </View>
            ) : (
              <View style={[styles.sheet, { backgroundColor: colors.card, paddingBottom: insets.bottom + spacing.md }]}>
                <ScrollView contentContainerStyle={styles.sheetBody} keyboardShouldPersistTaps="handled">
                  <Text style={[styles.sheetTitle, { color: colors.text }]}>Check before using</Text>
                  {error ? <Text style={[typography.caption, { color: colors.red }]}>{error}</Text> : null}

                  <Field label={mode === "meter" ? "Meter number" : "Regulator number"}>
                    <TextInput
                      value={review.serial}
                      onChangeText={(serial) => setReview((current) => (current ? { ...current, serial } : current))}
                      autoCapitalize="characters"
                      style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                    />
                    {review.candidates.length > 1 ? (
                      <View style={styles.chips}>
                        {review.candidates.map((value) => (
                          <Pressable
                            key={value}
                            onPress={() => setReview((current) => (current ? { ...current, serial: value } : current))}
                            style={[
                              styles.chip,
                              { borderColor: value === review.serial ? colors.primary : colors.border },
                            ]}
                          >
                            <Text style={[styles.chipText, { color: colors.text }]}>{value}</Text>
                          </Pressable>
                        ))}
                      </View>
                    ) : null}
                  </Field>

                  {mode === "meter" ? (
                    <>
                      <Field label="Meter reading">
                        <TextInput
                          value={review.reading}
                          onChangeText={(reading) => setReview((current) => (current ? { ...current, reading } : current))}
                          keyboardType="number-pad"
                          placeholder="Not read — type it"
                          placeholderTextColor={colors.muted}
                          style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                        />
                      </Field>
                      <Field label="Meter type">
                        <Text style={[typography.body, { color: review.meterType ? colors.text : colors.muted }]}>
                          {review.meterType || "Not recognised (choose it in the form)"}
                        </Text>
                      </Field>
                    </>
                  ) : null}

                  <View style={styles.keepRow}>
                    <Text style={[typography.caption, { color: colors.text, flex: 1 }]}>Add this photo to the evidence</Text>
                    <Switch value={keepPhoto} onValueChange={setKeepPhoto} />
                  </View>
                </ScrollView>
                <View style={styles.sheetActions}>
                  <Button label="Retake" variant="outline" icon={<RotateCcw size={16} color={colors.text} />} onPress={reset} style={styles.flex} />
                  <Button label="Use" onPress={confirm} disabled={!review.serial.trim()} style={styles.flex} />
                </View>
              </View>
            )}
          </>
        )}
      </View>
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: colors.muted }]}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  permission: { flex: 1, alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.xl },
  permissionText: { ...typography.body, color: "#fff", textAlign: "center" },
  topBar: { position: "absolute", left: 0, right: 0, top: 0, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.md },
  title: { ...typography.bodyMedium, color: "#fff", fontSize: 17 },
  roundButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center" },
  frameWrap: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", gap: spacing.md },
  frame: { width: "82%", aspectRatio: 1.5, borderWidth: 3, borderRadius: 18 },
  hint: { ...typography.caption, color: "#fff", backgroundColor: "rgba(0,0,0,0.5)", paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center", gap: spacing.sm },
  barcodeChip: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#fff", borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 8, maxWidth: "90%" },
  barcodeText: { ...typography.caption, color: "#111", flexShrink: 1 },
  barcodeUse: { ...typography.bodyMedium, color: "#16a34a", fontSize: 14 },
  shutter: { width: 74, height: 74, borderRadius: 37, borderWidth: 4, borderColor: "#fff", alignItems: "center", justifyContent: "center" },
  shutterInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: "#fff" },
  shutterHint: { ...typography.caption, color: "#fff" },
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, maxHeight: "70%", borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  sheetBody: { gap: spacing.md, paddingBottom: spacing.sm },
  sheetTitle: { ...typography.bodyMedium, fontSize: 17 },
  field: { gap: 6 },
  fieldLabel: { ...typography.caption, fontSize: 12 },
  input: { borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: spacing.md, height: 46, ...typography.body, fontSize: 16 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { ...typography.caption, fontSize: 12 },
  keepRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  sheetActions: { flexDirection: "row", gap: spacing.sm, paddingTop: spacing.sm },
});
