import { useCallback, useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { useToast } from './context/useToast';
import { useAuth } from './context/useAuth';
import { useNotifications } from './hooks/useNotifications';
import { useTheme } from './hooks/useTheme';
import { BrandLogo } from './components/BrandLogo';
import { Navbar } from './components/Navbar';
import { MuralEmpreendedores } from './components/MuralEmpreendedores';
import { CatalogoServicos } from './components/CatalogoServicos';
import { CatalogoCursos } from './components/CatalogoCursos';
import { MeusNegocios } from './components/MeusNegocios';
import { PainelModeracao, type ModeracaoNavInicial } from './components/PainelModeracao';
import { MeuPerfil } from './components/MeuPerfil';
import { PainelUsuariosAdmin, type UsuariosAdminSecao } from './components/PainelUsuariosAdmin';
import { AuthModal } from './components/AuthModal';
import { SuporteWidget } from './components/SuporteWidget';
import type { EmpreendedorFiltro, MuralState, NotificacaoItem, TipoAvaliacao } from './types/api';
import { pathToTab, TAB_TO_PATH, type AppTab } from './utils/routeHelpers';

const INITIAL_MURAL_STATE: MuralState = {
  busca: '',
  ramo: '',
  localizacao: '',
  tipoAtendimento: '',
  page: 0
};

function AppContent() {
  const { user, isAuthenticated, isAdmin, loading } = useAuth();
  const uiToast = useToast();
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<AppTab>(() => pathToTab(window.location.pathname));
  const [authOpen, setAuthOpen] = useState(false);
  const [suporteOpen, setSuporteOpen] = useState(false);
  const [empreendedorServicos, setEmpreendedorServicos] = useState<EmpreendedorFiltro | null>(
    null
  );
  const [muralState, setMuralState] = useState<MuralState>(INITIAL_MURAL_STATE);
  const [origemMural, setOrigemMural] = useState(false);
  const [chatAbrirId, setChatAbrirId] = useState<number | null>(null);
  const [moderacaoNav, setModeracaoNav] = useState<ModeracaoNavInicial | null>(null);
  const [usuariosSecaoInicial, setUsuariosSecaoInicial] = useState<UsuariosAdminSecao | null>(null);
  const [avaliacaoAbrir, setAvaliacaoAbrir] = useState<{
    tipo: TipoAvaliacao;
    alvoId: number;
  } | null>(null);

  const {
    notifications,
    unreadMap,
    unreadCount,
    toast,
    dismissToast,
    marcarChatComoLido,
    marcarNotificacaoComoLida,
    marcarTodasComoLidas,
    limparNotificacoes
  } = useNotifications({
    isAuthenticated,
    isAdmin,
    user
  });

  const navigate = useCallback((tab: AppTab, { replace = false }: { replace?: boolean } = {}) => {
    const nextPath = TAB_TO_PATH[tab] || '/mural';
    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState({}, '', nextPath);
      } else {
        window.history.pushState({}, '', nextPath);
      }
    }
    setActiveTab(tab);
  }, []);

  useEffect(() => {
    try {
      sessionStorage.removeItem('vizin_mural_state');
    } catch {
      // Ignora indisponibilidade de sessionStorage
    }
  }, []);

  useEffect(() => {
    function handlePopState() {
      setActiveTab(pathToTab(window.location.pathname));
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const muralTemFiltro = Boolean(
    muralState.busca ||
      muralState.ramo ||
      muralState.localizacao ||
      muralState.tipoAtendimento
  );

  function handleVerServicos(emp: EmpreendedorFiltro) {
    setEmpreendedorServicos(emp);
    setOrigemMural(true);
    navigate('servicos');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleVoltarAoMural() {
    setOrigemMural(false);
    navigate('mural');
  }

  function handleAbrirNotificacao(notif: NotificacaoItem) {
    marcarNotificacaoComoLida(notif);
    dismissToast();

    const acao = notif?.acao;
    if (!acao) return;

    if (acao.tab === 'usuarios') {
      setUsuariosSecaoInicial(acao.secao === 'emails' || acao.secao === 'aprovacoes_master' ? acao.secao : 'usuarios');
    } else if (acao.tab === 'moderacao') {
      setModeracaoNav({
        secao: acao.secao && acao.secao !== 'emails' && acao.secao !== 'aprovacoes_master' ? acao.secao : 'empreendedores',
        statusFiltro: acao.abrirChat ? '' : acao.statusFiltro,
        chatEmpreendedorId: acao.abrirChat ? acao.empreendedorId ?? null : null
      });
    } else if (acao.abrirChat && acao.empreendedorId) {
      setChatAbrirId(acao.empreendedorId);
    } else if (acao.abrirAvaliacoes && acao.alvoId) {
      const tipo: TipoAvaliacao =
        acao.tipoAvaliacao || (acao.tab === 'servicos' ? 'SERVICO' : 'EMPREENDEDOR');
      setAvaliacaoAbrir({ tipo, alvoId: acao.alvoId });
    }

    if (acao.tab) {
      navigate(acao.tab as AppTab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  const consumeChatInicial = useCallback(() => {
    setChatAbrirId(null);
  }, []);

  const consumeModeracaoNav = useCallback(() => {
    setModeracaoNav(null);
  }, []);

  const consumeUsuariosSecao = useCallback(() => {
    setUsuariosSecaoInicial(null);
  }, []);

  const consumeAvaliacaoAbrir = useCallback(() => {
    setAvaliacaoAbrir(null);
  }, []);

  const precisaLogin =
    ((activeTab === 'meus' || activeTab === 'cursos' || activeTab === 'perfil') && !isAuthenticated) ||
    ((activeTab === 'moderacao' || activeTab === 'usuarios') && !isAdmin);

  return (
    <div className="app-shell">
      <Navbar
        activeTab={activeTab}
        theme={theme}
        onToggleTheme={toggleTheme}
        notifications={notifications}
        unreadCount={unreadCount}
        onSelectNotification={handleAbrirNotificacao}
        onMarkAllRead={marcarTodasComoLidas}
        onClearAllNotifications={() => {
          limparNotificacoes();
          uiToast.info('Notificações limpas.');
        }}
        onChangeTab={(tab) => {
          if (tab !== 'servicos') {
            setOrigemMural(false);
          }
          navigate(tab);
        }}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <main className="container main-content">
        {loading ? (
          <div className="state-box">Verificando sessão...</div>
        ) : precisaLogin ? (
          <div className="state-box restricted-box">
            <p>
              {isAuthenticated
                ? 'Esta área é restrita a administradores.'
                : activeTab === 'cursos'
                  ? 'Faça login ou crie sua conta gratuita para acessar os cursos de capacitação.'
                  : 'Faça login para acessar esta página.'}
            </p>
            <div className="restricted-actions">
              {!isAuthenticated && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setAuthOpen(true)}
                >
                  Entrar
                </button>
              )}
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => navigate('mural', { replace: true })}
              >
                Ir para o Mural
              </button>
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'mural' && (
              <MuralEmpreendedores
                estado={muralState}
                onChangeEstado={setMuralState}
                onVerServicos={handleVerServicos}
                avaliacaoInicialId={
                  avaliacaoAbrir?.tipo === 'EMPREENDEDOR' ? avaliacaoAbrir.alvoId : null
                }
                onConsumeAvaliacaoInicial={consumeAvaliacaoAbrir}
              />
            )}
            {activeTab === 'servicos' && (
              <CatalogoServicos
                empreendedorFiltro={empreendedorServicos}
                onSelecionarEmpreendedor={(emp) => setEmpreendedorServicos(emp)}
                onLimparEmpreendedor={() => setEmpreendedorServicos(null)}
                podeVoltarMural={origemMural}
                muralTemFiltro={muralTemFiltro}
                onVoltarMural={handleVoltarAoMural}
                avaliacaoInicialId={
                  avaliacaoAbrir?.tipo === 'SERVICO' ? avaliacaoAbrir.alvoId : null
                }
                onConsumeAvaliacaoInicial={consumeAvaliacaoAbrir}
              />
            )}
            {activeTab === 'cursos' && isAuthenticated && <CatalogoCursos />}
            {activeTab === 'meus' && isAuthenticated && (
              <MeusNegocios
                unreadMap={unreadMap}
                onMarcarLida={marcarChatComoLido}
                chatInicialId={chatAbrirId}
                onConsumeChatInicial={consumeChatInicial}
              />
            )}
            {activeTab === 'moderacao' && isAdmin && (
              <PainelModeracao
                unreadMap={unreadMap}
                onMarcarLida={marcarChatComoLido}
                navInicial={moderacaoNav}
                onConsumeNavInicial={consumeModeracaoNav}
              />
            )}
            {activeTab === 'perfil' && isAuthenticated && <MeuPerfil />}
            {activeTab === 'usuarios' && isAdmin && (
              <PainelUsuariosAdmin
                secaoInicial={usuariosSecaoInicial}
                onConsumeSecaoInicial={consumeUsuariosSecao}
              />
            )}
          </>
        )}
      </main>

      <footer className="footer">
        <div className="container footer-grid">
          <div className="footer-col-brand">
            <BrandLogo size={26} />
            <p className="footer-desc">
              O melhor do seu bairro, a um toque. Conectamos empreendedores locais verificados,
              produtos, serviços e capacitação gratuita em Niterói e região.
            </p>
          </div>

          <div className="footer-col">
            <strong>Navegação</strong>
            <button type="button" className="footer-link" onClick={() => navigate('mural')}>
              Mural de Empreendedores
            </button>
            <button type="button" className="footer-link" onClick={() => navigate('servicos')}>
              Catálogo de Serviços
            </button>
            <button type="button" className="footer-link" onClick={() => navigate('cursos')}>
              Cursos Gratuitos
            </button>
          </div>

          <div className="footer-col">
            <strong>Empreendedores & Ajuda</strong>
            <button
              type="button"
              className="footer-link"
              onClick={() => (isAuthenticated ? navigate('meus') : setAuthOpen(true))}
            >
              {isAuthenticated ? 'Meus Negócios' : 'Cadastrar meu negócio'}
            </button>
            <button
              type="button"
              className="footer-link"
              onClick={() => setSuporteOpen(true)}
            >
              Central de Ajuda e Suporte
            </button>
            <span className="footer-meta-text">Perfis verificados por moderação</span>
          </div>
        </div>

        <div className="container footer-bottom">
          <span>© {new Date().getFullYear()} Vizin. Todos os direitos reservados.</span>
          <span>Feito para fortalecer a economia local • Niterói, RJ</span>
        </div>
      </footer>

      {toast && (
        <div className="toast-alert" role="status" aria-live="polite">
          <div className="toast-header">
            <strong>{toast.titulo}</strong>
            <button
              type="button"
              className="toast-close"
              onClick={dismissToast}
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
              onClick={() => handleAbrirNotificacao(toast)}
            >
              {toast.tipo === 'MENSAGEM'
                ? 'Abrir conversa'
                : toast.acao.abrirAvaliacoes
                  ? 'Ver avaliação'
                  : 'Ver detalhes'}
            </button>
          )}
        </div>
      )}

      <SuporteWidget
        open={suporteOpen}
        onToggle={() => setSuporteOpen((prev) => !prev)}
        onClose={() => setSuporteOpen(false)}
      />

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ToastProvider>
  );
}
