import * as SecureStore from 'expo-secure-store';

import { LocalApiError, localApiRequest } from './localApi';

const SESSION_KEY = 'gia-pha-viet-api-session';
const configuredApiBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

export const API_BASE_URL = configuredApiBaseUrl
  ? configuredApiBaseUrl.replace(/\/+$/, '')
  : 'local://gia-pha-viet';
export const isApiConfigured = true;
export const isLocalApi = API_BASE_URL.startsWith('local://');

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
    try {
      const nextSession = await transportRequest<ApiSession>('/auth/refresh-token', {
        method: 'POST',
        body: { refreshToken: session.refreshToken },
        auth: false,
      }, null);
      await saveApiSession(nextSession);
      return nextSession;
    } catch {
      await clearApiSession();
      return null;
    }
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

function isFormDataBody(body: unknown): body is FormData {
  return typeof FormData !== 'undefined' && body instanceof FormData;
}

async function remoteApiRequest<T>(
  path: string,
  options: ApiRequestOptions,
  session: ApiSession | null,
) {
  const headers: Record<string, string> = { ...options.headers };
  if (session?.accessToken) {
    headers.Authorization = `Bearer ${session.accessToken}`;
  }
  if (options.body !== undefined && !isFormDataBody(options.body)) {
    headers['Content-Type'] ??= 'application/json';
  }

  const response = await fetch(
    `${API_BASE_URL}/${path.replace(/^\/+/, '')}`,
    {
      method: options.method ?? 'GET',
      headers,
      body:
        options.body === undefined
          ? undefined
          : isFormDataBody(options.body)
            ? options.body
            : JSON.stringify(options.body),
    },
  );

  const responseText = await response.text();
  let payload: unknown;
  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch {
      payload = responseText;
    }
  }

  if (!response.ok) {
    const message =
      payload && typeof payload === 'object' && 'message' in payload
        ? String((payload as { message?: unknown }).message)
        : `Yêu cầu API thất bại (${response.status}).`;
    throw new ApiError(message, response.status, payload);
  }

  return payload as T;
}

async function transportRequest<T>(
  path: string,
  options: ApiRequestOptions,
  session: ApiSession | null,
) {
  if (!isLocalApi) {
    return remoteApiRequest<T>(path, options, session);
  }
  return localApiRequest<T>(path, {
    method: options.method,
    body: options.body,
    session,
  });
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    method = 'GET',
    body,
    auth = true,
    retryAfterRefresh = true,
  } = options;
  const session = auth ? await getApiSession() : null;

  try {
    return await transportRequest<T>(path, { ...options, method, body }, session);
  } catch (error) {
    if (
      (error instanceof LocalApiError || error instanceof ApiError) &&
      error.status === 401 &&
      auth &&
      retryAfterRefresh
    ) {
      const refreshed = await refreshApiSession();
      if (refreshed) {
        return apiRequest<T>(path, { ...options, retryAfterRefresh: false });
      }
    }
    if (error instanceof LocalApiError) {
      throw new ApiError(error.message, error.status, error.details);
    }
    throw error;
  }
}

export function resolveApiAssetUrl(value?: string | null) {
  if (!value) return undefined;
  if (
    isLocalApi ||
    /^(?:https?:|data:|file:|content:|blob:)/i.test(value)
  ) {
    return value;
  }
  return `${API_BASE_URL}/${value.replace(/^\/+/, '')}`;
}
