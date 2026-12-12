import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';
import { t } from '../i18n';
import { navigateTo } from '../luigi';

export type ApprovalRoute = 'inbox';

interface NavEntry {
  route: ApprovalRoute;
  labelKey: string;
  shortLabelKey: string;
  icon: 'inbox';
  hashSegment: string;
}

export const NAV_ENTRIES: readonly NavEntry[] = [
  { route: 'inbox', labelKey: 'nav.inbox', shortLabelKey: 'nav.inboxShort', icon: 'inbox', hashSegment: 'inbox' },
];

export function routeFromHash(hash: string): ApprovalRoute {
  const match = hash.match(/#\/approval\/([\w-]+)/);
  const segment = match?.[1] ?? 'inbox';
  return NAV_ENTRIES.find((entry) => entry.hashSegment === segment)?.route ?? 'inbox';
}

interface ApprovalShellProps {
  route: ApprovalRoute;
  children: ReactNode;
}

export function ApprovalShell({ route, children }: ApprovalShellProps) {
  const activeNavRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    activeNavRef.current?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
  }, [route]);

  const navigate = (entry: NavEntry) => {
    navigateTo(`/approval/${entry.hashSegment}`);
  };

  return (
    <div className="apr-app">
      <header className="apr-header">
        <div className="apr-header__brand">
          <div className="apr-header__logo" aria-hidden>
            <Icon name="approvals" size={18} />
          </div>
          <div className="apr-header__titles">
            <div className="apr-header__title">{t('app.title')}</div>
            <div className="apr-header__subtitle">{t('app.subtitle')}</div>
          </div>
        </div>
        <nav className="apr-header__nav" aria-label={t('app.title')}>
          {NAV_ENTRIES.map((entry) => (
            <button
              key={entry.route}
              ref={route === entry.route ? activeNavRef : undefined}
              type="button"
              className={`apr-nav-btn${route === entry.route ? ' is-active' : ''}`}
              onClick={() => navigate(entry)}
              aria-current={route === entry.route ? 'page' : undefined}
            >
              <Icon name={entry.icon} size={15} />
              {t(entry.labelKey)}
            </button>
          ))}
        </nav>
      </header>
      <main className="apr-main">{children}</main>
    </div>
  );
}
