import { ApiError, createApiClient } from '@sinvcar/api-client';
import { API_URL } from '../utils/config';

const configuredBaseUrl = import.meta.env.VITE_FASTAPI_URL
  || API_URL.replace(/\/api\/?$/, '');

export const FASTAPI_BASE_URL = configuredBaseUrl.replace(/\/$/, '');

const refreshAccessToken = async (): Promise<string | null> => {
  const refreshToken = localStorage.getItem('refresh_token');
  if (!refreshToken) return null;

  const response = await fetch(`${API_URL}/auth/token/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: refreshToken }),
  });
  if (!response.ok) return null;

  const payload = (await response.json()) as { access?: string };
  if (!payload.access) return null;
  localStorage.setItem('access_token', payload.access);
  return payload.access;
};

const fetchWithAuth: typeof fetch = async (input, init) => {
  const request = new Request(input, init);
  const token = localStorage.getItem('access_token');
  if (token) request.headers.set('Authorization', `Bearer ${token}`);
  const retrySource = request.clone();

  let response = await fetch(request);
  if (response.status !== 401) return response;

  try {
    const access = await refreshAccessToken();
    if (!access) throw new Error('No se pudo refrescar la sesión.');
    retrySource.headers.set('Authorization', `Bearer ${access}`);
    response = await fetch(retrySource);
  } catch {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    window.location.href = '/login';
  }
  return response;
};

export const fastApi = createApiClient({
  baseUrl: FASTAPI_BASE_URL,
  fetch: fetchWithAuth,
});

export interface ApiResult<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

export function unwrapResponse<T>(result: ApiResult<T>): T {
  if (result.error !== undefined || result.data === undefined) {
    throw new ApiError(result.response.status, result.error);
  }
  return result.data;
}
