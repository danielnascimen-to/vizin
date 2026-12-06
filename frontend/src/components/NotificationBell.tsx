import { useEffect, useRef, useState } from 'react';
import type { NotificacaoItem } from '../types/api';

const TIPO_LABEL: Record<NotificacaoItem['tipo'], string> = {
  MENSAGEM: 'Mensagem',
  ALERTA: 'Alerta',
  STATUS: 'Status',
  SISTEMA: 'Sistema'
};

interface NotificationBellProps {
  notifications?: NotificacaoItem[];
  unreadCount?: number;
  onSelectNotification?: (item: NotificacaoItem) => void;
  onMarkAllRead?: () => void;
  onClearAll?: () => void;
}

function formatarHora(iso?: string): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function NotificationBell({
  notifications = [],
  unreadCount = 0,
  onSelectNotification,
  onMarkAllRead,
  onClearAll
}: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  function handleSelect(item: NotificacaoItem) {
    setOpen(false);
    onSelectNotification?.(item);
  }

  return (
    <div className="notif-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className={unreadCount > 0 ? 'bell-btn bell-btn-unread' : 'bell-btn'}
        aria-label={`Notificações (${unreadCount} não lidas)`}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="bell-counter">{unreadCount > 99 ? '99+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notif-dropdown" role="dialog" aria-label="Central de notificações">
          <div className="notif-dropdown-header">
            <strong>Notificações</strong>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="btn-link-refresh"
                  onClick={() => onMarkAllRead?.()}
                >
                  Marcar lidas
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  type="button"
                  className="btn-link-danger"
                  onClick={() => onClearAll?.()}
                >
                  Limpar
                </button>
              )}
            </div>
          </div>

          <div className="notif-dropdown-list">
            {notifications.length === 0 ? (
              <div className="notif-empty">
                Nenhuma notificação por enquanto. Avisos de mensagens, moderação e alertas
                aparecerão aqui.
              </div>
            ) : (
              notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={item.lida ? 'notif-item' : 'notif-item notif-item-unread'}
                  onClick={() => handleSelect(item)}
                >
                  <div className="notif-item-top">
                    <span
                      className={`notif-type notif-type-${(item.tipo || 'ALERTA').toLowerCase()}`}
                    >
                      {TIPO_LABEL[item.tipo] || 'Alerta'}
                    </span>
                    <span className="notif-time">{formatarHora(item.criadoEm)}</span>
                  </div>
                  <div className="notif-item-title">
                    {!item.lida && <span className="notif-unread-dot" />}
                    <span>{item.titulo}</span>
                  </div>
                  <p className="notif-item-desc">
                    {item.autor ? <strong>{item.autor}: </strong> : null}
                    {item.descricao}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
