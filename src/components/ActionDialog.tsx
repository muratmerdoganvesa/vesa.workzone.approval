import { useEffect, useState, type KeyboardEvent } from 'react';
import { Icon } from './Icon';
import { formatDateTime, t } from '../i18n';
import {
  getInitials,
  getWaitingDaysToneClass,
  resolveApprovalMeta,
} from '../lib/approvalTypes';
import type { ApproveItemsDto } from '../services/types';

export type ActionMode = 'approve' | 'reject';

interface ActionDialogProps {
  open: boolean;
  mode: ActionMode;
  item?: ApproveItemsDto | null;
  showManDay?: boolean;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (note: string, manDay?: number) => void;
}

export const ActionDialog = ({
  open,
  mode,
  item,
  showManDay,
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
  const meta = item ? resolveApprovalMeta(item) : null;
  const head = item?.workFlowItem?.workflowHead ?? item?.workFlowHead;
  const uniqNumber = head?.uniqNumber ?? item?.uniqNumber;
  const requester = head?.createUser?.trim() || '—';
  const customerRefName = item?.customerRefName?.trim() || '';
  const mspClientId = item?.mspClientId?.trim() || '';
  const isMsp = item?.isMsp === true;
  const title = isApprove ? t('dialog.approveTitle') : t('dialog.rejectTitle');
  const confirmClass = isApprove ? 'apr-btn--success' : 'apr-btn--danger';
  const shouldShowManDay = Boolean(showManDay ?? meta?.config.supportsManDay) && isApprove;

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
              {meta && (
                <span className={`apr-kind-badge ${meta.config.toneClass}`}>
                  <span className="apr-kind-badge__dot" aria-hidden />
                  {t(meta.config.labelKey)}
                </span>
              )}
            </div>
            <p className="apr-dialog__hint">
              {isApprove ? t('dialog.approveHint') : t('dialog.rejectHint')}
            </p>
          </div>
        </div>

        <div className="apr-dialog__body">
          {item && meta && (
            <div className="apr-dialog__context">
              <div className="apr-dialog__context-top">
                <div className="apr-dialog__chips">
                  {uniqNumber != null && (
                    <span className="apr-mono-chip">#{uniqNumber}</span>
                  )}
                  {meta.hasTicket && (
                    <span className="apr-mono-chip apr-mono-chip--muted">
                      <Icon name="hash" size={11} />
                      {item.ticketNumber}
                    </span>
                  )}
                  {meta.stepName && <span className="apr-soft-chip">{meta.stepName}</span>}
                </div>
                {meta.waitingDays !== null && (
                  <span className={`apr-wait-badge ${getWaitingDaysToneClass(meta.waitingDays)}`}>
                    <Icon name="clock" size={11} />
                    {meta.waitingDays === 0
                      ? t('common.today')
                      : t('common.daysWaiting', { days: meta.waitingDays })}
                  </span>
                )}
              </div>

              <p className="apr-dialog__context-title">{meta.displayTitle}</p>
              {meta.detailText !== '—' && (
                <p className="apr-dialog__context-detail">{meta.detailText}</p>
              )}

              <div className="apr-dialog__context-meta">
                <span>
                  <span className="apr-avatar apr-avatar--sm" aria-hidden>
                    {getInitials(requester)}
                  </span>
                  {requester}
                </span>
                {customerRefName && (
                  <span>
                    <Icon name="building" size={13} />
                    {customerRefName}
                  </span>
                )}
                <span>
                  <Icon name="calendar" size={13} />
                  {formatDateTime(item.createdDate)}
                </span>
              </div>
            </div>
          )}

          {isMsp && (
            <div className="apr-msp-banner" role="status">
              <Icon name="shield" size={15} />
              <strong>{t('dialog.mspBanner')}:</strong>
              {customerRefName && <span>{customerRefName}</span>}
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
