import { createHttpClient, type HttpClientOptions } from '../lib/httpClient';
import { getAccessToken } from '../luigi';

let apiBaseUrl = '';

function resolveApiBaseUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim();
  if (trimmed) return trimmed.replace(/\/$/, '');
  if (typeof window !== 'undefined') return window.location.origin;
  return '';
}

function shellLoginUrl(): string {
  try {
    if (window.top && window.top !== window) {
      return new URL('/login.html', window.top.location.origin).href;
    }
  } catch {
    // cross-origin iframe
  }
  return '/login.html';
}

const clientOptions = (): HttpClientOptions => ({
  baseUrl: apiBaseUrl,
  getToken: () => getAccessToken(),
  onUnauthorized: () => {
    window.top?.location.assign(shellLoginUrl());
  },
});

export function configureApiClient(baseUrl: string): void {
  apiBaseUrl = resolveApiBaseUrl(baseUrl);
}

export function getApiClient() {
  return createHttpClient(clientOptions());
}
