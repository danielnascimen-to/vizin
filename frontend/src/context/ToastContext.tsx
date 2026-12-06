import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ToastContainer } from '../components/ToastContainer';
import {
  ToastContext,
  type ToastItem,
  type ToastOptions,
  type ToastVariant
} from './useToast';

const MAX_TOASTS = 4;
const DEFAULT_DURATION = 4500;

interface TimerMap {
  [id: string]: number;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<TimerMap>({});

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current[id];
    if (timer !== undefined) {
      window.clearTimeout(timer);
      delete timersRef.current[id];
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearToasts = useCallback(() => {
    const timers = timersRef.current;
    Object.keys(timers).forEach((id) => {
      window.clearTimeout(timers[id]);
      delete timers[id];
    });
    setToasts([]);
  }, []);

  const showToast = useCallback(
    (variant: ToastVariant, message: string, options?: ToastOptions) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const duration = options?.duration ?? (variant === 'error' ? 6000 : DEFAULT_DURATION);

      setToasts((prev) => {
        const next = [...prev, { id, variant, title: options?.title, message, duration }];
        return next.slice(-MAX_TOASTS);
      });

      if (duration > 0) {
        timersRef.current[id] = window.setTimeout(() => dismissToast(id), duration);
      }

      return id;
    },
    [dismissToast]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      Object.keys(timers).forEach((id) => {
        window.clearTimeout(timers[id]);
        delete timers[id];
      });
    };
  }, []);

  const value = useMemo(
    () => ({
      showToast,
      dismissToast,
      clearToasts,
      success: (msg: string, opts?: ToastOptions) => showToast('success', msg, opts),
      error: (msg: string, opts?: ToastOptions) => showToast('error', msg, opts),
      warning: (msg: string, opts?: ToastOptions) => showToast('warning', msg, opts),
      info: (msg: string, opts?: ToastOptions) => showToast('info', msg, opts)
    }),
    [showToast, dismissToast, clearToasts]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </ToastContext.Provider>
  );
}
