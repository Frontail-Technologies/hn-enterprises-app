import { useState } from "react";
import { Modal, PanResponder, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { Text } from "@/components/ui/AppText";
import Svg, { Path } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { useAppHeaderBackground } from "@/hooks/useAppHeaderBackground";
import type { CustomerSignature } from "@/types/customers";

type Point = { x: number; y: number };

const INK = "#111827";
/** Points closer than this (px) to the last one are skipped: smaller data, same line. */
const MIN_STEP = 1.5;

const round = (value: number) => Math.round(value * 10) / 10;

/** A smooth SVG path through the points (quadratic curves through the midpoints). */
export function strokeToPath(points: Point[]) {
  if (!points.length) return "";
  const [first] = points;
  if (points.length === 1) return `M${round(first.x)} ${round(first.y)}l0.1 0`;
  let path = `M${round(first.x)} ${round(first.y)}`;
  for (let index = 1; index < points.length - 1; index += 1) {
    const point = points[index];
    const next = points[index + 1];
    path += `Q${round(point.x)} ${round(point.y)} ${round((point.x + next.x) / 2)} ${round((point.y + next.y) / 2)}`;
  }
  const last = points[points.length - 1];
  return `${path}L${round(last.x)} ${round(last.y)}`;
}

/** Full-screen pad: the customer signs with a finger, then Save. */
export function SignaturePad({
  visible,
  defaultName,
  saving,
  onClose,
  onSave,
}: {
  visible: boolean;
  defaultName: string;
  saving: boolean;
  onClose: () => void;
  onSave: (signature: CustomerSignature) => void;
}) {
  const { colors } = useTheme();
  const headerBackground = useAppHeaderBackground();
  const insets = useSafeAreaInsets();
  const [size, setSize] = useState({ width: 0, height: 0 });
  /** Finished strokes as points: kept so the saved signature can be cropped to what was drawn. */
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const paths = strokes.map(strokeToPath);
  /** The stroke being drawn: its points (a plain holder the gesture adds to) and its path in state for drawing. */
  const [stroke] = useState<{ points: Point[] }>(() => ({ points: [] }));
  const [live, setLive] = useState("");
  const [name, setName] = useState(defaultName);

  const [responder] = useState(() => {
    const finish = () => {
      const points = stroke.points;
      stroke.points = [];
      setLive("");
      if (points.length) setStrokes((list) => [...list, points]);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (event) => {
        stroke.points = [{ x: event.nativeEvent.locationX, y: event.nativeEvent.locationY }];
        setLive(strokeToPath(stroke.points));
      },
      onPanResponderMove: (event) => {
        const point = { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY };
        const last = stroke.points[stroke.points.length - 1];
        if (last && Math.hypot(point.x - last.x, point.y - last.y) < MIN_STEP) return;
        stroke.points.push(point);
        setLive(strokeToPath(stroke.points));
      },
      onPanResponderRelease: finish,
      onPanResponderTerminate: finish,
    });
  });

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width: Math.round(width), height: Math.round(height) });
  };

  const clear = () => {
    // The next touch starts a fresh stroke, so the point holder needs no reset here.
    setLive("");
    setStrokes([]);
  };

  const close = () => {
    clear();
    onClose();
  };

  /** Saved cropped to the strokes (with a margin), so it shows large wherever it is drawn later. */
  const save = () => {
    const all = strokes.flat();
    if (!all.length || !size.width) return;
    const margin = 12;
    const minX = Math.max(0, Math.min(...all.map((point) => point.x)) - margin);
    const minY = Math.max(0, Math.min(...all.map((point) => point.y)) - margin);
    const maxX = Math.min(size.width, Math.max(...all.map((point) => point.x)) + margin);
    const maxY = Math.min(size.height, Math.max(...all.map((point) => point.y)) + margin);
    onSave({
      paths: strokes.map((points) => strokeToPath(points.map((point) => ({ x: point.x - minX, y: point.y - minY })))),
      width: Math.max(Math.round(maxX - minX), 1),
      height: Math.max(Math.round(maxY - minY), 1),
      signerName: name.trim(),
      signedAt: new Date().toISOString(),
    });
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close} statusBarTranslucent>
      {/* The status bar's icons stay white over a modal on Android: a band in the header colour keeps them readable. */}
      <View style={{ height: insets.top, backgroundColor: headerBackground }} />
      <View style={[styles.root, { backgroundColor: colors.background, paddingTop: spacing.md, paddingBottom: insets.bottom + spacing.md }]}>
        <View style={styles.header}>
          <Text style={[typography.h2, { color: colors.text }]}>Customer Signature</Text>
          <Text style={[typography.caption, { color: colors.muted }]}>Ask the customer to sign inside the box with a finger.</Text>
        </View>

        <View style={[styles.canvas, { borderColor: colors.border }]} onLayout={onLayout} {...responder.panHandlers}>
          <View pointerEvents="none" style={styles.baseline}>
            <Text style={styles.cross}>✕</Text>
            <View style={styles.line} />
          </View>
          {paths.length === 0 && !live ? (
            <Text pointerEvents="none" style={[styles.hint, { color: colors.muted }]}>
              Sign here
            </Text>
          ) : null}
          <Svg pointerEvents="none" width="100%" height="100%" style={StyleSheet.absoluteFill}>
            {paths.map((path, index) => (
              <Path key={index} d={path} stroke={INK} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            ))}
            {live ? <Path d={live} stroke={INK} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null}
          </Svg>
        </View>

        <Input label="Signed by" value={name} onChangeText={setName} autoCapitalize="words" />

        <View style={styles.actions}>
          <Button label="Cancel" variant="outline" onPress={close} style={styles.action} disabled={saving} />
          <Button label="Clear" variant="outline" onPress={clear} style={styles.action} disabled={saving || !paths.length} />
          <Button label={saving ? "Saving..." : "Save"} onPress={save} style={styles.action} loading={saving} disabled={saving || !paths.length} />
        </View>
      </View>
    </Modal>
  );
}

/** The saved signature, scaled to fit its box. */
export function SignaturePreview({ signature, height = 120 }: { signature: CustomerSignature; height?: number }) {
  return (
    <View style={[styles.preview, { height }]}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${signature.width} ${signature.height}`} preserveAspectRatio="xMidYMid meet">
        {signature.paths.map((path, index) => (
          <Path key={index} d={path} stroke={INK} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  header: {
    gap: spacing.xs,
  },
  canvas: {
    flex: 1,
    minHeight: 220,
    maxHeight: 420,
    borderWidth: 1,
    borderRadius: radius.md,
    backgroundColor: "#fff",
    overflow: "hidden",
  },
  baseline: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    bottom: "28%",
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.sm,
  },
  cross: {
    fontSize: 18,
    color: "#9ca3af",
    marginBottom: 2,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: "#d1d5db",
  },
  hint: {
    position: "absolute",
    alignSelf: "center",
    top: "30%",
    ...typography.body,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  action: {
    flex: 1,
  },
  preview: {
    width: "100%",
    borderRadius: radius.md,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    overflow: "hidden",
  },
});
