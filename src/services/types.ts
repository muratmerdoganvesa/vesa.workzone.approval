/** Backbone /api/approvals sözleşmesi. */
export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'sent';

export interface ApprovalTask {
  provider: string;
  id: string;
  type?: string | null;
  title: string;
  description?: string | null;
  requester?: string | null;
  approver?: string | null;
  company?: string | null;
  referenceNo?: string | null;
  createdAt?: string | null;
  status: ApprovalStatus;
  detailUrl?: string | null;
  actions: string[];
  step?: string | null;
  inputs: string[];
  attributes: Record<string, string>;
  context: Record<string, string>;
}

export interface ProviderResult {
  provider: string;
  name: string;
  ok: boolean;
  total: number;
  error?: string | null;
}

export interface ApprovalTaskPage {
  items: ApprovalTask[];
  total: number;
  providers: ProviderResult[];
}

export interface ApprovalHistoryStep {
  step?: string | null;
  approver?: string | null;
  actor?: string | null;
  status?: string | null;
  date?: string | null;
  note?: string | null;
  manDay?: string | null;
}

export interface ProviderSummary {
  key: string;
  name: string;
  enabled?: boolean;
}
