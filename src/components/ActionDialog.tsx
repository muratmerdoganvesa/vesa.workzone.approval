import { useEffect, useState, type KeyboardEvent } from 'react';
import { Icon } from './Icon';
import { formatDateTime, t } from '../i18n';
import {
  getInitials,
  getWaitingDays,
  getWaitingDaysToneClass,
  isMsp,
  truncate,
} from '../lib/taskFormat';
import type { ApprovalTask } from '../services/types';

export type ActionMode = 'approve' | 'reject';

interface ActionDialogProps {
  open: boolean;
  mode: ActionMode;
  item?: ApprovalTask | null;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (note: string, manDay?: number) => void;
}

export const ActionDialog = ({
  open,
  mode,
  item,
  loading,
  onClose,
  onConfirm,
}: ActionDialogProps) => {
  const [note, setNote] = useState('');
  const [manDay, setManDay] = useState('');

  useEffect(() => {
    if (!open) {
      setNote('');
      setManDay('');
    }
  }, [open]);

  if (!open) return null;

  const isApprove = mode === 'approve';
  const waitingDays = getWaitingDays(item?.createdAt);
  const requester = item?.requester || '—';
  const company = item?.company || '';
  const mspClientId = item?.attributes.mspClientId || '';
  const msp = item ? isMsp(item.attributes) : false;
  const title = isApprove ? t('dialog.approveTitle') : t('dialog.rejectTitle');
  const confirmClass = isApprove ? 'apr-btn--success' : 'apr-btn--danger';
  const shouldShowManDay = Boolean(item?.inputs.includes('manDay')) && isApprove;

  const handleConfirm = () => {
    const parsed = manDay.trim() === '' ? undefined : Number(manDay);
    onConfirm(note, Number.isFinite(parsed) ? parsed : undefined);
  };

  const handleClose = () => {
    if (loading) return;
    onClose();
  };

  const handleBackdropKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') handleClose();
  };

  return (
    <div
      className="apr-dialog-backdrop"
      role="presentation"
      onClick={handleClose}
      onKeyDown={handleBackdropKeyDown}
    >
      <div
        className="apr-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="apr-action-dialog-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="apr-dialog__header">
          <div className={`apr-dialog__icon ${isApprove ? 'is-approve' : 'is-reject'}`}>
            <Icon name={isApprove ? 'check' : 'close'} size={18} />
          </div>
          <div className="apr-dialog__header-text">
            <div className="apr-dialog__title-row">
              <h2 id="apr-action-dialog-title">{title}</h2>
              {item?.type && (
                <span className="apr-kind-badge apr-kind--generic">
                  <span className="apr-kind-badge__dot" aria-hidden />
                  {item.type}
                </span>
              )}
            </div>
            <p className="apr-dialog__hint">
              {isApprove ? t('dialog.approveHint') : t('dialog.rejectHint')}
            </p>
          </div>
        </div>

        <div className="apr-dialog__body">
          {item && (
            <div className="apr-dialog__context">
              <div className="apr-dialog__context-top">
                <div className="apr-dialog__chips">
                  {item.referenceNo && <span className="apr-mono-chip">#{item.referenceNo}</span>}
                  {item.step && <span className="apr-soft-chip">{item.step}</span>}
                </div>
                {waitingDays !== null && (
                  <span className={`apr-wait-badge ${getWaitingDaysToneClass(waitingDays)}`}>
                    <Icon name="clock" size={11} />
                    {waitingDays === 0
                      ? t('common.today')
                      : t('common.daysWaiting', { days: waitingDays })}
                  </span>
                )}
              </div>

              <p className="apr-dialog__context-title">{truncate(item.title)}</p>
              {item.description && (
                <p className="apr-dialog__context-detail">{item.description}</p>
              )}

              <div className="apr-dialog__context-meta">
                <span>
                  <span className="apr-avatar apr-avatar--sm" aria-hidden>
                    {getInitials(requester)}
                  </span>
                  {requester}
                </span>
                {company && (
                  <span>
                    <Icon name="building" size={13} />
                    {company}
                  </span>
                )}
                <span>
                  <Icon name="calendar" size={13} />
                  {formatDateTime(item.createdAt ?? undefined)}
                </span>
              </div>
            </div>
          )}

          {msp && (
            <div className="apr-msp-banner" role="status">
              <Icon name="shield" size={15} />
              <strong>{t('dialog.mspBanner')}:</strong>
              {company && <span>{company}</span>}
              {mspClientId && <code>Client ID: {mspClientId}</code>}
            </div>
          )}

          {shouldShowManDay && (
            <div className="apr-field">
              <label htmlFor="apr-action-manday">{t('common.manDay')}</label>
              <input
                id="apr-action-manday"
                type="number"
                min={0}
                step={0.5}
                value={manDay}
                disabled={loading}
                onChange={(e) => setManDay(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'e' || e.key === 'E') e.preventDefault();
                }}
              />
            </div>
          )}

          <div className="apr-field">
            <label htmlFor="apr-action-note">
              {isApprove ? t('common.noteOptional') : t('common.noteReject')}
            </label>
            <textarea
              id="apr-action-note"
              value={note}
              disabled={loading}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isApprove
                  ? t('common.noteApprovePlaceholder')
                  : t('common.noteRejectPlaceholder')
              }
              rows={4}
            />
          </div>
        </div>

        <div className="apr-dialog__footer">
          <button type="button" className="apr-btn" onClick={handleClose} disabled={loading}>
            {t('common.cancel')}
          </button>
          <button
            type="button"
            className={`apr-btn ${confirmClass}`}
            onClick={handleConfirm}
            disabled={loading}
          >
            <Icon name={isApprove ? 'check' : 'close'} size={14} />
            {isApprove ? t('common.confirm') : t('common.reject')}
          </button>
        </div>
      </div>
    </div>
  );
};
