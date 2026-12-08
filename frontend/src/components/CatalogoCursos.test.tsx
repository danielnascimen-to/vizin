import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Curso, PaginaResponse } from '../types/api';
import { CatalogoCursos } from './CatalogoCursos';

const toastMock = {
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  warning: vi.fn()
};

const authState = {
  isAdmin: false,
  isAdminPrincipal: false
};

vi.mock('../context/useAuth', () => ({
  useAuth: () => authState
}));

vi.mock('../context/useToast', () => ({
  useToast: () => toastMock
}));

const listarCursosMock = vi.fn();
const criarCursoMock = vi.fn();
const atualizarCursoMock = vi.fn();
const deletarCursoMock = vi.fn();

vi.mock('../services/api', () => ({
  api: {
    listarCursos: (...args: unknown[]) => listarCursosMock(...args),
    criarCurso: (...args: unknown[]) => criarCursoMock(...args),
    atualizarCurso: (...args: unknown[]) => atualizarCursoMock(...args),
    deletarCurso: (...args: unknown[]) => deletarCursoMock(...args)
  },
  getErrorMessage: (err: unknown) => (err instanceof Error ? err.message : 'Erro inesperado')
}));

const CURSO_BASE: Curso = {
  id: 7,
  titulo: 'Fluxo de Caixa Básico',
  descricao: 'Organize entradas e saídas do seu negócio.',
  instrutor: 'Sebrae RJ',
  cargaHoraria: 4,
  categoria: 'Gestão Financeira',
  linkAcesso: 'https://sebrae.com.br/fluxo',
};

function paginaCom(cursos: Curso[]): PaginaResponse<Curso> {
  return {
    content: cursos,
    page: 0,
    totalPages: 1,
    totalElements: cursos.length
  };
}

describe('CatalogoCursos', () => {
  beforeEach(() => {
    authState.isAdmin = false;
    authState.isAdminPrincipal = false;
    listarCursosMock.mockResolvedValue(paginaCom([CURSO_BASE]));
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('permite ao Admin Master editar um curso e atualiza a lista', async () => {
    authState.isAdmin = true;
    authState.isAdminPrincipal = true;

    const cursoAtualizado: Curso = {
      ...CURSO_BASE,
      titulo: 'Fluxo de Caixa na Prática',
      cargaHoraria: 10,
      linkAcesso: 'https://sebrae.com.br/fluxo-pratica'
    };

    atualizarCursoMock.mockResolvedValue(cursoAtualizado);

    render(<CatalogoCursos />);

    expect(await screen.findByText('Fluxo de Caixa Básico')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));

    expect(screen.getByText('Editando curso')).toBeInTheDocument();
    expect(screen.getByLabelText(/Título do curso/i)).toHaveValue('Fluxo de Caixa Básico');
    expect(screen.getByLabelText(/Carga horária/i)).toHaveValue(4);

    fireEvent.change(screen.getByLabelText(/Título do curso/i), {
      target: { value: 'Fluxo de Caixa na Prática' }
    });
    fireEvent.change(screen.getByLabelText(/Carga horária/i), {
      target: { value: '10' }
    });
    fireEvent.change(screen.getByLabelText(/Link de acesso/i), {
      target: { value: 'sebrae.com.br/fluxo-pratica' }
    });

    listarCursosMock.mockResolvedValue(paginaCom([cursoAtualizado]));

    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    await waitFor(() => {
      expect(atualizarCursoMock).toHaveBeenCalledWith(7, {
        titulo: 'Fluxo de Caixa na Prática',
        descricao: 'Organize entradas e saídas do seu negócio.',
        instrutor: 'Sebrae RJ',
        cargaHoraria: 10,
        categoria: 'Gestão Financeira',
        linkAcesso: 'https://sebrae.com.br/fluxo-pratica'
      });
    });

    expect(toastMock.success).toHaveBeenCalledWith('Curso "Fluxo de Caixa na Prática" atualizado.');
    expect(screen.queryByText('Editando curso')).not.toBeInTheDocument();
    expect(await screen.findByText('Fluxo de Caixa na Prática')).toBeInTheDocument();
    expect(screen.getByText('10h')).toBeInTheDocument();
  });

  it('limpa o modo edição ao cancelar e abre formulário vazio ao clicar em Cadastrar curso', async () => {
    authState.isAdmin = true;
    authState.isAdminPrincipal = true;

    render(<CatalogoCursos />);
    expect(await screen.findByText('Fluxo de Caixa Básico')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    expect(screen.getByText('Editando curso')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByText('Editando curso')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '+ Cadastrar curso' }));
    expect(screen.getByText('Novo curso no catálogo')).toBeInTheDocument();
    expect(screen.getByLabelText(/Título do curso/i)).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Publicar curso' })).toBeInTheDocument();
  });

  it('oculta o botão Editar para Admin comum e usuário comum', async () => {
    authState.isAdmin = true;
    authState.isAdminPrincipal = false;

    const { rerender } = render(<CatalogoCursos />);
    expect(await screen.findByText('Fluxo de Caixa Básico')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Solicitar exclusão' })).toBeInTheDocument();

    authState.isAdmin = false;
    authState.isAdminPrincipal = false;
    rerender(<CatalogoCursos />);
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Excluir' })).not.toBeInTheDocument();
  });
});
