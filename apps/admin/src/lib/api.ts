// apps/admin/src/lib/api.ts
/**
 * Thin wrapper around fetch for the CITC API.
 * - Automatically attaches Authorization header from localStorage (access token).
 * - On 401, attempts a silent token refresh and retries once.
 * - Throws ApiError on non-2xx responses.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  const token = localStorage.getItem('citc_access_token');
  if (!token || token === 'undefined' || token === 'null') return null;
  return token;
}

export function setAccessToken(token: string): void {
  if (typeof window === 'undefined') return;
  if (!token || token === 'undefined' || token === 'null') {
    localStorage.removeItem('citc_access_token');
  } else {
    localStorage.setItem('citc_access_token', token);
  }
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  const token = localStorage.getItem('citc_refresh_token');
  if (!token || token === 'undefined' || token === 'null') return null;
  return token;
}

export function setRefreshToken(token: string): void {
  if (typeof window === 'undefined') return;
  if (!token || token === 'undefined' || token === 'null') {
    localStorage.removeItem('citc_refresh_token');
  } else {
    localStorage.setItem('citc_refresh_token', token);
  }
}

export function clearTokens(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('citc_access_token');
  localStorage.removeItem('citc_refresh_token');
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.ok) {
    const text = await res.text();
    if (!text) return {} as T;
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === 'object' && 'data' in parsed) {
      return parsed.data as T;
    }
    return parsed as T;
  }

  let errorBody: { error?: { code?: string; message?: string } } = {};
  try {
    errorBody = await res.json();
  } catch {
    // ignore parse error
  }

  throw new ApiError(
    res.status,
    errorBody.error?.code ?? 'UNKNOWN_ERROR',
    errorBody.error?.message ?? `HTTP ${res.status}`,
  );
}

export async function refreshAccessToken(): Promise<string | null> {
  try {
    const storedRefreshToken = getRefreshToken();
    const res = await fetch(`${API_BASE}/admin/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: storedRefreshToken }),
      credentials: 'include', // sends the httpOnly refresh cookie
    });
    if (!res.ok) return null;
    const json = await res.json();
    const data = json && typeof json === 'object' && 'data' in json ? (json.data as any) : json;
    const token = data?.accessToken || null;
    const nextRefreshToken = data?.refreshToken || null;

    if (token && typeof token === 'string' && token !== 'undefined') {
      setAccessToken(token);
      if (nextRefreshToken) setRefreshToken(nextRefreshToken);
      return token;
    }
    return null;
  } catch {
    return null;
  }
}

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown;
  siteId?: string; // Kept as optional for backwards compatibility
};

export async function apiRequest<T = unknown>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { body, siteId: _siteId, ...fetchOptions } = options;
  const token = getAccessToken();

  const headers: Record<string, string> = {
    ...(fetchOptions.headers as Record<string, string>),
  };

  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const serializedBody =
    body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined;

  const res = await fetch(`${API_BASE}${path}`, {
    ...fetchOptions,
    headers,
    body: serializedBody,
    credentials: 'include',
  });

  // Silent refresh on 401 (skip for auth endpoints to prevent loops)
  if (res.status === 401 && !path.startsWith('/admin/auth/')) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      headers['Authorization'] = `Bearer ${newToken}`;
      const retryRes = await fetch(`${API_BASE}${path}`, {
        ...fetchOptions,
        headers,
        body: serializedBody,
        credentials: 'include',
      });
      return handleResponse<T>(retryRes);
    }
    // Refresh failed — clear tokens and redirect to login only if not already on /login
    clearTokens();
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      window.location.href = '/login';
    }
    throw new ApiError(401, 'SESSION_EXPIRED', 'Session expired. Please log in again.');
  }

  return handleResponse<T>(res);
}

// Convenience methods
export const api = {
  get: <T = unknown>(path: string, opts?: RequestOptions) =>
    apiRequest<T>(path, { ...opts, method: 'GET' }),
  post: <T = unknown>(path: string, body?: unknown, opts?: RequestOptions) =>
    apiRequest<T>(path, { ...opts, method: 'POST', body }),
  patch: <T = unknown>(path: string, body?: unknown, opts?: RequestOptions) =>
    apiRequest<T>(path, { ...opts, method: 'PATCH', body }),
  put: <T = unknown>(path: string, body?: unknown, opts?: RequestOptions) =>
    apiRequest<T>(path, { ...opts, method: 'PUT', body }),
  delete: <T = unknown>(path: string, opts?: RequestOptions) =>
    apiRequest<T>(path, { ...opts, method: 'DELETE' }),
  upload: <T = unknown>(path: string, formData: FormData, opts?: Omit<RequestOptions, 'body'>) => {
    const token = getAccessToken();
    const headers: Record<string, string> = {
      ...(opts?.headers as Record<string, string>),
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    return fetch(`${API_BASE}${path}`, {
      ...opts,
      method: 'POST',
      headers,
      body: formData,
      credentials: 'include',
    }).then((res) => handleResponse<T>(res));
  },
};


