import { useEffect, useState } from 'react';
import { Icon } from './Icon';
import { DetailRow, EmptyState, getApproverStatusTone, Spinner } from './ui';
import { formatDateTime, t } from '../i18n';
import { ApproverStatus, type ApproveItemsDto, type WorkFlowItemDtoWithApproveItems } from '../services/types';
import { fetchApprovalHistory } from '../services/approvalService';

interface ApprovalHistoryProps {
  workFlowHeadId?: string;
}

function historyStatusLabel(status: ApproverStatus): string {
  if (status === ApproverStatus.Approve) return t('status.approved');
  if (status === ApproverStatus.Reject) return t('status.rejected');
  return t('status.pending');
}

export function ApprovalHistory({ workFlowHeadId }: ApprovalHistoryProps) {
  const [items, setItems] = useState<WorkFlowItemDtoWithApproveItems[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!workFlowHeadId) {
      setItems([]);
      return;
    }

    let cancelled = false;
    setLoading(true);

    fetchApprovalHistory(workFlowHeadId)
      .then((data) => {
        if (cancelled) return;
        const sorted = [...data].sort((a, b) => {
          const dateA = a.approveItems?.[0]?.createdDate
            ? new Date(a.approveItems[0].createdDate).getTime()
            : 0;
          const dateB = b.approveItems?.[0]?.createdDate
            ? new Date(b.approveItems[0].createdDate).getTime()
            : 0;
          return dateB - dateA;
        });
        setItems(sorted);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [workFlowHeadId]);

  if (loading) return <Spinner />;
  if (!workFlowHeadId) return <EmptyState message={t('history.empty')} />;
  if (items.length === 0) return <EmptyState message={t('history.empty')} />;

  return (
    <div className="apr-timeline">
      {items.map((item, index) => {
        const approveItem = item.approveItems?.[0];
        if (!approveItem) return null;

        const tone = getApproverStatusTone(approveItem.approverStatus);

        return (
          <div key={`${item.nodeName}-${index}`} className="apr-timeline-item">
            <div className="apr-timeline-item__dot">
              <Icon name="check" size={12} />
            </div>
            <div className="apr-timeline-item__content">
              <div className="apr-timeline-item__title">{item.nodeName ?? t('history.step')}</div>
              <div className="apr-timeline-item__subtitle">
                {t('history.sentTo')}: {approveItem.approveUserNameSurname ?? '—'}
              </div>
              <DetailRow label={t('history.actor')}>
                {approveItem.approvedUser_RuntimeNameSurname ?? '—'}
              </DetailRow>
              <DetailRow label={t('detail.status')}>
                <span className="apr-tag" style={{ color: tone.fg, background: tone.bg }}>
                  {historyStatusLabel(approveItem.approverStatus)}
                </span>
              </DetailRow>
              <DetailRow label={t('history.sentDate')}>
                {formatDateTime(approveItem.createdDate)}
              </DetailRow>
              {approveItem.approvedUser_RuntimeNote?.trim() && (
                <DetailRow label={t('common.note')}>{approveItem.approvedUser_RuntimeNote}</DetailRow>
              )}
              {approveItem.approvedUser_RuntimeNumberManDay?.trim() && (
                <DetailRow label={t('common.manDay')}>
                  {approveItem.approvedUser_RuntimeNumberManDay}
                </DetailRow>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function getWorkflowHead(item: ApproveItemsDto) {
  return item.workFlowItem?.workflowHead ?? item.workFlowHead;
}

export function getItemTitle(item: ApproveItemsDto): string {
  const head = getWorkflowHead(item);
  const processName =
    head?.workFlowDefination?.workflowName ??
    head?.workflowName ??
    item.workFlowItem?.nodeName ??
    '—';
  const info = head?.workFlowInfo?.trim();
  if (info) return info.length > 80 ? `${info.slice(0, 80)}…` : info;
  return processName;
}

export function getItemProcessName(item: ApproveItemsDto): string {
  const head = getWorkflowHead(item);
  return head?.workFlowDefination?.workflowName ?? head?.workflowName ?? '—';
}

export function getWorkflowHeadId(item: ApproveItemsDto): string | undefined {
  return getWorkflowHead(item)?.id;
}
