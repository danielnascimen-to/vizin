import { useEffect, useState, type FormEvent } from 'react';
import { useToast } from '../context/useToast';
import type { Curso, CursoPayload } from '../types/api';
import { normalizeUrlWithHttps } from '../utils/contactHelpers';
import { AutocompleteInput } from './AutocompleteInput';

interface CursoFormState {
  titulo: string;
  instrutor: string;
  cargaHoraria: string;
  categoria: string;
  linkAcesso: string;
  descricao: string;
  motivo: string;
}

const INITIAL_CURSO_FORM: CursoFormState = {
  titulo: '',
  instrutor: '',
  cargaHoraria: '4',
  categoria: '',
  linkAcesso: '',
  descricao: '',
  motivo: ''
};

function toFormState(editando: Curso | null): CursoFormState {
  if (!editando) return INITIAL_CURSO_FORM;
  return {
    titulo: editando.titulo,
    instrutor: editando.instrutor,
    cargaHoraria: String(editando.cargaHoraria),
    categoria: editando.categoria,
    linkAcesso: editando.linkAcesso,
    descricao: editando.descricao,
    motivo: ''
  };
}

interface CursoFormProps {
  isAdminPrincipal: boolean;
  editando: Curso | null;
  categoriaOptions: string[];
  salvando: boolean;
  onSubmit: (payload: CursoPayload, motivo?: string) => Promise<void>;
  onCancel: () => void;
}

export function CursoForm({
  isAdminPrincipal,
  editando,
  categoriaOptions,
  salvando,
  onSubmit,
  onCancel
}: CursoFormProps) {
  const toast = useToast();
  const [form, setForm] = useState<CursoFormState>(() => toFormState(editando));

  useEffect(() => {
    setForm(toFormState(editando));
  }, [editando]);

  const editandoCurso = editando !== null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const carga = Number(form.cargaHoraria);
    if (!form.categoria.trim()) {
      toast.error('Informe ou selecione a categoria do curso.');
      return;
    }
    if (Number.isNaN(carga) || carga < 1 || carga > 1000) {
      toast.error('Informe uma carga horária válida entre 1 e 1000 horas.');
      return;
    }
    const link = normalizeUrlWithHttps(form.linkAcesso);
    if (!link) {
      toast.error('Informe um link de acesso válido para o curso.');
      return;
    }

    const payload: CursoPayload = {
      titulo: form.titulo.trim(),
      descricao: form.descricao.trim(),
      instrutor: form.instrutor.trim(),
      cargaHoraria: carga,
      categoria: form.categoria.trim(),
      linkAcesso: link
    };

    await onSubmit(payload, form.motivo.trim() || undefined);
  }

  return (
    <div className="panel" style={{ marginBottom: '1.25rem' }}>
      <div className="panel-title-row">
        <h2>
          {editandoCurso
            ? 'Editando curso'
            : isAdminPrincipal
              ? 'Novo curso no catálogo'
              : 'Solicitar cadastro de curso (aprovação do Master)'}
        </h2>
      </div>
      {!isAdminPrincipal && (
        <div className="alert alert-warning">
          O curso será publicado automaticamente assim que o <strong>Admin Master</strong>{' '}
          aprovar sua solicitação.
        </div>
      )}
      <form className="form-stack" onSubmit={handleSubmit}>
        <label>
          Título do curso
          <input
            required
            maxLength={150}
            value={form.titulo}
            onChange={(e) => setForm({ ...form, titulo: e.target.value })}
            placeholder="Ex: Fluxo de Caixa para Pequenos Negócios"
          />
        </label>
        <div className="servico-form-row">
          <label>
            Instrutor / Instituição
            <input
              required
              maxLength={120}
              value={form.instrutor}
              onChange={(e) => setForm({ ...form, instrutor: e.target.value })}
              placeholder="Ex: Sebrae / Prof. João Silva"
            />
          </label>
          <label>
            Carga horária (horas)
            <input
              type="number"
              required
              min={1}
              max={1000}
              value={form.cargaHoraria}
              onChange={(e) => setForm({ ...form, cargaHoraria: e.target.value })}
            />
          </label>
        </div>
        <div className="servico-form-row">
          <label>
            Categoria
            <AutocompleteInput
              ariaLabel="Categoria do curso"
              placeholder="Clique ou digite a categoria..."
              value={form.categoria}
              options={categoriaOptions}
              onChange={(val) => setForm((prev) => ({ ...prev, categoria: val }))}
            />
          </label>
          <label>
            Link de acesso
            <input
              type="text"
              required
              maxLength={255}
              value={form.linkAcesso}
              onChange={(e) => setForm({ ...form, linkAcesso: e.target.value })}
              placeholder="sebrae.com.br/cursos"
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
            placeholder="Resuma o conteúdo e para quem o curso é indicado..."
          />
        </label>
        {!isAdminPrincipal && (
          <label>
            Observação para o Admin Master (opcional)
            <input
              type="text"
              maxLength={400}
              value={form.motivo}
              onChange={(e) => setForm({ ...form, motivo: e.target.value })}
              placeholder="Ex: Curso gratuito oficial indicado para MEIs..."
            />
          </label>
        )}
        <div className="card-actions-row">
          <button type="submit" className="btn btn-primary" disabled={salvando}>
            {salvando
              ? editandoCurso
                ? 'Salvando...'
                : 'Enviando...'
              : editandoCurso
                ? 'Salvar alterações'
                : isAdminPrincipal
                  ? 'Publicar curso'
                  : 'Enviar para aprovação do Master'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
