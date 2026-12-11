const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

const ACCESS_KEY = "iot_access_token";
const REFRESH_KEY = "iot_refresh_token";

export class ApiError extends Error {
  status: number;
  data: unknown;
  fieldErrors: Record<string, string[]>;

  constructor(
    status: number,
    message: string,
    data: unknown = null,
    fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
    this.fieldErrors = fieldErrors;
  }
}

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY);
}

export function setTokens(access: string, refresh?: string): void {
  localStorage.setItem(ACCESS_KEY, access);
  if (refresh) {
    localStorage.setItem(REFRESH_KEY, refresh);
  }
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export function extractDrfErrors(
  data: unknown,
  fallback = "Ошибка запроса к серверу",
): { message: string; fieldErrors: Record<string, string[]> } {
  if (!data || typeof data !== "object") {
    if (typeof data === "string" && data.trim()) {
      return { message: data, fieldErrors: {} };
    }
    return { message: fallback, fieldErrors: {} };
  }

  const record = data as Record<string, unknown>;
  const fieldErrors: Record<string, string[]> = {};
  const messages: string[] = [];

  const walk = (obj: Record<string, unknown>, prefix = "") => {
    for (const [key, val] of Object.entries(obj)) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      if (Array.isArray(val)) {
        const list = val.map((item) => String(item));
        fieldErrors[fullKey] = list;
        messages.push(...list);
      } else if (typeof val === "string") {
        fieldErrors[fullKey] = [val];
        messages.push(val);
      } else if (val && typeof val === "object") {
        walk(val as Record<string, unknown>, fullKey);
      }
    }
  };

  walk(record);

  if (typeof record.detail === "string") {
    return { message: record.detail, fieldErrors };
  }

  return {
    message: messages[0] || fallback,
    fieldErrors,
  };
}

let refreshPromise: Promise<string | null> | null = null;
let onUnauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorizedHandler = handler;
}

async function refreshAccessToken(): Promise<string | null> {
  const refresh = getRefreshToken();
  if (!refresh) {
    return null;
  }

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/user/token/refresh/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh }),
        });
        if (!response.ok) {
          clearTokens();
          return null;
        }
        const payload = (await response.json()) as { access?: string; refresh?: string };
        if (!payload.access) {
          clearTokens();
          return null;
        }
        setTokens(payload.access, payload.refresh);
        return payload.access;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  auth?: boolean;
  retryOnAuthFail?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {
    body,
    auth = true,
    retryOnAuthFail = true,
    headers: customHeaders,
    ...rest
  } = options;

  const headers = new Headers(customHeaders);
  if (body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (auth) {
    const token = getAccessToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401 && auth && retryOnAuthFail) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return apiRequest<T>(path, { ...options, retryOnAuthFail: false });
    }
    clearTokens();
    onUnauthorizedHandler?.();
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const data = isJson ? await response.json().catch(() => null) : await response.text().catch(() => null);

  if (!response.ok) {
    const { message, fieldErrors } = extractDrfErrors(
      data,
      `Ошибка HTTP ${response.status}`,
    );
    throw new ApiError(response.status, message, data, fieldErrors);
  }

  return data as T;
}
