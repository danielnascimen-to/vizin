import { useEffect, useState, type FormEvent } from 'react';
import type { Empreendedor, EmpreendedorPayload, TipoAtendimento } from '../types/api';
import { normalizeUrlWithHttps, TIPO_ATENDIMENTO_OPTIONS } from '../utils/contactHelpers';
import { geocodificarEndereco } from '../utils/geoHelpers';
import { AutocompleteInput } from './AutocompleteInput';
import { EnderecoPrivacidadeField } from './EnderecoPrivacidadeField';
import { ImageUploadField } from './ImageUploadField';

export interface EmpreendedorFormState {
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

const INITIAL_EMPREENDEDOR_FORM: EmpreendedorFormState = {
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

function buildInitialValues(
  editando: Empreendedor | null,
  initialValues?: EmpreendedorFormState
): EmpreendedorFormState {
  if (initialValues) return initialValues;
  if (!editando) return INITIAL_EMPREENDEDOR_FORM;
  return {
    nome: editando.nome || '',
    nomeNegocio: editando.nomeNegocio || '',
    ramoAtuacao: editando.ramoAtuacao || '',
    telefone: editando.telefone || '',
    email: editando.email || '',
    localizacao: editando.localizacao || 'Niterói/RJ',
    enderecoCompleto: editando.enderecoCompleto || '',
    exibirEnderecoCompleto: Boolean(editando.exibirEnderecoCompleto),
    latitude: typeof editando.latitude === 'number' ? editando.latitude : null,
    longitude: typeof editando.longitude === 'number' ? editando.longitude : null,
    tipoAtendimento: editando.tipoAtendimento || 'PRESENCIAL',
    instagram: editando.instagram || '',
    sitePortfolio: editando.sitePortfolio || '',
    imagemUrl: editando.imagemUrl || ''
  };
}

interface EmpreendedorFormProps {
  editando: Empreendedor | null;
  initialValues?: EmpreendedorFormState;
  onSubmit: (payload: EmpreendedorPayload) => Promise<boolean>;
  onCancel: () => void;
  onError: (message: string) => void;
  ramoOptions: string[];
  localizacaoOptions: string[];
}

export function EmpreendedorForm({
  editando,
  initialValues,
  onSubmit,
  onCancel,
  onError,
  ramoOptions,
  localizacaoOptions
}: EmpreendedorFormProps) {
  const [form, setForm] = useState<EmpreendedorFormState>(() =>
    buildInitialValues(editando, initialValues)
  );
  const [saving, setSaving] = useState(false);
  const [processandoImagem, setProcessandoImagem] = useState(false);
  const [resetCount, setResetCount] = useState(0);

  useEffect(() => {
    setForm(buildInitialValues(editando, initialValues));
  }, [editando, initialValues]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.ramoAtuacao.trim()) {
      onError('Selecione ou informe o ramo de atuação do seu negócio.');
      return;
    }
    if (!form.localizacao.trim()) {
      onError('Selecione ou informe a localização (bairro/cidade) do seu negócio.');
      return;
    }

    const enderecoLimpo = form.enderecoCompleto.trim();
    if (form.exibirEnderecoCompleto && !enderecoLimpo) {
      onError('Informe o endereço completo (rua e número) ou selecione a opção "Apenas bairro".');
      return;
    }

    setSaving(true);
    try {
      let latFinal = form.latitude;
      let lngFinal = form.longitude;

      if (form.exibirEnderecoCompleto && enderecoLimpo && (latFinal === null || lngFinal === null)) {
        const geo = await geocodificarEndereco(enderecoLimpo, form.localizacao);
        if (geo) {
          latFinal = geo.lat;
          lngFinal = geo.lng;
        }
      }

      const payload: EmpreendedorPayload = {
        ...form,
        enderecoCompleto: form.exibirEnderecoCompleto ? enderecoLimpo || null : null,
        exibirEnderecoCompleto: form.exibirEnderecoCompleto,
        latitude: form.exibirEnderecoCompleto ? latFinal : null,
        longitude: form.exibirEnderecoCompleto ? lngFinal : null,
        instagram: form.instagram.trim() || null,
        sitePortfolio: normalizeUrlWithHttps(form.sitePortfolio),
        imagemUrl: normalizeUrlWithHttps(form.imagemUrl)
      };

      const ok = await onSubmit(payload);
      if (ok) {
        setForm(INITIAL_EMPREENDEDOR_FORM);
        setResetCount((c) => c + 1);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="form-stack" onSubmit={handleSubmit}>
      <ImageUploadField
        value={form.imagemUrl}
        onChange={(imagemUrl) => setForm((prev) => ({ ...prev, imagemUrl }))}
        onError={onError}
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
          options={ramoOptions}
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
          options={localizacaoOptions}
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

      <EnderecoPrivacidadeField
        resetKey={`${editando?.id ?? 'novo'}-${resetCount}`}
        localizacao={form.localizacao}
        enderecoCompleto={form.enderecoCompleto}
        exibirEnderecoCompleto={form.exibirEnderecoCompleto}
        latitude={form.latitude}
        longitude={form.longitude}
        onChangeModo={(exibirEnderecoCompleto) =>
          setForm((prev) => ({
            ...prev,
            exibirEnderecoCompleto,
            ...(exibirEnderecoCompleto
              ? {}
              : { enderecoCompleto: '', latitude: null, longitude: null })
          }))
        }
        onChangeEndereco={(enderecoCompleto) =>
          setForm((prev) => ({
            ...prev,
            enderecoCompleto,
            latitude: null,
            longitude: null
          }))
        }
        onChangeCoords={(latitude, longitude) =>
          setForm((prev) => ({ ...prev, latitude, longitude }))
        }
      />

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
            onClick={onCancel}
          >
            Cancelar edição
          </button>
        )}
      </div>
    </form>
  );
}
