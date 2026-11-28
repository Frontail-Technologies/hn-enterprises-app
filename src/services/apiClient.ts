import * as SecureStore from "expo-secure-store";

import { emitMaintenance, isMaintenanceResponse } from "@/lib/maintenance";

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? "http://10.0.2.2:3005/api";
const REQUEST_TIMEOUT_MS = 12000;

const ACCESS_TOKEN_KEY = "hn_access_token";
const REFRESH_TOKEN_KEY = "hn_refresh_token";

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

type ApiRequestOptions = RequestInit & {
  auth?: boolean;
  skipRefresh?: boolean;
  timeoutMs?: number;
};

type ApiResponse<T> = {
  success?: boolean;
  message?: string;
  /** "MAINTENANCE" with a 503 while the admin has the app blocked. */
  code?: string;
  data?: T;
  errors?: unknown;
  meta?: { pagination?: PaginationMeta; [key: string]: unknown };
};

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

/** true = new tokens; "expired" = refresh refused (logged out); false = couldn't reach the server. */
type RefreshResult = true | false | "expired";
let refreshPromise: Promise<RefreshResult> | null = null;

/**
 * Fired when the session is really over (the refresh token was refused), so
 * AuthContext can log out instead of leaving a "logged in" UI where every call
 * fails. Not fired for network errors: offline is not a logout.
 */
const sessionExpiredListeners = new Set<() => void>();

export function onSessionExpired(listener: () => void) {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

/** Shows the maintenance screen when the server says the app is blocked. */
function checkMaintenance(status: number, payload: ApiResponse<unknown> | null) {
  if (isMaintenanceResponse(status, payload)) {
    emitMaintenance({ enabled: true, message: payload?.message ?? "The app is under maintenance." });
  }
}

function emitSessionExpired() {
  sessionExpiredListeners.forEach((listener) => {
    try {
      listener();
    } catch (error) {
      console.error("[apiClient] session-expired listener failed", error);
    }
  });
}

/** True for errors that mean "you can't see this" / "it is gone": no point retrying. */
export function isAccessError(error: unknown): error is ApiError {
  return error instanceof ApiError && (error.status === 401 || error.status === 403 || error.status === 404);
}

let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;
let rememberSession = true;

export function getApiOrigin() {
  return API_BASE_URL.replace(/\/api\/?$/, "");
}

export async function getAccessToken() {
  if (memoryAccessToken !== null) return memoryAccessToken;
  return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken() {
  if (memoryRefreshToken !== null) return memoryRefreshToken;
  return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
}

export async function setTokens(accessToken: string, refreshToken: string, rememberMe = rememberSession) {
  rememberSession = rememberMe;
  memoryAccessToken = accessToken;
  memoryRefreshToken = refreshToken;

  if (rememberMe) {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken),
    ]);
  } else {
    await clearPersistedTokens();
  }
}

async function clearPersistedTokens() {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
  ]);
}

export async function clearTokens() {
  memoryAccessToken = null;
  memoryRefreshToken = null;
  rememberSession = true;
  await clearPersistedTokens();
}

async function performRequest(path: string, options: ApiRequestOptions): Promise<Response> {
  const { auth = true, skipRefresh = false, timeoutMs, headers, ...requestOptions } =
    options;
  const token = auth ? await getAccessToken() : null;
  const isFormData = typeof FormData !== "undefined" && requestOptions.body instanceof FormData;

  const response = await requestWithTimeout(
    `${API_BASE_URL}${path}`,
    {
      ...requestOptions,
      headers: {
        Accept: "application/json",
        "ngrok-skip-browser-warning": "true",
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    },
    timeoutMs,
  );

  if (response.status === 401 && auth && !skipRefresh) {
    const refreshed = await refreshAccessToken();
    if (refreshed === true) {
      return performRequest(path, { ...options, skipRefresh: true });
    }
    if (refreshed === "expired") emitSessionExpired();
  }

  return response;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const response = await performRequest(path, options);
  return parseResponse<T>(response);
}

export async function apiRequestPaginated<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<{ data: T; pagination?: PaginationMeta; meta?: Record<string, unknown> }> {
  const response = await performRequest(path, options);
  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || payload?.success === false) {
    checkMaintenance(response.status, payload);
    throw new ApiError(payload?.message ?? "Something went wrong", response.status, payload?.errors);
  }

  return { data: payload?.data as T, pagination: payload?.meta?.pagination, meta: payload?.meta as Record<string, unknown> | undefined };
}

export async function apiRequestFormData<T>(
  path: string,
  formData: FormData,
  options: {
    method?: string;
    auth?: boolean;
    timeoutMs?: number;
    skipRefresh?: boolean;
    onProgress?: (fraction: number) => void;
  } = {},
): Promise<T> {
  const { method = "POST", auth = true, timeoutMs = REQUEST_TIMEOUT_MS, skipRefresh = false, onProgress } = options;
  const token = auth ? await getAccessToken() : null;

  const { status, payload } = await sendFormDataViaXhr(`${API_BASE_URL}${path}`, formData, method, token, timeoutMs, onProgress);

  if (status === 401 && auth && !skipRefresh) {
    const refreshed = await refreshAccessToken();
    if (refreshed === true) {
      return apiRequestFormData<T>(path, formData, { ...options, skipRefresh: true });
    }
    if (refreshed === "expired") emitSessionExpired();
  }

  if (status < 200 || status >= 300 || payload?.success === false) {
    checkMaintenance(status, payload);
    throw new ApiError(payload?.message ?? "Something went wrong", status, payload?.errors);
  }

  return payload?.data as T;
}

function sendFormDataViaXhr(
  url: string,
  formData: FormData,
  method: string,
  token: string | null,
  timeoutMs: number,
  onProgress?: (fraction: number) => void,
): Promise<{ status: number; payload: ApiResponse<unknown> | null }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.timeout = timeoutMs;
    xhr.open(method, url);
    xhr.setRequestHeader("Accept", "application/json");
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);

    if (onProgress && xhr.upload) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(event.loaded / event.total);
      };
    }

    xhr.onload = () => {
      let payload: ApiResponse<unknown> | null = null;
      try {
        payload = JSON.parse(xhr.responseText);
      } catch {
        payload = null;
      }
      resolve({ status: xhr.status, payload });
    };

    xhr.onerror = () => {
      console.error("[apiClient] xhr formdata request failed", { url, method });
      reject(new ApiError("Unable to connect to server", 0));
    };
    xhr.ontimeout = () => reject(new ApiError("Server connection timed out", 0));

    xhr.send(formData);
  });
}

async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = performRefreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

async function performRefreshAccessToken(): Promise<RefreshResult> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return "expired";

  try {
    const response = await requestWithTimeout(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${refreshToken}`,
      },
    });

    const data = await parseResponse<{
      accessToken: string;
      refreshToken: string;
    }>(response);

    if (!data.accessToken || !data.refreshToken) return false;
    await setTokens(data.accessToken, data.refreshToken);
    return true;
  } catch (error) {
    // No network / timeout (status 0) or a server error: keep the session and try again later.
    if (error instanceof ApiError && (error.status === 0 || error.status >= 500)) return false;
    await clearTokens();
    return "expired";
  }
}

async function requestWithTimeout(url: string, options: RequestInit, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new ApiError("Server connection timed out", 0);
    }

    console.error("[apiClient] fetch threw", {
      url,
      name: error instanceof Error ? error.name : typeof error,
      message: error instanceof Error ? error.message : String(error),
      error,
    });
    throw new ApiError("Unable to connect to server", 0);
  } finally {
    clearTimeout(timeoutId);
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as
    | ApiResponse<T>
    | null;

  if (!response.ok || payload?.success === false) {
    checkMaintenance(response.status, payload);
    throw new ApiError(
      payload?.message ?? "Something went wrong",
      response.status,
      payload?.errors,
    );
  }

  return payload?.data as T;
}
