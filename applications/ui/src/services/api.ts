import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { ApiEnvelope, AuthTokens, PaginationMeta } from '../types/api';

const ACCESS_TOKEN_KEY = 'eduatlas_access_token';
const REFRESH_TOKEN_KEY = 'eduatlas_refresh_token';

const envApiUrl = (import.meta as any).env?.VITE_API_URL;
export const API_BASE_URL =
  envApiUrl && typeof envApiUrl === 'string' && envApiUrl.trim() !== ''
    ? envApiUrl.trim()
    : 'http://localhost:4000/api/v1';

export const isBackendConfigured = Boolean(envApiUrl && envApiUrl.trim() !== '');

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  requestId?: string;

  constructor(params: {
    message: string;
    status: number;
    code?: string;
    details?: unknown;
    requestId?: string;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.status = params.status;
    this.code = params.code || 'INTERNAL_SERVER_ERROR';
    this.details = params.details;
    this.requestId = params.requestId;
  }
}

export function getAccessToken(): string | null {
  try {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getRefreshToken(): string | null {
  try {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthTokens(tokens: AuthTokens): void {
  try {
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
  } catch {
    // Ignore storage errors in non-browser contexts
  }
}

export function clearAuthTokens(): void {
  try {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function unwrapItem<T>(payload: ApiEnvelope<T> | T): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as ApiEnvelope<T>).data as T;
  }
  return payload as T;
}

export function unwrapList<T>(payload: ApiEnvelope<T[]> | T[]): T[] {
  const data = unwrapItem(payload);
  return Array.isArray(data) ? data : [];
}

export function unwrapPage<T>(
  payload: ApiEnvelope<T[]> | { data: T[]; meta?: { pagination?: PaginationMeta } },
): { items: T[]; pagination: PaginationMeta | null } {
  const items = unwrapList<T>(payload as ApiEnvelope<T[]>);
  const pagination =
    payload && typeof payload === 'object' && 'meta' in payload
      ? ((payload as ApiEnvelope<T[]>).meta?.pagination ?? null)
      : null;
  return { items, pagination };
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function attemptTokenRefresh(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  try {
    const res = await axios.post<ApiEnvelope<{ tokens: AuthTokens }>>(
      `${API_BASE_URL}/auth/refresh`,
      { refreshToken },
      { headers: { 'Content-Type': 'application/json' }, timeout: 10000 },
    );
    const tokens = res.data?.data?.tokens;
    if (tokens?.accessToken && tokens?.refreshToken) {
      setAuthTokens(tokens);
      return tokens.accessToken;
    }
  } catch {
    clearAuthTokens();
  }
  return null;
}

apiClient.interceptors.response.use(
  (response) => response.data,
  async (error: AxiosError<ApiEnvelope<null>>) => {
    const originalConfig = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

    if (
      error.response?.status === 401 &&
      originalConfig &&
      !originalConfig._retry &&
      !originalConfig.url?.includes('/auth/login') &&
      !originalConfig.url?.includes('/auth/refresh') &&
      getRefreshToken()
    ) {
      originalConfig._retry = true;
      refreshPromise = refreshPromise || attemptTokenRefresh();
      const newAccessToken = await refreshPromise.finally(() => {
        refreshPromise = null;
      });
      if (newAccessToken && originalConfig.headers) {
        originalConfig.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalConfig);
      }
    }

    if (!error.response || error.code === 'ECONNABORTED' || error.message.includes('Network Error')) {
      console.warn(
        `[EduAtlas Flow] Backend is offline or unreachable at ${API_BASE_URL}. Falling back to snapshot constants data.`,
      );
      return Promise.reject(
        new ApiError({
          message: error.message || 'Network error',
          status: 0,
          code: 'NETWORK_ERROR',
        }),
      );
    }

    const body = error.response.data;
    return Promise.reject(
      new ApiError({
        message: body?.message || error.message || 'Request failed',
        status: error.response.status,
        code: body?.error?.code || 'HTTP_ERROR',
        details: body?.error?.details,
        requestId: body?.requestId,
      }),
    );
  },
);

export default apiClient;
