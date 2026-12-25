export type TokenProvider = () => string | undefined | Promise<string | undefined>;

export interface HttpClientOptions {
  baseUrl?: string;
  getToken: TokenProvider;
  onUnauthorized?: () => void;
}

export interface ApiRequestInit extends Omit<RequestInit, 'headers'> {
  headers?: Record<string, string>;
  skipAuth?: boolean;
}

export function createHttpClient(options: HttpClientOptions) {
  const { baseUrl = '', getToken, onUnauthorized } = options;

  async function request<T>(path: string, init: ApiRequestInit = {}): Promise<T> {
    const url = path.startsWith('http') ? path : `${baseUrl}${path}`;
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...init.headers,
    };

    if (!init.skipAuth) {
      const token = await getToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    if (init.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, { ...init, headers });

    if (response.status === 401) {
      onUnauthorized?.();
      throw new Error('Unauthorized');
    }

    if (!response.ok) {
      const message = await response.text().catch(() => response.statusText);
      throw new Error(message || `HTTP ${response.status}`);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const contentType = response.headers.get('Content-Type') ?? '';
    if (contentType.includes('application/json')) {
      return (await response.json()) as T;
    }

    return (await response.blob()) as T;
  }

  return {
    get: <T>(path: string, init?: ApiRequestInit) => request<T>(path, { ...init, method: 'GET' }),
    post: <T>(path: string, body?: unknown, init?: ApiRequestInit) =>
      request<T>(path, {
        ...init,
        method: 'POST',
        body: body !== undefined ? JSON.stringify(body) : undefined,
      }),
    put: <T>(path: string, body: unknown, init?: ApiRequestInit) =>
      request<T>(path, { ...init, method: 'PUT', body: JSON.stringify(body) }),
    del: <T>(path: string, init?: ApiRequestInit) => request<T>(path, { ...init, method: 'DELETE' }),
  };
}
