import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { api, getErrorMessage } from '../services/api';
import type { Curso, CursoPayload, PaginaResponse } from '../types/api';
import { mergeUnique } from '../utils/filterHelpers';
import { AutocompleteInput } from './AutocompleteInput';
import { ConfirmModal } from './ConfirmModal';
import { CursoCard } from './CursoCard';
import { CursoForm } from './CursoForm';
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

  const [formAberto, setFormAberto] = useState(false);
  const [cursoEditando, setCursoEditando] = useState<Curso | null>(null);
  const [salvandoCurso, setSalvandoCurso] = useState(false);

  const [exclusaoAlvo, setExclusaoAlvo] = useState<{ curso: Curso; motivo?: string } | null>(null);
  const [exclusaoResetKey, setExclusaoResetKey] = useState(0);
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
    setCursoEditando(null);
  }

  function abrirNovoCurso() {
    setCursoEditando(null);
    setFormAberto(true);
  }

  function iniciarEdicaoCurso(curso: Curso) {
    setCursoEditando(curso);
    setFormAberto(true);
  }

  async function handleSalvarCurso(payload: CursoPayload, motivo?: string) {
    setSalvandoCurso(true);
    try {
      if (isAdminPrincipal) {
        if (cursoEditando) {
          await api.atualizarCurso(cursoEditando.id, payload);
          toast.success(`Curso "${payload.titulo}" atualizado.`);
        } else {
          await api.criarCurso(payload);
          toast.success(`Curso "${payload.titulo}" publicado no catálogo!`);
        }
        fecharFormularioCurso();
        await carregarCursos();
      } else {
        await api.solicitarCriarCursoMaster({ ...payload, motivo });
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
    if (!exclusaoAlvo) return;
    const { curso, motivo } = exclusaoAlvo;
    setProcessandoExclusao(true);
    try {
      if (isAdminPrincipal) {
        await api.deletarCurso(curso.id);
        toast.success(`Curso "${curso.titulo}" excluído do catálogo.`);
        if (cursoEditando?.id === curso.id) {
          fecharFormularioCurso();
        }
        setExclusaoAlvo(null);
        await carregarCursos();
      } else {
        await api.solicitarExcluirCursoMaster(curso.id, motivo);
        toast.success(
          `Solicitação de exclusão do curso "${curso.titulo}" enviada para aprovação do Admin Master.`
        );
        setExclusaoAlvo(null);
        setExclusaoResetKey((k) => k + 1);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
      setExclusaoAlvo(null);
    } finally {
      setProcessandoExclusao(false);
    }
  }

  const temFiltroAtivo = Boolean(busca || categoria);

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
            onClick={() => (formAberto ? fecharFormularioCurso() : abrirNovoCurso())}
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
        <CursoForm
          isAdminPrincipal={isAdminPrincipal}
          editando={cursoEditando}
          categoriaOptions={sugestoes.categoria}
          salvando={salvandoCurso}
          onSubmit={handleSalvarCurso}
          onCancel={fecharFormularioCurso}
        />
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
              <CursoCard
                key={curso.id}
                curso={curso}
                isAdmin={isAdmin}
                isAdminPrincipal={isAdminPrincipal}
                exclusaoResetKey={exclusaoResetKey}
                onEditar={iniciarEdicaoCurso}
                onExcluirDireto={(alvo) => setExclusaoAlvo({ curso: alvo })}
                onSolicitarExclusao={(alvo, motivo) => setExclusaoAlvo({ curso: alvo, motivo })}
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

      <ConfirmModal
        open={Boolean(exclusaoAlvo)}
        title={
          isAdminPrincipal
            ? 'Confirmar exclusão de curso'
            : 'Confirmar solicitação de exclusão'
        }
        message={
          exclusaoAlvo
            ? isAdminPrincipal
              ? `Deseja excluir definitivamente o curso "${exclusaoAlvo.curso.titulo}"?`
              : `Enviar solicitação ao Admin Master para excluir o curso "${exclusaoAlvo.curso.titulo}"?`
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
        onCancel={() => setExclusaoAlvo(null)}
      />
    </section>
  );
}
