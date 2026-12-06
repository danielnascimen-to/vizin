import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { api, getToken, setToken } from '../services/api';
import type { UsuarioMe } from '../types/api';
import { AuthContext, type RegisterPayload } from './useAuth';

function isAdminRole(user: UsuarioMe | null): boolean {
  const role = String(user?.role || '').toUpperCase();
  return role === 'ADMIN' || role === 'ROLE_ADMIN';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UsuarioMe | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(getToken()));

  useEffect(() => {
    const token = getToken();
    if (!token) return;

    api.me()
      .then((me: UsuarioMe) => setUser(me))
      .catch(() => {
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, senha: string): Promise<UsuarioMe> {
    const res = await api.login({ email, senha });
    setToken(res.accessToken);
    const me: UsuarioMe = await api.me();
    setUser(me);
    return me;
  }

  async function register(payload: RegisterPayload): Promise<UsuarioMe> {
    const res = await api.register(payload);
    setToken(res.accessToken);
    const me: UsuarioMe = await api.me();
    setUser(me);
    return me;
  }

  const refreshUser = useCallback(async (): Promise<UsuarioMe | null> => {
    if (!getToken()) return null;
    try {
      const me: UsuarioMe = await api.me();
      setUser(me);
      return me;
    } catch {
      return null;
    }
  }, []);

  function logout(): void {
    setToken(null);
    setUser(null);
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
