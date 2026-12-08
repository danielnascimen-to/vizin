import { useCallback, useEffect, useState } from 'react';
import { api, getErrorMessage } from '../services/api';
import type {
  Empreendedor,
  PaginaResponse,
  SolicitacaoExclusaoNegocio
} from '../types/api';

const EMPTY_PAGE: PaginaResponse<Empreendedor> = {
  content: [],
  page: 0,
  totalPages: 0,
  totalElements: 0
};

export function useMeusNegocios(page: number) {
  const [dados, setDados] = useState<PaginaResponse<Empreendedor>>(EMPTY_PAGE);
  const [exclusoesNegocio, setExclusoesNegocio] = useState<SolicitacaoExclusaoNegocio[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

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

  const recarregar = useCallback(
    (paginaAlvo?: number) => carregar(paginaAlvo ?? page),
    [carregar, page]
  );

  return {
    dados,
    exclusoesNegocio,
    loading,
    erro,
    recarregar
  };
}
