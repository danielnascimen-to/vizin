import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  api,
  clearSessionTokens,
  getRefreshToken,
  getToken,
  SESSION_REVOKED_EVENT,
  setRefreshToken,
  setToken
} from '../services/api';
import type { UsuarioMe } from '../types/api';
import { AuthContext, type RegisterPayload } from './useAuth';
import { useToast } from './useToast';

function isAdminRole(user: UsuarioMe | null): boolean {
  const role = String(user?.role || '').toUpperCase();
  return role === 'ADMIN' || role === 'ROLE_ADMIN';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [user, setUser] = useState<UsuarioMe | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(getToken() || getRefreshToken()));
  const hadUserRef = useRef<boolean>(false);

  useEffect(() => {
    hadUserRef.current = Boolean(user);
  }, [user]);

  useEffect(() => {
    if (!getToken() && !getRefreshToken()) {
      setLoading(false);
      return;
    }

    api
      .me()
      .then((me: UsuarioMe) => setUser(me))
      .catch(() => {
        clearSessionTokens();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    function handleSessionRevoked() {
      clearSessionTokens();
      setUser(null);
      if (hadUserRef.current) {
        hadUserRef.current = false;
        toast.warning(
          'Sua sessão foi encerrada ou suas permissões foram atualizadas. Faça login novamente.'
        );
      }
    }

    window.addEventListener(SESSION_REVOKED_EVENT, handleSessionRevoked);
    return () => window.removeEventListener(SESSION_REVOKED_EVENT, handleSessionRevoked);
  }, [toast]);

  async function login(email: string, senha: string): Promise<UsuarioMe> {
    const res = await api.login({ email, senha });
    setToken(res.accessToken);
    setRefreshToken(res.refreshToken ?? null);
    const me: UsuarioMe = await api.me();
    setUser(me);
    return me;
  }

  async function register(payload: RegisterPayload): Promise<UsuarioMe> {
    const res = await api.register(payload);
    setToken(res.accessToken);
    setRefreshToken(res.refreshToken ?? null);
    const me: UsuarioMe = await api.me();
    setUser(me);
    return me;
  }

  const refreshUser = useCallback(async (): Promise<UsuarioMe | null> => {
    if (!getToken() && !getRefreshToken()) return null;
    try {
      const me: UsuarioMe = await api.me();
      setUser(me);
      return me;
    } catch {
      return null;
    }
  }, []);

  function logout(): void {
    const rt = getRefreshToken();
    clearSessionTokens();
    setUser(null);
    if (rt) {
      api.logout(rt).catch(() => {});
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: isAdminRole(user),
        isAdminPrincipal: Boolean(isAdminRole(user) && user?.adminPrincipal),
        login,
        register,
        logout,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
