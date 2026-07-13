import { useState } from 'react';
import { t } from '../i18n';

export type ActionMode = 'approve' | 'reject';

interface ActionDialogProps {
  open: boolean;
  mode: ActionMode;
  showManDay?: boolean;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (note: string, manDay?: number) => void;
}

export function ActionDialog({
  open,
  mode,
  showManDay,
  loading,
  onClose,
  onConfirm,
}: ActionDialogProps) {
  const [note, setNote] = useState('');
  const [manDay, setManDay] = useState(0);

  if (!open) return null;

  const title = mode === 'approve' ? t('common.confirm') : t('common.reject');
  const confirmClass = mode === 'approve' ? 'apr-btn--success' : 'apr-btn--danger';

  const handleConfirm = () => {
    onConfirm(note, showManDay ? manDay : undefined);
    setNote('');
    setManDay(0);
  };

  const handleClose = () => {
    setNote('');
    setManDay(0);
    onClose();
  };

  return (
    <div className="apr-dialog-backdrop" role="presentation" onClick={handleClose}>
      <div
        className="apr-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="apr-action-dialog-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="apr-dialog__header" id="apr-action-dialog-title">
          {title}
        </div>
        <div className="apr-dialog__body">
          <label htmlFor="apr-action-note">{t('common.note')}</label>
          <textarea
            id="apr-action-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t('common.notePlaceholder')}
            rows={4}
          />
          {showManDay && (
            <>
              <label htmlFor="apr-action-manday">{t('common.manDay')}</label>
              <input
                id="apr-action-manday"
                type="number"
                min={0}
                step={0.5}
                value={manDay}
                onChange={(e) => setManDay(Number(e.target.value))}
              />
            </>
          )}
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
            {title}
          </button>
        </div>
      </div>
    </div>
  );
}
