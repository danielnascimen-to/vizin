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
import type { Servico, ServicoPayload } from '../types/api';
import { normalizeUrlWithHttps } from '../utils/contactHelpers';
import { mergeUnique } from '../utils/filterHelpers';
import { compressImageFile, sanitizeImageUrl } from '../utils/imageHelpers';
import { AutocompleteInput } from './AutocompleteInput';
import { ConfirmModal } from './ConfirmModal';

const CATEGORIAS_SUGERIDAS = [
  'Alimentação',
  'Gastronomia',
  'Confeitaria e Doces',
  'Manutenção e Reparos',
  'Costura e Moda',
  'Beleza e Estética',
  'Tecnologia e Informática',
  'Consultoria e Administração',
  'Aulas e Reforço',
  'Artesanato',
  'Bem-estar e Cuidados Pessoais',
  'Pet e Animais',
  'Eventos e Fotografia',
  'Serviços Gerais'
];

interface GerenciarServicosNegocioProps {
  empreendedorId: number;
  nomeNegocio: string;
}

interface ServicoFormState {
  titulo: string;
  categoria: string;
  preco: string;
  descricao: string;
  imagemUrl: string;
}

const INITIAL_FORM: ServicoFormState = {
  titulo: '',
  categoria: '',
  preco: '',
  descricao: '',
  imagemUrl: ''
};

function formatarPreco(valor?: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(Number(valor || 0));
}

export function GerenciarServicosNegocio({
  empreendedorId,
  nomeNegocio
}: GerenciarServicosNegocioProps) {
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [form, setForm] = useState<ServicoFormState>(INITIAL_FORM);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [excluindoId, setExcluindoId] = useState<number | null>(null);
  const [confirmExcluirSrv, setConfirmExcluirSrv] = useState<Servico | null>(null);
  const [processandoImagem, setProcessandoImagem] = useState(false);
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
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const carregar = useCallback(async () => {
    setLoading(true);
    setErro('');
    try {
      const res = await api.listarServicos({ empreendedorId, page: 0, size: 50 });
      setServicos(res?.content || []);
    } catch (err) {
      setErro(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [empreendedorId]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  function iniciarEdicao(srv: Servico) {
    setEditandoId(srv.id);
    setErro('');
    setCamposErro(null);
    setSucesso('');
    setForm({
      titulo: srv.titulo || '',
      categoria: srv.categoria || '',
      preco: String(srv.preco ?? '').replace('.', ','),
      descricao: srv.descricao || '',
      imagemUrl: srv.imagemUrl || ''
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function cancelarEdicao() {
    setEditandoId(null);
    setForm(INITIAL_FORM);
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
      setErro(getErrorMessage(err, 'Erro ao processar a foto do produto/serviço.'));
    } finally {
      setProcessandoImagem(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro('');
    setCamposErro(null);
    setSucesso('');

    if (!form.categoria.trim()) {
      setErro('Informe ou selecione uma categoria para o produto/serviço.');
      return;
    }

    const precoNormalizado = Number(form.preco.trim().replace(',', '.'));
    if (Number.isNaN(precoNormalizado) || precoNormalizado < 0) {
      setErro('Informe um preço válido (ex: 49,90 ou 0 para sob consulta).');
      return;
    }

    setSaving(true);
    try {
      const payload: ServicoPayload = {
        titulo: form.titulo.trim(),
        categoria: form.categoria.trim(),
        preco: Number(precoNormalizado.toFixed(2)),
        descricao: form.descricao.trim(),
        empreendedorId,
        imagemUrl: normalizeUrlWithHttps(form.imagemUrl)
      };

      if (editandoId) {
        await api.atualizarServico(editandoId, payload);
        setSucesso('Produto/serviço atualizado com sucesso!');
      } else {
        await api.criarServico(payload);
        setSucesso('Produto/serviço publicado no catálogo!');
      }

      setEditandoId(null);
      setForm(INITIAL_FORM);
      await carregar();
    } catch (err) {
      setErro(getErrorMessage(err));
      setCamposErro(err instanceof ApiError ? err.campos : null);
    } finally {
      setSaving(false);
    }
  }

  function handleExcluir(srv: Servico) {
    setConfirmExcluirSrv(srv);
  }

  async function confirmarExclusaoServico() {
    if (!confirmExcluirSrv) return;
    const srv = confirmExcluirSrv;
    setExcluindoId(srv.id);
    setErro('');
    setSucesso('');
    try {
      await api.deletarServico(srv.id);
      if (editandoId === srv.id) {
        cancelarEdicao();
      }
      setConfirmExcluirSrv(null);
      setSucesso(`"${srv.titulo}" removido do catálogo.`);
      await carregar();
    } catch (err) {
      setErro(getErrorMessage(err));
    } finally {
      setExcluindoId(null);
    }
  }

  const previewUrl = sanitizeImageUrl(form.imagemUrl);
  const isUploadedDataUrl = form.imagemUrl.startsWith('data:image/');

  return (
    <div className="servicos-manager">
      <div className="servicos-manager-header">
        <strong>Produtos e serviços de {nomeNegocio}</strong>
        <span className="small-meta">{servicos.length} cadastrado(s)</span>
      </div>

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

      {loading ? (
        <div className="chat-empty">Carregando serviços...</div>
      ) : servicos.length === 0 ? (
        <div className="chat-empty">
          Nenhum produto ou serviço publicado ainda. Cadastre o primeiro abaixo com foto!
        </div>
      ) : (
        <div className="servicos-mini-list">
          {servicos.map((srv) => {
            const thumb = sanitizeImageUrl(srv.imagemUrl);
            return (
              <div
                key={srv.id}
                className={
                  editandoId === srv.id
                    ? 'servico-mini-item servico-mini-item-editing'
                    : 'servico-mini-item'
                }
              >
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
                    <span className="price-tag">{formatarPreco(srv.preco)}</span>
                  </div>
                  <span className="small-meta">{srv.categoria}</span>
                  <p className="servico-mini-desc">{srv.descricao}</p>
                  <div className="servico-mini-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => iniciarEdicao(srv)}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={excluindoId === srv.id}
                      onClick={() => handleExcluir(srv)}
                    >
                      {excluindoId === srv.id ? 'Removendo...' : 'Excluir'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <form className="form-stack servico-inline-form" onSubmit={handleSubmit}>
        <div className="panel-title-row">
          <strong className="servico-form-heading">
            {editandoId ? 'Editando produto/serviço' : 'Novo produto ou serviço'}
          </strong>
          {editandoId && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={cancelarEdicao}
            >
              Cancelar edição
            </button>
          )}
        </div>

        <div className="image-upload-box">
          <div className="image-upload-header">
            <strong>Foto do produto ou serviço (opcional)</strong>
            <span className="field-hint">
              Aparece na capa do card no catálogo de Serviços.
            </span>
          </div>

          {previewUrl && (
            <div className="image-preview-wrap">
              <img
                src={previewUrl}
                alt="Pré-visualização do serviço"
                className="image-preview"
              />
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setForm((prev) => ({ ...prev, imagemUrl: '' }))}
              >
                Remover foto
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
                  : 'Enviar foto do produto/serviço'}
            </button>
            <span className="field-hint">PNG, JPG ou WebP</span>
          </div>

          <label className="image-url-label">
            Ou cole o link da foto (opcional)
            <input
              type="text"
              value={isUploadedDataUrl ? '' : form.imagemUrl}
              onChange={(e) => setForm({ ...form, imagemUrl: e.target.value })}
              placeholder={
                isUploadedDataUrl
                  ? 'Foto enviada do dispositivo (clique em Remover para usar link)'
                  : 'https://exemplo.com/foto-produto.jpg'
              }
              disabled={isUploadedDataUrl}
            />
          </label>
        </div>

        <label>
          Título do produto ou serviço
          <input
            required
            maxLength={120}
            value={form.titulo}
            onChange={(e) => setForm({ ...form, titulo: e.target.value })}
            placeholder="Ex: Bolo artesanal de cenoura ou Manutenção de notebook"
          />
        </label>

        <div className="servico-form-row">
          <label>
            Categoria
            <AutocompleteInput
              ariaLabel="Categoria do produto ou serviço"
              placeholder="Clique ou digite (ex: Gastronomia, Manutenção)"
              value={form.categoria}
              options={mergeUnique(servicos.map((s) => s.categoria), CATEGORIAS_SUGERIDAS)}
              onChange={(val) => setForm((prev) => ({ ...prev, categoria: val }))}
            />
          </label>
          <label>
            Preço (R$)
            <input
              required
              inputMode="decimal"
              value={form.preco}
              onChange={(e) => setForm({ ...form, preco: e.target.value })}
              placeholder="Ex: 49,90"
            />
          </label>
        </div>

        <label>
          Descrição
          <textarea
            required
            rows={3}
            maxLength={2000}
            value={form.descricao}
            onChange={(e) => setForm({ ...form, descricao: e.target.value })}
            placeholder="Descreva o que está incluso, prazo ou detalhes do produto/serviço..."
          />
        </label>

        <button
          type="submit"
          className="btn btn-primary btn-sm"
          disabled={saving || processandoImagem}
        >
          {saving
            ? 'Salvando...'
            : editandoId
              ? 'Salvar alterações do serviço'
              : 'Publicar produto / serviço'}
        </button>
      </form>
      <ConfirmModal
        open={Boolean(confirmExcluirSrv)}
        title="Confirmar exclusão de serviço"
        message={confirmExcluirSrv ? `Deseja realmente excluir "${confirmExcluirSrv.titulo}" do catálogo?` : ''}
        detail="Esta ação não poderá ser desfeita."
        danger
        loading={Boolean(excluindoId)}
        confirmLabel="Sim"
        cancelLabel="Não"
        onConfirm={confirmarExclusaoServico}
        onCancel={() => setConfirmExcluirSrv(null)}
      />
    </div>
  );
}
