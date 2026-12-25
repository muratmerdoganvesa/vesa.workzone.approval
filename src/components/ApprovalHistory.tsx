import { useEffect, useState } from 'react';
import { Icon } from './Icon';
import { DetailRow, EmptyState, getStatusLabel, getStatusTone, Spinner } from './ui';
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
    <div className="apr-timeline">
      {items.map((item, index) => {
        const status = item.status ?? 'pending';
        const tone = getStatusTone(status);

        return (
          <div key={`${item.step}-${index}`} className="apr-timeline-item">
            <div className="apr-timeline-item__dot">
              <Icon name="check" size={12} />
            </div>
            <div className="apr-timeline-item__content">
              <div className="apr-timeline-item__title">{item.step ?? t('history.step')}</div>
              <div className="apr-timeline-item__subtitle">
                {t('history.sentTo')}: {item.approver ?? '—'}
              </div>
              <DetailRow label={t('history.actor')}>{item.actor ?? '—'}</DetailRow>
              <DetailRow label={t('detail.status')}>
                <span className="apr-tag" style={{ color: tone.fg, background: tone.bg }}>
                  {getStatusLabel(status)}
                </span>
              </DetailRow>
              <DetailRow label={t('history.sentDate')}>
                {formatDateTime(item.date ?? undefined)}
              </DetailRow>
              {item.note && <DetailRow label={t('common.note')}>{item.note}</DetailRow>}
              {item.manDay && <DetailRow label={t('common.manDay')}>{item.manDay}</DetailRow>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
