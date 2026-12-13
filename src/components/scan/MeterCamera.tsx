import { useRef, useState } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/AppText";
import { CameraView } from "expo-camera";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X, Zap, ZapOff } from "lucide-react-native";

import { typography } from "@/constants/typography";

export type CapturedPhoto = { uri: string; width: number; height: number };

/** Big enough to read the meter wheels, small enough not to run a cheap phone out of memory. */
const MAX_LONG_EDGE = 2600;

function pickPictureSize(sizes: string[]) {
  return sizes
    .map((size) => {
      const [width, height] = size.split("x").map(Number);
      return { size, width, height };
    })
    .filter((item) => item.width > 0 && item.height > 0 && Math.max(item.width, item.height) <= MAX_LONG_EDGE)
    .sort((a, b) => b.width * b.height - a.width * a.height)[0]?.size;
}

/**
 * Camera inside the app for the meter scan. The phone's own camera app sends
 * our app to the background, and on phones short of memory Android closes it
 * there: after the photo the app opened again on Home, which looked like a crash.
 */
export function MeterCamera({
  visible,
  onCapture,
  onClose,
  onError,
}: {
  visible: boolean;
  onCapture: (photo: CapturedPhoto) => void;
  onClose: () => void;
  onError: (error: unknown) => void;
}) {
  const insets = useSafeAreaInsets();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [taking, setTaking] = useState(false);
  const [torch, setTorch] = useState(false);
  const [pictureSize, setPictureSize] = useState<string>();

  const handleReady = async () => {
    setReady(true);
    try {
      const sizes = await camera.current?.getAvailablePictureSizesAsync();
      const size = sizes ? pickPictureSize(sizes) : undefined;
      if (size) setPictureSize(size);
    } catch {
      // Keep the camera's default size.
    }
  };

  const shoot = async () => {
    if (!camera.current || !ready || taking) return;
    setTaking(true);
    try {
      const picture = await camera.current.takePictureAsync({ quality: 0.85, shutterSound: false });
      if (picture?.uri) {
        setReady(false);
        setTorch(false);
        onCapture({ uri: picture.uri, width: picture.width, height: picture.height });
      }
    } catch (error) {
      onError(error);
    } finally {
      setTaking(false);
    }
  };

  const close = () => {
    setReady(false);
    setTorch(false);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.root}>
        {visible ? (
          <CameraView
            ref={camera}
            style={StyleSheet.absoluteFill}
            facing="back"
            enableTorch={torch}
            pictureSize={pictureSize}
            onCameraReady={() => void handleReady()}
            onMountError={(event) => onError(new Error(event.message))}
          />
        ) : null}

        <View style={[styles.top, { paddingTop: insets.top + 12 }]}>
          <Pressable onPress={close} hitSlop={12} style={styles.roundButton} accessibilityLabel="Close camera">
            <X size={24} color="#fff" />
          </Pressable>
          <Text style={[typography.body, styles.hint]}>Fit the meter wheels and the meter number in the photo</Text>
          <Pressable onPress={() => setTorch((on) => !on)} hitSlop={12} style={styles.roundButton} accessibilityLabel="Torch">
            {torch ? <Zap size={22} color="#FFD54F" /> : <ZapOff size={22} color="#fff" />}
          </Pressable>
        </View>

        <View style={[styles.bottom, { paddingBottom: insets.bottom + 24 }]}>
          <Pressable
            onPress={() => void shoot()}
            disabled={!ready || taking}
            accessibilityLabel="Take photo"
            style={({ pressed }) => [styles.shutter, (pressed || taking) && styles.shutterPressed, !ready && styles.shutterOff]}
          >
            {taking ? <ActivityIndicator color="#000" /> : <View style={styles.shutterInner} />}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000" },
  top: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  hint: { flex: 1, color: "#fff", textAlign: "center" },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  bottom: { position: "absolute", bottom: 0, left: 0, right: 0, alignItems: "center", paddingTop: 24 },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.25)",
  },
  shutterInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: "#fff" },
  shutterPressed: { transform: [{ scale: 0.94 }] },
  shutterOff: { opacity: 0.5 },
});
