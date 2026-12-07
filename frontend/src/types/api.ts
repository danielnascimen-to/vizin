export type Role = 'ROLE_USER' | 'ROLE_ADMIN';

export type StatusModeracao = 'PENDENTE' | 'APROVADO' | 'REJEITADO';

export type TipoAtendimento = 'PRESENCIAL' | 'DOMICILIO' | 'ONLINE' | 'HIBRIDO';

export interface PaginaResponse<T> {
  content: T[];
  page: number;
  size?: number;
  totalPages: number;
  totalElements: number;
}

export interface UsuarioMe {
  adminPrincipal?: boolean;
  id?: number;
  nome: string;
  email: string;
  role: Role | 'USER' | 'ADMIN';
}

export interface UsuarioAdmin {
  id: number;
  nome: string;
  email: string;
  role: Role;
  ativo: boolean;
  adminPrincipal?: boolean;
}

export interface Empreendedor {
  id: number;
  nome: string;
  nomeNegocio: string;
  ramoAtuacao: string;
  telefone: string;
  email: string;
  localizacao: string;
  tipoAtendimento: TipoAtendimento;
  instagram: string | null;
  sitePortfolio: string | null;
  imagemUrl: string | null;
  status: StatusModeracao;
  motivoRejeicao: string | null;
  usuarioId: number | null;
  criadoEm: string;
  enderecoCompleto?: string | null;
  exibirEnderecoCompleto?: boolean;
  latitude?: number | null;
  longitude?: number | null;
}

export interface EmpreendedorPayload {
  nome: string;
  nomeNegocio: string;
  ramoAtuacao: string;
  telefone: string;
  email: string;
  localizacao: string;
  tipoAtendimento: TipoAtendimento;
  instagram: string | null;
  sitePortfolio: string | null;
  imagemUrl: string | null;
  enderecoCompleto?: string | null;
  exibirEnderecoCompleto?: boolean;
  latitude?: number | null;
  longitude?: number | null;
}

export interface Servico {
  id: number;
  titulo: string;
  descricao: string;
  categoria: string;
  preco: number;
  imagemUrl?: string | null;
  empreendedorId: number;
  nomeNegocio: string;
  nomeEmpreendedor?: string;
  ramoAtuacao?: string;
  telefone?: string;
  email?: string;
  localizacao: string;
  tipoAtendimento?: TipoAtendimento;
  instagram?: string | null;
  sitePortfolio?: string | null;
  imagemEmpreendedor?: string | null;
}

export interface ServicoPayload {
  titulo: string;
  descricao: string;
  preco: number;
  categoria: string;
  empreendedorId: number;
  imagemUrl: string | null;
}

export interface Curso {
  id: number;
  titulo: string;
  descricao: string;
  categoria: string;
  instrutor: string;
  cargaHoraria: number;
  linkAcesso: string;
}

export interface MensagemModeracao {
  id: number;
  empreendedorId: number;
  autorNome: string;
  autorAdmin: boolean;
  conteudo: string;
  criadoEm: string;
}

export interface MensagemResumo {
  empreendedorId: number;
  nomeNegocio: string;
  ultimaMensagemId: number;
  ultimoAutorNome: string;
  ultimoAutorAdmin: boolean;
  previaConteudo: string;
  criadoEm: string;
}

export interface NotificacaoAcao {
  tab?: string;
  empreendedorId?: number;
  secao?: 'empreendedores' | 'denuncias' | 'suporte' | 'avaliacoes' | 'emails' | 'exclusoes_negocio' | 'aprovacoes_master';
  alvoId?: number;
  abrirAvaliacoes?: boolean;
  tipoAvaliacao?: TipoAvaliacao;
  abrirChat?: boolean;
  statusFiltro?: StatusModeracao | '';
}

export interface NotificacaoItem {
  id: string;
  backendId?: number;
  tipo: 'MENSAGEM' | 'ALERTA' | 'STATUS' | 'SISTEMA';
  titulo: string;
  autor?: string;
  descricao: string;
  criadoEm?: string;
  lida: boolean;
  empreendedorId?: number;
  ultimaMensagemId?: number;
  acao?: NotificacaoAcao | null;
}

export interface NotificacaoBackend {
  id: number;
  tipo: 'MENSAGEM' | 'ALERTA' | 'STATUS' | 'SISTEMA';
  titulo: string;
  descricao: string;
  targetTab: string | null;
  targetSecao: 'empreendedores' | 'denuncias' | 'suporte' | 'avaliacoes' | 'emails' | 'exclusoes_negocio' | 'aprovacoes_master' | null;
  referenciaId: number | null;
  lida: boolean;
  criadoEm: string;
}

export interface SuportePayload {
  nome: string;
  email: string;
  assunto: string;
  mensagem: string;
}

export interface SuporteMensagem {
  id: number;
  usuarioId: number | null;
  nome: string;
  email: string;
  assunto: string;
  mensagem: string;
  status: string;
  criadoEm: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken?: string | null;
  refreshExpiresInSeconds?: number;
}

export interface MuralState {
  busca: string;
  ramo: string;
  localizacao: string;
  tipoAtendimento: TipoAtendimento | '';
  page: number;
}

export interface EmpreendedorFiltro {
  id: number;
  nomeNegocio: string;
}

export interface DenunciaServico {
  id: number;
  servicoId: number | null;
  servicoTitulo: string;
  servicoCategoria: string;
  empreendedorId: number | null;
  nomeNegocio: string;
  denuncianteNome: string;
  motivo: string;
  detalhes: string | null;
  status: string;
  criadoEm: string;
}

export type TipoAvaliacao = 'EMPREENDEDOR' | 'SERVICO';

export interface AvaliacaoResumo {
  alvoId: number;
  media: number;
  total: number;
}

export interface AvaliacaoItem {
  id: number;
  usuarioId: number | null;
  autorNome: string;
  nota: number;
  comentario: string;
  podeExcluir: boolean;
  podeSolicitarExclusao: boolean;
  exclusaoSolicitada: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface AvaliacoesListaResponse {
  tipoAlvo: TipoAvaliacao;
  alvoId: number;
  media: number;
  total: number;
  ehDonoAlvo: boolean;
  minhaAvaliacao: AvaliacaoItem | null;
  avaliacoes: AvaliacaoItem[];
}

export interface SolicitacaoExclusaoAvaliacao {
  id: number;
  avaliacaoId: number | null;
  tipoAlvo: TipoAvaliacao;
  alvoId: number;
  alvoTitulo: string;
  avaliacaoAutor: string;
  avaliacaoNota: number;
  avaliacaoComentario: string;
  solicitanteNome: string;
  motivo: string;
  status: 'PENDENTE' | 'APROVADA' | 'REJEITADA' | string;
  respostaAdmin: string | null;
  criadoEm: string;
  resolvidoEm: string | null;
}

export interface SolicitacaoAlteracaoEmail {
  id: number;
  usuarioId: number;
  usuarioNome: string;
  emailAtual: string;
  novoEmail: string;
  motivo: string | null;
  status: 'PENDENTE' | 'APROVADA' | 'REJEITADA' | string;
  respostaAdmin: string | null;
  criadoEm: string;
  resolvidoEm: string | null;
}

export interface PerfilUsuario {
  id: number;
  nome: string;
  email: string;
  dataNascimento: string;
  role: Role;
  criadoEm: string;
  solicitacaoEmailPendente: SolicitacaoAlteracaoEmail | null;
}

export interface AtualizarPerfilPayload {
  nome: string;
  dataNascimento: string;
  senhaAtual?: string;
  novaSenha?: string;
}

export interface SolicitacaoExclusaoNegocio {
  id: number;
  empreendedorId: number | null;
  nomeNegocio: string;
  ramoAtuacao: string;
  solicitanteNome: string;
  motivo: string;
  status: 'PENDENTE' | 'APROVADA' | 'REJEITADA' | string;
  respostaAdmin: string | null;
  criadoEm: string;
  resolvidoEm: string | null;
}

export interface CursoPayload {
  titulo: string;
  descricao: string;
  instrutor: string;
  cargaHoraria: number;
  categoria: string;
  linkAcesso: string;
}

export interface SolicitacaoMaster {
  id: number;
  tipoAcao: 'CRIAR_CURSO' | 'EXCLUIR_CURSO' | 'EXCLUIR_USUARIO' | 'EXCLUIR_EMPREENDEDOR' | 'EXCLUIR_SERVICO' | string;
  alvoId: number | null;
  alvoResumo: string;
  dadosJson: string | null;
  motivo: string | null;
  solicitanteUsuarioId: number | null;
  solicitanteNome: string;
  status: 'PENDENTE' | 'APROVADA' | 'REJEITADA' | string;
  respostaMaster: string | null;
  criadoEm: string;
  resolvidoEm: string | null;
}
