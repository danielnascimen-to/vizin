import { useToast } from '../context/useToast';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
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
  StatusModeracao,
  TipoAtendimento,
  TipoAvaliacao
} from '../types/api';
import {
  buildInstagramLink,
  formatTipoAtendimento,
  normalizeUrlWithHttps,
  sanitizeExternalUrl,
  TIPO_ATENDIMENTO_OPTIONS
} from '../utils/contactHelpers';
import { mergeUnique } from '../utils/filterHelpers';
import { compressImageFile, sanitizeImageUrl } from '../utils/imageHelpers';
import { geocodificarEndereco } from '../utils/geoHelpers';
import { LOCALIZACOES_NITEROI_REGIAO } from '../utils/locationOptions';
import { AutocompleteInput } from './AutocompleteInput';
import { AvaliacoesModal, RatingPill } from './AvaliacoesModal';
import { ChatModeracao } from './ChatModeracao';
import { ConfirmModal } from './ConfirmModal';
import { GerenciarServicosNegocio } from './GerenciarServicosNegocio';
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

function statusBadgeClass(status: StatusModeracao): string {
  if (status === 'APROVADO') return 'badge badge-approved';
  if (status === 'REJEITADO') return 'badge badge-rejected';
  return 'badge badge-pending';
}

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
  const [solicitandoExclusaoEmpId, setSolicitandoExclusaoEmpId] = useState<number | null>(null);
  const [motivoExclusaoNegocio, setMotivoExclusaoNegocio] = useState('');
  const [confirmExclusaoEmp, setConfirmExclusaoEmp] = useState<Empreendedor | null>(null);
  const [enviandoExclusaoEmp, setEnviandoExclusaoEmp] = useState(false);
  const [confirmExclusaoDiretaEmp, setConfirmExclusaoDiretaEmp] = useState<Empreendedor | null>(null);
  const [excluindoDiretoEmp, setExcluindoDiretoEmp] = useState(false);

  const formPanelRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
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
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setProcessandoImagem(true);
    setErro('');
    try {
      const optimized = await compressImageFile(file);
      setForm((prev) => ({ ...prev, imagemUrl: optimized }));
    } catch (err) {
      setErro(getErrorMessage(err, 'Erro ao processar a imagem.'));
    } finally {
      setProcessandoImagem(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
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
    const motivo = motivoExclusaoNegocio.trim();
    if (!motivo) {
      setErro('Informe o motivo da exclusão do negócio.');
      setConfirmExclusaoEmp(null);
      return;
    }
    setEnviandoExclusaoEmp(true);
    setErro('');
    setSucesso('');
    try {
      await api.solicitarExclusaoNegocio(confirmExclusaoEmp.id, motivo);
      setSolicitandoExclusaoEmpId(null);
      setMotivoExclusaoNegocio('');
      setConfirmExclusaoEmp(null);
      setSucesso(
        `Solicitação de exclusão de "${confirmExclusaoEmp.nomeNegocio}" enviada para aprovação da moderação.`
      );
      await carregar(page);
    } catch (err) {
      setErro(getErrorMessage(err));
      setConfirmExclusaoEmp(null);
    } finally {
      setEnviandoExclusaoEmp(false);
    }
  }

  const previewUrl = sanitizeImageUrl(normalizeUrlWithHttps(form.imagemUrl));
  const isUploadedDataUrl = form.imagemUrl.startsWith('data:image/');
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
            <div className="image-upload-box">
              <div className="image-upload-header">
                <strong>Logo, foto do negócio ou imagem do serviço (opcional)</strong>
                <span className="field-hint">
                  Aparece no carrossel de destaques e na capa do seu card no Mural.
                </span>
              </div>

              {previewUrl && (
                <div className="image-preview-wrap">
                  <img
                    src={previewUrl}
                    alt="Pré-visualização da imagem do negócio"
                    className="image-preview"
                  />
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setForm((prev) => ({ ...prev, imagemUrl: '' }))}
                  >
                    Remover imagem
                  </button>
                </div>
              )}

              <div className="image-upload-actions">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="file-input-hidden"
                  onChange={handleFileChange}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={processandoImagem}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {processandoImagem
                    ? 'Otimizando foto...'
                    : previewUrl
                      ? 'Trocar foto do dispositivo'
                      : 'Enviar foto do dispositivo'}
                </button>
                <span className="field-hint">PNG, JPG ou WebP (otimizado automaticamente)</span>
              </div>

              <label className="image-url-label">
                Ou cole o link de uma imagem (opcional)
                <input
                  type="text"
                  value={isUploadedDataUrl ? '' : form.imagemUrl}
                  onChange={(e) => setForm({ ...form, imagemUrl: e.target.value })}
                  placeholder={
                    isUploadedDataUrl
                      ? 'Foto enviada do dispositivo (clique em Remover para usar link)'
                      : 'https://exemplo.com/foto-do-negocio.jpg'
                  }
                  disabled={isUploadedDataUrl}
                />
              </label>
            </div>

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
                {dados.content.map((emp) => {
                  const insta = buildInstagramLink(emp.instagram);
                  const siteUrl = sanitizeExternalUrl(emp.sitePortfolio);
                  const imgUrl = sanitizeImageUrl(emp.imagemUrl);
                  const emEdicao = editando?.id === emp.id;

                  return (
                    <article
                      key={emp.id}
                      className={emEdicao ? 'list-card list-card-editing' : 'list-card'}
                    >
                      <div className="list-card-media-row">
                        {imgUrl && (
                          <img
                            src={imgUrl}
                            alt={`Foto de ${emp.nomeNegocio}`}
                            className="list-card-thumb"
                          />
                        )}
                        <div className="list-card-body">
                          <div className="card-top">
                            <strong>{emp.nomeNegocio}</strong>
                            <span className={statusBadgeClass(emp.status)}>{emp.status}</span>
                          </div>
                          <p className="card-subtitle">
                            {emp.ramoAtuacao} • {formatTipoAtendimento(emp.tipoAtendimento)} •{' '}
                            {emp.localizacao}
                          </p>
                          <p className="small-meta">
                            {emp.telefone} • {emp.email}
                          </p>
                        </div>
                      </div>
                      {(insta || siteUrl) && (
                        <div className="social-links social-links-compact">
                          {insta && (
                            <a
                              href={insta.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="link-pill"
                            >
                              {insta.handle}
                            </a>
                          )}
                          {siteUrl && (
                            <a
                              href={siteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="link-pill"
                            >
                              Portfólio / Site ↗
                            </a>
                          )}
                        </div>
                      )}
                      {emp.status === 'REJEITADO' && emp.motivoRejeicao && (
                        <div className="rejection-box">
                          <strong>Motivo da rejeição:</strong> {emp.motivoRejeicao}
                        </div>
                      )}
                      <div className="list-card-actions">
                        <button
                          type="button"
                          className={
                            emp.status === 'REJEITADO'
                              ? 'btn btn-primary btn-sm'
                              : 'btn btn-secondary btn-sm'
                          }
                          onClick={() => iniciarEdicao(emp)}
                        >
                          {emp.status === 'REJEITADO'
                            ? 'Corrigir e reenviar'
                            : 'Editar cadastro'}
                        </button>
                        {emp.status === 'APROVADO' && (
                          <>
                            <button
                              type="button"
                              className={
                                servicosAbertoId === emp.id
                                  ? 'btn btn-primary btn-sm'
                                  : 'btn btn-secondary btn-sm'
                              }
                              onClick={() =>
                                setServicosAbertoId(servicosAbertoId === emp.id ? null : emp.id)
                              }
                            >
                              {servicosAbertoId === emp.id
                                ? 'Fechar produtos/serviços'
                                : 'Produtos / Serviços'}
                            </button>
                            <RatingPill
                              resumo={resumosEmp[emp.id]}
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
                          </>
                        )}
                        <button
                          type="button"
                          className={
                            unreadMap[emp.id]
                              ? 'btn btn-notif btn-sm'
                              : 'btn btn-ghost btn-sm'
                          }
                          onClick={() =>
                            setChatAbertoId(chatAbertoId === emp.id ? null : emp.id)
                          }
                        >
                          {chatAbertoId === emp.id ? 'Fechar mensagens' : 'Mensagens com admin'}
                          {unreadMap[emp.id] && <span className="notif-badge">Nova</span>}
                        </button>
                        {emp.status !== 'APROVADO' ? (
                          <button
                            type="button"
                            className="btn-link-danger"
                            onClick={() => {
                              setErro('');
                              setConfirmExclusaoDiretaEmp(emp);
                            }}
                          >
                            Excluir
                          </button>
                        ) : exclusoesNegocio.some(
                          (s) => s.empreendedorId === emp.id && s.status === 'PENDENTE'
                        ) ? (
                          <span className="badge badge-pending">Exclusão em análise</span>
                        ) : (
                          <button
                            type="button"
                            className="btn-link-danger"
                            onClick={() => {
                              setSolicitandoExclusaoEmpId(
                                solicitandoExclusaoEmpId === emp.id ? null : emp.id
                              );
                              setMotivoExclusaoNegocio('');
                              setErro('');
                            }}
                          >
                            {solicitandoExclusaoEmpId === emp.id ? 'Cancelar' : 'Solicitar exclusão'}
                          </button>
                        )}
                      </div>
                      {emp.status === 'APROVADO' && solicitandoExclusaoEmpId === emp.id && (
                        <div className="review-request-box">
                          <textarea
                            rows={2}
                            maxLength={400}
                            placeholder="Explique ao administrador por que deseja excluir este negócio..."
                            value={motivoExclusaoNegocio}
                            onChange={(e) => setMotivoExclusaoNegocio(e.target.value)}
                          />
                          <div className="review-form-actions">
                            <span className="small-meta">{motivoExclusaoNegocio.length}/400</span>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => {
                                if (!motivoExclusaoNegocio.trim()) {
                                  setErro('Informe o motivo antes de enviar a solicitação de exclusão.');
                                  return;
                                }
                                setConfirmExclusaoEmp(emp);
                              }}
                            >
                              Enviar para aprovação do Admin
                            </button>
                          </div>
                        </div>
                      )}
                      {servicosAbertoId === emp.id && emp.status === 'APROVADO' && (
                        <GerenciarServicosNegocio
                          empreendedorId={emp.id}
                          nomeNegocio={emp.nomeNegocio}
                        />
                      )}
                      {chatAbertoId === emp.id && (
                        <ChatModeracao
                          empreendedorId={emp.id}
                          onMensagensLidas={onMarcarLida}
                          placeholder="Tire dúvidas ou envie esclarecimentos para a moderação..."
                        />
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
            ? `Enviar pedido para excluir o negócio "${confirmExclusaoEmp.nomeNegocio}"?`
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
