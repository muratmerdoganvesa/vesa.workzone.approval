import { useCallback, useEffect, useState } from 'react';
import { setLanguage } from './i18n';
import { loadApiConfig } from './config/apiConfig';
import { onLuigiInit } from './luigi';
import { configureApiClient } from './services';
import { ApprovalShell, routeFromHash, type ApprovalRoute } from './components/ApprovalShell';
import { Inbox } from './pages/Inbox';
import { Providers } from './pages/Providers';
import type { ApprovalTheme } from './luigi';

function applyTheme(theme: ApprovalTheme): void {
  document.documentElement.dataset.aprTheme = theme === 'sap_horizon_dark' ? 'dark' : 'light';
}

function RouteView({ route }: { route: ApprovalRoute }) {
  return route === 'providers' ? <Providers /> : <Inbox />;
}

export function App() {
  const [route, setRoute] = useState<ApprovalRoute>(() => routeFromHash(window.location.hash));
  const [initialized, setInitialized] = useState(false);

  const handleHashChange = useCallback(() => {
    setRoute(routeFromHash(window.location.hash));
  }, []);

  useEffect(() => {
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [handleHashChange]);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap(language: string, theme: ApprovalTheme) {
      try {
        const cfg = await loadApiConfig();
        configureApiClient(cfg.backboneUrl);
      } catch {
        configureApiClient('https://vesacons-backbone.azurewebsites.net');
      }

      if (cancelled) return;
      setLanguage(language);
      applyTheme(theme);
      setInitialized(true);
    }

    const fallbackTimer = window.setTimeout(() => {
      void bootstrap('tr', 'sap_horizon');
    }, 800);

    onLuigiInit((context) => {
      window.clearTimeout(fallbackTimer);
      void bootstrap(context.language, context.theme);
    });

    const onPlatformTheme = (e: Event) => {
      const detail = (e as CustomEvent<{ theme: ApprovalTheme }>).detail;
      if (detail?.theme) {
        applyTheme(detail.theme);
      }
    };
    window.addEventListener('platform-theme-change', onPlatformTheme);
    return () => {
      cancelled = true;
      window.removeEventListener('platform-theme-change', onPlatformTheme);
    };
  }, []);

  if (!initialized) {
    return null;
  }

  return (
    <ApprovalShell route={route}>
      <RouteView route={route} />
    </ApprovalShell>
  );
}

export default App;
