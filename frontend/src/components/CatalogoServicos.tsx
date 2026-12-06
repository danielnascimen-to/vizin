import { useToast } from '../context/useToast';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/useAuth';
import { api, getErrorMessage } from '../services/api';
import type { AvaliacaoResumo, EmpreendedorFiltro, PaginaResponse, Servico } from '../types/api';
import {
  buildGoogleMapsUrl,
  buildWhatsAppUrl,
  formatTipoAtendimento
} from '../utils/contactHelpers';
import { mergeUnique } from '../utils/filterHelpers';
import { getInitials, getPlaceholderGradient, sanitizeImageUrl } from '../utils/imageHelpers';
import { AutocompleteInput } from './AutocompleteInput';
import { AvaliacoesModal, RatingPill } from './AvaliacoesModal';
import { DenunciaServicoModal } from './DenunciaServicoModal';
import { EmpreendedorModal } from './EmpreendedorModal';
import { Pagination } from './Pagination';
import { WhatsAppButton } from './WhatsAppButton';

const CATEGORIAS_SERVICO_SUGERIDAS = [
  'Alimentação',
  'Gastronomia',
  'Manutenção',
  'Costura e Moda',
  'Tecnologia',
  'Beleza',
  'Consultoria'
];

function formatarPreco(valor?: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(Number(valor || 0));
}

interface CatalogoServicosProps {
  empreendedorFiltro: EmpreendedorFiltro | null;
  onSelecionarEmpreendedor: (emp: EmpreendedorFiltro) => void;
  onLimparEmpreendedor: () => void;
  podeVoltarMural: boolean;
  muralTemFiltro: boolean;
  onVoltarMural: () => void;
  avaliacaoInicialId?: number | null;
  onConsumeAvaliacaoInicial?: () => void;
}

export function CatalogoServicos({
  empreendedorFiltro,
  onSelecionarEmpreendedor,
  onLimparEmpreendedor,
  podeVoltarMural,
  muralTemFiltro,
  onVoltarMural,
  avaliacaoInicialId,
  onConsumeAvaliacaoInicial
}: CatalogoServicosProps) {
  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('');
  const [filtros, setFiltros] = useState({ busca: '', categoria: '' });
  const [page, setPage] = useState(0);
  const [dados, setDados] = useState<PaginaResponse<Servico>>({
    content: [],
    page: 0,
    totalPages: 0,
    totalElements: 0
  });
  const [sugestoes, setSugestoes] = useState({
    busca: CATEGORIAS_SERVICO_SUGERIDAS,
    categoria: CATEGORIAS_SERVICO_SUGERIDAS
  });
  const { isAuthenticated } = useAuth();
  const [empreendedorModal, setEmpreendedorModal] = useState<Servico | null>(null);
  const [denunciaAlvo, setDenunciaAlvo] = useState<Servico | null>(null);
  const [avisoDenuncia, setAvisoDenuncia] = useState('');
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const toast = useToast();
  useEffect(() => {
    if (avisoDenuncia) toast.success(avisoDenuncia);
  }, [avisoDenuncia, toast]);
  useEffect(() => {
    if (erro) toast.error(erro);
  }, [erro, toast]);
  const [resumosAvaliacoes, setResumosAvaliacoes] = useState<Record<number, AvaliacaoResumo>>({});
  const [avaliacaoAlvo, setAvaliacaoAlvo] = useState<Servico | null>(null);

  useEffect(() => {
    let ativo = true;
    api
      .listarServicos({ page: 0, size: 50 })
      .then((res) => {
        if (!ativo) return;
        const itens = res?.content || [];
        const titulos = itens.map((s) => s.titulo);
        const categoriasReais = itens.map((s) => s.categoria);
        const negocios = itens.map((s) => s.nomeNegocio);

        setSugestoes({
          busca: mergeUnique(titulos, negocios, categoriasReais, CATEGORIAS_SERVICO_SUGERIDAS),
          categoria: mergeUnique(categoriasReais, CATEGORIAS_SERVICO_SUGERIDAS)
        });
      })
      .catch(() => {});

    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    setPage(0);
  }, [empreendedorFiltro?.id]);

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
    let ativo = true;
    setLoading(true);
    setErro('');

    api
      .listarServicos({
        busca: filtros.busca,
        categoria: filtros.categoria,
        empreendedorId: empreendedorFiltro?.id,
        page,
        size: 12
      })
      .then((res) => {
        if (!ativo) return;
        setDados(res);
        const ids = (res?.content || []).map((s) => s.id);
        if (ids.length > 0) {
          api
            .listarResumosAvaliacoes('SERVICO', ids)
            .then((mapa) => {
              if (!ativo || !mapa) return;
              const convertido: Record<number, AvaliacaoResumo> = {};
              for (const [k, v] of Object.entries(mapa)) {
                convertido[Number(k)] = v;
              }
              setResumosAvaliacoes(convertido);
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        if (ativo) setErro(getErrorMessage(err));
      })
      .finally(() => {
        if (ativo) setLoading(false);
      });

    return () => {
      ativo = false;
    };
  }, [filtros, empreendedorFiltro?.id, page]);

  useEffect(() => {
    if (!avaliacaoInicialId) return;
    let ativo = true;
    const encontrado = dados.content.find((s) => s.id === avaliacaoInicialId);
    if (encontrado) {
      setAvaliacaoAlvo(encontrado);
      onConsumeAvaliacaoInicial?.();
      return;
    }

    api
      .buscarServicoPorId(avaliacaoInicialId)
      .then((srv) => {
        if (ativo && srv) {
          setAvaliacaoAlvo(srv);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (ativo) onConsumeAvaliacaoInicial?.();
      });

    return () => {
      ativo = false;
    };
  }, [avaliacaoInicialId, dados.content, onConsumeAvaliacaoInicial]);

  function aplicarImediato(proximo: { busca: string; categoria: string }) {
    setPage(0);
    setFiltros(proximo);
  }

  function limparTodos() {
    setBusca('');
    setCategoria('');
    aplicarImediato({ busca: '', categoria: '' });
    onLimparEmpreendedor();
  }

  const temFiltroAtivo = Boolean(busca || categoria || empreendedorFiltro);

  return (
    <section className="section">
      {podeVoltarMural && (
        <div className="back-nav-bar">
          <button type="button" className="btn btn-back" onClick={onVoltarMural}>
            ← {muralTemFiltro ? 'Voltar para sua pesquisa no Mural' : 'Voltar ao Mural'}
          </button>
        </div>
      )}

      <div className="section-header">
        <div>
          <h1>Catálogo de Serviços</h1>
          <p>
            Encontre produtos e serviços do seu bairro e fale direto com o empreendedor.
          </p>
        </div>
        {empreendedorFiltro && (
          <div className="active-filter-pill">
            <span>Negócio: {empreendedorFiltro.nomeNegocio}</span>
            <button type="button" title="Remover filtro de negócio" onClick={onLimparEmpreendedor}>
              ✕
            </button>
          </div>
        )}
      </div>

      <form
        className="filter-bar filter-bar-3"
        onSubmit={(e) => {
          e.preventDefault();
          aplicarImediato({ busca, categoria });
        }}
      >
        <AutocompleteInput
          placeholder="Buscar serviço, negócio ou bairro..."
          value={busca}
          options={sugestoes.busca}
          onChange={setBusca}
          onSelect={(val: string) => aplicarImediato({ busca: val, categoria })}
        />
        <AutocompleteInput
          placeholder="Filtrar por categoria (clique para ver temas)"
          value={categoria}
          options={sugestoes.categoria}
          onChange={setCategoria}
          onSelect={(val: string) => aplicarImediato({ busca, categoria: val })}
        />
        <div className="filter-actions">
          <button
            type="button"
            className={temFiltroAtivo ? 'btn btn-clear-active' : 'btn btn-ghost'}
            disabled={!temFiltroAtivo}
            onClick={limparTodos}
          >
            {temFiltroAtivo ? '✕ Limpar' : 'Limpar'}
          </button>
        </div>
      </form>

      {avisoDenuncia && <div className="alert alert-success">{avisoDenuncia}</div>}
      {erro && <div className="alert alert-error">{erro}</div>}

      {loading ? (
        <div className="state-box">Filtrando serviços...</div>
      ) : dados.content.length === 0 ? (
        <div className="state-box state-box-empty">
          <p>Nenhum serviço encontrado para este filtro.</p>
          {temFiltroAtivo && (
            <button type="button" className="btn btn-clear-active" onClick={limparTodos}>
              ✕ Limpar todos os filtros
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="card-grid">
            {dados.content.map((srv) => {
              const whatsUrl = buildWhatsAppUrl(srv.telefone, srv.nomeNegocio);
              const mapsUrl = buildGoogleMapsUrl(srv.localizacao, srv.tipoAtendimento);
              const imgUrl =
                sanitizeImageUrl(srv.imagemUrl) || sanitizeImageUrl(srv.imagemEmpreendedor);

              return (
                <article key={srv.id} className="card card-with-cover">
                  <div className="card-cover">
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={`Foto de ${srv.titulo}`}
                        className="card-cover-img"
                        loading="lazy"
                      />
                    ) : (
                      <div
                        className="card-cover-placeholder"
                        style={{ background: getPlaceholderGradient(srv.titulo) }}
                      >
                        <span className="card-cover-initials">
                          {getInitials(srv.titulo)}
                        </span>
                      </div>
                    )}
                    <span className="card-cover-pill">
                      {formatTipoAtendimento(srv.tipoAtendimento)}
                    </span>
                  </div>

                  <div className="card-body-padded">
                    <div className="card-top">
                      <span className="badge badge-ramo" title={srv.categoria}>
                        {srv.categoria}
                      </span>
                      <span className="price-tag">{formatarPreco(srv.preco)}</span>
                    </div>
                    <div className="card-rating-row">
                      <RatingPill
                        resumo={resumosAvaliacoes[srv.id]}
                        onClick={() => setAvaliacaoAlvo(srv)}
                      />
                    </div>
                    <h2 className="card-title">{srv.titulo}</h2>
                    <p className="card-desc">{srv.descricao}</p>

                    <dl className="meta-list">
                      <div>
                        <dt>Negócio</dt>
                        <dd>{srv.nomeNegocio}</dd>
                      </div>
                      <div>
                        <dt>Localização</dt>
                        <dd>
                          {mapsUrl ? (
                            <a
                              href={mapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-link"
                              title="Abrir no Google Maps"
                            >
                              {srv.localizacao} ↗
                            </a>
                          ) : (
                            srv.localizacao
                          )}
                        </dd>
                      </div>
                    </dl>

                    <div className="card-footer card-footer-compact">
                      <button
                        type="button"
                        className="btn btn-secondary btn-card-action"
                        onClick={() => setEmpreendedorModal(srv)}
                      >
                        Ver empreendedor
                      </button>
                      <div className="card-footer-icons">
                        <button
                          type="button"
                          className="btn-report-icon"
                          title={
                            isAuthenticated
                              ? 'Denunciar postagem irregular'
                              : 'Faça login para denunciar'
                          }
                          aria-label={`Denunciar ${srv.titulo}`}
                          onClick={() => {
                            if (!isAuthenticated) {
                              setErro('Faça login para denunciar uma postagem irregular.');
                              return;
                            }
                            setErro('');
                            setDenunciaAlvo(srv);
                          }}
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                            <line x1="4" y1="22" x2="4" y2="15" />
                          </svg>
                        </button>
                        {whatsUrl && (
                          <WhatsAppButton href={whatsUrl} nomeNegocio={srv.nomeNegocio} />
                        )}
                      </div>
                    </div>
                  </div>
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

      <DenunciaServicoModal
        servico={denunciaAlvo}
        onClose={() => setDenunciaAlvo(null)}
        onSuccess={(msg) => setAvisoDenuncia(msg)}
      />

      <EmpreendedorModal
        empreendedor={empreendedorModal}
        onClose={() => setEmpreendedorModal(null)}
        onFiltrarServicos={onSelecionarEmpreendedor}
      />

      <AvaliacoesModal
        alvo={
          avaliacaoAlvo
            ? {
                tipo: 'SERVICO',
                id: avaliacaoAlvo.id,
                titulo: avaliacaoAlvo.titulo,
                subtitulo: `${avaliacaoAlvo.nomeNegocio} • ${avaliacaoAlvo.categoria}`
              }
            : null
        }
        onClose={() => setAvaliacaoAlvo(null)}
        onResumoAtualizado={(alvoId, resumo) =>
          setResumosAvaliacoes((prev) => ({ ...prev, [alvoId]: resumo }))
        }
      />
    </section>
  );
}
