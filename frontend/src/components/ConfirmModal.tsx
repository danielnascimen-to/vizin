import { useEffect } from 'react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  detail?: string;
  inputLabel?: string;
  inputPlaceholder?: string;
  inputValue?: string;
  onInputChange?: (value: string) => void;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  detail,
  inputLabel,
  inputPlaceholder,
  inputValue,
  onInputChange,
  confirmLabel = 'Sim',
  cancelLabel = 'Não',
  danger = false,
  loading = false,
  onConfirm,
  onCancel
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !loading) onCancel();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop confirm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel();
      }}
    >
      <div className="modal-card confirm-modal-card">
        <div className="modal-header">
          <div>
            <h2>{title}</h2>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onCancel}
            disabled={loading}
            aria-label="Fechar confirmação"
          >
            ✕
          </button>
        </div>

        <p className="confirm-modal-message">{message}</p>
        {detail && <p className="small-meta confirm-modal-detail">{detail}</p>}

        {onInputChange && (
          <label className="form-stack" style={{ marginTop: '0.65rem' }}>
            <span className="small-meta">{inputLabel || 'Motivo / Observação (opcional)'}</span>
            <textarea
              rows={2}
              maxLength={400}
              placeholder={inputPlaceholder || 'Explique o motivo para o Admin Master (opcional)...'}
              value={inputValue || ''}
              onChange={(e) => onInputChange(e.target.value)}
            />
          </label>
        )}

        <div className="confirm-modal-actions">
          <button
            type="button"
            className="btn btn-ghost"
            disabled={loading}
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={danger ? 'btn btn-danger' : 'btn btn-primary'}
            disabled={loading}
            onClick={onConfirm}
          >
            {loading ? 'Processando...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
