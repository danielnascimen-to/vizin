import { useEffect, useState, useRef } from 'react';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import type { ThemeMode } from '../hooks/useTheme';
import type { NotificacaoItem } from '../types/api';
import { getInitials } from '../utils/imageHelpers';
import type { AppTab } from '../utils/routeHelpers';
import { BrandLogo } from './BrandLogo';
import { NotificationBell } from './NotificationBell';

interface NavbarProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
  onOpenAuth: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  notifications?: NotificacaoItem[];
  unreadCount?: number;
  onSelectNotification?: (item: NotificacaoItem) => void;
  onMarkAllRead?: () => void;
  onClearAllNotifications?: () => void;
}

function getShortName(fullName?: string): string {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] || '';
  return `${parts[0]} ${parts[1]}`;
}

export function Navbar({
  activeTab,
  onChangeTab,
  onOpenAuth,
  theme,
  onToggleTheme,
  notifications = [],
  unreadCount = 0,
  onSelectNotification,
  onMarkAllRead,
  onClearAllNotifications
}: NavbarProps) {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const toast = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = drawerRef.current;
    if (!el) return;
    if (!menuOpen && el.contains(document.activeElement)) {
      (document.activeElement as HTMLElement | null)?.blur();
    }
    el.inert = !menuOpen;
  }, [menuOpen]);
  const isDark = theme === 'dark';

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    }

    function handleResize() {
      if (window.innerWidth > 960) {
        setMenuOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  function handleNavigate(tab: AppTab) {
    setMenuOpen(false);
    onChangeTab(tab);
  }

  function handleLogout() {
    setMenuOpen(false);
    logout();
    toast.info('Você saiu da sua conta.');
    if (activeTab === 'meus' || activeTab === 'perfil' || activeTab === 'moderacao' || activeTab === 'usuarios') {
      onChangeTab('mural');
    }
  }

  return (
    <>
      <header className="navbar">
        <div className="container navbar-inner">
          <button
            type="button"
            className="brand"
            onClick={() => handleNavigate('mural')}
            aria-label="Vizin — Ir para o Mural"
          >
            <BrandLogo size={34} />
          </button>

          <nav className="nav-links" aria-label="Navegação principal">
            <button
              type="button"
              className={activeTab === 'mural' ? 'nav-btn active' : 'nav-btn'}
              onClick={() => handleNavigate('mural')}
            >
              Mural
            </button>
            <button
              type="button"
              className={activeTab === 'servicos' ? 'nav-btn active' : 'nav-btn'}
              onClick={() => handleNavigate('servicos')}
            >
              Serviços
            </button>
            <button
              type="button"
              className={activeTab === 'cursos' ? 'nav-btn active' : 'nav-btn'}
              onClick={() => handleNavigate('cursos')}
            >
              Cursos
            </button>
            {isAuthenticated && (
              <button
                type="button"
                className={activeTab === 'meus' ? 'nav-btn active' : 'nav-btn'}
                onClick={() => handleNavigate('meus')}
              >
                Meus Negócios
                {!isAdmin && unreadCount > 0 && (
                  <span className="notif-badge" title="Novas mensagens da moderação">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}
            {isAdmin && (
              <>
                <button
                  type="button"
                  className={
                    activeTab === 'moderacao' ? 'nav-btn active admin-tab' : 'nav-btn admin-tab'
                  }
                  onClick={() => handleNavigate('moderacao')}
                >
                  Moderação
                  {unreadCount > 0 && (
                    <span className="notif-badge" title="Novas mensagens de empreendedores">
                      {unreadCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  className={
                    activeTab === 'usuarios' ? 'nav-btn active admin-tab' : 'nav-btn admin-tab'
                  }
                  onClick={() => handleNavigate('usuarios')}
                >
                  Equipe
                </button>
              </>
            )}
          </nav>

          <div className="nav-right-controls">
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
              title={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
            >
              {isDark ? (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              ) : (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>

            {isAuthenticated && (
              <NotificationBell
                notifications={notifications}
                unreadCount={unreadCount}
                onSelectNotification={(item) => {
                  setMenuOpen(false);
                  onSelectNotification?.(item);
                }}
                onMarkAllRead={onMarkAllRead}
                onClearAll={onClearAllNotifications}
              />
            )}

            <div className="nav-auth-desktop">
              {isAuthenticated ? (
                <>
                  <button
                    type="button"
                    className={activeTab === 'perfil' ? 'user-pill user-pill-btn active' : 'user-pill user-pill-btn'}
                    title={`${user?.nome || ''} — Clique para editar seu perfil`}
                    onClick={() => handleNavigate('perfil')}
                  >
                    <span className="user-avatar" aria-hidden="true">
                      {getInitials(user?.nome)}
                    </span>
                    <span className="user-name">{getShortName(user?.nome)}</span>
                    {isAdmin && <span className="badge badge-admin">ADMIN</span>}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-nav-logout"
                    onClick={handleLogout}
                  >
                    Sair
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn-primary btn-nav-auth" onClick={onOpenAuth}>
                  Entrar / Cadastrar
                </button>
              )}
            </div>

            <button
              type="button"
              className={menuOpen ? 'hamburger-btn is-open' : 'hamburger-btn'}
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu de navegação'}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          className="mobile-drawer-backdrop"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        id="mobile-nav-drawer"
        ref={drawerRef}
        className={menuOpen ? 'mobile-drawer open' : 'mobile-drawer'}
        aria-label="Menu mobile"
      >
        <div className="mobile-drawer-header">
          <BrandLogo size={30} />
          <button
            type="button"
            className="mobile-drawer-close"
            aria-label="Fechar menu"
            onClick={() => setMenuOpen(false)}
          >
            ✕
          </button>
        </div>

        {isAuthenticated && user && (
          <div className="mobile-user-card">
            <span className="user-avatar user-avatar-lg" aria-hidden="true">
              {getInitials(user.nome)}
            </span>
            <div className="mobile-user-info">
              <strong title={user.nome}>{user.nome}</strong>
              <span className="mobile-user-sub">{user.email}</span>
            </div>
            {isAdmin && <span className="badge badge-admin">ADMIN</span>}
          </div>
        )}

        <nav className="mobile-nav-list">
          <button
            type="button"
            className={activeTab === 'mural' ? 'mobile-nav-item active' : 'mobile-nav-item'}
            onClick={() => handleNavigate('mural')}
          >
            <span>Mural</span>
          </button>
          <button
            type="button"
            className={activeTab === 'servicos' ? 'mobile-nav-item active' : 'mobile-nav-item'}
            onClick={() => handleNavigate('servicos')}
          >
            <span>Serviços</span>
          </button>
          <button
            type="button"
            className={activeTab === 'cursos' ? 'mobile-nav-item active' : 'mobile-nav-item'}
            onClick={() => handleNavigate('cursos')}
          >
            <span>Cursos</span>
          </button>
          {isAuthenticated && (
            <>
              <button
                type="button"
                className={activeTab === 'meus' ? 'mobile-nav-item active' : 'mobile-nav-item'}
                onClick={() => handleNavigate('meus')}
              >
                <span>Meus Negócios</span>
                {!isAdmin && unreadCount > 0 && (
                  <span className="notif-badge">{unreadCount}</span>
                )}
              </button>
              <button
                type="button"
                className={activeTab === 'perfil' ? 'mobile-nav-item active' : 'mobile-nav-item'}
                onClick={() => handleNavigate('perfil')}
              >
                <span>Meu Perfil</span>
              </button>
            </>
          )}
          {isAdmin && (
            <>
              <div className="mobile-nav-divider">Administração</div>
              <button
                type="button"
                className={
                  activeTab === 'moderacao'
                    ? 'mobile-nav-item active admin-item'
                    : 'mobile-nav-item admin-item'
                }
                onClick={() => handleNavigate('moderacao')}
              >
                <span>Moderação</span>
                {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
              </button>
              <button
                type="button"
                className={
                  activeTab === 'usuarios'
                    ? 'mobile-nav-item active admin-item'
                    : 'mobile-nav-item admin-item'
                }
                onClick={() => handleNavigate('usuarios')}
              >
                <span>Equipe</span>
              </button>
            </>
          )}
        </nav>

        <div className="mobile-drawer-footer">
          <button
            type="button"
            className="btn btn-ghost btn-full mobile-theme-btn"
            onClick={onToggleTheme}
          >
            {isDark ? '☀️ Mudar para modo claro' : '🌙 Mudar para modo escuro'}
          </button>
          {isAuthenticated ? (
            <button type="button" className="btn btn-ghost btn-full" onClick={handleLogout}>
              Sair da conta
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => {
                setMenuOpen(false);
                onOpenAuth();
              }}
            >
              Entrar / Cadastrar
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
