import { useToast } from '../context/useToast';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/useAuth';
import { api, getErrorMessage } from '../services/api';
import type {
  DenunciaServico,
  Empreendedor,
  NotificacaoItem,
  PaginaResponse,
  Servico,
  SolicitacaoExclusaoAvaliacao,
  SolicitacaoExclusaoNegocio,
  StatusModeracao,
  SuporteMensagem
} from '../types/api';
import {
  buildInstagramLink,
  formatTipoAtendimento,
  sanitizeExternalUrl
} from '../utils/contactHelpers';
import { sanitizeImageUrl } from '../utils/imageHelpers';
import { ChatModeracao } from './ChatModeracao';
import { ConfirmModal } from './ConfirmModal';
import { Pagination } from './Pagination';

const STATUS_TABS: Array<{ value: StatusModeracao | ''; label: string }> = [
  { value: 'PENDENTE', label: 'Pendentes' },
  { value: 'APROVADO', label: 'Aprovados' },
  { value: 'REJEITADO', label: 'Rejeitados' },
  { value: '', label: 'Todos' }
];

const DENUNCIA_STATUS_TABS: Array<{ value: string; label: string }> = [
  { value: 'ABERTA', label: 'Abertas' },
  { value: 'RESOLVIDA', label: 'Resolvidas' },
  { value: 'DESCARTADA', label: 'Descartadas' },
  { value: '', label: 'Todas' }
];

const SUPORTE_STATUS_TABS: Array<{ value: string; label: string }> = [
  { value: 'ABERTA', label: 'Abertas' },
  { value: 'RESPONDIDA', label: 'Respondidas' },
  { value: 'ARQUIVADA', label: 'Arquivadas' },
  { value: '', label: 'Todas' }
];

const EXCLUSAO_STATUS_TABS: Array<{ value: string; label: string }> = [
  { value: 'PENDENTE', label: 'Pendentes' },
  { value: 'APROVADA', label: 'Aprovadas' },
  { value: 'REJEITADA', label: 'Rejeitadas' },
  { value: '', label: 'Todas' }
];

export type ModeracaoSecao = 'empreendedores' | 'denuncias' | 'avaliacoes' | 'exclusoes_negocio' | 'suporte';

export interface ModeracaoNavInicial {
  secao?: ModeracaoSecao;
  statusFiltro?: StatusModeracao | '';
  chatEmpreendedorId?: number | null;
}

interface PainelModeracaoProps {
  unreadMap?: Record<number, NotificacaoItem>;
  onMarcarLida?: (empreendedorId: number, ultimaMensagemId: number) => void;
  navInicial?: ModeracaoNavInicial | null;
  onConsumeNavInicial?: () => void;
}

function formatarPreco(valor?: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(Number(valor || 0));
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

function denunciaBadgeClass(status: string): string {
  if (status === 'RESOLVIDA') return 'badge badge-approved';
  if (status === 'DESCARTADA') return 'badge badge-ramo';
  return 'badge badge-rejected';
}

function suporteBadgeClass(status: string): string {
  if (status === 'RESPONDIDA') return 'badge badge-approved';
  if (status === 'ARQUIVADA') return 'badge badge-ramo';
  return 'badge badge-pending';
}

function exclusaoBadgeClass(status: string): string {
  if (status === 'APROVADA') return 'badge badge-approved';
  if (status === 'REJEITADA') return 'badge badge-rejected';
  return 'badge badge-pending';
}

export function PainelModeracao({
  unreadMap = {},
  onMarcarLida,
  navInicial,
  onConsumeNavInicial
}: PainelModeracaoProps) {
  const { isAdminPrincipal } = useAuth();
  const [secao, setSecao] = useState<ModeracaoSecao>(
    () => navInicial?.secao || 'empreendedores'
  );
  const [statusFiltro, setStatusFiltro] = useState<StatusModeracao | ''>(() => {
    if (navInicial?.chatEmpreendedorId) return '';
    if (navInicial?.statusFiltro !== undefined) return navInicial.statusFiltro;
    return 'PENDENTE';
  });
  const [busca, setBusca] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');
  const [page, setPage] = useState(0);
  const [dados, setDados] = useState<PaginaResponse<Empreendedor>>({
    content: [],
    page: 0,
    totalPages: 0,
    totalElements: 0
  });
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [feedback, setFeedback] = useState('');
  const toast = useToast();
  useEffect(() => {
    if (feedback) toast.success(feedback);
  }, [feedback, toast]);
  useEffect(() => {
    if (erro) toast.error(erro);
  }, [erro, toast]);
  const [motivos, setMotivos] = useState<Record<number, string>>({});
  const [rejeitandoId, setRejeitandoId] = useState<number | null>(null);
  const [chatAbertoId, setChatAbertoId] = useState<number | null>(
    () => navInicial?.chatEmpreendedorId ?? null
  );
  const [servicosAbertoId, setServicosAbertoId] = useState<number | null>(null);
  const [servicosPorEmp, setServicosPorEmp] = useState<Record<number, Servico[]>>({});
  const [carregandoServicosId, setCarregandoServicosId] = useState<number | null>(null);
  const [processandoId, setProcessandoId] = useState<number | null>(null);
  const [confirmAcao, setConfirmAcao] = useState<{ title: string; message: string; detail?: string; danger?: boolean; withMotivo?: boolean; motivoPlaceholder?: string; run: (motivo: string) => Promise<void> } | null>(null);
  const [confirmMotivo, setConfirmMotivo] = useState('');
  const [confirmando, setConfirmando] = useState(false);

  // Denúncias
  const [statusDenuncia, setStatusDenuncia] = useState<string>('ABERTA');
  const [buscaDenuncia, setBuscaDenuncia] = useState('');
  const [buscaDenunciaAplicada, setBuscaDenunciaAplicada] = useState('');
  const [denuncias, setDenuncias] = useState<DenunciaServico[]>([]);
  const [denunciasAbertasCount, setDenunciasAbertasCount] = useState(0);
  const [loadingDenuncias, setLoadingDenuncias] = useState(false);

  // Exclusões de Avaliações
  const [statusExclusao, setStatusExclusao] = useState<string>('PENDENTE');
  const [buscaExclusao, setBuscaExclusao] = useState('');
  const [buscaExclusaoAplicada, setBuscaExclusaoAplicada] = useState('');
  const [exclusoes, setExclusoes] = useState<SolicitacaoExclusaoAvaliacao[]>([]);
  const [exclusoesPendentesCount, setExclusoesPendentesCount] = useState(0);
  const [loadingExclusoes, setLoadingExclusoes] = useState(false);
  const [rejeitandoExclusaoId, setRejeitandoExclusaoId] = useState<number | null>(null);
  const [respostasExclusao, setRespostasExclusao] = useState<Record<number, string>>({});

  // Exclusões de Negócios
  const [statusExclNeg, setStatusExclNeg] = useState<string>('PENDENTE');
  const [buscaExclNeg, setBuscaExclNeg] = useState('');
  const [buscaExclNegAplicada, setBuscaExclNegAplicada] = useState('');
  const [exclusoesNeg, setExclusoesNeg] = useState<SolicitacaoExclusaoNegocio[]>([]);
  const [exclusoesNegPendentesCount, setExclusoesNegPendentesCount] = useState(0);
  const [loadingExclNeg, setLoadingExclNeg] = useState(false);
  const [rejeitandoExclNegId, setRejeitandoExclNegId] = useState<number | null>(null);
  const [respostasExclNeg, setRespostasExclNeg] = useState<Record<number, string>>({});

  // Suporte
  const [statusSuporte, setStatusSuporte] = useState<string>('ABERTA');
  const [buscaSuporte, setBuscaSuporte] = useState('');
  const [buscaSuporteAplicada, setBuscaSuporteAplicada] = useState('');
  const [suporteLista, setSuporteLista] = useState<SuporteMensagem[]>([]);
  const [suporteAbertasCount, setSuporteAbertasCount] = useState(0);
  const [loadingSuporte, setLoadingSuporte] = useState(false);

  const carregarReqIdRef = useRef(0);
  const denunciasReqIdRef = useRef(0);
  const exclusoesReqIdRef = useRef(0);
  const exclNegReqIdRef = useRef(0);
  const suporteReqIdRef = useRef(0);

  const carregar = useCallback(async () => {
    const reqId = ++carregarReqIdRef.current;
    setLoading(true);
    setErro('');
    try {
      const res = await api.listarFilaModeracao({
        status: statusFiltro,
        busca: buscaAplicada,
        page,
        size: 24
      });
      if (reqId !== carregarReqIdRef.current) return;
      setDados(res);
    } catch (err) {
      if (reqId !== carregarReqIdRef.current) return;
      setErro(getErrorMessage(err));
    } finally {
      if (reqId === carregarReqIdRef.current) {
        setLoading(false);
      }
    }
  }, [statusFiltro, buscaAplicada, page]);

  const atualizarContadoresAbertos = useCallback(async () => {
    try {
      const [abertasDen, pendentesExcl, pendentesExclNeg, abertasSup] = await Promise.all([
        api.listarDenunciasAdmin({ status: 'ABERTA' }),
        api.listarExclusoesAvaliacoesAdmin({ status: 'PENDENTE' }),
        api.listarExclusoesNegocioAdmin({ status: 'PENDENTE' }),
        api.listarSuporteAdmin({ status: 'ABERTA' })
      ]);
      setDenunciasAbertasCount(Array.isArray(abertasDen) ? abertasDen.length : 0);
      setExclusoesPendentesCount(Array.isArray(pendentesExcl) ? pendentesExcl.length : 0);
      setExclusoesNegPendentesCount(Array.isArray(pendentesExclNeg) ? pendentesExclNeg.length : 0);
      setSuporteAbertasCount(Array.isArray(abertasSup) ? abertasSup.length : 0);
    } catch {
      // Silencioso para não sobrescrever erros principais
    }
  }, []);

  const carregarDenuncias = useCallback(async () => {
    const reqId = ++denunciasReqIdRef.current;
    setLoadingDenuncias(true);
    setErro('');
    try {
      const lista = await api.listarDenunciasAdmin({
        status: statusDenuncia,
        busca: buscaDenunciaAplicada
      });
      if (reqId !== denunciasReqIdRef.current) return;
      const normalizada = Array.isArray(lista) ? lista : [];
      setDenuncias(normalizada);
      if (statusDenuncia === 'ABERTA' && !buscaDenunciaAplicada) {
        setDenunciasAbertasCount(normalizada.length);
      }
    } catch (err) {
      if (reqId !== denunciasReqIdRef.current) return;
      setErro(getErrorMessage(err));
    } finally {
      if (reqId === denunciasReqIdRef.current) {
        setLoadingDenuncias(false);
      }
    }
  }, [statusDenuncia, buscaDenunciaAplicada]);

  const carregarExclusoes = useCallback(async () => {
    const reqId = ++exclusoesReqIdRef.current;
    setLoadingExclusoes(true);
    setErro('');
    try {
      const lista = await api.listarExclusoesAvaliacoesAdmin({
        status: statusExclusao,
        busca: buscaExclusaoAplicada
      });
      if (reqId !== exclusoesReqIdRef.current) return;
      const normalizada = Array.isArray(lista) ? lista : [];
      setExclusoes(normalizada);
      if (statusExclusao === 'PENDENTE' && !buscaExclusaoAplicada) {
        setExclusoesPendentesCount(normalizada.length);
      }
    } catch (err) {
      if (reqId !== exclusoesReqIdRef.current) return;
      setErro(getErrorMessage(err));
    } finally {
      if (reqId === exclusoesReqIdRef.current) {
        setLoadingExclusoes(false);
      }
    }
  }, [statusExclusao, buscaExclusaoAplicada]);

  const carregarExclusoesNeg = useCallback(async () => {
    const reqId = ++exclNegReqIdRef.current;
    setLoadingExclNeg(true);
    setErro('');
    try {
      const lista = await api.listarExclusoesNegocioAdmin({
        status: statusExclNeg,
        busca: buscaExclNegAplicada
      });
      if (reqId !== exclNegReqIdRef.current) return;
      const normalizada = Array.isArray(lista) ? lista : [];
      setExclusoesNeg(normalizada);
      if (statusExclNeg === 'PENDENTE' && !buscaExclNegAplicada) {
        setExclusoesNegPendentesCount(normalizada.length);
      }
    } catch (err) {
      if (reqId !== exclNegReqIdRef.current) return;
      setErro(getErrorMessage(err));
    } finally {
      if (reqId === exclNegReqIdRef.current) {
        setLoadingExclNeg(false);
      }
    }
  }, [statusExclNeg, buscaExclNegAplicada]);

  const carregarSuporte = useCallback(async () => {
    const reqId = ++suporteReqIdRef.current;
    setLoadingSuporte(true);
    setErro('');
    try {
      const lista = await api.listarSuporteAdmin({
        status: statusSuporte,
        busca: buscaSuporteAplicada
      });
      if (reqId !== suporteReqIdRef.current) return;
      const normalizada = Array.isArray(lista) ? lista : [];
      setSuporteLista(normalizada);
      if (statusSuporte === 'ABERTA' && !buscaSuporteAplicada) {
        setSuporteAbertasCount(normalizada.length);
      }
    } catch (err) {
      if (reqId !== suporteReqIdRef.current) return;
      setErro(getErrorMessage(err));
    } finally {
      if (reqId === suporteReqIdRef.current) {
        setLoadingSuporte(false);
      }
    }
  }, [statusSuporte, buscaSuporteAplicada]);

  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => { carregarDenuncias(); }, [carregarDenuncias]);
  useEffect(() => { carregarExclusoes(); }, [carregarExclusoes]);
  useEffect(() => { carregarExclusoesNeg(); }, [carregarExclusoesNeg]);
  useEffect(() => { carregarSuporte(); }, [carregarSuporte]);
  useEffect(() => { atualizarContadoresAbertos(); }, [atualizarContadoresAbertos]);

  useEffect(() => {
    if (!navInicial) return;

    if (navInicial.secao) {
      setSecao(navInicial.secao);
    }
    if (navInicial.chatEmpreendedorId) {
      setSecao('empreendedores');
      setStatusFiltro('');
      setBusca('');
      setBuscaAplicada('');
      setPage(0);
      setChatAbertoId(navInicial.chatEmpreendedorId);
    } else if (navInicial.statusFiltro !== undefined) {
      setStatusFiltro(navInicial.statusFiltro);
      setPage(0);
    }

    if (navInicial.secao === 'denuncias') {
      setStatusDenuncia('ABERTA');
      setBuscaDenuncia('');
      setBuscaDenunciaAplicada('');
    } else if (navInicial.secao === 'avaliacoes') {
      setStatusExclusao('PENDENTE');
      setBuscaExclusao('');
      setBuscaExclusaoAplicada('');
    } else if (navInicial.secao === 'exclusoes_negocio') {
      setStatusExclNeg('PENDENTE');
      setBuscaExclNeg('');
      setBuscaExclNegAplicada('');
    } else if (navInicial.secao === 'suporte') {
      setStatusSuporte('ABERTA');
      setBuscaSuporte('');
      setBuscaSuporteAplicada('');
    }

    onConsumeNavInicial?.();
  }, [navInicial, onConsumeNavInicial]);

  useEffect(() => {
    if (!chatAbertoId || loading) return;
    const el = document.getElementById(`mod-emp-${chatAbertoId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [chatAbertoId, loading, dados.content]);

  async function toggleServicosEmpreendedor(empId: number) {
    if (servicosAbertoId === empId) {
      setServicosAbertoId(null);
      return;
    }
    setServicosAbertoId(empId);
    setCarregandoServicosId(empId);
    try {
      const res = await api.listarServicos({ empreendedorId: empId, page: 0, size: 50 });
      setServicosPorEmp((prev) => ({ ...prev, [empId]: res?.content || [] }));
    } catch (err) {
      setErro(getErrorMessage(err));
    } finally {
      setCarregandoServicosId(null);
    }
  }

  function excluirEmpreendedorAdmin(emp: Empreendedor) {
    setConfirmMotivo('');
    if (isAdminPrincipal) {
      setConfirmAcao({
        title: 'Confirmar exclusão de empreendedor',
        message: `Excluir definitivamente o negócio "${emp.nomeNegocio}" (${emp.nome})?`,
        detail: 'Todos os produtos/serviços e mensagens vinculadas a este negócio também serão removidos.',
        danger: true,
        run: async () => {
          setProcessandoId(emp.id);
          setErro('');
          setFeedback('');
          try {
            await api.deletarEmpreendedor(emp.id);
            setFeedback(`Negócio "${emp.nomeNegocio}" excluído definitivamente pelo Admin Master.`);
            await Promise.all([carregar(), carregarDenuncias(), atualizarContadoresAbertos()]);
          } catch (err) {
            setErro(getErrorMessage(err));
          } finally {
            setProcessandoId(null);
          }
        }
      });
    } else {
      setConfirmAcao({
        title: 'Solicitar exclusão de empreendedor',
        message: `Enviar pedido ao Admin Master para excluir o negócio "${emp.nomeNegocio}"?`,
        detail: 'A exclusão só será executada após aprovação do Admin Master.',
        danger: true,
        withMotivo: true,
        motivoPlaceholder: 'Explique ao Admin Master o motivo da exclusão deste empreendedor (opcional)...',
        run: async (motivo: string) => {
          setProcessandoId(emp.id);
          setErro('');
          setFeedback('');
          try {
            await api.solicitarExcluirEmpreendedorMaster(emp.id, motivo || undefined);
            setFeedback(`Solicitação de exclusão de "${emp.nomeNegocio}" enviada para aprovação do Admin Master.`);
          } catch (err) {
            setErro(getErrorMessage(err));
          } finally {
            setProcessandoId(null);
          }
        }
      });
    }
  }

  function excluirServicoAdmin(servicoId: number, titulo: string, empId?: number | null) {
    setConfirmMotivo('');
    if (isAdminPrincipal) {
      setConfirmAcao({
        title: 'Confirmar exclusão de serviço',
        message: `Excluir definitivamente o produto/serviço "${titulo}"?`,
        detail: 'As denúncias vinculadas serão registradas como RESOLVIDA no histórico.',
        danger: true,
        run: async () => {
          setProcessandoId(servicoId);
          setErro('');
          setFeedback('');
          try {
            await api.deletarServico(servicoId);
            setFeedback(
              `Serviço "${titulo}" excluído pelo Admin Master. As denúncias vinculadas foram registradas como RESOLVIDA no histórico.`
            );
            if (empId) {
              setServicosPorEmp((prev) => ({
                ...prev,
                [empId]: (prev[empId] || []).filter((s) => s.id !== servicoId)
              }));
            }
            await Promise.all([carregarDenuncias(), atualizarContadoresAbertos()]);
          } catch (err) {
            setErro(getErrorMessage(err));
          } finally {
            setProcessandoId(null);
          }
        }
      });
    } else {
      setConfirmAcao({
        title: 'Solicitar exclusão de serviço',
        message: `Enviar pedido ao Admin Master para excluir o produto/serviço "${titulo}"?`,
        detail: 'A exclusão só será executada após aprovação do Admin Master.',
        danger: true,
        withMotivo: true,
        motivoPlaceholder: 'Explique ao Admin Master o motivo da exclusão deste serviço (opcional)...',
        run: async (motivo: string) => {
          setProcessandoId(servicoId);
          setErro('');
          setFeedback('');
          try {
            await api.solicitarExcluirServicoMaster(servicoId, motivo || undefined);
            setFeedback(`Solicitação de exclusão de "${titulo}" enviada para aprovação do Admin Master.`);
          } catch (err) {
            setErro(getErrorMessage(err));
          } finally {
            setProcessandoId(null);
          }
        }
      });
    }
  }

  async function atualizarDenuncia(denuncia: DenunciaServico, novoStatus: 'ABERTA' | 'DESCARTADA') {
    setProcessandoId(denuncia.id);
    setErro('');
    setFeedback('');
    try {
      await api.atualizarStatusDenunciaAdmin(denuncia.id, novoStatus);
      setFeedback(
        novoStatus === 'DESCARTADA'
          ? `Denúncia #${denuncia.id} marcada como descartada e salva no histórico.`
          : `Denúncia #${denuncia.id} reaberta para análise.`
      );
      await Promise.all([carregarDenuncias(), atualizarContadoresAbertos()]);
    } catch (err) {
      setErro(getErrorMessage(err));
    } finally {
      setProcessandoId(null);
    }
  }

  function aprovarExclusaoAvaliacao(sol: SolicitacaoExclusaoAvaliacao) {
    setConfirmAcao({
      title: 'Aprovar exclusão de avaliação',
      message: `Aprovar e excluir o comentário de ${sol.avaliacaoAutor} em "${sol.alvoTitulo}"?`,
      detail: 'A avaliação será removida permanentemente e o empreendedor será notificado.',
      danger: true,
      run: async () => {
        setProcessandoId(sol.id);
        setErro('');
        setFeedback('');
        try {
          await api.decidirExclusaoAvaliacaoAdmin(sol.id, { status: 'APROVADA' });
          setFeedback(`Solicitação #${sol.id} aprovada: a avaliação foi excluída e o empreendedor notificado.`);
          await Promise.all([carregarExclusoes(), atualizarContadoresAbertos()]);
        } catch (err) {
          setErro(getErrorMessage(err));
        } finally {
          setProcessandoId(null);
        }
      }
    });
  }

  async function rejeitarExclusaoAvaliacao(sol: SolicitacaoExclusaoAvaliacao) {
    const justificativa = (respostasExclusao[sol.id] || '').trim();
    setProcessandoId(sol.id);
    setErro('');
    setFeedback('');
    try {
      await api.decidirExclusaoAvaliacaoAdmin(sol.id, {
        status: 'REJEITADA',
        respostaAdmin: justificativa || undefined
      });
      setRejeitandoExclusaoId(null);
      setRespostasExclusao((prev) => ({ ...prev, [sol.id]: '' }));
      setFeedback(`Solicitação #${sol.id} rejeitada: a avaliação foi mantida e o empreendedor notificado.`);
      await Promise.all([carregarExclusoes(), atualizarContadoresAbertos()]);
    } catch (err) {
      setErro(getErrorMessage(err));
    } finally {
      setProcessandoId(null);
    }
  }

  function aprovarExclusaoNegocio(sol: SolicitacaoExclusaoNegocio) {
    setConfirmAcao({
      title: 'Aprovar exclusão de negócio',
      message: `Aprovar e excluir definitivamente o negócio "${sol.nomeNegocio}"?`,
      detail: 'Os serviços vinculados também serão removidos e o empreendedor será notificado.',
      danger: true,
      run: async () => {
        setProcessandoId(sol.id);
        setErro('');
        setFeedback('');
        try {
          await api.decidirExclusaoNegocioAdmin(sol.id, { status: 'APROVADA' });
          setFeedback(`Solicitação #${sol.id} aprovada: o negócio "${sol.nomeNegocio}" foi excluído.`);
          await Promise.all([carregarExclusoesNeg(), atualizarContadoresAbertos(), carregar()]);
        } catch (err) {
          setErro(getErrorMessage(err));
        } finally {
          setProcessandoId(null);
        }
      }
    });
  }

  async function rejeitarExclusaoNegocio(sol: SolicitacaoExclusaoNegocio) {
    const justificativa = (respostasExclNeg[sol.id] || '').trim();
    setProcessandoId(sol.id);
    setErro('');
    setFeedback('');
    try {
      await api.decidirExclusaoNegocioAdmin(sol.id, {
        status: 'REJEITADA',
        respostaAdmin: justificativa || undefined
      });
      setRejeitandoExclNegId(null);
      setRespostasExclNeg((prev) => ({ ...prev, [sol.id]: '' }));
      setFeedback(`Solicitação #${sol.id} rejeitada: o negócio "${sol.nomeNegocio}" foi mantido.`);
      await Promise.all([carregarExclusoesNeg(), atualizarContadoresAbertos()]);
    } catch (err) {
      setErro(getErrorMessage(err));
    } finally {
      setProcessandoId(null);
    }
  }

  async function atualizarSuporte(
    item: SuporteMensagem,
    status: 'ABERTA' | 'RESPONDIDA' | 'ARQUIVADA'
  ) {
    setProcessandoId(item.id);
    setErro('');
    setFeedback('');
    try {
      await api.atualizarStatusSuporteAdmin(item.id, status);
      setFeedback(`Ticket #${item.id} (${item.assunto}) atualizado para ${status}.`);
      await Promise.all([carregarSuporte(), atualizarContadoresAbertos()]);
    } catch (err) {
      setErro(getErrorMessage(err));
    } finally {
      setProcessandoId(null);
    }
  }

  async function aprovar(emp: Empreendedor) {
    setProcessandoId(emp.id);
    setErro('');
    setFeedback('');
    try {
      await api.moderarEmpreendedor(emp.id, { status: 'APROVADO' });
      setFeedback(`"${emp.nomeNegocio}" foi aprovado e o empreendedor foi notificado.`);
      await carregar();
    } catch (err) {
      setErro(getErrorMessage(err));
    } finally {
      setProcessandoId(null);
    }
  }

  async function confirmarRejeicao(emp: Empreendedor) {
    const motivo = (motivos[emp.id] || '').trim();
    if (!motivo) {
      setErro('Informe o motivo da rejeição antes de confirmar.');
      return;
    }

    setProcessandoId(emp.id);
    setErro('');
    setFeedback('');
    try {
      await api.moderarEmpreendedor(emp.id, {
        status: 'REJEITADO',
        motivoRejeicao: motivo
      });
      setRejeitandoId(null);
      setMotivos((prev) => ({ ...prev, [emp.id]: '' }));
      setFeedback(`"${emp.nomeNegocio}" foi rejeitado e o empreendedor foi notificado.`);
      await carregar();
    } catch (err) {
      setErro(getErrorMessage(err));
    } finally {
      setProcessandoId(null);
    }
  }

  return (
    <section className="section">
      <div className="section-header">
        <div>
          <h1>Painel de Moderação (Admin)</h1>
          <p>
            Revise cadastros, gerencie produtos/serviços, avalie pedidos de exclusão de
            comentários, denúncias e suporte.
          </p>
        </div>
      </div>

      <div className="chip-row" style={{ marginBottom: '1rem' }}>
        <button
          type="button"
          className={secao === 'empreendedores' ? 'chip active' : 'chip'}
          onClick={() => setSecao('empreendedores')}
        >
          Cadastros de Empreendedores
        </button>
        <button
          type="button"
          className={secao === 'denuncias' ? 'chip active' : 'chip'}
          onClick={() => setSecao('denuncias')}
        >
          Denúncias de Serviços
          {denunciasAbertasCount > 0 && (
            <span className="notif-badge">{denunciasAbertasCount}</span>
          )}
        </button>
        <button
          type="button"
          className={secao === 'avaliacoes' ? 'chip active' : 'chip'}
          onClick={() => setSecao('avaliacoes')}
        >
          Exclusões de Avaliações
          {exclusoesPendentesCount > 0 && (
            <span className="notif-badge">{exclusoesPendentesCount}</span>
          )}
        </button>
        <button
          type="button"
          className={secao === 'exclusoes_negocio' ? 'chip active' : 'chip'}
          onClick={() => setSecao('exclusoes_negocio')}
        >
          Exclusões de Negócios
          {exclusoesNegPendentesCount > 0 && (
            <span className="notif-badge">{exclusoesNegPendentesCount}</span>
          )}
        </button>
        <button
          type="button"
          className={secao === 'suporte' ? 'chip active' : 'chip'}
          onClick={() => setSecao('suporte')}
        >
          Suporte / Dúvidas
          {suporteAbertasCount > 0 && <span className="notif-badge">{suporteAbertasCount}</span>}
        </button>
      </div>

      {feedback && <div className="alert alert-success">{feedback}</div>}
      {erro && <div className="alert alert-error">{erro}</div>}

      {secao === 'avaliacoes' ? (
        <>
          <div className="moderation-toolbar">
            <div className="chip-row">
              {EXCLUSAO_STATUS_TABS.map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  className={statusExclusao === tab.value ? 'chip active' : 'chip'}
                  onClick={() => setStatusExclusao(tab.value)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form
              className="inline-search"
              onSubmit={(e) => {
                e.preventDefault();
                setBuscaExclusaoAplicada(buscaExclusao);
              }}
            >
              <input
                type="search"
                placeholder="Buscar por negócio, serviço, autor ou motivo..."
                value={buscaExclusao}
                onChange={(e) => setBuscaExclusao(e.target.value)}
              />
              {buscaExclusaoAplicada && (
                <button
                  type="button"
                  className="btn btn-clear-active"
                  onClick={() => {
                    setBuscaExclusao('');
                    setBuscaExclusaoAplicada('');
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

          {loadingExclusoes ? (
            <div className="state-box">Carregando solicitações de exclusão...</div>
          ) : exclusoes.length === 0 ? (
            <div className="state-box">
              Nenhuma solicitação de exclusão encontrada para este filtro.
            </div>
          ) : (
            <div className="stack-list">
              {exclusoes.map((sol) => (
                <article key={sol.id} className="moderation-card">
                  <div className="moderation-info">
                    <div className="card-top">
                      <h3>
                        Pedido #{sol.id} — {sol.alvoTitulo}
                      </h3>
                      <span className={exclusaoBadgeClass(sol.status)}>{sol.status}</span>
                    </div>
                    <p className="card-subtitle">
                      Tipo: <strong>{sol.tipoAlvo === 'EMPREENDEDOR' ? 'Negócio' : 'Serviço'}</strong> •
                      Solicitado por: <strong>{sol.solicitanteNome}</strong> •{' '}
                      {formatarDataHora(sol.criadoEm)}
                    </p>
                    <div className="review-snapshot-box">
                      <div className="small-meta">
                        Avaliação de <strong>{sol.avaliacaoAutor}</strong>{' '}
                        <span className="review-item-stars">
                          {'★'.repeat(sol.avaliacaoNota)}
                          {'☆'.repeat(5 - sol.avaliacaoNota)}
                        </span>
                      </div>
                      <p className="servico-mini-desc">"{sol.avaliacaoComentario}"</p>
                    </div>
                    <div className="rejection-box">
                      <strong>Motivo do empreendedor:</strong> {sol.motivo}
                    </div>
                    {sol.respostaAdmin && (
                      <p className="small-meta" style={{ marginTop: '0.4rem' }}>
                        <strong>Resposta da moderação:</strong> {sol.respostaAdmin}
                      </p>
                    )}
                  </div>

                  {sol.status === 'PENDENTE' && (
                    <div className="moderation-actions">
                      <button
                        type="button"
                        className="btn btn-approve"
                        disabled={processandoId === sol.id}
                        onClick={() => aprovarExclusaoAvaliacao(sol)}
                      >
                        Aprovar e excluir
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        disabled={processandoId === sol.id}
                        onClick={() =>
                          setRejeitandoExclusaoId(rejeitandoExclusaoId === sol.id ? null : sol.id)
                        }
                      >
                        Rejeitar
                      </button>
                    </div>
                  )}

                  {rejeitandoExclusaoId === sol.id && (
                    <div className="reject-form">
                      <input
                        type="text"
                        maxLength={300}
                        placeholder="Justificativa para manter a avaliação (opcional)"
                        value={respostasExclusao[sol.id] || ''}
                        onChange={(e) =>
                          setRespostasExclusao((prev) => ({ ...prev, [sol.id]: e.target.value }))
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-danger"
                        disabled={processandoId === sol.id}
                        onClick={() => rejeitarExclusaoAvaliacao(sol)}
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
      ) : secao === 'exclusoes_negocio' ? (
        <>
          <div className="moderation-toolbar">
            <div className="chip-row">
              {EXCLUSAO_STATUS_TABS.map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  className={statusExclNeg === tab.value ? 'chip active' : 'chip'}
                  onClick={() => setStatusExclNeg(tab.value)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form
              className="inline-search"
              onSubmit={(e) => {
                e.preventDefault();
                setBuscaExclNegAplicada(buscaExclNeg);
              }}
            >
              <input
                type="search"
                placeholder="Buscar por negócio, ramo, solicitante ou motivo..."
                value={buscaExclNeg}
                onChange={(e) => setBuscaExclNeg(e.target.value)}
              />
              {buscaExclNegAplicada && (
                <button
                  type="button"
                  className="btn btn-clear-active"
                  onClick={() => {
                    setBuscaExclNeg('');
                    setBuscaExclNegAplicada('');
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

          {loadingExclNeg ? (
            <div className="state-box">Carregando solicitações de exclusão de negócios...</div>
          ) : exclusoesNeg.length === 0 ? (
            <div className="state-box">
              Nenhuma solicitação de exclusão de negócio encontrada para este filtro.
            </div>
          ) : (
            <div className="stack-list">
              {exclusoesNeg.map((sol) => (
                <article key={sol.id} className="moderation-card">
                  <div className="moderation-info">
                    <div className="card-top">
                      <h3>
                        Pedido #{sol.id} — {sol.nomeNegocio}
                      </h3>
                      <span className={exclusaoBadgeClass(sol.status)}>{sol.status}</span>
                    </div>
                    <p className="card-subtitle">
                      Ramo: <strong>{sol.ramoAtuacao}</strong> • Solicitado por:{' '}
                      <strong>{sol.solicitanteNome}</strong> • {formatarDataHora(sol.criadoEm)}
                    </p>
                    <div className="rejection-box">
                      <strong>Motivo do empreendedor:</strong> {sol.motivo}
                    </div>
                    {sol.respostaAdmin && (
                      <p className="small-meta" style={{ marginTop: '0.4rem' }}>
                        <strong>Resposta da moderação:</strong> {sol.respostaAdmin}
                      </p>
                    )}
                  </div>

                  {sol.status === 'PENDENTE' && (
                    <div className="moderation-actions">
                      <button
                        type="button"
                        className="btn btn-approve"
                        disabled={processandoId === sol.id}
                        onClick={() => aprovarExclusaoNegocio(sol)}
                      >
                        Aprovar e excluir
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        disabled={processandoId === sol.id}
                        onClick={() =>
                          setRejeitandoExclNegId(rejeitandoExclNegId === sol.id ? null : sol.id)
                        }
                      >
                        Rejeitar
                      </button>
                    </div>
                  )}

                  {rejeitandoExclNegId === sol.id && (
                    <div className="reject-form">
                      <input
                        type="text"
                        maxLength={300}
                        placeholder="Justificativa para manter o negócio (opcional)"
                        value={respostasExclNeg[sol.id] || ''}
                        onChange={(e) =>
                          setRespostasExclNeg((prev) => ({ ...prev, [sol.id]: e.target.value }))
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-danger"
                        disabled={processandoId === sol.id}
                        onClick={() => rejeitarExclusaoNegocio(sol)}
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
      ) : secao === 'suporte' ? (
        <>
          <div className="moderation-toolbar">
            <div className="chip-row">
              {SUPORTE_STATUS_TABS.map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  className={statusSuporte === tab.value ? 'chip active' : 'chip'}
                  onClick={() => setStatusSuporte(tab.value)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form
              className="inline-search"
              onSubmit={(e) => {
                e.preventDefault();
                setBuscaSuporteAplicada(buscaSuporte);
              }}
            >
              <input
                type="search"
                placeholder="Buscar por nome, e-mail, assunto ou mensagem..."
                value={buscaSuporte}
                onChange={(e) => setBuscaSuporte(e.target.value)}
              />
              {buscaSuporteAplicada && (
                <button
                  type="button"
                  className="btn btn-clear-active"
                  onClick={() => {
                    setBuscaSuporte('');
                    setBuscaSuporteAplicada('');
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

          {loadingSuporte ? (
            <div className="state-box">Carregando histórico do suporte...</div>
          ) : suporteLista.length === 0 ? (
            <div className="state-box">
              Nenhuma mensagem de suporte encontrada para este filtro.
            </div>
          ) : (
            <div className="stack-list">
              {suporteLista.map((item) => (
                <article key={item.id} className="moderation-card">
                  <div className="moderation-info">
                    <div className="card-top">
                      <h3>
                        #{item.id} — {item.assunto}
                      </h3>
                      <span className={suporteBadgeClass(item.status)}>{item.status}</span>
                    </div>
                    <p className="card-subtitle">
                      De: <strong>{item.nome}</strong> • {item.email} •{' '}
                      {formatarDataHora(item.criadoEm)}
                    </p>
                    <p className="servico-mini-desc" style={{ marginTop: '0.5rem' }}>
                      {item.mensagem}
                    </p>
                  </div>

                  <div className="moderation-actions">
                    <a
                      href={`mailto:${item.email}?subject=${encodeURIComponent(`Suporte Vizin — Re: ${item.assunto}`)}`}
                      className="btn btn-secondary"
                    >
                      Responder por e-mail
                    </a>
                    {item.status !== 'RESPONDIDA' && (
                      <button
                        type="button"
                        className="btn btn-approve"
                        disabled={processandoId === item.id}
                        onClick={() => atualizarSuporte(item, 'RESPONDIDA')}
                      >
                        Concluir
                      </button>
                    )}
                    {item.status !== 'ARQUIVADA' && (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        disabled={processandoId === item.id}
                        onClick={() => atualizarSuporte(item, 'ARQUIVADA')}
                      >
                        Arquivar
                      </button>
                    )}
                    {item.status !== 'ABERTA' && (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        disabled={processandoId === item.id}
                        onClick={() => atualizarSuporte(item, 'ABERTA')}
                      >
                        Reabrir
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      ) : secao === 'denuncias' ? (
        <>
          <div className="moderation-toolbar">
            <div className="chip-row">
              {DENUNCIA_STATUS_TABS.map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  className={statusDenuncia === tab.value ? 'chip active' : 'chip'}
                  onClick={() => setStatusDenuncia(tab.value)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form
              className="inline-search"
              onSubmit={(e) => {
                e.preventDefault();
                setBuscaDenunciaAplicada(buscaDenuncia);
              }}
            >
              <input
                type="search"
                placeholder="Buscar por serviço, negócio, motivo ou denunciante..."
                value={buscaDenuncia}
                onChange={(e) => setBuscaDenuncia(e.target.value)}
              />
              {buscaDenunciaAplicada && (
                <button
                  type="button"
                  className="btn btn-clear-active"
                  onClick={() => {
                    setBuscaDenuncia('');
                    setBuscaDenunciaAplicada('');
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

          {loadingDenuncias ? (
            <div className="state-box">Carregando histórico de denúncias...</div>
          ) : denuncias.length === 0 ? (
            <div className="state-box">Nenhuma denúncia encontrada para este filtro.</div>
          ) : (
            <div className="stack-list">
              {denuncias.map((d) => (
                <article key={d.id} className="moderation-card">
                  <div className="moderation-info">
                    <div className="card-top">
                      <h3>
                        Denúncia #{d.id} — {d.servicoTitulo}
                      </h3>
                      <span className={denunciaBadgeClass(d.status)}>{d.status}</span>
                    </div>
                    <p className="card-subtitle">
                      Negócio: <strong>{d.nomeNegocio}</strong> • Categoria: {d.servicoCategoria} •
                      Motivo: <strong>{d.motivo}</strong>
                    </p>
                    <p className="small-meta">
                      Denunciado por: {d.denuncianteNome} • {formatarDataHora(d.criadoEm)}
                      {d.servicoId === null ? ' • Serviço removido do catálogo' : ''}
                    </p>
                    {d.detalhes && (
                      <div className="rejection-box">
                        <strong>Detalhes:</strong> {d.detalhes}
                      </div>
                    )}
                  </div>

                  <div className="moderation-actions">
                    {d.servicoId !== null && (
                      <button
                        type="button"
                        className="btn btn-danger"
                        disabled={processandoId === d.servicoId || processandoId === d.id}
                        onClick={() =>
                          excluirServicoAdmin(d.servicoId!, d.servicoTitulo, d.empreendedorId)
                        }
                      >
                        {isAdminPrincipal ? 'Excluir serviço' : 'Solicitar exclusão'}
                      </button>
                    )}
                    {d.status === 'ABERTA' && (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        disabled={processandoId === d.id}
                        onClick={() => atualizarDenuncia(d, 'DESCARTADA')}
                      >
                        Descartar denúncia
                      </button>
                    )}
                    {d.status === 'DESCARTADA' && d.servicoId !== null && (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        disabled={processandoId === d.id}
                        onClick={() => atualizarDenuncia(d, 'ABERTA')}
                      >
                        Reabrir
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="moderation-toolbar">
            <div className="chip-row">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  className={statusFiltro === tab.value ? 'chip active' : 'chip'}
                  onClick={() => {
                    setStatusFiltro(tab.value);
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
                placeholder="Buscar por nome, negócio ou e-mail..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">
                Buscar
              </button>
            </form>
          </div>

          {loading ? (
            <div className="state-box">Carregando fila de moderação...</div>
          ) : dados.content.length === 0 ? (
            <div className="state-box">Nenhum registro encontrado nesta fila.</div>
          ) : (
            <>
              <div className="stack-list">
                {dados.content.map((emp) => {
                  const insta = buildInstagramLink(emp.instagram);
                  const siteUrl = sanitizeExternalUrl(emp.sitePortfolio);
                  const imgUrl = sanitizeImageUrl(emp.imagemUrl);
                  const servicosDoEmp = servicosPorEmp[emp.id] || [];

                  return (
                    <article
                      key={emp.id}
                      id={`mod-emp-${emp.id}`}
                      className="moderation-card"
                    >
                      <div className="moderation-info">
                        {imgUrl && (
                          <div className="moderation-thumb-wrap">
                            <img
                              src={imgUrl}
                              alt={`Imagem de ${emp.nomeNegocio}`}
                              className="moderation-thumb"
                            />
                          </div>
                        )}
                        <div className="card-top">
                          <h3>
                            #{emp.id} — {emp.nomeNegocio}
                          </h3>
                          <span
                            className={
                              emp.status === 'APROVADO'
                                ? 'badge badge-approved'
                                : emp.status === 'REJEITADO'
                                  ? 'badge badge-rejected'
                                  : 'badge badge-pending'
                            }
                          >
                            {emp.status}
                          </span>
                        </div>
                        <p className="card-subtitle">
                          Responsável: {emp.nome} • Ramo: {emp.ramoAtuacao} •{' '}
                          {formatTipoAtendimento(emp.tipoAtendimento)}
                        </p>
                        <p className="small-meta">
                          {emp.localizacao} • {emp.telefone} • {emp.email}
                        </p>
                        {(insta || siteUrl) && (
                          <div className="social-links social-links-compact">
                            {insta && (
                              <a
                                href={insta.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="link-pill"
                              >
                                Instagram {insta.handle}
                              </a>
                            )}
                            {siteUrl && (
                              <a
                                href={siteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="link-pill"
                              >
                                Verificar Site ↗
                              </a>
                            )}
                          </div>
                        )}
                        {emp.motivoRejeicao && (
                          <div className="rejection-box">
                            <strong>Motivo atual:</strong> {emp.motivoRejeicao}
                          </div>
                        )}
                      </div>

                      <div className="moderation-actions">
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => toggleServicosEmpreendedor(emp.id)}
                        >
                          {servicosAbertoId === emp.id ? 'Fechar serviços' : 'Serviços'}
                        </button>
                        <button
                          type="button"
                          className={unreadMap[emp.id] ? 'btn btn-notif' : 'btn btn-ghost'}
                          onClick={() =>
                            setChatAbertoId(chatAbertoId === emp.id ? null : emp.id)
                          }
                        >
                          {chatAbertoId === emp.id ? 'Fechar chat' : 'Mensagens'}
                          {unreadMap[emp.id] && <span className="notif-badge">Nova</span>}
                        </button>
                        {emp.status !== 'APROVADO' && (
                          <button
                            type="button"
                            className="btn btn-approve"
                            disabled={processandoId === emp.id}
                            onClick={() => aprovar(emp)}
                          >
                            Aprovar
                          </button>
                        )}
                        {(isAdminPrincipal || emp.status !== 'APROVADO') && (
                          <button
                            type="button"
                            className="btn btn-ghost"
                            disabled={processandoId === emp.id}
                            onClick={() =>
                              setRejeitandoId(rejeitandoId === emp.id ? null : emp.id)
                            }
                          >
                            Rejeitar
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-danger"
                          disabled={processandoId === emp.id}
                          onClick={() => excluirEmpreendedorAdmin(emp)}
                        >
                          {isAdminPrincipal ? 'Excluir negócio' : 'Solicitar exclusão'}
                        </button>
                      </div>

                      {servicosAbertoId === emp.id && (
                        <div className="moderation-chat-slot">
                          <div className="servicos-manager">
                            <div className="servicos-manager-header">
                              <strong>Produtos / Serviços de {emp.nomeNegocio}</strong>
                              <span className="small-meta">{servicosDoEmp.length} item(ns)</span>
                            </div>
                            {carregandoServicosId === emp.id ? (
                              <div className="chat-empty">Carregando serviços...</div>
                            ) : servicosDoEmp.length === 0 ? (
                              <div className="chat-empty">
                                Este negócio não possui serviços cadastrados.
                              </div>
                            ) : (
                              <div className="servicos-mini-list">
                                {servicosDoEmp.map((srv) => {
                                  const thumb = sanitizeImageUrl(srv.imagemUrl);
                                  return (
                                    <div key={srv.id} className="servico-mini-item">
                                      {thumb && (
                                        <img
                                          src={thumb}
                                          alt={`Foto de ${srv.titulo}`}
                                          className="servico-mini-thumb"
                                        />
                                      )}
                                      <div className="servico-mini-info">
                                        <div className="servico-mini-top">
                                          <strong>{srv.titulo}</strong>
                                          <span className="price-tag">
                                            {formatarPreco(srv.preco)}
                                          </span>
                                        </div>
                                        <span className="small-meta">{srv.categoria}</span>
                                        <p className="servico-mini-desc">{srv.descricao}</p>
                                      </div>
                                      <button
                                        type="button"
                                        className="btn btn-danger btn-sm"
                                        disabled={processandoId === srv.id}
                                        onClick={() =>
                                          excluirServicoAdmin(srv.id, srv.titulo, emp.id)
                                        }
                                      >
                                        {isAdminPrincipal ? 'Excluir' : 'Solicitar exclusão'}
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {rejeitandoId === emp.id && (
                        <div className="reject-form">
                          <input
                            type="text"
                            maxLength={255}
                            placeholder="Informe o motivo da rejeição (obrigatório)"
                            value={motivos[emp.id] || ''}
                            onChange={(e) =>
                              setMotivos((prev) => ({ ...prev, [emp.id]: e.target.value }))
                            }
                          />
                          <button
                            type="button"
                            className="btn btn-danger"
                            disabled={processandoId === emp.id}
                            onClick={() => confirmarRejeicao(emp)}
                          >
                            Confirmar rejeição
                          </button>
                        </div>
                      )}

                      {chatAbertoId === emp.id && (
                        <div className="moderation-chat-slot">
                          <ChatModeracao
                            empreendedorId={emp.id}
                            onMensagensLidas={onMarcarLida}
                            placeholder="Solicite ajustes ou responda ao empreendedor..."
                          />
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
        open={Boolean(confirmAcao)}
        title={confirmAcao?.title || ''}
        message={confirmAcao?.message || ''}
        detail={confirmAcao?.detail}
        danger={confirmAcao?.danger}
        inputPlaceholder={confirmAcao?.motivoPlaceholder}
        inputValue={confirmAcao?.withMotivo ? confirmMotivo : undefined}
        onInputChange={confirmAcao?.withMotivo ? setConfirmMotivo : undefined}
        loading={confirmando}
        confirmLabel="Sim"
        cancelLabel="Não"
        onConfirm={async () => {
          if (!confirmAcao) return;
          setConfirmando(true);
          try {
            await confirmAcao.run(confirmMotivo.trim());
            setConfirmAcao(null);
            setConfirmMotivo('');
          } finally {
            setConfirmando(false);
          }
        }}
        onCancel={() => {
          setConfirmAcao(null);
          setConfirmMotivo('');
        }}
      />
    </section>
  );
}
