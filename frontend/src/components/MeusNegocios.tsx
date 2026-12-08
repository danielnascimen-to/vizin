import { useToast } from '../context/useToast';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent
} from 'react';
import { api, ApiError, getErrorMessage } from '../services/api';
import type {
  AvaliacaoResumo,
  Empreendedor,
  EmpreendedorPayload,
  NotificacaoItem,
  PaginaResponse,
  Servico,
  SolicitacaoExclusaoNegocio,
  TipoAtendimento,
  TipoAvaliacao
} from '../types/api';
import {
  normalizeUrlWithHttps,
  TIPO_ATENDIMENTO_OPTIONS
} from '../utils/contactHelpers';
import { mergeUnique } from '../utils/filterHelpers';
import { geocodificarEndereco } from '../utils/geoHelpers';
import { LOCALIZACOES_NITEROI_REGIAO } from '../utils/locationOptions';
import { AutocompleteInput } from './AutocompleteInput';
import { AvaliacoesModal, RatingPill } from './AvaliacoesModal';
import { ConfirmModal } from './ConfirmModal';
import { ImageUploadField } from './ImageUploadField';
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

interface EmpreendedorFormState {
  nome: string;
  nomeNegocio: string;
  ramoAtuacao: string;
  telefone: string;
  email: string;
  localizacao: string;
  enderecoCompleto: string;
  exibirEnderecoCompleto: boolean;
  latitude: number | null;
  longitude: number | null;
  tipoAtendimento: TipoAtendimento;
  instagram: string;
  sitePortfolio: string;
  imagemUrl: string;
}

interface AvaliacaoAlvoPainel {
  tipo: TipoAvaliacao;
  id: number;
  titulo: string;
  subtitulo?: string;
  donoUsuarioId?: number | null;
}

const INITIAL_FORM: EmpreendedorFormState = {
  nome: '',
  nomeNegocio: '',
  ramoAtuacao: '',
  telefone: '',
  email: '',
  localizacao: 'Icaraí - Niterói/RJ',
  enderecoCompleto: '',
  exibirEnderecoCompleto: false,
  latitude: null,
  longitude: null,
  tipoAtendimento: 'PRESENCIAL',
  instagram: '',
  sitePortfolio: '',
  imagemUrl: ''
};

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
  const [form, setForm] = useState<EmpreendedorFormState>(INITIAL_FORM);
  const [editando, setEditando] = useState<Empreendedor | null>(null);
  const [chatAbertoId, setChatAbertoId] = useState<number | null>(null);
  const [servicosAbertoId, setServicosAbertoId] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [dados, setDados] = useState<PaginaResponse<Empreendedor>>({
    content: [],
    page: 0,
    totalPages: 0,
    totalElements: 0
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [processandoImagem, setProcessandoImagem] = useState(false);
  const [geocodificando, setGeocodificando] = useState(false);
  const [statusGeoMsg, setStatusGeoMsg] = useState('');
  const [erro, setErro] = useState('');
  const [camposErro, setCamposErro] = useState<Record<string, string> | null>(null);
  const [sucesso, setSucesso] = useState('');
  const toast = useToast();
  useEffect(() => {
    if (sucesso) toast.success(sucesso);
  }, [sucesso, toast]);
  useEffect(() => {
    if (erro) toast.error(erro);
  }, [erro, toast]);

  const [resumosEmp, setResumosEmp] = useState<Record<number, AvaliacaoResumo>>({});
  const [resumosSrv, setResumosSrv] = useState<Record<number, AvaliacaoResumo>>({});
  const [meusServicos, setMeusServicos] = useState<Servico[]>([]);
  const [loadingAvaliacoes, setLoadingAvaliacoes] = useState(false);
  const [avaliacaoAlvo, setAvaliacaoAlvo] = useState<AvaliacaoAlvoPainel | null>(null);
  const [exclusoesNegocio, setExclusoesNegocio] = useState<SolicitacaoExclusaoNegocio[]>([]);
  const [confirmExclusaoEmp, setConfirmExclusaoEmp] = useState<{
    emp: Empreendedor;
    motivo: string;
  } | null>(null);
  const [enviandoExclusaoEmp, setEnviandoExclusaoEmp] = useState(false);
  const [confirmExclusaoDiretaEmp, setConfirmExclusaoDiretaEmp] = useState<Empreendedor | null>(null);
  const [excluindoDiretoEmp, setExcluindoDiretoEmp] = useState(false);

  const formPanelRef = useRef<HTMLDivElement | null>(null);

  const carregar = useCallback(async (paginaAtual: number) => {
    setLoading(true);
    setErro('');
    try {
      const [res, excl] = await Promise.all([
        api.listarMeusEmpreendedores({ page: paginaAtual, size: 12 }),
        api.listarMinhasExclusoesNegocio().catch(() => [] as SolicitacaoExclusaoNegocio[])
      ]);
      setDados(res);
      setExclusoesNegocio(Array.isArray(excl) ? excl : []);
    } catch (err) {
      setErro(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregar(page);
  }, [carregar, page]);

  useEffect(() => {
    let ativo = true;
    const aprovados = dados.content.filter((e) => e.status === 'APROVADO');

    if (aprovados.length === 0) {
      setResumosEmp({});
      setResumosSrv({});
      setMeusServicos([]);
      setLoadingAvaliacoes(false);
      return;
    }

    setLoadingAvaliacoes(true);
    const empIds = aprovados.map((e) => e.id);

    Promise.all([
      api.listarResumosAvaliacoes('EMPREENDEDOR', empIds).catch(() => ({})),
      Promise.all(
        empIds.map((empId) =>
          api
            .listarServicos({ empreendedorId: empId, page: 0, size: 50 })
            .then((res) => res?.content || [])
            .catch(() => [] as Servico[])
        )
      )
    ])
      .then(async ([mapaEmp, listasServicos]) => {
        if (!ativo) return;

        const convEmp: Record<number, AvaliacaoResumo> = {};
        for (const [k, v] of Object.entries(mapaEmp || {})) {
          convEmp[Number(k)] = v as AvaliacaoResumo;
        }
        setResumosEmp(convEmp);

        const todosServicos = listasServicos.flat();
        setMeusServicos(todosServicos);

        if (todosServicos.length > 0) {
          const srvIds = todosServicos.map((s) => s.id);
          const mapaSrv = await api
            .listarResumosAvaliacoes('SERVICO', srvIds)
            .catch(() => ({}));
          if (!ativo) return;

          const convSrv: Record<number, AvaliacaoResumo> = {};
          for (const [k, v] of Object.entries(mapaSrv || {})) {
            convSrv[Number(k)] = v as AvaliacaoResumo;
          }
          setResumosSrv(convSrv);
        } else {
          setResumosSrv({});
        }
      })
      .finally(() => {
        if (ativo) setLoadingAvaliacoes(false);
      });

    return () => {
      ativo = false;
    };
  }, [dados.content]);

  useEffect(() => {
    if (chatInicialId) {
      setChatAbertoId(chatInicialId);
      onConsumeChatInicial?.();
    }
  }, [chatInicialId, onConsumeChatInicial]);

  const fecharAvaliacoes = useCallback(() => {
    setAvaliacaoAlvo(null);
  }, []);

  const handleResumoAtualizado = useCallback(
    (alvoId: number, resumo: AvaliacaoResumo) => {
      if (avaliacaoAlvo?.tipo === 'SERVICO') {
        setResumosSrv((prev) => ({ ...prev, [alvoId]: resumo }));
      } else {
        setResumosEmp((prev) => ({ ...prev, [alvoId]: resumo }));
      }
    },
    [avaliacaoAlvo?.tipo]
  );

  function iniciarEdicao(emp: Empreendedor) {
    setErro('');
    setCamposErro(null);
    setSucesso('');
    setEditando(emp);
    setForm({
      nome: emp.nome || '',
      nomeNegocio: emp.nomeNegocio || '',
      ramoAtuacao: emp.ramoAtuacao || '',
      telefone: emp.telefone || '',
      email: emp.email || '',
      localizacao: emp.localizacao || 'Niterói/RJ',
      enderecoCompleto: emp.enderecoCompleto || '',
      exibirEnderecoCompleto: Boolean(emp.exibirEnderecoCompleto),
      latitude: typeof emp.latitude === 'number' ? emp.latitude : null,
      longitude: typeof emp.longitude === 'number' ? emp.longitude : null,
      tipoAtendimento: emp.tipoAtendimento || 'PRESENCIAL',
      instagram: emp.instagram || '',
      sitePortfolio: emp.sitePortfolio || '',
      imagemUrl: emp.imagemUrl || ''
    });
    if (formPanelRef.current) {
      formPanelRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function cancelarEdicao() {
    setEditando(null);
    setForm(INITIAL_FORM);
    setStatusGeoMsg('');
    setErro('');
    setCamposErro(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.ramoAtuacao.trim()) {
      setErro('Selecione ou informe o ramo de atuação do seu negócio.');
      return;
    }
    if (!form.localizacao.trim()) {
      setErro('Selecione ou informe a localização (bairro/cidade) do seu negócio.');
      return;
    }
    setSaving(true);
    setErro('');
    setCamposErro(null);
    setSucesso('');

    try {
      let latFinal = form.latitude;
      let lngFinal = form.longitude;
      const enderecoLimpo = form.enderecoCompleto.trim();

      if (form.exibirEnderecoCompleto && !enderecoLimpo) {
        setErro('Informe o endereço completo (rua e número) ou selecione a opção "Apenas bairro".');
        setSaving(false);
        return;
      }

      if (form.exibirEnderecoCompleto && enderecoLimpo && (latFinal === null || lngFinal === null)) {
        const geo = await geocodificarEndereco(enderecoLimpo, form.localizacao);
        if (geo) {
          latFinal = geo.lat;
          lngFinal = geo.lng;
        }
      }

      const payload: EmpreendedorPayload = {
        ...form,
        enderecoCompleto: enderecoLimpo || null,
        exibirEnderecoCompleto: form.exibirEnderecoCompleto,
        latitude: form.exibirEnderecoCompleto ? latFinal : null,
        longitude: form.exibirEnderecoCompleto ? lngFinal : null,
        instagram: form.instagram.trim() || null,
        sitePortfolio: normalizeUrlWithHttps(form.sitePortfolio),
        imagemUrl: normalizeUrlWithHttps(form.imagemUrl)
      };

      if (editando) {
        const atualizado = await api.atualizarEmpreendedor(editando.id, payload);
        setEditando(null);
        setForm(INITIAL_FORM);
        setSucesso(
          atualizado.status === 'APROVADO'
            ? `Negócio "${atualizado.nomeNegocio}" atualizado e publicado no mural!`
            : `Alterações em "${atualizado.nomeNegocio}" enviadas para nova análise (status: PENDENTE).`
        );
        await carregar(page);
      } else {
        const criado = await api.criarEmpreendedor(payload);
        setForm(INITIAL_FORM);
        setSucesso(
          criado.status === 'APROVADO'
            ? `Negócio "${criado.nomeNegocio}" publicado no mural!`
            : `Negócio "${criado.nomeNegocio}" enviado para moderação (status: PENDENTE).`
        );
        setPage(0);
        await carregar(0);
      }
    } catch (err) {
      setErro(getErrorMessage(err));
      setCamposErro(err instanceof ApiError ? err.campos : null);
    } finally {
      setSaving(false);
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
      if (editando?.id === alvo.id) {
        setEditando(null);
        setForm(INITIAL_FORM);
      }
      if (chatAbertoId === alvo.id) {
        setChatAbertoId(null);
      }
      setConfirmExclusaoDiretaEmp(null);
      setSucesso(`Negócio "${alvo.nomeNegocio}" excluído com sucesso.`);
      await carregar(page);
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
      await carregar(page);
    } catch (err) {
      setErro(getErrorMessage(err));
      setConfirmExclusaoEmp(null);
    } finally {
      setEnviandoExclusaoEmp(false);
    }
  }

  const negociosAprovados = dados.content.filter((e) => e.status === 'APROVADO');
  const totalAvaliacoesRecebidas =
    Object.values(resumosEmp).reduce((acc, r) => acc + (r?.total || 0), 0) +
    Object.values(resumosSrv).reduce((acc, r) => acc + (r?.total || 0), 0);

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
        <div
          ref={formPanelRef}
          className={editando ? 'panel panel-editing' : 'panel'}
        >
          <div className="panel-title-row">
            <h2>
              {editando
                ? `Editando: ${editando.nomeNegocio}`
                : 'Cadastrar novo negócio'}
            </h2>
            {editando && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={cancelarEdicao}
              >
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

          <form className="form-stack" onSubmit={handleSubmit}>
            <ImageUploadField
              value={form.imagemUrl}
              onChange={(imagemUrl) => setForm((prev) => ({ ...prev, imagemUrl }))}
              onError={setErro}
              title="Logo, foto do negócio ou imagem do serviço (opcional)"
              hint="Aparece no carrossel de destaques e na capa do seu card no Mural."
              previewAlt="Pré-visualização da imagem do negócio"
              uploadLabel="Enviar foto do dispositivo"
              removeLabel="Remover imagem"
              formatHint="PNG, JPG ou WebP (otimizado automaticamente)"
              urlLabel="Ou cole o link de uma imagem (opcional)"
              urlPlaceholder="https://exemplo.com/foto-do-negocio.jpg"
              errorFallback="Erro ao processar a imagem."
              onProcessingChange={setProcessandoImagem}
            />

            <label>
              Seu nome
              <input
                required
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                placeholder="Nome do responsável"
              />
            </label>
            <label>
              Nome do negócio
              <input
                required
                value={form.nomeNegocio}
                onChange={(e) => setForm({ ...form, nomeNegocio: e.target.value })}
                placeholder="Ex: Café da Praia"
              />
            </label>
            <label>
              Ramo de atuação
              <AutocompleteInput
                ariaLabel="Ramo de atuação do negócio"
                placeholder="Clique para ver opções ou digite o ramo..."
                value={form.ramoAtuacao}
                options={mergeUnique(
                  dados.content.map((e) => e.ramoAtuacao),
                  RAMOS_ATUACAO_SUGERIDOS
                )}
                onChange={(val) => setForm((prev) => ({ ...prev, ramoAtuacao: val }))}
              />
            </label>
            <label>
              Tipo de atendimento
              <select
                value={form.tipoAtendimento}
                onChange={(e) =>
                  setForm({ ...form, tipoAtendimento: e.target.value as TipoAtendimento })
                }
              >
                {TIPO_ATENDIMENTO_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Telefone / WhatsApp comercial
              <input
                required
                value={form.telefone}
                onChange={(e) => setForm({ ...form, telefone: e.target.value })}
                placeholder="(21) 99999-0000"
              />
            </label>
            <label>
              E-mail comercial
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="contato@seunegocio.com"
              />
              <span className="field-hint">
                E-mail comercial exibido no mural para contato dos clientes.
              </span>
            </label>
            <label>
              Bairro / Área de atendimento
              <AutocompleteInput
                ariaLabel="Localização ou bairro em Niterói e região"
                placeholder="Clique para escolher bairro de Niterói e região ou digite..."
                value={form.localizacao}
                options={mergeUnique(
                  dados.content.map((e) => e.localizacao),
                  LOCALIZACOES_NITEROI_REGIAO
                )}
                onChange={(val) =>
                  setForm((prev) => ({
                    ...prev,
                    localizacao: val,
                    latitude: prev.exibirEnderecoCompleto ? null : prev.latitude,
                    longitude: prev.exibirEnderecoCompleto ? null : prev.longitude
                  }))
                }
              />
            </label>

            <div className="address-visibility-box">
              <strong>Exibição no Mural e no Mapa</strong>
              <span className="field-hint">
                Escolha se os clientes verão apenas o bairro (mais privacidade) ou seu endereço completo com pino exato no mapa.
              </span>
              <div className="mode-switch address-mode-switch">
                <button
                  type="button"
                  className={!form.exibirEnderecoCompleto ? 'active' : ''}
                  onClick={() => {
                    setForm((prev) => ({ ...prev, exibirEnderecoCompleto: false }));
                    setStatusGeoMsg('');
                  }}
                >
                  Apenas bairro
                </button>
                <button
                  type="button"
                  className={form.exibirEnderecoCompleto ? 'active' : ''}
                  onClick={() => setForm((prev) => ({ ...prev, exibirEnderecoCompleto: true }))}
                >
                  Endereço completo
                </button>
              </div>

              {form.exibirEnderecoCompleto && (
                <div className="form-stack" style={{ marginTop: '0.65rem' }}>
                  <label>
                    Endereço completo (rua, número, complemento)
                    <input
                      type="text"
                      required
                      maxLength={220}
                      value={form.enderecoCompleto}
                      onChange={(e) => {
                        setForm((prev) => ({
                          ...prev,
                          enderecoCompleto: e.target.value,
                          latitude: null,
                          longitude: null
                        }));
                        setStatusGeoMsg('');
                      }}
                      placeholder="Ex: Rua Moreira César, 250 - Loja 4"
                    />
                  </label>
                  <div className="address-geo-row">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={geocodificando || !form.enderecoCompleto.trim()}
                      onClick={async () => {
                        setGeocodificando(true);
                        setStatusGeoMsg('');
                        try {
                          const res = await geocodificarEndereco(
                            form.enderecoCompleto,
                            form.localizacao
                          );
                          if (res) {
                            setForm((prev) => ({
                              ...prev,
                              latitude: res.lat,
                              longitude: res.lng
                            }));
                            setStatusGeoMsg(`Pino exato encontrado no mapa (${res.lat.toFixed(4)}, ${res.lng.toFixed(4)}).`);
                            toast.success('Endereço localizado no mapa!');
                          } else {
                            setStatusGeoMsg(
                              'Não foi possível encontrar o número exato; o mapa usará o centro do bairro informado.'
                            );
                            toast.warning('Endereço não encontrado exatamente; usaremos o centro do bairro.');
                          }
                        } finally {
                          setGeocodificando(false);
                        }
                      }}
                    >
                      {geocodificando ? 'Buscando no mapa...' : 'Localizar endereço no mapa'}
                    </button>
                    {form.latitude !== null && form.longitude !== null && (
                      <span className="badge badge-approved">Pino exato pronto</span>
                    )}
                  </div>
                  {statusGeoMsg && <span className="field-hint">{statusGeoMsg}</span>}
                </div>
              )}
            </div>
            <label>
              Instagram (opcional)
              <input
                value={form.instagram}
                onChange={(e) => setForm({ ...form, instagram: e.target.value })}
                placeholder="@seunegocio"
              />
            </label>
            <label>
              Site ou Portfólio (opcional)
              <input
                type="text"
                value={form.sitePortfolio}
                onChange={(e) => setForm({ ...form, sitePortfolio: e.target.value })}
                placeholder="seunegocio.com.br"
              />
            </label>

            <div className="card-actions-row">
              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={saving || processandoImagem}
              >
                {saving
                  ? 'Enviando...'
                  : editando
                    ? 'Salvar e reenviar para moderação'
                    : 'Enviar para moderação'}
              </button>
              {editando && (
                <button
                  type="button"
                  className="btn btn-ghost btn-full"
                  disabled={saving}
                  onClick={cancelarEdicao}
                >
                  Cancelar edição
                </button>
              )}
            </div>
          </form>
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
                    onAbrirServicos={(id) =>
                      setServicosAbertoId(servicosAbertoId === id ? null : id)
                    }
                    onAbrirAvaliacoes={(alvo) =>
                      setAvaliacaoAlvo({
                        tipo: 'EMPREENDEDOR',
                        id: alvo.id,
                        titulo: alvo.nomeNegocio,
                        subtitulo: `${alvo.ramoAtuacao} • ${alvo.localizacao}`,
                        donoUsuarioId: alvo.usuarioId
                      })
                    }
                    onSolicitarExclusao={(alvo, motivo) =>
                      setConfirmExclusaoEmp({ emp: alvo, motivo })
                    }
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

      {negociosAprovados.length > 0 && (
        <div className="panel reviews-tracking-panel">
          <div className="reviews-panel-header">
            <div className="reviews-panel-copy">
              <h2>Acompanhamento de Avaliações</h2>
              <p className="card-subtitle">
                Visualize notas e comentários recebidos nos seus negócios e serviços, ou solicite revisão à moderação.
              </p>
            </div>
            <span className="badge badge-ramo reviews-total-pill">
              {totalAvaliacoesRecebidas}{' '}
              {totalAvaliacoesRecebidas === 1 ? 'avaliação recebida' : 'avaliações recebidas'}
            </span>
          </div>

          {loadingAvaliacoes ? (
            <div className="state-box">Carregando resumo das avaliações...</div>
          ) : (
            <div className="stack-list">
              {negociosAprovados.map((emp) => {
                const resumo = resumosEmp[emp.id];
                const servicosDoNegocio = meusServicos.filter(
                  (s) => s.empreendedorId === emp.id
                );

                return (
                  <article key={`rev-emp-${emp.id}`} className="list-card review-track-card">
                    <div className="review-track-row">
                      <div className="review-track-info">
                        <strong>{emp.nomeNegocio}</strong>
                        <span className="small-meta">Negócio • {emp.ramoAtuacao}</span>
                      </div>
                      <div className="review-track-actions">
                        <RatingPill
                          resumo={resumo}
                          onClick={() =>
                            setAvaliacaoAlvo({
                              tipo: 'EMPREENDEDOR',
                              id: emp.id,
                              titulo: emp.nomeNegocio,
                              subtitulo: `${emp.ramoAtuacao} • ${emp.localizacao}`,
                              donoUsuarioId: emp.usuarioId
                            })
                          }
                        />
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            setAvaliacaoAlvo({
                              tipo: 'EMPREENDEDOR',
                              id: emp.id,
                              titulo: emp.nomeNegocio,
                              subtitulo: `${emp.ramoAtuacao} • ${emp.localizacao}`,
                              donoUsuarioId: emp.usuarioId
                            })
                          }
                        >
                          Ver comentários
                        </button>
                      </div>
                    </div>

                    {servicosDoNegocio.length > 0 && (
                      <div className="servicos-mini-list" style={{ marginTop: '0.75rem' }}>
                        {servicosDoNegocio.map((srv) => (
                          <div key={`rev-srv-${srv.id}`} className="servico-mini-item review-track-row">
                            <div className="review-track-info">
                              <strong>{srv.titulo}</strong>
                              <span className="small-meta">Serviço • {srv.categoria}</span>
                            </div>
                            <div className="review-track-actions">
                              <RatingPill
                                resumo={resumosSrv[srv.id]}
                                onClick={() =>
                                  setAvaliacaoAlvo({
                                    tipo: 'SERVICO',
                                    id: srv.id,
                                    titulo: srv.titulo,
                                    subtitulo: `${srv.nomeNegocio} • ${srv.categoria}`,
                                    donoUsuarioId: emp.usuarioId
                                  })
                                }
                              />
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() =>
                                  setAvaliacaoAlvo({
                                    tipo: 'SERVICO',
                                    id: srv.id,
                                    titulo: srv.titulo,
                                    subtitulo: `${srv.nomeNegocio} • ${srv.categoria}`,
                                    donoUsuarioId: emp.usuarioId
                                  })
                                }
                              >
                                Comentários
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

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
