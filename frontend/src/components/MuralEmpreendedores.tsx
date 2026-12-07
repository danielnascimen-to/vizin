import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { api, getErrorMessage } from '../services/api';
import type { AvaliacaoResumo, Empreendedor, MuralState, PaginaResponse, TipoAtendimento } from '../types/api';
import {
  buildGoogleMapsUrl,
  buildInstagramLink,
  buildPhoneLink,
  buildWhatsAppUrl,
  formatTipoAtendimento,
  sanitizeExternalUrl,
  TIPO_ATENDIMENTO_OPTIONS
} from '../utils/contactHelpers';
import { mergeUnique } from '../utils/filterHelpers';
import { LOCALIZACOES_NITEROI_REGIAO } from '../utils/locationOptions';
import {
  filtrarPorRaioKm,
  formatarDistancia,
  mapearEmpreendedoresComGeo
} from '../utils/geoHelpers';
import { getInitials, getPlaceholderGradient, sanitizeImageUrl } from '../utils/imageHelpers';
import { AutocompleteInput } from './AutocompleteInput';
import { AvaliacoesModal, RatingPill } from './AvaliacoesModal';
import { BrandLogo } from './BrandLogo';
import { MapaEmpreendedores, type ProximidadeFiltro } from './MapaEmpreendedores';
import { MuralCarousel } from './MuralCarousel';
import { Pagination } from './Pagination';
import { WhatsAppButton } from './WhatsAppButton';

const RAMOS_SUGERIDOS = [
  'Gastronomia Artesanal',
  'Moda e Costura',
  'Manutenção de Eletrônicos',
  'Tecnologia',
  'Beleza e Estética',
  'Artesanato',
  'Serviços Gerais'
];

const LOCALIZACOES_SUGERIDAS = LOCALIZACOES_NITEROI_REGIAO;

interface MuralEmpreendedoresProps {
  estado: MuralState;
  onChangeEstado: Dispatch<SetStateAction<MuralState>>;
  onVerServicos: (emp: Empreendedor) => void;
  avaliacaoInicialId?: number | null;
  onConsumeAvaliacaoInicial?: () => void;
}

type MuralFiltros = Omit<MuralState, 'page'>;

export function MuralEmpreendedores({
  estado,
  onChangeEstado,
  onVerServicos,
  avaliacaoInicialId,
  onConsumeAvaliacaoInicial
}: MuralEmpreendedoresProps) {
  const { busca, ramo, localizacao, tipoAtendimento, page } = estado;

  const [filtrosAplicados, setFiltrosAplicados] = useState<MuralFiltros>({
    busca,
    ramo,
    localizacao,
    tipoAtendimento
  });
  const [dados, setDados] = useState<PaginaResponse<Empreendedor>>({
    content: [],
    page: 0,
    totalPages: 0,
    totalElements: 0
  });
  const [destaques, setDestaques] = useState<Empreendedor[]>([]);
  const [sugestoes, setSugestoes] = useState({
    busca: RAMOS_SUGERIDOS,
    ramo: RAMOS_SUGERIDOS,
    localizacao: LOCALIZACOES_SUGERIDAS
  });
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [resumosAvaliacoes, setResumosAvaliacoes] = useState<Record<number, AvaliacaoResumo>>({});
  const [avaliacaoAlvo, setAvaliacaoAlvo] = useState<Empreendedor | null>(null);
  const [mapaAberto, setMapaAberto] = useState(false);
  const [proximidade, setProximidade] = useState<ProximidadeFiltro | null>(null);
  const [poolMapa, setPoolMapa] = useState<Empreendedor[]>([]);

  useEffect(() => {
    let ativo = true;
    api
      .listarEmpreendedores({ page: 0, size: 50 })
      .then((res) => {
        if (!ativo) return;
        const itens = res?.content || [];
        const ordenadosParaCarrossel = [...itens].sort((a, b) => {
          const aTemImg = sanitizeImageUrl(a.imagemUrl) ? 1 : 0;
          const bTemImg = sanitizeImageUrl(b.imagemUrl) ? 1 : 0;
          return bTemImg - aTemImg;
        });
        setDestaques(ordenadosParaCarrossel);

        const ramosReais = itens.map((e) => e.ramoAtuacao);
        const locaisReais = itens.map((e) => e.localizacao);
        const negociosReais = itens.map((e) => e.nomeNegocio);

        setSugestoes({
          busca: mergeUnique(negociosReais, ramosReais, RAMOS_SUGERIDOS, locaisReais),
          ramo: mergeUnique(ramosReais, RAMOS_SUGERIDOS),
          localizacao: mergeUnique(locaisReais, LOCALIZACOES_SUGERIDAS)
        });
      })
      .catch(() => {});

    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    const mudou =
      filtrosAplicados.busca !== busca ||
      filtrosAplicados.ramo !== ramo ||
      filtrosAplicados.localizacao !== localizacao ||
      filtrosAplicados.tipoAtendimento !== tipoAtendimento;

    if (!mudou) return;

    const timer = setTimeout(() => {
      onChangeEstado((prev) => ({ ...prev, page: 0 }));
      setFiltrosAplicados({ busca, ramo, localizacao, tipoAtendimento });
    }, 350);

    return () => clearTimeout(timer);
  }, [busca, ramo, localizacao, tipoAtendimento, filtrosAplicados, onChangeEstado]);

  useEffect(() => {
    let ativo = true;
    setLoading(true);
    setErro('');

    api
      .listarEmpreendedores({
        busca: filtrosAplicados.busca,
        ramo: filtrosAplicados.ramo,
        localizacao: filtrosAplicados.localizacao,
        tipoAtendimento: filtrosAplicados.tipoAtendimento,
        page,
        size: 12
      })
      .then((res) => {
        if (!ativo) return;
        setDados(res);
        const ids = (res?.content || []).map((e) => e.id);
        if (ids.length > 0) {
          api
            .listarResumosAvaliacoes('EMPREENDEDOR', ids)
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
  }, [filtrosAplicados, page]);

  useEffect(() => {
    if (!mapaAberto && !proximidade) return;
    let ativo = true;

    api
      .listarEmpreendedores({
        busca: filtrosAplicados.busca,
        ramo: filtrosAplicados.ramo,
        localizacao: filtrosAplicados.localizacao,
        tipoAtendimento: filtrosAplicados.tipoAtendimento,
        page: 0,
        size: 100
      })
      .then((res) => {
        if (!ativo) return;
        const lista = res?.content || [];
        setPoolMapa(lista);
        const ids = lista.map((e) => e.id);
        if (ids.length > 0) {
          api
            .listarResumosAvaliacoes('EMPREENDEDOR', ids)
            .then((mapa) => {
              if (!ativo || !mapa) return;
              setResumosAvaliacoes((prev) => {
                const next = { ...prev };
                for (const [k, v] of Object.entries(mapa)) {
                  next[Number(k)] = v;
                }
                return next;
              });
            })
            .catch(() => {});
        }
      })
      .catch(() => {});

    return () => {
      ativo = false;
    };
  }, [mapaAberto, proximidade, filtrosAplicados]);

  const itensComGeo = useMemo(() => {
    const fonte = mapaAberto || proximidade ? poolMapa : dados.content;
    const mapeados = mapearEmpreendedoresComGeo(fonte, proximidade ? proximidade.ponto : null);
    return proximidade ? filtrarPorRaioKm(mapeados, proximidade.raioKm) : mapeados;
  }, [mapaAberto, proximidade, poolMapa, dados.content]);

  const distanciaPorEmpId = useMemo(() => {
    const map: Record<number, number> = {};
    for (const item of itensComGeo) {
      if (item.distanciaKm !== null) {
        map[item.empreendedor.id] = item.distanciaKm;
      }
    }
    return map;
  }, [itensComGeo]);

  const listaExibida = useMemo(() => {
    if (proximidade) {
      return itensComGeo.map((i) => i.empreendedor);
    }
    return dados.content;
  }, [proximidade, itensComGeo, dados.content]);

  useEffect(() => {
    if (!avaliacaoInicialId) return;
    let ativo = true;
    const encontrado = dados.content.find((e) => e.id === avaliacaoInicialId);
    if (encontrado) {
      setAvaliacaoAlvo(encontrado);
      onConsumeAvaliacaoInicial?.();
      return;
    }

    api
      .buscarEmpreendedorPorId(avaliacaoInicialId)
      .then((emp) => {
        if (ativo && emp) {
          setAvaliacaoAlvo(emp);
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

  function aplicarImediato(proximo: MuralFiltros) {
    onChangeEstado({ ...proximo, page: 0 });
    setFiltrosAplicados(proximo);
  }

  function limparFiltros() {
    setProximidade(null);
    aplicarImediato({ busca: '', ramo: '', localizacao: '', tipoAtendimento: '' });
  }

  function selecionarRamoRapido(valor: string) {
    const novoRamo = ramo === valor ? '' : valor;
    aplicarImediato({ busca, ramo: novoRamo, localizacao, tipoAtendimento });
  }

  const temFiltroAtivo = Boolean(busca || ramo || localizacao || tipoAtendimento || proximidade);

  return (
    <section className="section">
      <div className="mural-intro-banner">
        <div className="mural-intro-copy">
          <span className="mural-intro-eyebrow">Rede de Empreendedores de Niterói e Região</span>
          <h1>Mural de Empreendedores Locais</h1>
          <p>
            Descubra negócios verificados perto de você. Todos os perfis passam por
            moderação antes da publicação.
          </p>
        </div>
        <div className="mural-intro-logo" aria-hidden="true">
          <BrandLogo size={44} />
        </div>
      </div>

      <MuralCarousel empreendedores={destaques} onVerServicos={onVerServicos} />

      <div className="map-toggle-bar">
        <button
          type="button"
          className={mapaAberto ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
          onClick={() => setMapaAberto((prev) => !prev)}
        >
          {mapaAberto ? 'Ocultar mapa de bairros' : 'Explorar no mapa por bairro / proximidade'}
        </button>
        {proximidade && (
          <span className="small-meta">
            Raio ativo: <strong>{proximidade.raioKm} km</strong> de{' '}
            <strong>{proximidade.origemLabel}</strong> ({listaExibida.length} resultado
            {listaExibida.length === 1 ? '' : 's'})
          </span>
        )}
      </div>

      {mapaAberto && (
        <MapaEmpreendedores
          itens={itensComGeo}
          proximidade={proximidade}
          onChangeProximidade={setProximidade}
          onVerServicos={onVerServicos}
          onAbrirAvaliacoes={setAvaliacaoAlvo}
          onFiltrarBairro={(bairroNome) =>
            aplicarImediato({ busca, ramo, localizacao: bairroNome, tipoAtendimento })
          }
          resumosAvaliacoes={resumosAvaliacoes}
        />
      )}

      <form
        className="filter-bar filter-bar-4"
        onSubmit={(e) => {
          e.preventDefault();
          aplicarImediato({ busca, ramo, localizacao, tipoAtendimento });
        }}
      >
        <AutocompleteInput
          placeholder="Buscar por negócio, nome, ramo ou bairro..."
          value={busca}
          options={sugestoes.busca}
          onChange={(val: string) => onChangeEstado((prev) => ({ ...prev, busca: val }))}
          onSelect={(val: string) =>
            aplicarImediato({ busca: val, ramo, localizacao, tipoAtendimento })
          }
        />
        <AutocompleteInput
          placeholder="Ramo (clique para ver temas)"
          value={ramo}
          options={sugestoes.ramo}
          onChange={(val: string) => onChangeEstado((prev) => ({ ...prev, ramo: val }))}
          onSelect={(val: string) =>
            aplicarImediato({ busca, ramo: val, localizacao, tipoAtendimento })
          }
        />
        <AutocompleteInput
          placeholder="Localização (ex: Niterói, Fonseca)"
          value={localizacao}
          options={sugestoes.localizacao}
          onChange={(val: string) => onChangeEstado((prev) => ({ ...prev, localizacao: val }))}
          onSelect={(val: string) =>
            aplicarImediato({ busca, ramo, localizacao: val, tipoAtendimento })
          }
        />
        <select
          aria-label="Filtrar por tipo de atendimento"
          value={tipoAtendimento}
          onChange={(e) => {
            const val = e.target.value as TipoAtendimento | '';
            aplicarImediato({ busca, ramo, localizacao, tipoAtendimento: val });
          }}
        >
          <option value="">Todos os atendimentos</option>
          {TIPO_ATENDIMENTO_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <div className="filter-actions">
          <button
            type="button"
            className={temFiltroAtivo ? 'btn btn-clear-active' : 'btn btn-ghost'}
            disabled={!temFiltroAtivo}
            onClick={limparFiltros}
          >
            {temFiltroAtivo ? '✕ Limpar' : 'Limpar'}
          </button>
        </div>
      </form>

      {temFiltroAtivo && (
        <div className="active-filters-bar">
          <span className="small-meta">Filtros ativos:</span>
          {busca && (
            <button
              type="button"
              className="active-filter-tag"
              onClick={() => aplicarImediato({ busca: '', ramo, localizacao, tipoAtendimento })}
            >
              Busca: {busca} <span className="filter-tag-x">✕</span>
            </button>
          )}
          {ramo && (
            <button
              type="button"
              className="active-filter-tag"
              onClick={() => aplicarImediato({ busca, ramo: '', localizacao, tipoAtendimento })}
            >
              Ramo: {ramo} <span className="filter-tag-x">✕</span>
            </button>
          )}
          {localizacao && (
            <button
              type="button"
              className="active-filter-tag"
              onClick={() => aplicarImediato({ busca, ramo, localizacao: '', tipoAtendimento })}
            >
              Local: {localizacao} <span className="filter-tag-x">✕</span>
            </button>
          )}
          {tipoAtendimento && (
            <button
              type="button"
              className="active-filter-tag"
              onClick={() => aplicarImediato({ busca, ramo, localizacao, tipoAtendimento: '' })}
            >
              {formatTipoAtendimento(tipoAtendimento)} <span className="filter-tag-x">✕</span>
            </button>
          )}
          {proximidade && (
            <button
              type="button"
              className="active-filter-tag"
              onClick={() => setProximidade(null)}
            >
              Até {proximidade.raioKm} km de {proximidade.origemLabel}{' '}
              <span className="filter-tag-x">✕</span>
            </button>
          )}
        </div>
      )}

      <div className="chip-row">
        {sugestoes.ramo.slice(0, 7).map((item) => (
          <button
            key={item}
            type="button"
            className={ramo === item ? 'chip active' : 'chip'}
            onClick={() => selecionarRamoRapido(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {erro && <div className="alert alert-error">{erro}</div>}

      {loading ? (
        <div className="state-box">Filtrando empreendedores...</div>
      ) : listaExibida.length === 0 ? (
        <div className="state-box state-box-empty">
          <p>Nenhum empreendedor aprovado encontrado com esses filtros.</p>
          {temFiltroAtivo && (
            <button type="button" className="btn btn-clear-active" onClick={limparFiltros}>
              ✕ Limpar todos os filtros
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="card-grid">
            {listaExibida.map((emp) => {
              const telUrl = buildPhoneLink(emp.telefone);
              const mapsUrl = buildGoogleMapsUrl(emp.localizacao, emp.tipoAtendimento, emp.enderecoCompleto, emp.exibirEnderecoCompleto);
              const textoLocalizacao = emp.exibirEnderecoCompleto && emp.enderecoCompleto ? `${emp.enderecoCompleto} • ${emp.localizacao}` : emp.localizacao;
              const whatsUrl = buildWhatsAppUrl(emp.telefone, emp.nomeNegocio);
              const insta = buildInstagramLink(emp.instagram);
              const siteUrl = sanitizeExternalUrl(emp.sitePortfolio);
              const imgUrl = sanitizeImageUrl(emp.imagemUrl);

              return (
                <article key={emp.id} className="card card-with-cover">
                  <div className="card-cover">
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={`Imagem de ${emp.nomeNegocio}`}
                        className="card-cover-img"
                        loading="lazy"
                      />
                    ) : (
                      <div
                        className="card-cover-placeholder"
                        style={{ background: getPlaceholderGradient(emp.nomeNegocio) }}
                      >
                        <span className="card-cover-initials">
                          {getInitials(emp.nomeNegocio)}
                        </span>
                      </div>
                    )}
                    <span className="card-cover-pill">
                      {formatTipoAtendimento(emp.tipoAtendimento)}
                      {distanciaPorEmpId[emp.id] !== undefined
                        ? ` • ~${formatarDistancia(distanciaPorEmpId[emp.id])}`
                        : ''}
                    </span>
                  </div>

                  <div className="card-body-padded">
                    <div className="card-top">
                      <span className="badge badge-ramo" title={emp.ramoAtuacao}>
                        {emp.ramoAtuacao}
                      </span>
                      <RatingPill
                        resumo={resumosAvaliacoes[emp.id]}
                        onClick={() => setAvaliacaoAlvo(emp)}
                      />
                    </div>
                    <h2 className="card-title">{emp.nomeNegocio}</h2>
                    <p className="card-subtitle">Por {emp.nome}</p>

                    <dl className="meta-list">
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
                              {textoLocalizacao} ↗
                            </a>
                          ) : (
                            textoLocalizacao
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt>Telefone</dt>
                        <dd>
                          {telUrl ? (
                            <a
                              href={telUrl}
                              className="inline-link"
                              title="Ligar para este número"
                            >
                              {emp.telefone}
                            </a>
                          ) : (
                            emp.telefone
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt>E-mail</dt>
                        <dd>
                          <a href={`mailto:${emp.email}`} className="inline-link">
                            {emp.email}
                          </a>
                        </dd>
                      </div>
                    </dl>

                    {(insta || siteUrl) && (
                      <div className="social-links">
                        {insta && (
                          <a
                            href={insta.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="link-pill"
                          >
                            Instagram {insta.handle}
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

                    <div className="card-footer card-footer-compact">
                      <button
                        type="button"
                        className="btn btn-secondary btn-card-action"
                        onClick={() => onVerServicos(emp)}
                      >
                        Ver serviços
                      </button>
                      {whatsUrl && (
                        <WhatsAppButton href={whatsUrl} nomeNegocio={emp.nomeNegocio} />
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {!proximidade && (
            <Pagination
              page={dados.page}
              totalPages={dados.totalPages}
              totalElements={dados.totalElements}
              onPageChange={(novaPagina: number) =>
                onChangeEstado((prev) => ({ ...prev, page: novaPagina }))
              }
            />
          )}
        </>
      )}
      <AvaliacoesModal
        alvo={
          avaliacaoAlvo
            ? {
                tipo: 'EMPREENDEDOR',
                id: avaliacaoAlvo.id,
                titulo: avaliacaoAlvo.nomeNegocio,
                subtitulo: `${avaliacaoAlvo.ramoAtuacao} • ${avaliacaoAlvo.localizacao}`,
                donoUsuarioId: avaliacaoAlvo.usuarioId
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
