import type { ReactNode } from 'react';
import type { ApprovalStatus } from '../services/types';
import { t } from '../i18n';

export interface ToneColors {
  fg: string;
  bg: string;
}

const STATUS_TONES: Record<ApprovalStatus, ToneColors> = {
  pending: { fg: 'var(--apr-orange)', bg: 'var(--apr-orange-soft)' },
  approved: { fg: 'var(--apr-green)', bg: 'var(--apr-green-soft)' },
  rejected: { fg: 'var(--apr-red)', bg: 'var(--apr-red-soft)' },
  sent: { fg: 'var(--apr-blue)', bg: 'var(--apr-blue-soft)' },
};

export function getStatusTone(status: string): ToneColors {
  return (
    STATUS_TONES[status as ApprovalStatus] ?? {
      fg: 'var(--apr-text-soft)',
      bg: 'var(--apr-surface-hover)',
    }
  );
}

export function getStatusLabel(status: string): string {
  return status in STATUS_TONES ? t(`status.${status}`) : status;
}

export function Tag({ tone, children }: { tone: ToneColors; children: ReactNode }) {
  return (
    <span className="apr-tag" style={{ color: tone.fg, background: tone.bg }}>
      {children}
    </span>
  );
}

export function StatusTag({ status }: { status: string }) {
  return <Tag tone={getStatusTone(status)}>{getStatusLabel(status)}</Tag>;
}

export function Spinner() {
  return <div className="apr-spinner">{t('common.loading')}</div>;
}

export function EmptyState({ message }: { message?: string }) {
  return <div className="apr-empty">{message ?? t('common.noData')}</div>;
}

