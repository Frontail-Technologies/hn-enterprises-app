import { customerDayStatus, filterForMode } from "./planningStatus";
import type { BackendDprRecord, BackendSitePlan } from "@/services/planning.service";

const plan = (status?: BackendSitePlan["status"]) => ({ id: "p", status }) as BackendSitePlan;
const dpr = { id: "d", status: "draft" } as BackendDprRecord;

describe("customerDayStatus", () => {
  it("work mode follows the plan's review status", () => {
    expect(customerDayStatus("work")).toBe("not_planned");
    expect(customerDayStatus("work", plan("approved"))).toBe("approved");
    expect(customerDayStatus("work", plan("sent_back"))).toBe("sent_back");
    expect(customerDayStatus("work", plan())).toBe("submitted");
  });

  it("dpr mode is reported / not reported", () => {
    expect(customerDayStatus("dpr", plan("approved"))).toBe("not_reported");
    expect(customerDayStatus("dpr", undefined, dpr)).toBe("reported");
  });
});

describe("filterForMode", () => {
  it("keeps a filter that exists in the mode and resets one that doesn't", () => {
    expect(filterForMode("work", "sent_back")).toBe("sent_back");
    expect(filterForMode("dpr", "sent_back")).toBe("all");
    expect(filterForMode("dpr", "reported")).toBe("reported");
  });
});
