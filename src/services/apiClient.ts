import * as SecureStore from 'expo-secure-store';

const SESSION_KEY = 'gia-pha-viet-api-session';
const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

export const API_BASE_URL = (
  configuredUrl || (__DEV__ ? 'http://10.0.2.2:3000/api' : '')
).replace(/\/+$/, '');

export const isApiConfigured = Boolean(API_BASE_URL);

export interface ApiUser {
  id: number;
  email: string;
  name?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiSession {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt?: string;
  user: ApiUser;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let cachedSession: ApiSession | null | undefined;
let refreshPromise: Promise<ApiSession | null> | undefined;

function requireApiUrl() {
  if (!API_BASE_URL) {
    throw new Error(
      'Thiếu EXPO_PUBLIC_API_URL. Hãy cấu hình địa chỉ REST API của website.',
    );
  }
  return API_BASE_URL;
}

function apiMessage(payload: unknown, fallback: string) {
  if (!payload || typeof payload !== 'object') return fallback;
  const message = (payload as { message?: unknown }).message;
  if (Array.isArray(message)) return message.join('\n');
  if (typeof message === 'string') return message;
  const error = (payload as { error?: unknown }).error;
  return typeof error === 'string' ? error : fallback;
}

async function parseResponse(response: Response) {
  if (response.status === 204) return undefined;
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function getApiSession() {
  if (cachedSession !== undefined) return cachedSession;
  const value = await SecureStore.getItemAsync(SESSION_KEY);
  if (!value) {
    cachedSession = null;
    return null;
  }
  try {
    cachedSession = JSON.parse(value) as ApiSession;
    return cachedSession;
  } catch {
    await SecureStore.deleteItemAsync(SESSION_KEY);
    cachedSession = null;
    return null;
  }
}

export async function saveApiSession(session: ApiSession) {
  cachedSession = session;
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
}

export async function clearApiSession() {
  cachedSession = null;
  await SecureStore.deleteItemAsync(SESSION_KEY);
}

export async function hasApiSession() {
  return Boolean(await getApiSession());
}

async function refreshApiSession() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const session = await getApiSession();
    if (!session?.refreshToken) return null;

    const response = await fetch(`${requireApiUrl()}/auth/refresh-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    });
    const payload = await parseResponse(response);
    if (!response.ok) {
      await clearApiSession();
      return null;
    }

    const nextSession = payload as ApiSession;
    await saveApiSession(nextSession);
    return nextSession;
  })().finally(() => {
    refreshPromise = undefined;
  });

  return refreshPromise;
}

interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  auth?: boolean;
  retryAfterRefresh?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    method = 'GET',
    body,
    headers = {},
    auth = true,
    retryAfterRefresh = true,
  } = options;
  const session = auth ? await getApiSession() : null;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const requestHeaders: Record<string, string> = { ...headers };

  if (body !== undefined && !isFormData) {
    requestHeaders['Content-Type'] ??= 'application/json';
  }
  if (session?.accessToken) {
    requestHeaders.Authorization = `Bearer ${session.accessToken}`;
  }

  let response: Response;
  try {
    response = await fetch(
      `${requireApiUrl()}${path.startsWith('/') ? path : `/${path}`}`,
      {
        method,
        headers: requestHeaders,
        body:
          body === undefined
            ? undefined
            : isFormData
              ? (body as FormData)
              : JSON.stringify(body),
      },
    );
  } catch {
    throw new Error(
      `Không thể kết nối API tại ${API_BASE_URL}. Hãy kiểm tra backend và địa chỉ mạng.`,
    );
  }

  if (response.status === 401 && auth && retryAfterRefresh) {
    const refreshed = await refreshApiSession();
    if (refreshed) {
      return apiRequest<T>(path, {
        ...options,
        retryAfterRefresh: false,
      });
    }
  }

  const payload = await parseResponse(response);
  if (!response.ok) {
    throw new ApiError(
      apiMessage(payload, `API trả về lỗi ${response.status}.`),
      response.status,
      payload,
    );
  }
  return payload as T;
}

export function resolveApiAssetUrl(value?: string | null) {
  if (!value) return undefined;
  if (/^(https?:|data:|file:|content:)/i.test(value)) return value;
  const origin = API_BASE_URL.replace(/\/api$/, '');
  return `${origin}${value.startsWith('/') ? value : `/${value}`}`;
}

