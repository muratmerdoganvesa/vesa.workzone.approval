import {
  addInitListener,
  getContext as getLuigiContext,
  getToken,
  linkManager,
  uxManager,
} from '@luigi-project/client';

export type ApprovalTheme = 'sap_horizon' | 'sap_horizon_dark';

export interface ApprovalContext {
  userId: string;
  email: string;
  displayName: string;
  roles: string[];
  language: string;
  theme: ApprovalTheme;
  accessToken?: string;
}

type InitCallback = (context: ApprovalContext) => void;

function isStandaloneMode(): boolean {
  return window.self === window.top;
}

function navigateViaHash(path: string): void {
  const match = path.match(/\/approval\/([\w-]+)/);
  if (!match) return;

  const nextHash = `#/approval/${match[1]}`;
  if (window.location.hash === nextHash) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    return;
  }
  window.location.hash = nextHash;
}

function toApprovalContext(raw: Record<string, unknown>): ApprovalContext {
  const theme = raw.theme === 'sap_horizon_dark' ? 'sap_horizon_dark' : 'sap_horizon';
  const roles = Array.isArray(raw.roles) ? (raw.roles as string[]) : [];

  return {
    userId: typeof raw.userId === 'string' ? raw.userId : 'anonymous',
    email: typeof raw.email === 'string' ? raw.email : '',
    displayName: typeof raw.displayName === 'string' ? raw.displayName : 'Kullanıcı',
    roles,
    language: typeof raw.language === 'string' ? raw.language : 'tr',
    theme,
    accessToken: typeof raw.accessToken === 'string' ? raw.accessToken : getToken(),
  };
}

export function onLuigiInit(callback: InitCallback): void {
  addInitListener(() => {
    callback(toApprovalContext(getLuigiContext() as Record<string, unknown>));
  });
}

export function navigateTo(path: string): void {
  const normalized = path.startsWith('/') ? path : `/${path}`;

  if (isStandaloneMode()) {
    navigateViaHash(normalized);
    return;
  }

  navigateViaHash(normalized);

  try {
    linkManager().fromVirtualTreeRoot().navigate(normalized);
  } catch {
    // hash zaten güncellendi
  }
}

export function showAlert(text: string, type: 'info' | 'success' | 'warning' | 'error' = 'info'): void {
  void uxManager().showAlert({ text, type });
}

export function getContext(): ApprovalContext {
  return toApprovalContext(getLuigiContext() as Record<string, unknown>);
}

export function getAccessToken(): string | undefined {
  return getContext().accessToken ?? getToken();
}
