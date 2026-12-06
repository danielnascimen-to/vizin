import type { ToastItem, ToastVariant } from '../context/useToast';

const ICON_BY_VARIANT: Record<ToastVariant, string> = {
  success: '✓',
  error: '✕',
  warning: '!',
  info: 'i'
};

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="false">
      {toasts.map((item) => (
        <div
          key={item.id}
          role={item.variant === 'error' ? 'alert' : 'status'}
          className={`toast-card toast-card-${item.variant}`}
        >
          <span className="toast-card-icon" aria-hidden="true">
            {ICON_BY_VARIANT[item.variant]}
          </span>
          <div className="toast-card-content">
            {item.title && <strong className="toast-card-title">{item.title}</strong>}
            <p className="toast-card-msg">{item.message}</p>
          </div>
          <button
            type="button"
            className="toast-card-close"
            onClick={() => onDismiss(item.id)}
            aria-label="Fechar alerta"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
