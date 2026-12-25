import { useEffect, useState } from 'react';
import { EmptyState, getStatusTone, Spinner, StatusTag } from './ui';
import { formatDateTime, t } from '../i18n';
import { fetchHistory } from '../services/approvalService';
import type { ApprovalHistoryStep, ApprovalTask } from '../services/types';

export function ApprovalHistory({ task }: { task: ApprovalTask }) {
  const [items, setItems] = useState<ApprovalHistoryStep[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetchHistory(task)
      .then((data) => {
        if (!cancelled) setItems(data);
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
  }, [task]);

  if (loading) return <Spinner />;
  if (items.length === 0) return <EmptyState message={t('history.empty')} />;

  return (
    <ol className="apr-timeline">
      {items.map((item, index) => {
        const status = item.status ?? 'pending';
        return (
          <li key={`${item.step}-${index}`} className="apr-timeline-item">
            <span className="apr-dot" style={{ background: getStatusTone(status).fg }} aria-hidden />
            <div className="apr-timeline-item__title">
              {item.step ?? t('history.step')}
              <StatusTag status={status} />
            </div>
            <div className="apr-timeline-item__sub">
              {[
                item.actor ?? item.approver,
                item.date && formatDateTime(item.date),
                item.manDay && `${item.manDay} ${t('common.manDay')}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </div>
            {item.note && <div className="apr-timeline-item__note">{item.note}</div>}
          </li>
        );
      })}
    </ol>
  );
}
