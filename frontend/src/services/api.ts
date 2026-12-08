import type {
  AuthResponse,
  Curso,
  DenunciaServico,
  NotificacaoBackend,
  SuporteMensagem,
  AvaliacaoResumo,
  AvaliacoesListaResponse,
  SolicitacaoExclusaoAvaliacao,
  PerfilUsuario,
  AtualizarPerfilPayload,
  SolicitacaoAlteracaoEmail,
  SolicitacaoExclusaoNegocio,
  CursoPayload,
  SolicitacaoMaster,
  SuportePayload,
  TipoAvaliacao,
  Empreendedor,
  EmpreendedorPayload,
  MensagemModeracao,
  MensagemResumo,
  PaginaResponse,
  Role,
  Servico,
  ServicoPayload,
  StatusModeracao,
  UsuarioAdmin,
  UsuarioMe
} from '../types/api';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '');
const TOKEN_KEY = 'vizin_token';
const REFRESH_TOKEN_KEY = 'vizin_refresh_token';
export const SESSION_REVOKED_EVENT = 'vizin:session-revoked';
export const NOTIFICATIONS_REFRESH_EVENT = 'vizin:notifications-refresh';

export type QueryParams = Record<string, string | number | boolean | Array<string | number> | null | undefined>;

export class ApiError extends Error {
  status: number;
  campos: Record<string, string> | null;

  constructor(message: string, status: number, campos: Record<string, string> | null = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.campos = campos;
  }
}

export function getErrorMessage(err: unknown, fallback = 'Erro inesperado.'): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setRefreshToken(token: string | null): void {
  if (token) {
    localStorage.setItem(REFRESH_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }
}

export function clearSessionTokens(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

let refreshInFlight: Promise<boolean> | null = null;

async function tentarRenovarSessao(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    return false;
  }

  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    try {
      const response = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ refreshToken })
      });

      if (!response.ok) {
        clearSessionTokens();
        return false;
      }

      const data = (await response.json()) as AuthResponse;
      if (!data?.accessToken) {
        clearSessionTokens();
        return false;
      }

      setToken(data.accessToken);
      if (data.refreshToken) {
        setRefreshToken(data.refreshToken);
      }
      return true;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

function buildQuery(params?: QueryParams): string {
  if (!params) return '';
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      if (Array.isArray(val)) {
        val.forEach((item) => {
          if (item !== undefined && item !== null && String(item) !== '') {
            search.append(key, String(item));
          }
        });
      } else {
        search.append(key, String(val));
      }
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  _retry?: boolean;
}

async function request<T>(
  path: string,
  { method = 'GET', body, auth = false, _retry = false }: RequestOptions = {}
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getToken();
  if (auth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new Error(
      'Não foi possível conectar à API. Se estiver usando o Render, aguarde alguns segundos para a instância acordar.'
    );
  }

  const deveAtualizarNotificacoes =
    method !== 'GET' &&
    !path.startsWith('/api/notificacoes') &&
    (path.startsWith('/api/admin/') || path.startsWith('/api/servicos/'));

  if (response.status === 204) {
    if (deveAtualizarNotificacoes) {
      window.dispatchEvent(new CustomEvent(NOTIFICATIONS_REFRESH_EVENT));
    }
    return undefined as T;
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { erro: text };
    }
  }

  if (
    response.status === 401 &&
    auth &&
    !_retry &&
    !path.startsWith('/api/auth/login') &&
    !path.startsWith('/api/auth/register') &&
    !path.startsWith('/api/auth/refresh')
  ) {
    const renovado = await tentarRenovarSessao();
    if (renovado) {
      return request<T>(path, { method, body, auth, _retry: true });
    }
    if (getToken() || getRefreshToken()) {
      clearSessionTokens();
    }
    window.dispatchEvent(new CustomEvent(SESSION_REVOKED_EVENT));
  }

  if (!response.ok) {
    const errorPayload = (typeof data === 'object' && data !== null ? data : {}) as {
      erro?: string;
      campos?: Record<string, string> | null;
    };
    throw new ApiError(
      errorPayload.erro || `Erro na requisição (${response.status}).`,
      response.status,
      errorPayload.campos || null
    );
  }

  if (deveAtualizarNotificacoes) {
    window.dispatchEvent(new CustomEvent(NOTIFICATIONS_REFRESH_EVENT));
  }
  return data as T;
}

export const api = {
  baseUrl: API_BASE,

  // Autenticação
  login: (payload: { email: string; senha: string }) =>
    request<AuthResponse>('/api/auth/login', { method: 'POST', body: payload }),
  register: (payload: {
    nome: string;
    email: string;
    senha: string;
    dataNascimento: string;
  }) => request<AuthResponse>('/api/auth/register', { method: 'POST', body: payload }),
  logout: (refreshToken: string | null) =>
    request<void>('/api/auth/logout', { method: 'POST', body: { refreshToken } }),
  me: () => request<UsuarioMe>('/api/auth/me', { auth: true }),
  obterMeuPerfil: () => request<PerfilUsuario>('/api/auth/me/perfil', { auth: true }),
  atualizarMeuPerfil: (payload: AtualizarPerfilPayload) =>
    request<PerfilUsuario>('/api/auth/me/perfil', {
      method: 'PUT',
      body: payload,
      auth: true
    }),
  listarMinhasAlteracoesEmail: () =>
    request<SolicitacaoAlteracaoEmail[]>('/api/auth/me/alteracoes-email', { auth: true }),
  solicitarAlteracaoEmail: (payload: { novoEmail: string; motivo?: string }) =>
    request<SolicitacaoAlteracaoEmail>('/api/auth/me/alteracoes-email', {
      method: 'POST',
      body: payload,
      auth: true
    }),
  listarAlteracoesEmailAdmin: (params: { status?: string; busca?: string } = {}) =>
    request<SolicitacaoAlteracaoEmail[]>(
      `/api/admin/usuarios/alteracoes-email${buildQuery(params)}`,
      { auth: true }
    ),
  decidirAlteracaoEmailAdmin: (
    id: number,
    payload: { status: 'APROVADA' | 'REJEITADA'; respostaAdmin?: string }
  ) =>
    request<SolicitacaoAlteracaoEmail>(`/api/admin/usuarios/alteracoes-email/${id}`, {
      method: 'PATCH',
      body: payload,
      auth: true
    }),

  // Mural público e área do dono
  listarEmpreendedores: (params?: QueryParams) =>
    request<PaginaResponse<Empreendedor>>(`/api/empreendedores${buildQuery(params)}`),
  buscarEmpreendedorPorId: (id: number) =>
    request<Empreendedor>(`/api/empreendedores/${id}`),
  solicitarExclusaoNegocio: (id: number, motivo: string) =>
    request<SolicitacaoExclusaoNegocio>(`/api/empreendedores/${id}/solicitar-exclusao`, {
      method: 'POST',
      body: { motivo },
      auth: true
    }),
  listarMinhasExclusoesNegocio: () =>
    request<SolicitacaoExclusaoNegocio[]>('/api/empreendedores/meus/exclusoes', { auth: true }),
  listarExclusoesNegocioAdmin: (params: { status?: string; busca?: string } = {}) =>
    request<SolicitacaoExclusaoNegocio[]>(
      `/api/admin/empreendedores/exclusoes${buildQuery(params)}`,
      { auth: true }
    ),
  decidirExclusaoNegocioAdmin: (
    id: number,
    payload: { status: 'APROVADA' | 'REJEITADA'; respostaAdmin?: string }
  ) =>
    request<SolicitacaoExclusaoNegocio>(`/api/admin/empreendedores/exclusoes/${id}`, {
      method: 'PATCH',
      body: payload,
      auth: true
    }),
  deletarEmpreendedor: (id: number) =>
    request<void>(`/api/empreendedores/${id}`, { method: 'DELETE', auth: true }),
  listarMeusEmpreendedores: (params?: QueryParams) =>
    request<PaginaResponse<Empreendedor>>(`/api/empreendedores/meus${buildQuery(params)}`, {
      auth: true
    }),
  criarEmpreendedor: (payload: EmpreendedorPayload) =>
    request<Empreendedor>('/api/empreendedores', { method: 'POST', body: payload, auth: true }),
  atualizarEmpreendedor: (id: number, payload: EmpreendedorPayload) =>
    request<Empreendedor>(`/api/empreendedores/${id}`, {
      method: 'PUT',
      body: payload,
      auth: true
    }),
  listarMensagensModeracao: (empreendedorId: number) =>
    request<MensagemModeracao[]>(`/api/empreendedores/${empreendedorId}/mensagens`, {
      auth: true
    }),
  listarResumoMensagens: () =>
    request<MensagemResumo[]>('/api/mensagens-moderacao/resumo', { auth: true }),
  enviarMensagemModeracao: (empreendedorId: number, conteudo: string) =>
    request<MensagemModeracao>(`/api/empreendedores/${empreendedorId}/mensagens`, {
      method: 'POST',
      body: { conteudo },
      auth: true
    }),

  // Serviços e Cursos
  listarServicos: (params?: QueryParams) =>
    request<PaginaResponse<Servico>>(`/api/servicos${buildQuery(params)}`),
  criarServico: (payload: ServicoPayload) =>
    request<Servico>('/api/servicos', { method: 'POST', body: payload, auth: true }),
  atualizarServico: (id: number, payload: ServicoPayload) =>
    request<Servico>(`/api/servicos/${id}`, { method: 'PUT', body: payload, auth: true }),
  buscarServicoPorId: (id: number) => request<Servico>(`/api/servicos/${id}`),
  deletarServico: (id: number) =>
    request<void>(`/api/servicos/${id}`, { method: 'DELETE', auth: true }),
  denunciarServico: (servicoId: number, payload: { motivo: string; detalhes?: string | null }) =>
    request<DenunciaServico>(`/api/servicos/${servicoId}/denuncias`, {
      method: 'POST',
      body: payload,
      auth: true
    }),
  listarDenunciasAdmin: (params: { status?: string; busca?: string } = {}) =>
    request<DenunciaServico[]>(`/api/admin/denuncias-servicos${buildQuery(params)}`, {
      auth: true
    }),
  atualizarStatusDenunciaAdmin: (id: number, status: string) =>
    request<DenunciaServico>(`/api/admin/denuncias-servicos/${id}/status`, {
      method: 'PATCH',
      body: { status },
      auth: true
    }),
  listarNotificacoes: () =>
    request<NotificacaoBackend[]>('/api/notificacoes', { auth: true }),
  marcarNotificacaoLida: (id: number) =>
    request<void>(`/api/notificacoes/${id}/lida`, { method: 'PATCH', auth: true }),
  marcarTodasNotificacoesLidas: () =>
    request<void>('/api/notificacoes/marcar-todas-lidas', { method: 'PATCH', auth: true }),
  limparNotificacoes: () =>
    request<void>('/api/notificacoes', { method: 'DELETE', auth: true }),
  enviarSuporte: (payload: SuportePayload) =>
    request<SuporteMensagem>('/api/suporte', { method: 'POST', body: payload, auth: true }),
  listarSuporteAdmin: (params: { status?: string; busca?: string } = {}) =>
    request<SuporteMensagem[]>(`/api/admin/suporte${buildQuery(params)}`, { auth: true }),
  atualizarStatusSuporteAdmin: (id: number, status: string) =>
    request<SuporteMensagem>(`/api/admin/suporte/${id}/status`, {
      method: 'PATCH',
      body: { status },
      auth: true
    }),
  listarResumosAvaliacoes: (tipo: TipoAvaliacao, ids?: number[]) => {
    const query = ids && ids.length > 0 ? `?tipo=${tipo}&ids=${ids.join(',')}` : `?tipo=${tipo}`;
    return request<Record<string, AvaliacaoResumo>>(`/api/avaliacoes/resumos${query}`);
  },
  listarAvaliacoes: (tipo: TipoAvaliacao, alvoId: number) =>
    request<AvaliacoesListaResponse>(`/api/avaliacoes/${tipo}/${alvoId}`, { auth: true }),
  enviarAvaliacao: (tipo: TipoAvaliacao, alvoId: number, payload: { nota: number; comentario: string }) =>
    request<AvaliacoesListaResponse>(`/api/avaliacoes/${tipo}/${alvoId}`, {
      method: 'POST',
      body: payload,
      auth: true
    }),
  excluirAvaliacao: (id: number) =>
    request<void>(`/api/avaliacoes/${id}`, { method: 'DELETE', auth: true }),
  solicitarExclusaoAvaliacao: (id: number, motivo: string) =>
    request<SolicitacaoExclusaoAvaliacao>(`/api/avaliacoes/${id}/solicitar-exclusao`, {
      method: 'POST',
      body: { motivo },
      auth: true
    }),
  listarExclusoesAvaliacoesAdmin: (params: { status?: string; busca?: string } = {}) =>
    request<SolicitacaoExclusaoAvaliacao[]>(
      `/api/admin/avaliacoes/exclusoes${buildQuery(params)}`,
      { auth: true }
    ),
  decidirExclusaoAvaliacaoAdmin: (
    id: number,
    payload: { status: 'APROVADA' | 'REJEITADA'; respostaAdmin?: string }
  ) =>
    request<SolicitacaoExclusaoAvaliacao>(`/api/admin/avaliacoes/exclusoes/${id}`, {
      method: 'PATCH',
      body: payload,
      auth: true
    }),
  criarCurso: (payload: CursoPayload) =>
    request<Curso>('/api/cursos', { method: 'POST', body: payload, auth: true }),
  atualizarCurso: (id: number, payload: CursoPayload) =>
    request<Curso>(`/api/cursos/${id}`, { method: 'PUT', body: payload, auth: true }),
  deletarCurso: (id: number) =>
    request<void>(`/api/cursos/${id}`, { method: 'DELETE', auth: true }),
  excluirUsuarioAdmin: (id: number) =>
    request<void>(`/api/admin/usuarios/${id}`, { method: 'DELETE', auth: true }),
  solicitarCriarCursoMaster: (payload: CursoPayload & { motivo?: string }) =>
    request<SolicitacaoMaster>('/api/admin/solicitacoes-master/cursos', {
      method: 'POST',
      body: payload,
      auth: true
    }),
  solicitarExcluirCursoMaster: (cursoId: number, motivo?: string) =>
    request<SolicitacaoMaster>(`/api/admin/solicitacoes-master/cursos/${cursoId}/exclusao`, {
      method: 'POST',
      body: { motivo: motivo || null },
      auth: true
    }),
  solicitarExcluirUsuarioMaster: (usuarioId: number, motivo?: string) =>
    request<SolicitacaoMaster>(`/api/admin/solicitacoes-master/usuarios/${usuarioId}/exclusao`, {
      method: 'POST',
      body: { motivo: motivo || null },
      auth: true
    }),
  solicitarExcluirEmpreendedorMaster: (empreendedorId: number, motivo?: string) =>
    request<SolicitacaoMaster>(`/api/admin/solicitacoes-master/empreendedores/${empreendedorId}/exclusao`, {
      method: 'POST',
      body: { motivo: motivo || null },
      auth: true
    }),
  solicitarExcluirServicoMaster: (servicoId: number, motivo?: string) =>
    request<SolicitacaoMaster>(`/api/admin/solicitacoes-master/servicos/${servicoId}/exclusao`, {
      method: 'POST',
      body: { motivo: motivo || null },
      auth: true
    }),
  listarSolicitacoesMaster: (params: { status?: string; tipoAcao?: string; busca?: string } = {}) =>
    request<SolicitacaoMaster[]>(
      `/api/admin/solicitacoes-master${buildQuery(params)}`,
      { auth: true }
    ),
  decidirSolicitacaoMaster: (
    id: number,
    payload: { status: 'APROVADA' | 'REJEITADA'; respostaMaster?: string }
  ) =>
    request<SolicitacaoMaster>(`/api/admin/solicitacoes-master/${id}`, {
      method: 'PATCH',
      body: payload,
      auth: true
    }),
  listarCursos: (params?: QueryParams) =>
    request<PaginaResponse<Curso>>(`/api/cursos${buildQuery(params)}`, { auth: true }),

  // Moderação (ROLE_ADMIN)
  listarFilaModeracao: (params?: QueryParams) =>
    request<PaginaResponse<Empreendedor>>(`/api/admin/empreendedores${buildQuery(params)}`, {
      auth: true
    }),
  moderarEmpreendedor: (
    id: number,
    payload: { status: StatusModeracao; motivoRejeicao?: string | null }
  ) =>
    request<Empreendedor>(`/api/admin/empreendedores/${id}/status`, {
      method: 'PATCH',
      body: payload,
      auth: true
    }),

  // Gestão de equipe/usuários (ROLE_ADMIN)
  listarUsuariosAdmin: (params?: QueryParams) =>
    request<PaginaResponse<UsuarioAdmin>>(`/api/admin/usuarios${buildQuery(params)}`, {
      auth: true
    }),
  alterarRoleUsuario: (id: number, role: Role) =>
    request<UsuarioAdmin>(`/api/admin/usuarios/${id}/role`, {
      method: 'PATCH',
      body: { role },
      auth: true
    })
};
