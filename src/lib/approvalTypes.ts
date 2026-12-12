import type { ApproveItemsDto } from '../services/types';
import { t } from '../i18n';

/** Destek, izin, performans ve diğer WorkZone süreçleri */
export type ApprovalProcessKind =
  | 'effort'
  | 'msp_ticket'
  | 'ticket'
  | 'leave'
  | 'performance'
  | 'form'
  | 'generic';

export type ApprovalDetailStrategy =
  | 'effort_tab'
  | 'ticket_detail'
  | 'leave_detail'
  | 'performance_detail'
  | 'open_detail';

export interface ApprovalTypeConfig {
  kind: ApprovalProcessKind;
  labelKey: string;
  shortLabelKey: string;
  toneClass: string;
  supportsManDay: boolean;
  detailStrategy: ApprovalDetailStrategy;
  detailActionKey: string;
}

export const PROCESS_KIND_ORDER: ApprovalProcessKind[] = [
  'ticket',
  'msp_ticket',
  'effort',
  'leave',
  'performance',
  'form',
  'generic',
];

export const APPROVAL_TYPE_CONFIGS: Record<ApprovalProcessKind, ApprovalTypeConfig> = {
  effort: {
    kind: 'effort',
    labelKey: 'process.effort',
    shortLabelKey: 'process.effortShort',
    toneClass: 'apr-kind--effort',
    supportsManDay: false,
    detailStrategy: 'effort_tab',
    detailActionKey: 'inbox.openEffort',
  },
  msp_ticket: {
    kind: 'msp_ticket',
    labelKey: 'process.msp',
    shortLabelKey: 'process.mspShort',
    toneClass: 'apr-kind--msp',
    supportsManDay: true,
    detailStrategy: 'ticket_detail',
    detailActionKey: 'inbox.openTicket',
  },
  ticket: {
    kind: 'ticket',
    labelKey: 'process.ticket',
    shortLabelKey: 'process.ticketShort',
    toneClass: 'apr-kind--ticket',
    supportsManDay: true,
    detailStrategy: 'ticket_detail',
    detailActionKey: 'inbox.openTicket',
  },
  leave: {
    kind: 'leave',
    labelKey: 'process.leave',
    shortLabelKey: 'process.leaveShort',
    toneClass: 'apr-kind--leave',
    supportsManDay: false,
    detailStrategy: 'leave_detail',
    detailActionKey: 'inbox.openLeave',
  },
  performance: {
    kind: 'performance',
    labelKey: 'process.performance',
    shortLabelKey: 'process.performanceShort',
    toneClass: 'apr-kind--performance',
    supportsManDay: false,
    detailStrategy: 'performance_detail',
    detailActionKey: 'inbox.openPerformance',
  },
  form: {
    kind: 'form',
    labelKey: 'process.form',
    shortLabelKey: 'process.formShort',
    toneClass: 'apr-kind--form',
    supportsManDay: false,
    detailStrategy: 'open_detail',
    detailActionKey: 'inbox.openDetail',
  },
  generic: {
    kind: 'generic',
    labelKey: 'process.generic',
    shortLabelKey: 'process.genericShort',
    toneClass: 'apr-kind--generic',
    supportsManDay: false,
    detailStrategy: 'open_detail',
    detailActionKey: 'inbox.openDetail',
  },
};

export interface ResolvedApprovalMeta {
  kind: ApprovalProcessKind;
  config: ApprovalTypeConfig;
  processName: string;
  stepName: string | null;
  hasTicket: boolean;
  detailText: string;
  waitingDays: number | null;
  displayTitle: string;
}

/** WorkFlowInfo içindeki "UID:{guid}" işaretini temizler. */
export const stripUidFromWorkFlowInfo = (info?: string | null): string => {
  if (!info) return '';
  return info
    .replace(/\s*\|\s*UID:[^\s|]+/gi, '')
    .replace(/\bUID:[^\s|]+/gi, '')
    .replace(/\s*\|\s*\|/g, ' | ')
    .replace(/^\s*\|\s*|\s*\|\s*$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
};

const includesAny = (text: string, needles: string[]): boolean =>
  needles.some((needle) => text.includes(needle));

export const isEffortApprovalWorkFlow = (
  workFlowInfo?: string | null,
  workflowName?: string | null,
): boolean => {
  const infoLower = (workFlowInfo ?? '').trim().toLocaleLowerCase('tr-TR');
  if (infoLower.startsWith('efor onayı:')) return true;
  const nameLower = (workflowName ?? '').trim().toLocaleLowerCase('tr-TR');
  return nameLower.includes('efor onay');
};

const isLeaveWorkFlow = (workFlowInfo?: string | null, workflowName?: string | null): boolean => {
  const combined = `${workflowName ?? ''} ${workFlowInfo ?? ''}`.toLocaleLowerCase('tr-TR');
  return includesAny(combined, ['izin', 'leave', 'annual leave', 'yıllık izin', 'yillik izin']);
};

const isPerformanceWorkFlow = (
  workFlowInfo?: string | null,
  workflowName?: string | null,
): boolean => {
  const combined = `${workflowName ?? ''} ${workFlowInfo ?? ''}`.toLocaleLowerCase('tr-TR');
  return includesAny(combined, [
    'performans',
    'performance',
    'hedef',
    'goal',
    'okr',
    'değerlendirme',
    'degerlendirme',
  ]);
};

const isFormApprovalWorkFlow = (
  workFlowInfo?: string | null,
  workflowName?: string | null,
): boolean => {
  const combined = `${workflowName ?? ''} ${workFlowInfo ?? ''}`.toLocaleLowerCase('tr-TR');
  return combined.includes('form');
};

export const getWaitingDays = (
  dateStr?: string | null,
  now: Date = new Date(),
): number | null => {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return null;
  const diffMs = now.getTime() - parsed.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
};

export const getWaitingDaysToneClass = (days: number | null): string => {
  if (days === null) return 'apr-wait--neutral';
  if (days >= 7) return 'apr-wait--critical';
  if (days >= 3) return 'apr-wait--warn';
  return 'apr-wait--ok';
};

export const getInitials = (name?: string | null): string => {
  if (!name?.trim()) return '?';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
};

export const resolveApprovalMeta = (
  row: ApproveItemsDto,
  now: Date = new Date(),
): ResolvedApprovalMeta => {
  const head = row.workFlowItem?.workflowHead ?? row.workFlowHead;
  const workFlowInfo = head?.workFlowInfo ?? '';
  const rawWorkflowName =
    head?.workflowName?.trim() ||
    head?.workFlowDefination?.workflowName?.trim() ||
    '';
  const hasTicket = row.ticketNumber != null && row.ticketNumber > 0;

  let kind: ApprovalProcessKind = 'generic';
  if (isEffortApprovalWorkFlow(workFlowInfo, rawWorkflowName)) {
    kind = 'effort';
  } else if (row.isMsp === true) {
    kind = 'msp_ticket';
  } else if (hasTicket) {
    kind = 'ticket';
  } else if (isLeaveWorkFlow(workFlowInfo, rawWorkflowName)) {
    kind = 'leave';
  } else if (isPerformanceWorkFlow(workFlowInfo, rawWorkflowName)) {
    kind = 'performance';
  } else if (isFormApprovalWorkFlow(workFlowInfo, rawWorkflowName)) {
    kind = 'form';
  }

  const config = APPROVAL_TYPE_CONFIGS[kind];
  const stepName =
    row.workFlowItem?.nodeName?.trim() ||
    head?.currentNodeName?.trim() ||
    null;
  const detailText = stripUidFromWorkFlowInfo(workFlowInfo);
  const ticketTitle = row.ticketTitle?.trim() ?? '';
  const displayTitle =
    ticketTitle ||
    detailText ||
    rawWorkflowName ||
    t(config.labelKey);

  return {
    kind,
    config,
    processName: rawWorkflowName || t(config.labelKey),
    stepName,
    hasTicket,
    detailText: detailText || '—',
    waitingDays: getWaitingDays(
      row.workFlowItem?.workflowHead?.createdDate ?? row.createdDate,
      now,
    ),
    displayTitle:
      displayTitle.length > 120 ? `${displayTitle.slice(0, 120)}…` : displayTitle,
  };
};
