import { planningInvalidationKeys } from "./planning.queries";
import { queryKeys } from "./keys";

describe("planningInvalidationKeys", () => {
  it("refreshes planning lists, the activity feed and stats after a save", () => {
    const keys = planningInvalidationKeys();
    expect(keys).toContainEqual(queryKeys.planning.all);
    expect(keys).toContainEqual(queryKeys.activity.all);
    expect(keys).toContainEqual(queryKeys.stats.all);
  });

  it("plan and DPR list keys sit under the planning prefix", () => {
    expect(queryKeys.planning.plans({ projectId: "p", date: "2026-01-01" })[0]).toBe("planning");
    expect(queryKeys.planning.dprs({ projectId: "p" })[0]).toBe("planning");
  });
});
