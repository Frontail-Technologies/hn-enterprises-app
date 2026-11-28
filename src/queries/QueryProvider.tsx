import { QueryClientProvider } from "@tanstack/react-query";
import { useEffect, type PropsWithChildren } from "react";
import { AppState } from "react-native";

import { useToast } from "@/context/ToastContext";
import { setAccessLostListener } from "@/lib/accessErrors";
import { queryClient } from "./queryClient";

/** Back in the app after this long: refetch what is on screen. */
const RESUME_REFETCH_AFTER_MS = 30 * 1000;

export function AppQueryProvider({ children }: PropsWithChildren) {
  const { showToast } = useToast();

  useEffect(() => {
    setAccessLostListener(() => showToast("You don't have access to this any more", "error"));
    return () => setAccessLostListener(null);
  }, [showToast]);

  useEffect(() => {
    let backgroundedAt: number | null = null;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background" || state === "inactive") {
        backgroundedAt ??= Date.now();
        return;
      }
      if (state === "active" && backgroundedAt !== null) {
        const away = Date.now() - backgroundedAt;
        backgroundedAt = null;
        // Picks up changes made by the admin meanwhile (e.g. removed from a project).
        if (away >= RESUME_REFETCH_AFTER_MS) void queryClient.refetchQueries({ type: "active", stale: true });
      }
    });
    return () => subscription.remove();
  }, []);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
