import { API_BASE_URL } from "../config";
import { platform } from "../platform";

const REFRESH_TOKEN_KEY = "refreshToken";
const REFRESH_PATH = "/api/auth/refresh";

export interface TokenPair {
  access_token?: string;
  refresh_token?: string;
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

let accessToken: string | null = null;
let pendingRefresh: Promise<boolean> | null = null;

async function send(path: string, { method = "GET", body, signal }: RequestOptions) {
  const headers = new Headers({ "X-AbilityHire-Client": platform.isNative ? "native" : "web" });
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers.set("Content-Type", "application/json");
  return fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    credentials: platform.isNative ? "omit" : "same-origin",
    signal,
  });
}

async function toError(response: Response) {
  const payload = await response.json().catch(() => null);
  const error = payload?.error;
  if (typeof error === "string") return new ApiError(response.status, "error", error);
  return new ApiError(
    response.status,
    error?.code ?? "error",
    error?.message ?? response.statusText,
    error?.fields,
  );
}

export async function storeTokens(tokens: TokenPair) {
  if (!platform.isNative) return;
  accessToken = tokens.access_token ?? null;
  if (tokens.refresh_token) await platform.secureStorage.set(REFRESH_TOKEN_KEY, tokens.refresh_token);
}

export async function clearTokens() {
  accessToken = null;
  await platform.secureStorage.remove(REFRESH_TOKEN_KEY);
}

export async function storedRefreshToken() {
  return platform.isNative ? await platform.secureStorage.get(REFRESH_TOKEN_KEY) : null;
}

async function refreshTokens() {
  const response = await send(REFRESH_PATH, {
    method: "POST",
    body: { refresh_token: await storedRefreshToken() },
  });
  if (!response.ok) {
    if (response.status === 401) await clearTokens();
    return false;
  }
  await storeTokens(await response.json());
  return true;
}

function refreshOnce() {
  pendingRefresh ??= refreshTokens().finally(() => {
    pendingRefresh = null;
  });
  return pendingRefresh;
}

export async function request<Result>(path: string, options: RequestOptions = {}): Promise<Result> {
  let response = await send(path, options);
  const canRefresh = response.status === 401 && !path.startsWith("/api/auth/");
  if (canRefresh && (await refreshOnce())) response = await send(path, options);
  if (!response.ok) throw await toError(response);
  return response.status === 204 ? (undefined as Result) : response.json();
}

export async function restoreSession() {
  return refreshOnce();
}
