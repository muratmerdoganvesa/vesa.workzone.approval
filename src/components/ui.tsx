import type { CSSProperties, ReactNode } from 'react';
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

interface KpiProps {
  value: string;
  label: string;
  tone: ToneColors;
  active?: boolean;
  onClick?: () => void;
}

export function Kpi({ value, label, tone, active, onClick }: KpiProps) {
  return (
    <button
      type="button"
      className={`apr-kpi${active ? ' is-active' : ''}`}
      onClick={onClick}
      style={{ '--kpi-fg': tone.fg, '--kpi-bg': tone.bg } as CSSProperties}
    >
      <span className="apr-kpi__value">{value}</span>
      <span className="apr-kpi__label">{label}</span>
    </button>
  );
}

interface DetailRowProps {
  label: string;
  children: ReactNode;
}

export function DetailRow({ label, children }: DetailRowProps) {
  return (
    <div className="apr-detail-row">
      <span className="apr-detail-row__label">{label}</span>
      <div className="apr-detail-row__value">{children}</div>
    </div>
  );
}
