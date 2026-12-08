import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { api, getErrorMessage } from '../services/api';
import type { Curso, CursoPayload, PaginaResponse } from '../types/api';
import { normalizeUrlWithHttps } from '../utils/contactHelpers';
import { mergeUnique } from '../utils/filterHelpers';
import { AutocompleteInput } from './AutocompleteInput';
import { ConfirmModal } from './ConfirmModal';
import { Pagination } from './Pagination';

const CATEGORIAS_CURSO_SUGERIDAS = [
  'Gestão Financeira',
  'Marketing Digital',
  'Empreendedorismo',
  'Vendas',
  'Tecnologia',
  'Atendimento ao Cliente',
  'Finanças',
  'Gestão'
];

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

export function CatalogoCursos() {
  const { isAdmin, isAdminPrincipal } = useAuth();
  const toast = useToast();

  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('');
  const [filtros, setFiltros] = useState({ busca: '', categoria: '' });
  const [page, setPage] = useState(0);
  const [dados, setDados] = useState<PaginaResponse<Curso>>({
    content: [],
    page: 0,
    totalPages: 0,
    totalElements: 0
  });
  const [sugestoes, setSugestoes] = useState({
    busca: CATEGORIAS_CURSO_SUGERIDAS,
    categoria: CATEGORIAS_CURSO_SUGERIDAS
  });
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  // Gestão / solicitação de curso
  const [formAberto, setFormAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState<CursoFormState>(INITIAL_CURSO_FORM);
  const [salvandoCurso, setSalvandoCurso] = useState(false);

  const [cursoExcluirAlvo, setCursoExcluirAlvo] = useState<Curso | null>(null);
  const [motivoExclusaoCurso, setMotivoExclusaoCurso] = useState('');
  const [cursoSolicitandoExclusaoId, setCursoSolicitandoExclusaoId] = useState<number | null>(null);
  const [processandoExclusao, setProcessandoExclusao] = useState(false);

  const carregarCursos = useCallback(async () => {
    setLoading(true);
    setErro('');
    try {
      const res = await api.listarCursos({
        busca: filtros.busca,
        categoria: filtros.categoria,
        page,
        size: 12
      });
      setDados(res);
    } catch (err) {
      const msg = getErrorMessage(err);
      setErro(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [filtros, page, toast]);

  useEffect(() => {
    let ativo = true;
    api
      .listarCursos({ page: 0, size: 50 })
      .then((res) => {
        if (!ativo) return;
        const itens = res?.content || [];
        const titulos = itens.map((c) => c.titulo);
        const instrutores = itens.map((c) => c.instrutor);
        const categoriasReais = itens.map((c) => c.categoria);

        setSugestoes({
          busca: mergeUnique(titulos, instrutores, categoriasReais, CATEGORIAS_CURSO_SUGERIDAS),
          categoria: mergeUnique(categoriasReais, CATEGORIAS_CURSO_SUGERIDAS)
        });
      })
      .catch(() => {});

    return () => {
      ativo = false;
    };
  }, [dados.totalElements]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFiltros((prev) => {
        if (prev.busca === busca && prev.categoria === categoria) {
          return prev;
        }
        setPage(0);
        return { busca, categoria };
      });
    }, 350);

    return () => clearTimeout(timer);
  }, [busca, categoria]);

  useEffect(() => {
    carregarCursos();
  }, [carregarCursos]);

  function aplicarImediato(proximo: { busca: string; categoria: string }) {
    setPage(0);
    setFiltros(proximo);
  }

  function fecharFormularioCurso() {
    setFormAberto(false);
    setEditandoId(null);
    setForm(INITIAL_CURSO_FORM);
  }

  function abrirNovoCurso() {
    setEditandoId(null);
    setForm(INITIAL_CURSO_FORM);
    setFormAberto(true);
  }

  function iniciarEdicaoCurso(curso: Curso) {
    setEditandoId(curso.id);
    setForm({
      titulo: curso.titulo,
      instrutor: curso.instrutor,
      cargaHoraria: String(curso.cargaHoraria),
      categoria: curso.categoria,
      linkAcesso: curso.linkAcesso,
      descricao: curso.descricao,
      motivo: ''
    });
    setFormAberto(true);
  }

  async function handleSalvarCurso(e: FormEvent<HTMLFormElement>) {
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

    setSalvandoCurso(true);
    try {
      if (isAdminPrincipal) {
        if (editandoId !== null) {
          await api.atualizarCurso(editandoId, payload);
          toast.success(`Curso "${payload.titulo}" atualizado.`);
        } else {
          await api.criarCurso(payload);
          toast.success(`Curso "${payload.titulo}" publicado no catálogo!`);
        }
        fecharFormularioCurso();
        await carregarCursos();
      } else {
        await api.solicitarCriarCursoMaster({
          ...payload,
          motivo: form.motivo.trim() || undefined
        });
        toast.success(
          `Solicitação de cadastro do curso "${payload.titulo}" enviada para aprovação do Admin Master.`
        );
        fecharFormularioCurso();
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSalvandoCurso(false);
    }
  }

  async function confirmarExclusaoCurso() {
    if (!cursoExcluirAlvo) return;
    setProcessandoExclusao(true);
    try {
      if (isAdminPrincipal) {
        await api.deletarCurso(cursoExcluirAlvo.id);
        toast.success(`Curso "${cursoExcluirAlvo.titulo}" excluído do catálogo.`);
        if (editandoId === cursoExcluirAlvo.id) {
          fecharFormularioCurso();
        }
        setCursoExcluirAlvo(null);
        await carregarCursos();
      } else {
        await api.solicitarExcluirCursoMaster(
          cursoExcluirAlvo.id,
          motivoExclusaoCurso.trim() || undefined
        );
        toast.success(
          `Solicitação de exclusão do curso "${cursoExcluirAlvo.titulo}" enviada para aprovação do Admin Master.`
        );
        setCursoExcluirAlvo(null);
        setCursoSolicitandoExclusaoId(null);
        setMotivoExclusaoCurso('');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
      setCursoExcluirAlvo(null);
    } finally {
      setProcessandoExclusao(false);
    }
  }

  const temFiltroAtivo = Boolean(busca || categoria);
  const editandoCurso = editandoId !== null;

  return (
    <section className="section">
      <div className="section-header">
        <div>
          <h1>Cursos e Capacitação</h1>
          <p>Trilhas gratuitas e materiais de apoio para impulsionar pequenos negócios.</p>
        </div>
        {isAdmin && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (formAberto) {
                fecharFormularioCurso();
              } else {
                abrirNovoCurso();
              }
            }}
          >
            {formAberto
              ? 'Fechar formulário'
              : isAdminPrincipal
                ? '+ Cadastrar curso'
                : '+ Solicitar cadastro de curso'}
          </button>
        )}
      </div>

      {isAdmin && formAberto && (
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
          <form className="form-stack" onSubmit={handleSalvarCurso}>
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
                  options={sugestoes.categoria}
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
              <button type="submit" className="btn btn-primary" disabled={salvandoCurso}>
                {salvandoCurso
                  ? editandoCurso
                    ? 'Salvando...'
                    : 'Enviando...'
                  : editandoCurso
                    ? 'Salvar alterações'
                    : isAdminPrincipal
                      ? 'Publicar curso'
                      : 'Enviar para aprovação do Master'}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={fecharFormularioCurso}
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      <form
        className="filter-bar filter-bar-3"
        onSubmit={(e) => {
          e.preventDefault();
          aplicarImediato({ busca, categoria });
        }}
      >
        <AutocompleteInput
          placeholder="Buscar por título, instrutor ou tema..."
          value={busca}
          options={sugestoes.busca}
          onChange={setBusca}
          onSelect={(val) => aplicarImediato({ busca: val, categoria })}
        />
        <AutocompleteInput
          placeholder="Filtrar por categoria (clique para ver temas)"
          value={categoria}
          options={sugestoes.categoria}
          onChange={setCategoria}
          onSelect={(val) => aplicarImediato({ busca, categoria: val })}
        />
        <div className="filter-actions">
          <button
            type="button"
            className={temFiltroAtivo ? 'btn btn-clear-active' : 'btn btn-ghost'}
            disabled={!temFiltroAtivo}
            onClick={() => {
              setBusca('');
              setCategoria('');
              aplicarImediato({ busca: '', categoria: '' });
            }}
          >
            {temFiltroAtivo ? '✕ Limpar' : 'Limpar'}
          </button>
        </div>
      </form>

      {erro && <div className="alert alert-error">{erro}</div>}

      {loading ? (
        <div className="state-box">Filtrando cursos...</div>
      ) : dados.content.length === 0 ? (
        <div className="state-box">Nenhum curso encontrado.</div>
      ) : (
        <>
          <div className="card-grid">
            {dados.content.map((curso) => (
              <article key={curso.id} className="card">
                <div className="card-top">
                  <span className="badge badge-ramo">{curso.categoria}</span>
                  <span className="badge badge-neutral">{curso.cargaHoraria}h</span>
                </div>
                <h2 className="card-title">{curso.titulo}</h2>
                <p className="card-subtitle">Instrutor: {curso.instrutor}</p>
                <p className="card-desc">{curso.descricao}</p>

                {!isAdminPrincipal && cursoSolicitandoExclusaoId === curso.id && (
                  <div className="review-request-box" style={{ marginBottom: '0.75rem' }}>
                    <textarea
                      rows={2}
                      maxLength={400}
                      placeholder="Motivo da exclusão para o Admin Master (opcional)..."
                      value={motivoExclusaoCurso}
                      onChange={(e) => setMotivoExclusaoCurso(e.target.value)}
                    />
                    <div className="review-form-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setCursoSolicitandoExclusaoId(null);
                          setMotivoExclusaoCurso('');
                        }}
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setCursoExcluirAlvo(curso)}
                      >
                        Enviar pedido
                      </button>
                    </div>
                  </div>
                )}

                <div className="card-footer card-footer-compact">
                  <a
                    className="btn btn-secondary"
                    href={curso.linkAcesso}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Acessar curso
                  </a>
                  {isAdminPrincipal && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => iniciarEdicaoCurso(curso)}
                    >
                      Editar
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => {
                        if (isAdminPrincipal) {
                          setCursoExcluirAlvo(curso);
                        } else {
                          setCursoSolicitandoExclusaoId(
                            cursoSolicitandoExclusaoId === curso.id ? null : curso.id
                          );
                          setMotivoExclusaoCurso('');
                        }
                      }}
                    >
                      {isAdminPrincipal ? 'Excluir' : 'Solicitar exclusão'}
                    </button>
                  )}
                </div>
              </article>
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

      <ConfirmModal
        open={Boolean(cursoExcluirAlvo)}
        title={
          isAdminPrincipal
            ? 'Confirmar exclusão de curso'
            : 'Confirmar solicitação de exclusão'
        }
        message={
          cursoExcluirAlvo
            ? isAdminPrincipal
              ? `Deseja excluir definitivamente o curso "${cursoExcluirAlvo.titulo}"?`
              : `Enviar solicitação ao Admin Master para excluir o curso "${cursoExcluirAlvo.titulo}"?`
            : ''
        }
        detail={
          isAdminPrincipal
            ? 'O curso será removido imediatamente do catálogo.'
            : 'A exclusão só será efetivada após aprovação do Admin Master.'
        }
        danger
        loading={processandoExclusao}
        confirmLabel="Sim"
        cancelLabel="Não"
        onConfirm={confirmarExclusaoCurso}
        onCancel={() => setCursoExcluirAlvo(null)}
      />
    </section>
  );
}
