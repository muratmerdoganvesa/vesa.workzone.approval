import type { ReactNode } from 'react';

export type ApprovalRoute = 'inbox';

/** Tek sayfa var; hash ileride yeni sayfa eklenirse burada eşlenir. */
export function routeFromHash(_hash: string): ApprovalRoute {
  return 'inbox';
}

export function ApprovalShell({ children }: { route: ApprovalRoute; children: ReactNode }) {
  return <main className="apr-app">{children}</main>;
}
