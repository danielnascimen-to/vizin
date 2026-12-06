import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../services/api';
import type {
  MensagemResumo,
  NotificacaoBackend,
  NotificacaoItem,
  UsuarioMe
} from '../types/api';

type SeenMap = Record<number, number>;

interface UseNotificationsParams {
  isAuthenticated: boolean;
  isAdmin: boolean;
  user: UsuarioMe | null;
}

function readMap(storageKey: string | null): SeenMap {
  if (!storageKey) return {};
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as SeenMap) : {};
  } catch {
    return {};
  }
}

function saveMap(storageKey: string | null, map: SeenMap): void {
  if (!storageKey) return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(map));
  } catch {
    // Ignora falha de quota do navegador
  }
}

function mapBackendNotif(n: NotificacaoBackend): NotificacaoItem {
  const isNovoNegocio = n.targetTab === 'moderacao' && n.targetSecao === 'empreendedores';
  return {
    id: `sys-${n.id}`,
    backendId: n.id,
    tipo: n.tipo || 'SISTEMA',
    titulo: n.titulo,
    descricao: n.descricao,
    criadoEm: n.criadoEm,
    lida: Boolean(n.lida),
    acao: n.targetTab
      ? {
          tab: n.targetTab,
          secao: n.targetSecao || undefined,
          alvoId: n.referenciaId ?? undefined,
          abrirAvaliacoes:
            (n.targetTab === 'mural' || n.targetTab === 'servicos') &&
            Boolean(n.referenciaId) &&
            (n.targetSecao === 'avaliacoes' || /avaliaç|exclusão/i.test(n.titulo)),
          tipoAvaliacao: n.targetTab === 'servicos' ? ('SERVICO' as const) : ('EMPREENDEDOR' as const),
          statusFiltro: isNovoNegocio ? 'PENDENTE' : undefined
        }
      : null
  };
}

export function useNotifications({ isAuthenticated, isAdmin, user }: UseNotificationsParams) {
  const userKey = user?.id ?? user?.email ?? user?.nome ?? null;
  const storageKey = userKey
    ? `vizin_notif_seen_${String(userKey).toLowerCase()}`
    : null;
  const clearedKey = userKey
    ? `vizin_notif_cleared_${String(userKey).toLowerCase()}`
    : null;

  const [chatNotifications, setChatNotifications] = useState<NotificacaoItem[]>([]);
  const [systemNotifications, setSystemNotifications] = useState<NotificacaoItem[]>([]);
  const [toast, setToast] = useState<NotificacaoItem | null>(null);

  const initializedRef = useRef<boolean>(false);
  const knownChatIdsRef = useRef<SeenMap>({});
  const knownSysIdsRef = useRef<Set<number>>(new Set());
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismissToast = useCallback(() => {
    setToast(null);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const showToast = useCallback((item: NotificacaoItem) => {
    setToast(item);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 8000);
  }, []);

  const marcarChatComoLido = useCallback(
    (empreendedorId: number, ultimaMensagemId: number) => {
      if (!storageKey || !empreendedorId || !ultimaMensagemId) return;

      const atual = readMap(storageKey);
      const anterior = Number(atual[empreendedorId] || 0);
      if (ultimaMensagemId > anterior) {
        atual[empreendedorId] = ultimaMensagemId;
        saveMap(storageKey, atual);
      }

      knownChatIdsRef.current[empreendedorId] = Math.max(
        Number(knownChatIdsRef.current[empreendedorId] || 0),
        ultimaMensagemId
      );

      setChatNotifications((prev) =>
        prev.map((n) =>
          n.empreendedorId === empreendedorId &&
          (n.ultimaMensagemId ?? 0) <= ultimaMensagemId
            ? { ...n, lida: true }
            : n
        )
      );
    },
    [storageKey]
  );

  const marcarNotificacaoComoLida = useCallback(
    (notif: NotificacaoItem | null) => {
      if (!notif) return;
      if (notif.tipo === 'MENSAGEM' && notif.empreendedorId && notif.ultimaMensagemId) {
        marcarChatComoLido(notif.empreendedorId, notif.ultimaMensagemId);
        return;
      }
      if (notif.backendId) {
        setSystemNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, lida: true } : n))
        );
        api.marcarNotificacaoLida(notif.backendId).catch(() => {});
      }
    },
    [marcarChatComoLido]
  );

  const marcarTodasComoLidas = useCallback(() => {
    if (storageKey) {
      const atual = readMap(storageKey);
      for (const n of chatNotifications) {
        if (n.empreendedorId && n.ultimaMensagemId) {
          atual[n.empreendedorId] = Math.max(
            Number(atual[n.empreendedorId] || 0),
            n.ultimaMensagemId
          );
          knownChatIdsRef.current[n.empreendedorId] = atual[n.empreendedorId];
        }
      }
      saveMap(storageKey, atual);
    }

    setChatNotifications((prev) => prev.map((n) => ({ ...n, lida: true })));
    setSystemNotifications((prev) => prev.map((n) => ({ ...n, lida: true })));
    api.marcarTodasNotificacoesLidas().catch(() => {});
    dismissToast();
  }, [storageKey, chatNotifications, dismissToast]);

  const limparNotificacoes = useCallback(() => {
    if (storageKey && clearedKey) {
      const seenAtual = readMap(storageKey);
      const clearedAtual = readMap(clearedKey);
      for (const n of chatNotifications) {
        if (n.empreendedorId && n.ultimaMensagemId) {
          seenAtual[n.empreendedorId] = Math.max(
            Number(seenAtual[n.empreendedorId] || 0),
            n.ultimaMensagemId
          );
          clearedAtual[n.empreendedorId] = Math.max(
            Number(clearedAtual[n.empreendedorId] || 0),
            n.ultimaMensagemId
          );
          knownChatIdsRef.current[n.empreendedorId] = seenAtual[n.empreendedorId];
        }
      }
      saveMap(storageKey, seenAtual);
      saveMap(clearedKey, clearedAtual);
    }

    setChatNotifications([]);
    setSystemNotifications([]);
    api.limparNotificacoes().catch(() => {});
    dismissToast();
  }, [storageKey, clearedKey, chatNotifications, dismissToast]);

  const verificarNotificacoes = useCallback(async () => {
    if (!isAuthenticated || !storageKey) return;

    try {
      const [resumoRes, sistemaRes] = await Promise.allSettled([
        api.listarResumoMensagens(),
        api.listarNotificacoes()
      ]);

      let novaParaToast: NotificacaoItem | null = null;

      if (resumoRes.status === 'fulfilled' && Array.isArray(resumoRes.value)) {
        const lista: MensagemResumo[] = resumoRes.value;
        const seenMap = readMap(storageKey);
        const clearedMap = readMap(clearedKey);
        const proximasChat: NotificacaoItem[] = [];

        for (const item of lista) {
          const veioDoOutroLado = isAdmin
            ? !item.ultimoAutorAdmin
            : Boolean(item.ultimoAutorAdmin);

          if (!veioDoOutroLado) continue;

          const clearedId = Number(clearedMap[item.empreendedorId] || 0);
          if (item.ultimaMensagemId <= clearedId) continue;

          const seenId = Number(seenMap[item.empreendedorId] || 0);
          const prevKnownId = Number(knownChatIdsRef.current[item.empreendedorId] || 0);
          const lida = item.ultimaMensagemId <= seenId;

          const notif: NotificacaoItem = {
            id: `msg-${item.empreendedorId}-${item.ultimaMensagemId}`,
            tipo: 'MENSAGEM',
            empreendedorId: item.empreendedorId,
            ultimaMensagemId: item.ultimaMensagemId,
            titulo: `Nova mensagem • ${item.nomeNegocio}`,
            autor: item.ultimoAutorNome,
            descricao: item.previaConteudo,
            criadoEm: item.criadoEm,
            lida,
            acao: {
              tab: isAdmin ? 'moderacao' : 'meus',
              secao: isAdmin ? 'empreendedores' : undefined,
              empreendedorId: item.empreendedorId,
              abrirChat: true,
              statusFiltro: ''
            }
          };

          proximasChat.push(notif);

          if (!lida && initializedRef.current && item.ultimaMensagemId > prevKnownId) {
            novaParaToast = notif;
          }

          if (item.ultimaMensagemId > prevKnownId) {
            knownChatIdsRef.current[item.empreendedorId] = item.ultimaMensagemId;
          }
        }

        setChatNotifications(proximasChat);
      }

      if (sistemaRes.status === 'fulfilled' && Array.isArray(sistemaRes.value)) {
        const mapped = sistemaRes.value.map(mapBackendNotif);

        for (const n of mapped) {
          if (n.backendId) {
            if (!n.lida && initializedRef.current && !knownSysIdsRef.current.has(n.backendId)) {
              novaParaToast = n;
            }
            knownSysIdsRef.current.add(n.backendId);
          }
        }

        setSystemNotifications(mapped);
      }

      initializedRef.current = true;

      if (novaParaToast) {
        showToast(novaParaToast);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn('[Notificações] Falha ao atualizar alertas:', msg);
    }
  }, [isAuthenticated, isAdmin, storageKey, clearedKey, showToast]);

  useEffect(() => {
    initializedRef.current = false;
    knownChatIdsRef.current = {};
    knownSysIdsRef.current = new Set();
    setChatNotifications([]);
    setSystemNotifications([]);
    dismissToast();

    if (!isAuthenticated || !storageKey) return;

    verificarNotificacoes();

    const interval = setInterval(() => {
      if (!document.hidden) {
        verificarNotificacoes();
      }
    }, 6000);

    function handleFocusOrVisibility() {
      if (!document.hidden) {
        verificarNotificacoes();
      }
    }

    document.addEventListener('visibilitychange', handleFocusOrVisibility);
    window.addEventListener('focus', handleFocusOrVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleFocusOrVisibility);
      window.removeEventListener('focus', handleFocusOrVisibility);
    };
  }, [isAuthenticated, storageKey, verificarNotificacoes, dismissToast]);

  const notifications = useMemo(() => {
    return [...systemNotifications, ...chatNotifications].sort(
      (a, b) => new Date(b.criadoEm || 0).getTime() - new Date(a.criadoEm || 0).getTime()
    );
  }, [systemNotifications, chatNotifications]);

  const unreadMap = useMemo(() => {
    const map: Record<number, NotificacaoItem> = {};
    for (const n of chatNotifications) {
      if (!n.lida && n.empreendedorId) {
        map[n.empreendedorId] = n;
      }
    }
    return map;
  }, [chatNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.lida).length,
    [notifications]
  );

  return {
    notifications,
    unreadMap,
    unreadCount,
    toast,
    dismissToast,
    marcarChatComoLido,
    marcarNotificacaoComoLida,
    marcarTodasComoLidas,
    limparNotificacoes
  };
}
