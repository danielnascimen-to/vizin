import type { NotificacaoItem } from '../types/api';

interface ToastAlertProps {
  toast: NotificacaoItem | null;
  onDismiss: () => void;
  onOpenAction: (notif: NotificacaoItem) => void;
}

export function ToastAlert({ toast, onDismiss, onOpenAction }: ToastAlertProps) {
  if (!toast) return null;

  return (
    <div className="toast-alert" role="status" aria-live="polite">
      <div className="toast-header">
        <strong>{toast.titulo}</strong>
        <button
          type="button"
          className="toast-close"
          onClick={onDismiss}
          aria-label="Fechar aviso"
        >
          ✕
        </button>
      </div>
      <p className="toast-body">
        {toast.autor ? <span>{toast.autor}: </span> : null}
        {toast.descricao}
      </p>
      {toast.acao && (
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => onOpenAction(toast)}
        >
          {toast.tipo === 'MENSAGEM'
            ? 'Abrir conversa'
            : toast.acao.abrirAvaliacoes
              ? 'Ver avaliação'
              : 'Ver detalhes'}
        </button>
      )}
    </div>
  );
}
