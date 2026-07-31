import * as SecureStore from 'expo-secure-store';

import { LocalApiError, localApiRequest } from './localApi';

const SESSION_KEY = 'gia-pha-viet-api-session';

export const API_BASE_URL = 'local://gia-pha-viet';
export const isApiConfigured = true;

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
      const nextSession = await localApiRequest<ApiSession>('/auth/refresh-token', {
        method: 'POST',
        body: { refreshToken: session.refreshToken },
      });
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
    return await localApiRequest<T>(path, { method, body, session });
  } catch (error) {
    if (
      error instanceof LocalApiError &&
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
  return value || undefined;
}
