import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useToast } from '../context/useToast';
import type { AvaliacaoResumo, Empreendedor } from '../types/api';
import { buildWhatsAppUrl, formatTipoAtendimento } from '../utils/contactHelpers';
import {
  agruparPorBairro,
  BAIRROS_GEO,
  CENTRO_NITEROI,
  formatarDistancia,
  type ClusterBairro,
  type EmpreendedorComGeo,
  type GeoPoint
} from '../utils/geoHelpers';
import { RatingPill } from './AvaliacoesModal';
import { WhatsAppButton } from './WhatsAppButton';

export interface ProximidadeFiltro {
  origemTipo: 'bairro' | 'gps';
  origemId: string;
  origemLabel: string;
  ponto: GeoPoint;
  raioKm: number;
}

interface MapaEmpreendedoresProps {
  itens: EmpreendedorComGeo[];
  proximidade: ProximidadeFiltro | null;
  onChangeProximidade: (proximo: ProximidadeFiltro | null) => void;
  onVerServicos: (emp: Empreendedor) => void;
  onAbrirAvaliacoes: (emp: Empreendedor) => void;
  onFiltrarBairro: (bairroLabel: string) => void;
  resumosAvaliacoes: Record<number, AvaliacaoResumo>;
}

const RAIOS_KM = [3, 5, 10, 25];

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function MapaEmpreendedores({
  itens,
  proximidade,
  onChangeProximidade,
  onVerServicos,
  onAbrirAvaliacoes,
  onFiltrarBairro,
  resumosAvaliacoes
}: MapaEmpreendedoresProps) {
  const toast = useToast();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [bairroSelecionadoId, setBairroSelecionadoId] = useState<string>(
    proximidade?.origemTipo === 'bairro' ? proximidade.origemId : 'icarai'
  );
  const [raioSelecionado, setRaioSelecionado] = useState<number>(proximidade?.raioKm ?? 5);
  const [buscandoGps, setBuscandoGps] = useState(false);
  const [clusterAtivoKey, setClusterAtivoKey] = useState<string | null>(null);

  const clusters = useMemo(() => agruparPorBairro(itens), [itens]);

  const clusterAtivo: ClusterBairro | null = useMemo(() => {
    if (!clusterAtivoKey) return null;
    return clusters.find((c) => c.key === clusterAtivoKey) || null;
  }, [clusters, clusterAtivoKey]);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [CENTRO_NITEROI.lat, CENTRO_NITEROI.lng],
      zoom: 12,
      scrollWheelZoom: false
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const boundsPoints: L.LatLngExpression[] = [];

    if (proximidade) {
      const refCoord: L.LatLngExpression = [proximidade.ponto.lat, proximidade.ponto.lng];
      boundsPoints.push(refCoord);

      L.circle(refCoord, {
        radius: proximidade.raioKm * 1000,
        color: '#12B76A',
        weight: 2,
        fillColor: '#12B76A',
        fillOpacity: 0.12
      }).addTo(group);

      const refIcon = L.divIcon({
        className: 'vizin-map-ref-pin-wrap',
        html: '<div class="vizin-map-ref-pin" title="Ponto de referência"></div>',
        iconSize: [18, 18],
        iconAnchor: [9, 9]
      });

      L.marker(refCoord, { icon: refIcon })
        .bindPopup(
          `<strong>Referência:</strong> ${escapeHtml(proximidade.origemLabel)}<br/>Raio: ${proximidade.raioKm} km`
        )
        .addTo(group);
    }

    clusters.forEach((cluster) => {
      const point: L.LatLngExpression = [cluster.coord.lat, cluster.coord.lng];
      boundsPoints.push(point);

      const count = cluster.itens.length;
      const isSelected = cluster.key === clusterAtivoKey;

      const icon = L.divIcon({
        className: 'vizin-map-pin-wrap',
        html: `<div class="vizin-map-pin ${cluster.temEnderecoExato ? 'exact' : ''} ${isSelected ? 'active' : ''}">${count}</div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17]
      });

      const nomesPreview = cluster.itens
        .slice(0, 3)
        .map((i) => `• ${escapeHtml(i.empreendedor.nomeNegocio)}`)
        .join('<br/>');
      const extras = count > 3 ? `<br/><em>+${count - 3} negócio(s) neste bairro</em>` : '';
      const distLine =
        cluster.distanciaKm !== null
          ? `<div style="margin-top:4px;font-size:12px;opacity:0.85">Aprox. ${escapeHtml(formatarDistancia(cluster.distanciaKm))}</div>`
          : '';

      const marker = L.marker(point, { icon })
        .bindPopup(
          `<div class="vizin-map-popup">
            <strong>${escapeHtml(cluster.label)}</strong>
            <div style="margin-top:4px;font-size:12px;">${nomesPreview}${extras}</div>
            ${distLine}
          </div>`
        )
        .on('click', () => {
          setClusterAtivoKey(cluster.key);
        });

      marker.addTo(group);
    });

    if (proximidade) {
      const circleBounds = L.latLng(proximidade.ponto.lat, proximidade.ponto.lng).toBounds(
        proximidade.raioKm * 2000
      );
      map.fitBounds(circleBounds, { padding: [28, 28], maxZoom: 14 });
    } else if (boundsPoints.length === 1) {
      map.setView(boundsPoints[0], 13);
    } else if (boundsPoints.length > 1) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 13 });
    } else {
      map.setView([CENTRO_NITEROI.lat, CENTRO_NITEROI.lng], 12);
    }
  }, [clusters, proximidade, clusterAtivoKey]);

  function aplicarBairro(bairroId: string, raio: number) {
    const bairro = BAIRROS_GEO.find((b) => b.id === bairroId);
    if (!bairro) return;
    onChangeProximidade({
      origemTipo: 'bairro',
      origemId: bairro.id,
      origemLabel: bairro.label,
      ponto: { lat: bairro.lat, lng: bairro.lng },
      raioKm: raio
    });
  }

  function handleUsarGps() {
    if (!navigator.geolocation) {
      toast.error('Seu navegador não suporta geolocalização.');
      return;
    }

    setBuscandoGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBuscandoGps(false);
        onChangeProximidade({
          origemTipo: 'gps',
          origemId: 'gps',
          origemLabel: 'Minha localização atual',
          ponto: {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude
          },
          raioKm: raioSelecionado
        });
        toast.success(`Mostrando negócios em um raio de ${raioSelecionado} km da sua localização.`);
      },
      () => {
        setBuscandoGps(false);
        toast.error(
          'Não foi possível obter sua localização. Você pode selecionar seu bairro na lista ao lado.'
        );
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  return (
    <div className="panel map-panel">
      <div className="map-panel-header">
        <div>
          <h2>Mapa de Niterói e Região</h2>
          <p className="small-meta">
            Negócios com endereço completo ativado aparecem no pino exato da rua; os demais usam o centro aproximado do bairro para privacidade. Clique em um pino para ver detalhes.
          </p>
        </div>
        <span className="badge badge-approved">
          {itens.length} {itens.length === 1 ? 'negócio no mapa' : 'negócios no mapa'}
        </span>
      </div>

      <div className="map-controls">
        <label className="map-control-field">
          <span className="small-meta">Bairro de referência</span>
          <select
            aria-label="Bairro de referência para proximidade"
            value={bairroSelecionadoId}
            onChange={(e) => {
              const id = e.target.value;
              setBairroSelecionadoId(id);
              aplicarBairro(id, raioSelecionado);
            }}
          >
            {BAIRROS_GEO.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>
        </label>

        <div className="map-control-field">
          <span className="small-meta">Raio de busca</span>
          <div className="chip-row" style={{ marginBottom: 0 }}>
            {RAIOS_KM.map((km) => (
              <button
                key={km}
                type="button"
                className={
                  proximidade && proximidade.raioKm === km ? 'chip active' : 'chip'
                }
                onClick={() => {
                  setRaioSelecionado(km);
                  if (proximidade?.origemTipo === 'gps') {
                    onChangeProximidade({ ...proximidade, raioKm: km });
                  } else {
                    aplicarBairro(bairroSelecionadoId, km);
                  }
                }}
              >
                {km} km
              </button>
            ))}
          </div>
        </div>

        <div className="map-control-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={buscandoGps}
            onClick={handleUsarGps}
          >
            {buscandoGps ? 'Localizando...' : 'Usar minha localização'}
          </button>
          {proximidade && (
            <button
              type="button"
              className="btn btn-clear-active btn-sm"
              onClick={() => {
                onChangeProximidade(null);
                setClusterAtivoKey(null);
              }}
            >
              ✕ Limpar raio
            </button>
          )}
        </div>
      </div>

      <div ref={mapContainerRef} className="vizin-map-canvas" aria-label="Mapa interativo por bairros" />

      {clusterAtivo && (
        <div className="map-selected-cluster">
          <div className="map-selected-header">
            <div>
              <strong>{clusterAtivo.label}</strong>
              <span className="small-meta" style={{ marginLeft: '0.5rem' }}>
                {clusterAtivo.itens.length}{' '}
                {clusterAtivo.itens.length === 1 ? 'negócio' : 'negócios'}
                {clusterAtivo.distanciaKm !== null
                  ? ` • ~${formatarDistancia(clusterAtivo.distanciaKm)}`
                  : ''}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onFiltrarBairro(clusterAtivo.label.split(' - ')[0])}
              >
                Filtrar mural por este bairro
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setClusterAtivoKey(null)}
              >
                Fechar
              </button>
            </div>
          </div>

          <div className="map-cluster-list">
            {clusterAtivo.itens.map(({ empreendedor: emp, distanciaKm, enderecoExato, enderecoExibido }) => {
              const whatsUrl = buildWhatsAppUrl(emp.telefone, emp.nomeNegocio);
              return (
                <div key={emp.id} className="map-cluster-item">
                  <div className="map-cluster-item-info">
                    <div className="card-top">
                      <strong>{emp.nomeNegocio}</strong>
                      <RatingPill
                        resumo={resumosAvaliacoes[emp.id]}
                        onClick={() => onAbrirAvaliacoes(emp)}
                      />
                    </div>
                    <p className="small-meta">
                      {emp.ramoAtuacao} • {formatTipoAtendimento(emp.tipoAtendimento)}
                      {distanciaKm !== null ? ` • ~${formatarDistancia(distanciaKm)}` : ''}
                    </p>
                    {enderecoExato && (
                      <p className="small-meta">
                        <strong>Endereço:</strong> {enderecoExibido}
                      </p>
                    )}
                  </div>
                  <div className="map-cluster-item-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onVerServicos(emp)}
                    >
                      Ver serviços
                    </button>
                    {whatsUrl && (
                      <WhatsAppButton href={whatsUrl} nomeNegocio={emp.nomeNegocio} />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
