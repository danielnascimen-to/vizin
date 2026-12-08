import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import type {
  AvaliacaoResumo,
  Empreendedor,
  Servico,
  TipoAvaliacao
} from '../types/api';

export function useResumosAvaliacoes(negocios: Empreendedor[]) {
  const [resumosEmp, setResumosEmp] = useState<Record<number, AvaliacaoResumo>>({});
  const [resumosSrv, setResumosSrv] = useState<Record<number, AvaliacaoResumo>>({});
  const [meusServicos, setMeusServicos] = useState<Servico[]>([]);
  const [loadingAvaliacoes, setLoadingAvaliacoes] = useState(false);

  useEffect(() => {
    let ativo = true;
    const aprovados = negocios.filter((e) => e.status === 'APROVADO');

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
  }, [negocios]);

  const atualizarResumo = useCallback(
    (tipo: TipoAvaliacao, alvoId: number, resumo: AvaliacaoResumo) => {
      if (tipo === 'SERVICO') {
        setResumosSrv((prev) => ({ ...prev, [alvoId]: resumo }));
      } else {
        setResumosEmp((prev) => ({ ...prev, [alvoId]: resumo }));
      }
    },
    []
  );

  const totalAvaliacoesRecebidas =
    Object.values(resumosEmp).reduce((acc, r) => acc + (r?.total || 0), 0) +
    Object.values(resumosSrv).reduce((acc, r) => acc + (r?.total || 0), 0);

  return {
    resumosEmp,
    resumosSrv,
    meusServicos,
    loadingAvaliacoes,
    totalAvaliacoesRecebidas,
    atualizarResumo
  };
}
