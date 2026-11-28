import { Wrench } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, BackHandler, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { onMaintenance, type MaintenanceSignal } from "@/lib/maintenance";
import { queryClient } from "@/queries/queryClient";
import { apiRequest } from "@/services/apiClient";

const POLL_WHILE_ON_MS = 30_000;
const POLL_WHILE_OFF_MS = 120_000;

async function fetchMaintenance(): Promise<MaintenanceSignal | null> {
  try {
    const status = await apiRequest<{ maintenance?: MaintenanceSignal }>("/system/status", { auth: false, skipRefresh: true });
    return status?.maintenance ?? { enabled: false, message: "" };
  } catch {
    // Offline or an older server without this endpoint: don't block.
    return null;
  }
}

/**
 * Covers the whole app while the admin has maintenance mode on. Checked on
 * start, on resume, every couple of minutes, and immediately when any API
 * call answers 503 MAINTENANCE.
 */
export function MaintenanceGate() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<MaintenanceSignal>({ enabled: false, message: "" });
  const [checking, setChecking] = useState(false);
  const enabledRef = useRef(false);

  const apply = useCallback((next: MaintenanceSignal) => {
    const wasOn = enabledRef.current;
    enabledRef.current = next.enabled;
    setState(next);
    // Back from maintenance: reload what the screens show.
    if (wasOn && !next.enabled) void queryClient.invalidateQueries();
  }, []);

  const check = useCallback(async () => {
    const next = await fetchMaintenance();
    if (next) apply(next);
  }, [apply]);

  /** "Try again" button: same check, with a spinner. */
  const retry = async () => {
    setChecking(true);
    try {
      await check();
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    // First check once mounted (state changes only after the request returns).
    void fetchMaintenance().then((next) => {
      if (next) apply(next);
    });
    const unsubscribe = onMaintenance(apply);
    const appState = AppState.addEventListener("change", (status) => {
      if (status === "active") void check();
    });
    return () => {
      unsubscribe();
      appState.remove();
    };
  }, [apply, check]);

  useEffect(() => {
    const timer = setInterval(() => void check(), state.enabled ? POLL_WHILE_ON_MS : POLL_WHILE_OFF_MS);
    return () => clearInterval(timer);
  }, [check, state.enabled]);

  useEffect(() => {
    if (!state.enabled) return;
    // Keep the hardware back button from navigating the screens underneath.
    const sub = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => sub.remove();
  }, [state.enabled]);

  if (!state.enabled) return null;

  return (
    <View
      style={[
        styles.overlay,
        { backgroundColor: colors.background, paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl },
      ]}
      accessibilityViewIsModal
    >
      <View style={[styles.icon, { backgroundColor: colors.softOrange }]}>
        <Wrench size={34} color={colors.primary} />
      </View>
      <Text style={[typography.h1, styles.center, { color: colors.text }]}>Under maintenance</Text>
      <Text style={[typography.body, styles.center, { color: colors.muted }]}>
        {state.message || "The app is under maintenance. Please try again in a little while."}
      </Text>
      <Button label="Try again" onPress={() => void retry()} loading={checking} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
    elevation: 1000,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  icon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  center: {
    textAlign: "center",
  },
  button: {
    marginTop: spacing.md,
    alignSelf: "stretch",
  },
});
