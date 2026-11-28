import { emitMaintenance, isMaintenanceResponse, onMaintenance } from "./maintenance";

describe("maintenance signal", () => {
  it("recognises only a 503 with code MAINTENANCE", () => {
    expect(isMaintenanceResponse(503, { code: "MAINTENANCE" })).toBe(true);
    expect(isMaintenanceResponse(503, { code: "OTHER" })).toBe(false);
    expect(isMaintenanceResponse(500, { code: "MAINTENANCE" })).toBe(false);
    expect(isMaintenanceResponse(503, null)).toBe(false);
  });

  it("notifies listeners until they unsubscribe", () => {
    const seen: string[] = [];
    const off = onMaintenance((signal) => seen.push(signal.message));
    emitMaintenance({ enabled: true, message: "Back at 5" });
    off();
    emitMaintenance({ enabled: true, message: "ignored" });
    expect(seen).toEqual(["Back at 5"]);
  });
});
