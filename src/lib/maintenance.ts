/**
 * Maintenance mode signal. Set when the server answers 503 with
 * code "MAINTENANCE" or when /system/status says it is on; the root layout
 * then shows the maintenance screen over the whole app.
 */
export type MaintenanceSignal = { enabled: boolean; message: string };

const listeners = new Set<(signal: MaintenanceSignal) => void>();

export function onMaintenance(listener: (signal: MaintenanceSignal) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitMaintenance(signal: MaintenanceSignal) {
  listeners.forEach((listener) => {
    try {
      listener(signal);
    } catch (error) {
      console.error("[maintenance] listener failed", error);
    }
  });
}

export function isMaintenanceResponse(status: number, payload: { code?: unknown } | null | undefined) {
  return status === 503 && payload?.code === "MAINTENANCE";
}

/* Whether the maintenance screen is up right now (set by MaintenanceGate), so
   other pop-ups (e.g. the check-in reminder) can stay away while it is. */
let maintenanceOn = false;
const onListeners = new Set<() => void>();

export function setMaintenanceOn(value: boolean) {
  if (maintenanceOn === value) return;
  maintenanceOn = value;
  onListeners.forEach((listener) => listener());
}

export function subscribeMaintenanceOn(listener: () => void) {
  onListeners.add(listener);
  return () => {
    onListeners.delete(listener);
  };
}

export function getMaintenanceOn() {
  return maintenanceOn;
}
