import type { ReactNode } from 'react';

export type ApprovalRoute = 'inbox' | 'providers';

export function routeFromHash(hash: string): ApprovalRoute {
  return /#\/approval\/providers/.test(hash) ? 'providers' : 'inbox';
}

export function ApprovalShell({ children }: { route: ApprovalRoute; children: ReactNode }) {
  return <main className="apr-app">{children}</main>;
}
