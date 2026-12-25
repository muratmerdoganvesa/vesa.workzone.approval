import { getApiClient } from './apiClient';
import type { ApprovalTask, ProviderDefinition } from './types';

const BASE = '/api/approvals/providers';

export function saveProvider(provider: ProviderDefinition): Promise<ProviderDefinition> {
  return getApiClient().put<ProviderDefinition>(`${BASE}/${encodeURIComponent(provider.key)}`, provider);
}

export function deleteProvider(key: string): Promise<void> {
  return getApiClient().del<void>(`${BASE}/${encodeURIComponent(key)}`);
}

export function previewMapping(
  provider: ProviderDefinition,
  sample: unknown,
): Promise<{ items: ApprovalTask[]; skippedWithoutId: number }> {
  return getApiClient().post(`${BASE}/preview-mapping`, { provider, sample });
}

/** API hata gövdesindeki mesajı çıkarır. */
export function errorMessage(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);
  try {
    return JSON.parse(text).error?.message ?? text;
  } catch {
    return text;
  }
}
