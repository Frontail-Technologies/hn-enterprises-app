import { ApiError } from "@/services/apiClient";
import { recordErrorCopy } from "./recordError";


describe("recordErrorCopy", () => {
  it("says removed for 404, without retry", () => {
    const copy = recordErrorCopy(new ApiError("Not found", 404), "customer");
    expect(copy.title).toBe("This was removed");
    expect(copy.canRetry).toBe(false);
  });

  it("says no access for 403, without retry", () => {
    const copy = recordErrorCopy(new ApiError("Forbidden", 403), "customer");
    expect(copy.title).toBe("You don't have access");
    expect(copy.description).toContain("customer");
    expect(copy.canRetry).toBe(false);
  });

  it("offers retry for network and unknown errors", () => {
    expect(recordErrorCopy(new ApiError("Unable to connect", 0)).canRetry).toBe(true);
    expect(recordErrorCopy(new Error("boom")).canRetry).toBe(true);
  });
});
