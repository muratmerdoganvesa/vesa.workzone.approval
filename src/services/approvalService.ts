import { getApiClient } from './apiClient';
import type {
  ApprovalHistoryStep,
  ApprovalStatus,
  ApprovalTask,
  ApprovalTaskPage,
  ProviderSummary,
} from './types';

const BASE = '/api/approvals';

export interface FetchTasksOptions {
  provider?: string;
  company?: string;
  referenceNo?: string;
  skip?: number;
  top?: number;
}

export function fetchTasks(
  status: ApprovalStatus,
  options: FetchTasksOptions = {},
): Promise<ApprovalTaskPage> {
  const params = new URLSearchParams({
    status,
    skip: String(options.skip ?? 0),
    top: String(options.top ?? 50),
  });
  if (options.provider) params.set('provider', options.provider);
  if (options.company?.trim()) params.set('company', options.company.trim());
  if (options.referenceNo?.trim()) params.set('referenceNo', options.referenceNo.trim());

  return getApiClient().get<ApprovalTaskPage>(`${BASE}/tasks?${params}`);
}

export function fetchProviders(): Promise<ProviderSummary[]> {
  return getApiClient().get<ProviderSummary[]>(`${BASE}/providers`);
}

function taskPath(task: ApprovalTask): string {
  return `${BASE}/tasks/${encodeURIComponent(task.provider)}/${encodeURIComponent(task.id)}`;
}

function readQuery(task: ApprovalTask): string {
  const params = new URLSearchParams({ status: task.status });
  Object.entries(task.context).forEach(([name, value]) => params.set(`ctx.${name}`, value));
  return params.toString();
}

export function decideTask(
  task: ApprovalTask,
  decision: 'approve' | 'reject',
  note: string,
  input: Record<string, string>,
): Promise<void> {
  return getApiClient().post<void>(`${taskPath(task)}/decision`, { decision, note, input });
}

export function fetchHistory(task: ApprovalTask): Promise<ApprovalHistoryStep[]> {
  return getApiClient().get<ApprovalHistoryStep[]>(`${taskPath(task)}/history?${readQuery(task)}`);
}

export async function fetchSourceUrl(task: ApprovalTask): Promise<string | null> {
  const result = await getApiClient().get<{ url?: string | null }>(
    `${taskPath(task)}/link?${readQuery(task)}`,
  );
  return result.url ?? task.detailUrl ?? null;
}
