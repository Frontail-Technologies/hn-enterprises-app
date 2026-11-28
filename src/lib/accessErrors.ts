import type { ApiError } from "@/services/apiClient";

/**
 * A query got 403 (taken off a project, or never allowed). The provider that
 * owns the toast registers here; queryClient reports. Kept outside React so
 * the module-level QueryClient can call it.
 */
type Listener = (error: ApiError) => void;

let listener: Listener | null = null;
let lastNotifiedAt = Number.NEGATIVE_INFINITY;
const DEDUPE_MS = 5000;

export function setAccessLostListener(next: Listener | null) {
  listener = next;
}

/** Returns true when the listener ran (not deduped). */
export function reportAccessLost(error: ApiError, now = Date.now()) {
  if (now - lastNotifiedAt < DEDUPE_MS) return false;
  lastNotifiedAt = now;
  listener?.(error);
  return true;
}

/** Test hook. */
export function resetAccessLostForTests() {
  listener = null;
  lastNotifiedAt = Number.NEGATIVE_INFINITY;
}
