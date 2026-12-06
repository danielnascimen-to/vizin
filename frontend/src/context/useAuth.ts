import { createContext, useContext } from 'react';
import type { UsuarioMe } from '../types/api';

export interface RegisterPayload {
  nome: string;
  email: string;
  senha: string;
  dataNascimento: string;
}

export interface AuthContextValue {
  user: UsuarioMe | null;
  loading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isAdminPrincipal: boolean;
  login: (email: string, senha: string) => Promise<UsuarioMe>;
  register: (payload: RegisterPayload) => Promise<UsuarioMe>;
  logout: () => void;
  refreshUser: () => Promise<UsuarioMe | null>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  }
  return ctx;
}
