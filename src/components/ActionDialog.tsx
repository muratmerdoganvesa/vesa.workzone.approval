import { useEffect, useState, type KeyboardEvent } from 'react';
import { t } from '../i18n';
import { isMsp } from '../lib/taskFormat';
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
        <h2 id="apr-action-dialog-title">{title}</h2>
        {item && (
          <p className="apr-dialog__record">
            {[item.title, item.requester].filter(Boolean).join(' · ')}
          </p>
        )}

        <div className="apr-dialog__body">
          {msp && (
            <div className="apr-notice" role="status">
              <strong>{t('dialog.mspBanner')}</strong>
              {[item?.company, item?.attributes.mspClientId].filter(Boolean).join(' · ')}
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

          <p className="apr-dialog__hint">
            {isApprove ? t('dialog.approveHint') : t('dialog.rejectHint')}
          </p>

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
            {isApprove ? t('common.confirm') : t('common.reject')}
          </button>
        </div>
      </div>
    </div>
  );
};
