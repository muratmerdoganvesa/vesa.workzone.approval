import tr from './tr';
import en from './en';

export type SupportedLanguage = 'tr' | 'en';

const messages: Record<SupportedLanguage, Record<string, string>> = {
  tr,
  en,
};

let currentLanguage: SupportedLanguage = 'tr';

export function setLanguage(lang: string): void {
  if (lang === 'en' || lang === 'tr') {
    currentLanguage = lang;
  }
}

export function t(key: string, params?: Record<string, string | number>): string {
  const text = messages[currentLanguage][key] ?? messages.tr[key] ?? key;
  if (!params) return text;
  return Object.entries(params).reduce(
    (result, [paramKey, value]) => result.replace(`{${paramKey}}`, String(value)),
    text,
  );
}

function locale(): string {
  return currentLanguage === 'tr' ? 'tr-TR' : 'en-US';
}

export function formatDate(isoDate?: string): string {
  if (!isoDate) return '—';
  return new Date(isoDate).toLocaleDateString(locale(), {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTime(isoDate?: string): string {
  if (!isoDate) return '—';
  return new Date(isoDate).toLocaleString(locale(), {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
