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
  /** Tam tanım yalnız yöneticiye döner. */
  baseUrl?: string;
}

/** Formda düzenlenmeyen alanlar da (history, links, inputs...) aynen korunur. */
export interface ProviderDefinition {
  key: string;
  name: string;
  enabled: boolean;
  baseUrl: string;
  auth: { mode: 'userToken' | 'apiKey'; secretName?: string | null; header: string };
  endpoints: {
    list: string;
    detail?: string | null;
    decision: string;
    history?: string | null;
    links?: unknown[];
  };
  mapping: {
    items: string;
    total: string;
    fields: Record<string, string>;
    context: Record<string, string>;
    statusMap: Record<string, string>;
    statusQuery: Record<string, string>;
    [other: string]: unknown;
  };
  decisionBody?: Record<string, unknown> | null;
  decisionValues: Record<string, string>;
  [other: string]: unknown;
}
