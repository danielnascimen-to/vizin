import { useCallback, useEffect, useRef, useState } from 'react';
import { useToast } from '../context/useToast';
import { useMeusNegocios } from '../hooks/useMeusNegocios';
import { useResumosAvaliacoes } from '../hooks/useResumosAvaliacoes';
import { api, ApiError, getErrorMessage } from '../services/api';
import type {
  AvaliacaoResumo,
  Empreendedor,
  EmpreendedorPayload,
  NotificacaoItem
} from '../types/api';
import { mergeUnique } from '../utils/filterHelpers';
import { LOCALIZACOES_NITEROI_REGIAO } from '../utils/locationOptions';
import {
  AcompanhamentoAvaliacoesPanel,
  type AvaliacaoAlvoPainel
} from './AcompanhamentoAvaliacoesPanel';
import { AvaliacoesModal } from './AvaliacoesModal';
import { ConfirmModal } from './ConfirmModal';
import { EmpreendedorForm } from './EmpreendedorForm';
import { NegocioCard } from './NegocioCard';
import { Pagination } from './Pagination';

const RAMOS_ATUACAO_SUGERIDOS = [
  'Gastronomia Artesanal',
  'Alimentação e Confeitaria',
  'Moda e Costura',
  'Manutenção de Eletrônicos',
  'Tecnologia e Informática',
  'Beleza e Estética',
  'Barbearia e Salão',
  'Artesanato e Decoração',
  'Serviços Gerais e Reparos',
  'Aulas Particulares e Reforço',
  'Bem-estar e Cuidados Pessoais',
  'Pet Shop e Cuidados Animais',
  'Eventos e Fotografia',
  'Consultoria e Finanças',
  'Comércio de Bairro'
];

interface MeusNegociosProps {
  unreadMap?: Record<number, NotificacaoItem>;
  onMarcarLida?: (empreendedorId: number, ultimaMensagemId: number) => void;
  chatInicialId?: number | null;
  onConsumeChatInicial?: () => void;
}

export function MeusNegocios({
  unreadMap = {},
  onMarcarLida,
  chatInicialId,
  onConsumeChatInicial
}: MeusNegociosProps) {
  const [editando, setEditando] = useState<Empreendedor | null>(null);
  const [chatAbertoId, setChatAbertoId] = useState<number | null>(null);
  const [servicosAbertoId, setServicosAbertoId] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [erro, setErro] = useState('');
  const [camposErro, setCamposErro] = useState<Record<string, string> | null>(null);
  const [sucesso, setSucesso] = useState('');
  const [avaliacaoAlvo, setAvaliacaoAlvo] = useState<AvaliacaoAlvoPainel | null>(null);
  const [confirmExclusaoEmp, setConfirmExclusaoEmp] = useState<{
    emp: Empreendedor;
    motivo: string;
  } | null>(null);
  const [enviandoExclusaoEmp, setEnviandoExclusaoEmp] = useState(false);
  const [confirmExclusaoDiretaEmp, setConfirmExclusaoDiretaEmp] = useState<Empreendedor | null>(null);
  const [excluindoDiretoEmp, setExcluindoDiretoEmp] = useState(false);

  const formPanelRef = useRef<HTMLDivElement | null>(null);
  const toast = useToast();

  const {
    dados,
    exclusoesNegocio,
    loading,
    erro: erroCarregamento,
    recarregar
  } = useMeusNegocios(page);

  const {
    resumosEmp,
    resumosSrv,
    meusServicos,
    loadingAvaliacoes,
    totalAvaliacoesRecebidas,
    atualizarResumo
  } = useResumosAvaliacoes(dados.content);

  useEffect(() => {
    if (erroCarregamento) setErro(erroCarregamento);
  }, [erroCarregamento]);

  useEffect(() => {
    if (sucesso) toast.success(sucesso);
  }, [sucesso, toast]);

  useEffect(() => {
    if (erro) toast.error(erro);
  }, [erro, toast]);

  useEffect(() => {
    if (chatInicialId) {
      setChatAbertoId(chatInicialId);
      onConsumeChatInicial?.();
    }
  }, [chatInicialId, onConsumeChatInicial]);

  const fecharAvaliacoes = useCallback(() => setAvaliacaoAlvo(null), []);

  const handleResumoAtualizado = useCallback(
    (alvoId: number, resumo: AvaliacaoResumo) => {
      atualizarResumo(avaliacaoAlvo?.tipo === 'SERVICO' ? 'SERVICO' : 'EMPREENDEDOR', alvoId, resumo);
    },
    [avaliacaoAlvo?.tipo, atualizarResumo]
  );

  function iniciarEdicao(emp: Empreendedor) {
    setErro('');
    setCamposErro(null);
    setSucesso('');
    setEditando(emp);
    formPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function cancelarEdicao() {
    setEditando(null);
    setErro('');
    setCamposErro(null);
  }

  async function handleSalvarNegocio(payload: EmpreendedorPayload): Promise<boolean> {
    setErro('');
    setCamposErro(null);
    setSucesso('');
    try {
      if (editando) {
        const atualizado = await api.atualizarEmpreendedor(editando.id, payload);
        setEditando(null);
        setSucesso(
          atualizado.status === 'APROVADO'
            ? `Negócio "${atualizado.nomeNegocio}" atualizado e publicado no mural!`
            : `Alterações em "${atualizado.nomeNegocio}" enviadas para nova análise (status: PENDENTE).`
        );
        await recarregar(page);
      } else {
        const criado = await api.criarEmpreendedor(payload);
        setSucesso(
          criado.status === 'APROVADO'
            ? `Negócio "${criado.nomeNegocio}" publicado no mural!`
            : `Negócio "${criado.nomeNegocio}" enviado para moderação (status: PENDENTE).`
        );
        setPage(0);
        await recarregar(0);
      }
      return true;
    } catch (err) {
      setErro(getErrorMessage(err));
      setCamposErro(err instanceof ApiError ? err.campos : null);
      return false;
    }
  }

  async function confirmarExclusaoDiretaNegocio() {
    if (!confirmExclusaoDiretaEmp) return;
    setExcluindoDiretoEmp(true);
    setErro('');
    setSucesso('');
    try {
      const alvo = confirmExclusaoDiretaEmp;
      await api.deletarEmpreendedor(alvo.id);
      if (editando?.id === alvo.id) setEditando(null);
      if (chatAbertoId === alvo.id) setChatAbertoId(null);
      setConfirmExclusaoDiretaEmp(null);
      setSucesso(`Negócio "${alvo.nomeNegocio}" excluído com sucesso.`);
      await recarregar(page);
    } catch (err) {
      setErro(getErrorMessage(err));
      setConfirmExclusaoDiretaEmp(null);
    } finally {
      setExcluindoDiretoEmp(false);
    }
  }

  async function confirmarSolicitacaoExclusaoNegocio() {
    if (!confirmExclusaoEmp) return;
    const { emp, motivo } = confirmExclusaoEmp;
    if (!motivo.trim()) {
      setErro('Informe o motivo da exclusão do negócio.');
      setConfirmExclusaoEmp(null);
      return;
    }
    setEnviandoExclusaoEmp(true);
    setErro('');
    setSucesso('');
    try {
      await api.solicitarExclusaoNegocio(emp.id, motivo.trim());
      setConfirmExclusaoEmp(null);
      setSucesso(
        `Solicitação de exclusão de "${emp.nomeNegocio}" enviada para aprovação da moderação.`
      );
      await recarregar(page);
    } catch (err) {
      setErro(getErrorMessage(err));
      setConfirmExclusaoEmp(null);
    } finally {
      setEnviandoExclusaoEmp(false);
    }
  }

  const negociosAprovados = dados.content.filter((e) => e.status === 'APROVADO');

  return (
    <section className="section">
      <div className="section-header">
        <div>
          <h1>Meus Negócios</h1>
          <p>
            Cadastre seu empreendimento, gerencie serviços, acompanhe a aprovação e visualize as avaliações recebidas.
          </p>
        </div>
      </div>

      <div className="two-col-layout">
        <div ref={formPanelRef} className={editando ? 'panel panel-editing' : 'panel'}>
          <div className="panel-title-row">
            <h2>{editando ? `Editando: ${editando.nomeNegocio}` : 'Cadastrar novo negócio'}</h2>
            {editando && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={cancelarEdicao}>
                Cancelar
              </button>
            )}
          </div>

          {editando?.status === 'REJEITADO' && editando.motivoRejeicao && (
            <div className="rejection-box rejection-box-banner">
              <strong>Motivo da recusa anterior:</strong> {editando.motivoRejeicao}
              <div className="rejection-subhint">
                Corrija os dados abaixo e reenvie nesta mesma solicitação.
              </div>
            </div>
          )}

          {editando && editando.status === 'APROVADO' && (
            <div className="alert alert-warning">
              Ao salvar alterações, o cadastro volta para <strong>PENDENTE</strong> até nova revisão do administrador.
            </div>
          )}

          {sucesso && <div className="alert alert-success">{sucesso}</div>}
          {erro && (
            <div className="alert alert-error">
              <div>{erro}</div>
              {camposErro && (
                <ul className="field-errors">
                  {Object.entries(camposErro).map(([k, v]) => (
                    <li key={k}>
                      <strong>{k}:</strong> {v}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <EmpreendedorForm
            editando={editando}
            onSubmit={handleSalvarNegocio}
            onCancel={cancelarEdicao}
            onError={setErro}
            ramoOptions={mergeUnique(dados.content.map((e) => e.ramoAtuacao), RAMOS_ATUACAO_SUGERIDOS)}
            localizacaoOptions={mergeUnique(dados.content.map((e) => e.localizacao), LOCALIZACOES_NITEROI_REGIAO)}
          />
        </div>

        <div className="panel">
          <h2>Seus cadastros</h2>
          {loading ? (
            <div className="state-box">Carregando seus negócios...</div>
          ) : dados.content.length === 0 ? (
            <div className="state-box">Você ainda não cadastrou nenhum negócio.</div>
          ) : (
            <>
              <div className="stack-list">
                {dados.content.map((emp) => (
                  <NegocioCard
                    key={emp.id}
                    emp={emp}
                    resumo={resumosEmp[emp.id]}
                    exclusoes={exclusoesNegocio.filter((s) => s.empreendedorId === emp.id)}
                    naoLidas={unreadMap[emp.id] ? 1 : 0}
                    emEdicao={editando?.id === emp.id}
                    servicosAberto={servicosAbertoId === emp.id}
                    chatAberto={chatAbertoId === emp.id}
                    onEditar={iniciarEdicao}
                    onAbrirChat={(id) => setChatAbertoId(chatAbertoId === id ? null : id)}
                    onAbrirServicos={(id) => setServicosAbertoId(servicosAbertoId === id ? null : id)}
                    onAbrirAvaliacoes={(alvo) =>
                      setAvaliacaoAlvo({
                        tipo: 'EMPREENDEDOR',
                        id: alvo.id,
                        titulo: alvo.nomeNegocio,
                        subtitulo: `${alvo.ramoAtuacao} • ${alvo.localizacao}`,
                        donoUsuarioId: alvo.usuarioId
                      })
                    }
                    onSolicitarExclusao={(alvo, motivo) => setConfirmExclusaoEmp({ emp: alvo, motivo })}
                    onExcluirDireto={(alvo) => setConfirmExclusaoDiretaEmp(alvo)}
                    onMensagensLidas={onMarcarLida}
                    onErro={setErro}
                  />
                ))}
              </div>
              <Pagination
                page={dados.page}
                totalPages={dados.totalPages}
                totalElements={dados.totalElements}
                onPageChange={setPage}
              />
            </>
          )}
        </div>
      </div>

      <AcompanhamentoAvaliacoesPanel
        negociosAprovados={negociosAprovados}
        resumosEmp={resumosEmp}
        resumosSrv={resumosSrv}
        meusServicos={meusServicos}
        loading={loadingAvaliacoes}
        totalAvaliacoesRecebidas={totalAvaliacoesRecebidas}
        onSelecionarAlvo={setAvaliacaoAlvo}
      />

      <AvaliacoesModal
        alvo={avaliacaoAlvo}
        onClose={fecharAvaliacoes}
        onResumoAtualizado={handleResumoAtualizado}
      />
      <ConfirmModal
        open={Boolean(confirmExclusaoDiretaEmp)}
        title="Confirmar exclusão de negócio"
        message={
          confirmExclusaoDiretaEmp
            ? `Deseja excluir definitivamente o negócio "${confirmExclusaoDiretaEmp.nomeNegocio}"?`
            : ''
        }
        detail="Esta ação remove imediatamente o cadastro e não pode ser desfeita."
        danger
        loading={excluindoDiretoEmp}
        confirmLabel="Sim"
        cancelLabel="Não"
        onConfirm={confirmarExclusaoDiretaNegocio}
        onCancel={() => setConfirmExclusaoDiretaEmp(null)}
      />
      <ConfirmModal
        open={Boolean(confirmExclusaoEmp)}
        title="Confirmar solicitação de exclusão"
        message={
          confirmExclusaoEmp
            ? `Enviar pedido para excluir o negócio "${confirmExclusaoEmp.emp.nomeNegocio}"?`
            : ''
        }
        detail="A exclusão definitiva só acontece após aprovação da moderação (seus serviços vinculados também serão removidos)."
        danger
        loading={enviandoExclusaoEmp}
        confirmLabel="Sim"
        cancelLabel="Não"
        onConfirm={confirmarSolicitacaoExclusaoNegocio}
        onCancel={() => setConfirmExclusaoEmp(null)}
      />
    </section>
  );
}
