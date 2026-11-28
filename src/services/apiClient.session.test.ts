// jest hoists jest.mock above this import.
import { apiRequest, onSessionExpired, setTokens } from "./apiClient";

jest.mock("expo-secure-store", () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
  };
});

function jsonResponse(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

describe("session expiry", () => {
  const fetchMock = jest.fn();
  beforeEach(async () => {
    fetchMock.mockReset();
    (globalThis as { fetch: unknown }).fetch = fetchMock;
    await setTokens("access", "refresh");
  });

  it("fires onSessionExpired when the refresh token is refused", async () => {
    const listener = jest.fn();
    const off = onSessionExpired(listener);
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401, { success: false, message: "Unauthorized" }))
      .mockResolvedValueOnce(jsonResponse(401, { success: false, message: "Session expired" }));

    await expect(apiRequest("/customers")).rejects.toMatchObject({ status: 401 });
    expect(listener).toHaveBeenCalledTimes(1);
    off();
  });

  it("does not log out when the refresh call can't reach the server", async () => {
    const listener = jest.fn();
    const off = onSessionExpired(listener);
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401, { success: false }))
      .mockRejectedValueOnce(new TypeError("Network request failed"));

    await expect(apiRequest("/customers")).rejects.toMatchObject({ status: 401 });
    expect(listener).not.toHaveBeenCalled();
    off();
  });

  it("retries the request with new tokens when refresh works", async () => {
    const listener = jest.fn();
    const off = onSessionExpired(listener);
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401, { success: false }))
      .mockResolvedValueOnce(jsonResponse(200, { success: true, data: { accessToken: "a2", refreshToken: "r2" } }))
      .mockResolvedValueOnce(jsonResponse(200, { success: true, data: [1, 2] }));

    await expect(apiRequest("/customers")).resolves.toEqual([1, 2]);
    expect(listener).not.toHaveBeenCalled();
    off();
  });
});
