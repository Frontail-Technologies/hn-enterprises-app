import { ApiError } from "@/services/apiClient";
import { reportAccessLost, resetAccessLostForTests, setAccessLostListener } from "./accessErrors";

describe("reportAccessLost", () => {
  beforeEach(() => resetAccessLostForTests());

  it("calls the listener once per 5 seconds", () => {
    const listener = jest.fn();
    setAccessLostListener(listener);
    const error = new ApiError("Forbidden", 403);

    expect(reportAccessLost(error, 1_000)).toBe(true);
    expect(reportAccessLost(error, 3_000)).toBe(false);
    expect(reportAccessLost(error, 6_500)).toBe(true);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("does nothing without a listener", () => {
    expect(() => reportAccessLost(new ApiError("Forbidden", 403), 1)).not.toThrow();
  });
});
