import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { api, getErrorMessage } from '../services/api';
import type {
  PaginaResponse,
  Role,
  SolicitacaoAlteracaoEmail,
  SolicitacaoMaster,
  UsuarioAdmin
} from '../types/api';
import { ConfirmModal } from './ConfirmModal';
import { Pagination } from './Pagination';

type RoleTabValue = Role | '' | 'ELEGIVEIS_ADMIN';

const ROLE_TABS: Array<{ value: RoleTabValue; label: string }> = [
  { value: '', label: 'Todos' },
  { value: 'ROLE_ADMIN', label: 'Administradores' },
  { value: 'ELEGIVEIS_ADMIN', label: 'Elegíveis p/ Admin' },
  { value: 'ROLE_USER', label: 'Usuários comuns' }
];

const STATUS_TABS: Array<{ value: string; label: string }> = [
  { value: 'PENDENTE', label: 'Pendentes' },
  { value: 'APROVADA', label: 'Aprovadas' },
  { value: 'REJEITADA', label: 'Rejeitadas' },
  { value: '', label: 'Todas' }
];

const DOMINIO_ADMIN = '@vizin.org';

function ehDominioAdmin(email?: string | null): boolean {
  return String(email || '').trim().toLowerCase().endsWith(DOMINIO_ADMIN);
}

function formatarDataHora(iso?: string | null): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

function statusBadgeClass(status: string): string {
  if (status === 'APROVADA') return 'badge badge-approved';
  if (status === 'REJEITADA') return 'badge badge-rejected';
  return 'badge badge-pending';
}

function formatTipoAcaoMaster(tipo: string): string {
  if (tipo === 'CRIAR_CURSO') return 'Novo Curso';
  if (tipo === 'EXCLUIR_CURSO') return 'Excluir Curso';
  if (tipo === 'EXCLUIR_USUARIO') return 'Excluir Usuário Comum';
  if (tipo === 'EXCLUIR_EMPREENDEDOR') return 'Excluir Empreendedor';
  if (tipo === 'EXCLUIR_SERVICO') return 'Excluir Serviço';
  return tipo;
}

export type UsuariosAdminSecao = 'usuarios' | 'emails' | 'aprovacoes_master';

interface PainelUsuariosAdminProps {
  secaoInicial?: UsuariosAdminSecao | null;
  onConsumeSecaoInicial?: () => void;
}

interface ConfirmacaoPendente {
  title: string;
  message: string;
  detail?: string;
  danger?: boolean;
  onConfirm: () => Promise<void>;
}

export function PainelUsuariosAdmin({
  secaoInicial,
  onConsumeSecaoInicial
}: PainelUsuariosAdminProps) {
  const { user, isAdminPrincipal } = useAuth();
  const toast = useToast();
  const [secao, setSecao] = useState<UsuariosAdminSecao>(() => secaoInicial || 'usuarios');

  // Aba Usuários
  const [roleFiltro, setRoleFiltro] = useState<RoleTabValue>('');
  const [busca, setBusca] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');
  const [page, setPage] = useState(0);
  const [dados, setDados] = useState<PaginaResponse<UsuarioAdmin>>({
    content: [],
    page: 0,
    totalPages: 0,
    totalElements: 0
  });
  const [loading, setLoading] = useState(true);
  const [solicitandoExclUserId, setSolicitandoExclUserId] = useState<number | null>(null);
  const [motivoExclUser, setMotivoExclUser] = useState('');

  // Aba Alterações de E-mail
  const [statusEmail, setStatusEmail] = useState<string>('PENDENTE');
  const [buscaEmail, setBuscaEmail] = useState('');
  const [buscaEmailAplicada, setBuscaEmailAplicada] = useState('');
  const [solicitacoesEmail, setSolicitacoesEmail] = useState<SolicitacaoAlteracaoEmail[]>([]);
  const [emailsPendentesCount, setEmailsPendentesCount] = useState(0);
  const [loadingEmails, setLoadingEmails] = useState(false);
  const [rejeitandoEmailId, setRejeitandoEmailId] = useState<number | null>(null);
  const [respostasEmail, setRespostasEmail] = useState<Record<number, string>>({});

  // Aba Aprovações do Master
  const [statusMaster, setStatusMaster] = useState<string>('PENDENTE');
  const [buscaMaster, setBuscaMaster] = useState('');
  const [buscaMasterAplicada, setBuscaMasterAplicada] = useState('');
  const [solicitacoesMaster, setSolicitacoesMaster] = useState<SolicitacaoMaster[]>([]);
  const [masterPendentesCount, setMasterPendentesCount] = useState(0);
  const [loadingMaster, setLoadingMaster] = useState(false);
  const [rejeitandoMasterId, setRejeitandoMasterId] = useState<number | null>(null);
  const [respostasMaster, setRespostasMaster] = useState<Record<number, string>>({});

  const [erro, setErro] = useState('');
  const [feedback, setFeedback] = useState('');
  const [processandoId, setProcessandoId] = useState<number | null>(null);
  const [confirmacao, setConfirmacao] = useState<ConfirmacaoPendente | null>(null);
  const [confirmando, setConfirmando] = useState(false);

  useEffect(() => {
    if (feedback) toast.success(feedback);
  }, [feedback, toast]);

  useEffect(() => {
    if (erro) toast.error(erro);
  }, [erro, toast]);

  const carregarUsuarios = useCallback(async () => {
    setLoading(true);
    setErro('');
    try {
      const filtrandoElegiveis = roleFiltro === 'ELEGIVEIS_ADMIN';
      const res = await api.listarUsuariosAdmin({
        role: filtrandoElegiveis ? 'ROLE_USER' : roleFiltro,
        busca: filtrandoElegiveis ? (buscaAplicada || DOMINIO_ADMIN) : buscaAplicada,
        page,
        size: filtrandoElegiveis ? 50 : 12
      });

      if (filtrandoElegiveis) {
        const somenteVizin = (res.content || []).filter((u) => ehDominioAdmin(u.email));
        setDados({
          ...res,
          content: somenteVizin,
          totalElements: somenteVizin.length,
          totalPages: somenteVizin.length > 0 ? 1 : 0
        });
      } else {
        setDados(res);
      }
    } catch (err) {
      setErro(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [roleFiltro, buscaAplicada, page]);

  const carregarEmails = useCallback(async () => {
    setLoadingEmails(true);
    setErro('');
    try {
      const lista = await api.listarAlteracoesEmailAdmin({
        status: statusEmail,
        busca: buscaEmailAplicada
      });
      const normalizada = Array.isArray(lista) ? lista : [];
      setSolicitacoesEmail(normalizada);
      if (statusEmail === 'PENDENTE' && !buscaEmailAplicada) {
        setEmailsPendentesCount(normalizada.length);
      }
    } catch (err) {
      setErro(getErrorMessage(err));
    } finally {
      setLoadingEmails(false);
    }
  }, [statusEmail, buscaEmailAplicada]);

  const carregarMaster = useCallback(async () => {
    setLoadingMaster(true);
    setErro('');
    try {
      const lista = await api.listarSolicitacoesMaster({
        status: statusMaster,
        busca: buscaMasterAplicada
      });
      const normalizada = Array.isArray(lista) ? lista : [];
      setSolicitacoesMaster(normalizada);
      if (statusMaster === 'PENDENTE' && !buscaMasterAplicada) {
        setMasterPendentesCount(normalizada.length);
      }
    } catch (err) {
      setErro(getErrorMessage(err));
    } finally {
      setLoadingMaster(false);
    }
  }, [statusMaster, buscaMasterAplicada]);

  const atualizarContadores = useCallback(async () => {
    try {
      const [pendentesEmail, pendentesMaster] = await Promise.all([
        api.listarAlteracoesEmailAdmin({ status: 'PENDENTE' }),
        api.listarSolicitacoesMaster({ status: 'PENDENTE' })
      ]);
      setEmailsPendentesCount(Array.isArray(pendentesEmail) ? pendentesEmail.length : 0);
      setMasterPendentesCount(Array.isArray(pendentesMaster) ? pendentesMaster.length : 0);
    } catch {
      // Silencioso
    }
  }, []);

  useEffect(() => { carregarUsuarios(); }, [carregarUsuarios]);
  useEffect(() => { carregarEmails(); }, [carregarEmails]);
  useEffect(() => { carregarMaster(); }, [carregarMaster]);
  useEffect(() => { atualizarContadores(); }, [atualizarContadores]);

  useEffect(() => {
    if (!secaoInicial) return;
    setSecao(secaoInicial);
    if (secaoInicial === 'emails') {
      setStatusEmail('PENDENTE');
      setBuscaEmail('');
      setBuscaEmailAplicada('');
    } else if (secaoInicial === 'aprovacoes_master') {
      setStatusMaster('PENDENTE');
      setBuscaMaster('');
      setBuscaMasterAplicada('');
    }
    onConsumeSecaoInicial?.();
  }, [secaoInicial, onConsumeSecaoInicial]);

  async function executarConfirmacao() {
    if (!confirmacao) return;
    setConfirmando(true);
    try {
      await confirmacao.onConfirm();
      setConfirmacao(null);
    } finally {
      setConfirmando(false);
    }
  }

  function solicitarAlterarRole(alvo: UsuarioAdmin) {
    const promover = alvo.role !== 'ROLE_ADMIN';
    if (promover && !ehDominioAdmin(alvo.email)) {
      setErro('Esta conta não está elegível para promoção a Administrador.');
      return;
    }

    const novaRole: Role = promover ? 'ROLE_ADMIN' : 'ROLE_USER';

    setConfirmacao({
      title: promover ? 'Confirmar promoção a Admin' : 'Confirmar rebaixamento de usuário',
      message: promover
        ? `Deseja promover "${alvo.nome}" (${alvo.email}) para Administrador?`
        : `Deseja remover os privilégios de Administrador de "${alvo.nome}" (${alvo.email})?`,
      detail: promover
        ? 'A pessoa terá acesso ao painel administrativo após fazer login novamente.'
        : 'A conta voltará a ter permissões de usuário comum.',
      danger: !promover,
      onConfirm: async () => {
        setProcessandoId(alvo.id);
        setErro('');
        setFeedback('');
        try {
          await api.alterarRoleUsuario(alvo.id, novaRole);
          setFeedback(
            promover
              ? `"${alvo.nome}" agora é Administrador.`
              : `"${alvo.nome}" voltou para Usuário comum.`
          );
          await carregarUsuarios();
        } catch (err) {
          setErro(getErrorMessage(err));
        } finally {
          setProcessandoId(null);
        }
      }
    });
  }

  function solicitarExclusaoUsuarioDireta(alvo: UsuarioAdmin) {
    setConfirmacao({
      title: 'Confirmar exclusão de usuário',
      message: `Excluir definitivamente a conta de "${alvo.nome}" (${alvo.email})?`,
      detail: 'Todos os negócios, serviços, avaliações e notificações vinculadas a este usuário serão removidos permanentemente.',
      danger: true,
      onConfirm: async () => {
        setProcessandoId(alvo.id);
        setErro('');
        setFeedback('');
        try {
          await api.excluirUsuarioAdmin(alvo.id);
          setFeedback(`Usuário "${alvo.nome}" excluído permanentemente.`);
          await carregarUsuarios();
        } catch (err) {
          setErro(getErrorMessage(err));
        } finally {
          setProcessandoId(null);
        }
      }
    });
  }

  function solicitarExclusaoUsuarioAoMaster(alvo: UsuarioAdmin) {
    const motivo = motivoExclUser.trim();
    setConfirmacao({
      title: 'Solicitar exclusão ao Admin Master',
      message: `Enviar pedido ao Admin Master para excluir o usuário comum "${alvo.nome}" (${alvo.email})?`,
      detail: motivo
        ? `Motivo informado: ${motivo}`
        : 'A exclusão só será executada após aprovação do Admin Master.',
      danger: true,
      onConfirm: async () => {
        setProcessandoId(alvo.id);
        setErro('');
        setFeedback('');
        try {
          await api.solicitarExcluirUsuarioMaster(alvo.id, motivo || undefined);
          setSolicitandoExclUserId(null);
          setMotivoExclUser('');
          setFeedback(`Pedido de exclusão de "${alvo.nome}" enviado para aprovação do Admin Master.`);
          await Promise.all([carregarMaster(), atualizarContadores()]);
        } catch (err) {
          setErro(getErrorMessage(err));
        } finally {
          setProcessandoId(null);
        }
      }
    });
  }

  function solicitarAprovarEmail(sol: SolicitacaoAlteracaoEmail) {
    setConfirmacao({
      title: 'Aprovar alteração de e-mail',
      message: `Confirmar a troca do e-mail de "${sol.usuarioNome}" para "${sol.novoEmail}"?`,
      detail: `E-mail atual: ${sol.emailAtual}.`,
      danger: false,
      onConfirm: async () => {
        setProcessandoId(sol.id);
        setErro('');
        setFeedback('');
        try {
          await api.decidirAlteracaoEmailAdmin(sol.id, { status: 'APROVADA' });
          setFeedback(`E-mail de "${sol.usuarioNome}" atualizado para ${sol.novoEmail}.`);
          await Promise.all([carregarEmails(), atualizarContadores(), carregarUsuarios()]);
        } catch (err) {
          setErro(getErrorMessage(err));
        } finally {
          setProcessandoId(null);
        }
      }
    });
  }

  function solicitarRejeitarEmail(sol: SolicitacaoAlteracaoEmail) {
    const justificativa = (respostasEmail[sol.id] || '').trim();
    setConfirmacao({
      title: 'Rejeitar alteração de e-mail',
      message: `Deseja rejeitar a solicitação de troca de e-mail de "${sol.usuarioNome}"?`,
      detail: justificativa ? `Motivo: ${justificativa}` : 'O e-mail atual será mantido.',
      danger: true,
      onConfirm: async () => {
        setProcessandoId(sol.id);
        setErro('');
        setFeedback('');
        try {
          await api.decidirAlteracaoEmailAdmin(sol.id, {
            status: 'REJEITADA',
            respostaAdmin: justificativa || undefined
          });
          setRejeitandoEmailId(null);
          setRespostasEmail((prev) => ({ ...prev, [sol.id]: '' }));
          setFeedback(`Solicitação #${sol.id} rejeitada.`);
          await Promise.all([carregarEmails(), atualizarContadores()]);
        } catch (err) {
          setErro(getErrorMessage(err));
        } finally {
          setProcessandoId(null);
        }
      }
    });
  }

  function solicitarAprovarMaster(sol: SolicitacaoMaster) {
    setConfirmacao({
      title: `Aprovar: ${formatTipoAcaoMaster(sol.tipoAcao)}`,
      message: `Confirmar e executar a solicitação #${sol.id} (${sol.alvoResumo})?`,
      detail: `Solicitado por ${sol.solicitanteNome}. A ação será executada imediatamente.`,
      danger: sol.tipoAcao !== 'CRIAR_CURSO',
      onConfirm: async () => {
        setProcessandoId(sol.id);
        setErro('');
        setFeedback('');
        try {
          await api.decidirSolicitacaoMaster(sol.id, { status: 'APROVADA' });
          setFeedback(`Solicitação #${sol.id} aprovada e executada com sucesso.`);
          await Promise.all([carregarMaster(), atualizarContadores(), carregarUsuarios()]);
        } catch (err) {
          setErro(getErrorMessage(err));
        } finally {
          setProcessandoId(null);
        }
      }
    });
  }

  function solicitarRejeitarMaster(sol: SolicitacaoMaster) {
    const justificativa = (respostasMaster[sol.id] || '').trim();
    setConfirmacao({
      title: 'Rejeitar solicitação',
      message: `Rejeitar o pedido #${sol.id} (${sol.alvoResumo})?`,
      detail: justificativa ? `Motivo: ${justificativa}` : 'Nenhuma alteração será aplicada.',
      danger: true,
      onConfirm: async () => {
        setProcessandoId(sol.id);
        setErro('');
        setFeedback('');
        try {
          await api.decidirSolicitacaoMaster(sol.id, {
            status: 'REJEITADA',
            respostaMaster: justificativa || undefined
          });
          setRejeitandoMasterId(null);
          setRespostasMaster((prev) => ({ ...prev, [sol.id]: '' }));
          setFeedback(`Solicitação #${sol.id} rejeitada.`);
          await Promise.all([carregarMaster(), atualizarContadores()]);
        } catch (err) {
          setErro(getErrorMessage(err));
        } finally {
          setProcessandoId(null);
        }
      }
    });
  }

  return (
    <section className="section">
      <div className="section-header">
        <div>
          <h1>Equipe e Usuários</h1>
          <p>
            Gerencie permissões da equipe administrativa, solicitações de aprovação do Master e
            pedidos de alteração de e-mail dos usuários.
          </p>
        </div>
      </div>

      <div className="chip-row" style={{ marginBottom: '1rem' }}>
        <button
          type="button"
          className={secao === 'usuarios' ? 'chip active' : 'chip'}
          onClick={() => setSecao('usuarios')}
        >
          Usuários e Equipe
        </button>
        <button
          type="button"
          className={secao === 'aprovacoes_master' ? 'chip active' : 'chip'}
          onClick={() => setSecao('aprovacoes_master')}
        >
          {isAdminPrincipal ? 'Aprovações do Master' : 'Pedidos ao Master'}
          {masterPendentesCount > 0 && (
            <span className="notif-badge">{masterPendentesCount}</span>
          )}
        </button>
        <button
          type="button"
          className={secao === 'emails' ? 'chip active' : 'chip'}
          onClick={() => setSecao('emails')}
        >
          Alterações de E-mail
          {emailsPendentesCount > 0 && (
            <span className="notif-badge">{emailsPendentesCount}</span>
          )}
        </button>
      </div>

      {feedback && <div className="alert alert-success">{feedback}</div>}
      {erro && <div className="alert alert-error">{erro}</div>}

      {secao === 'aprovacoes_master' ? (
        <>
          <div className="moderation-toolbar">
            <div className="chip-row">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  className={statusMaster === tab.value ? 'chip active' : 'chip'}
                  onClick={() => setStatusMaster(tab.value)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form
              className="inline-search"
              onSubmit={(e) => {
                e.preventDefault();
                setBuscaMasterAplicada(buscaMaster);
              }}
            >
              <input
                type="search"
                placeholder="Buscar por curso, usuário, solicitante ou motivo..."
                value={buscaMaster}
                onChange={(e) => setBuscaMaster(e.target.value)}
              />
              {buscaMasterAplicada && (
                <button
                  type="button"
                  className="btn btn-clear-active"
                  onClick={() => {
                    setBuscaMaster('');
                    setBuscaMasterAplicada('');
                  }}
                >
                  ✕ Limpar
                </button>
              )}
              <button type="submit" className="btn btn-primary">
                Buscar
              </button>
            </form>
          </div>

          {loadingMaster ? (
            <div className="state-box">Carregando solicitações...</div>
          ) : solicitacoesMaster.length === 0 ? (
            <div className="state-box">
              Nenhuma solicitação encontrada para este filtro.
            </div>
          ) : (
            <div className="stack-list">
              {solicitacoesMaster.map((sol) => (
                <article key={sol.id} className="moderation-card">
                  <div className="moderation-info">
                    <div className="card-top">
                      <h3>
                        Pedido #{sol.id} — {formatTipoAcaoMaster(sol.tipoAcao)}
                      </h3>
                      <span className={statusBadgeClass(sol.status)}>{sol.status}</span>
                    </div>
                    <p className="card-subtitle">
                      <strong>Alvo:</strong> {sol.alvoResumo}
                    </p>
                    <p className="small-meta">
                      Solicitado por <strong>{sol.solicitanteNome}</strong> •{' '}
                      {formatarDataHora(sol.criadoEm)}
                    </p>
                    {sol.motivo && (
                      <div className="rejection-box">
                        <strong>Motivo / Observação:</strong> {sol.motivo}
                      </div>
                    )}
                    {sol.respostaMaster && (
                      <p className="small-meta" style={{ marginTop: '0.4rem' }}>
                        <strong>Resposta do Master:</strong> {sol.respostaMaster}
                      </p>
                    )}
                  </div>

                  {isAdminPrincipal && sol.status === 'PENDENTE' && (
                    <div className="moderation-actions">
                      <button
                        type="button"
                        className="btn btn-approve"
                        disabled={processandoId === sol.id}
                        onClick={() => solicitarAprovarMaster(sol)}
                      >
                        Aprovar e executar
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        disabled={processandoId === sol.id}
                        onClick={() =>
                          setRejeitandoMasterId(rejeitandoMasterId === sol.id ? null : sol.id)
                        }
                      >
                        Rejeitar
                      </button>
                    </div>
                  )}

                  {isAdminPrincipal && rejeitandoMasterId === sol.id && (
                    <div className="reject-form">
                      <input
                        type="text"
                        maxLength={300}
                        placeholder="Justificativa para rejeitar (opcional)"
                        value={respostasMaster[sol.id] || ''}
                        onChange={(e) =>
                          setRespostasMaster((prev) => ({ ...prev, [sol.id]: e.target.value }))
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-danger"
                        disabled={processandoId === sol.id}
                        onClick={() => solicitarRejeitarMaster(sol)}
                      >
                        Confirmar rejeição
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      ) : secao === 'emails' ? (
        <>
          <div className="moderation-toolbar">
            <div className="chip-row">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  className={statusEmail === tab.value ? 'chip active' : 'chip'}
                  onClick={() => setStatusEmail(tab.value)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form
              className="inline-search"
              onSubmit={(e) => {
                e.preventDefault();
                setBuscaEmailAplicada(buscaEmail);
              }}
            >
              <input
                type="search"
                placeholder="Buscar por nome, e-mail atual ou novo..."
                value={buscaEmail}
                onChange={(e) => setBuscaEmail(e.target.value)}
              />
              {buscaEmailAplicada && (
                <button
                  type="button"
                  className="btn btn-clear-active"
                  onClick={() => {
                    setBuscaEmail('');
                    setBuscaEmailAplicada('');
                  }}
                >
                  ✕ Limpar
                </button>
              )}
              <button type="submit" className="btn btn-primary">
                Buscar
              </button>
            </form>
          </div>

          {loadingEmails ? (
            <div className="state-box">Carregando solicitações de e-mail...</div>
          ) : solicitacoesEmail.length === 0 ? (
            <div className="state-box">
              Nenhuma solicitação de alteração de e-mail encontrada para este filtro.
            </div>
          ) : (
            <div className="stack-list">
              {solicitacoesEmail.map((sol) => (
                <article key={sol.id} className="moderation-card">
                  <div className="moderation-info">
                    <div className="card-top">
                      <h3>
                        Pedido #{sol.id} — {sol.usuarioNome}
                      </h3>
                      <span className={statusBadgeClass(sol.status)}>{sol.status}</span>
                    </div>
                    <p className="card-subtitle">
                      {sol.emailAtual} → <strong>{sol.novoEmail}</strong>
                    </p>
                    <p className="small-meta">Solicitado em {formatarDataHora(sol.criadoEm)}</p>
                    {sol.motivo && (
                      <div className="rejection-box">
                        <strong>Motivo:</strong> {sol.motivo}
                      </div>
                    )}
                    {sol.respostaAdmin && (
                      <p className="small-meta" style={{ marginTop: '0.4rem' }}>
                        <strong>Resposta da administração:</strong> {sol.respostaAdmin}
                      </p>
                    )}
                  </div>

                  {sol.status === 'PENDENTE' && (
                    <div className="moderation-actions">
                      <button
                        type="button"
                        className="btn btn-approve"
                        disabled={processandoId === sol.id}
                        onClick={() => solicitarAprovarEmail(sol)}
                      >
                        Aprovar alteração
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        disabled={processandoId === sol.id}
                        onClick={() =>
                          setRejeitandoEmailId(rejeitandoEmailId === sol.id ? null : sol.id)
                        }
                      >
                        Rejeitar
                      </button>
                    </div>
                  )}

                  {rejeitandoEmailId === sol.id && (
                    <div className="reject-form">
                      <input
                        type="text"
                        maxLength={300}
                        placeholder="Justificativa para rejeitar a troca (opcional)"
                        value={respostasEmail[sol.id] || ''}
                        onChange={(e) =>
                          setRespostasEmail((prev) => ({ ...prev, [sol.id]: e.target.value }))
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-danger"
                        disabled={processandoId === sol.id}
                        onClick={() => solicitarRejeitarEmail(sol)}
                      >
                        Confirmar rejeição
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="moderation-toolbar">
            <div className="chip-row">
              {ROLE_TABS.map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  className={roleFiltro === tab.value ? 'chip active' : 'chip'}
                  onClick={() => {
                    setRoleFiltro(tab.value);
                    setPage(0);
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form
              className="inline-search"
              onSubmit={(e) => {
                e.preventDefault();
                setPage(0);
                setBuscaAplicada(busca);
              }}
            >
              <input
                type="search"
                placeholder="Buscar por nome ou e-mail..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
              {buscaAplicada && (
                <button
                  type="button"
                  className="btn btn-clear-active"
                  onClick={() => {
                    setBusca('');
                    setBuscaAplicada('');
                    setPage(0);
                  }}
                >
                  ✕ Limpar
                </button>
              )}
              <button type="submit" className="btn btn-primary">
                Buscar
              </button>
            </form>
          </div>

          {loading ? (
            <div className="state-box">Carregando usuários...</div>
          ) : dados.content.length === 0 ? (
            <div className="state-box">Nenhum usuário encontrado para este filtro.</div>
          ) : (
            <>
              <div className="stack-list">
                {dados.content.map((u) => {
                  const ehAdmin = u.role === 'ROLE_ADMIN';
                  const podePromover = !ehAdmin && ehDominioAdmin(u.email);
                  const ehProprioUsuario =
                    u.id === user?.id ||
                    (Boolean(user?.email) && u.email.toLowerCase() === user?.email.toLowerCase());

                  return (
                    <article key={u.id} className="moderation-card">
                      <div className="moderation-info">
                        <div className="card-top">
                          <h3>
                            #{u.id} — {u.nome}
                          </h3>
                          <div className="badge-group">
                            <span className={ehAdmin ? 'badge badge-admin' : 'badge badge-neutral'}>
                              {ehAdmin ? 'ADMIN' : 'USER'}
                            </span>
                            {!u.ativo && <span className="badge badge-rejected">INATIVO</span>}
                          </div>
                        </div>
                        <p className="small-meta">{u.email}</p>
                      </div>

                      <div className="moderation-actions">
                        {ehProprioUsuario ? (
                          <span className="self-tag">Sua conta atual</span>
                        ) : u.adminPrincipal ? (
                          <span className="self-tag">Admin principal</span>
                        ) : (
                          <>
                            {isAdminPrincipal &&
                              (ehAdmin ? (
                                <button
                                  type="button"
                                  className="btn btn-ghost"
                                  disabled={processandoId === u.id}
                                  onClick={() => solicitarAlterarRole(u)}
                                >
                                  Rebaixar para Usuário
                                </button>
                              ) : podePromover ? (
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  disabled={processandoId === u.id}
                                  onClick={() => solicitarAlterarRole(u)}
                                >
                                  Promover a Admin
                                </button>
                              ) : null)}

                            {isAdminPrincipal ? (
                              <button
                                type="button"
                                className="btn btn-danger"
                                disabled={processandoId === u.id}
                                onClick={() => solicitarExclusaoUsuarioDireta(u)}
                              >
                                Excluir usuário
                              </button>
                            ) : !ehAdmin ? (
                              <button
                                type="button"
                                className="btn btn-danger"
                                disabled={processandoId === u.id}
                                onClick={() => {
                                  setSolicitandoExclUserId(
                                    solicitandoExclUserId === u.id ? null : u.id
                                  );
                                  setMotivoExclUser('');
                                }}
                              >
                                {solicitandoExclUserId === u.id ? 'Cancelar' : 'Solicitar exclusão'}
                              </button>
                            ) : null}
                          </>
                        )}
                      </div>

                      {!isAdminPrincipal && solicitandoExclUserId === u.id && (
                        <div className="reject-form">
                          <input
                            type="text"
                            maxLength={400}
                            placeholder="Motivo da exclusão para o Admin Master (opcional)"
                            value={motivoExclUser}
                            onChange={(e) => setMotivoExclUser(e.target.value)}
                          />
                          <button
                            type="button"
                            className="btn btn-danger"
                            disabled={processandoId === u.id}
                            onClick={() => solicitarExclusaoUsuarioAoMaster(u)}
                          >
                            Enviar ao Master
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              <Pagination
                page={dados.page}
                totalPages={dados.totalPages}
                totalElements={dados.totalElements}
                onPageChange={setPage}
              />
            </>
          )}
        </>
      )}

      <ConfirmModal
        open={Boolean(confirmacao)}
        title={confirmacao?.title || ''}
        message={confirmacao?.message || ''}
        detail={confirmacao?.detail}
        danger={confirmacao?.danger}
        loading={confirmando}
        confirmLabel="Sim"
        cancelLabel="Não"
        onConfirm={executarConfirmacao}
        onCancel={() => setConfirmacao(null)}
      />
    </section>
  );
}
