import type { Empreendedor } from '../types/api';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface BairroGeoOption extends GeoPoint {
  id: string;
  label: string;
  cidade: string;
  aliases: string[];
}

export interface EmpreendedorComGeo {
  empreendedor: Empreendedor;
  coord: GeoPoint;
  bairroLabel: string;
  enderecoExato: boolean;
  enderecoExibido: string;
  distanciaKm: number | null;
}

export interface ClusterBairro {
  key: string;
  label: string;
  coord: GeoPoint;
  distanciaKm: number | null;
  temEnderecoExato: boolean;
  itens: EmpreendedorComGeo[];
}

export interface GeocodeResult {
  lat: number;
  lng: number;
  displayName: string;
}

export const CENTRO_NITEROI: GeoPoint = {
  lat: -22.8969,
  lng: -43.1066
};

export const BAIRROS_GEO: BairroGeoOption[] = [
  // Niterói — Praias da Baía, Centro e Zona Sul
  { id: 'icarai', label: 'Icaraí - Niterói/RJ', cidade: 'Niterói', lat: -22.9056, lng: -43.1095, aliases: ['icarai'] },
  { id: 'centro-niteroi', label: 'Centro - Niterói/RJ', cidade: 'Niterói', lat: -22.8932, lng: -43.1235, aliases: ['centro - niteroi', 'centro niteroi'] },
  { id: 'santa-rosa', label: 'Santa Rosa - Niterói/RJ', cidade: 'Niterói', lat: -22.8987, lng: -43.0956, aliases: ['santa rosa'] },
  { id: 'inga', label: 'Ingá - Niterói/RJ', cidade: 'Niterói', lat: -22.9039, lng: -43.1246, aliases: ['inga'] },
  { id: 'boa-viagem', label: 'Boa Viagem - Niterói/RJ', cidade: 'Niterói', lat: -22.9092, lng: -43.1286, aliases: ['boa viagem'] },
  { id: 'sao-domingos', label: 'São Domingos - Niterói/RJ', cidade: 'Niterói', lat: -22.9001, lng: -43.1277, aliases: ['sao domingos'] },
  { id: 'gragoata', label: 'Gragoatá - Niterói/RJ', cidade: 'Niterói', lat: -22.8992, lng: -43.1332, aliases: ['gragoata'] },
  { id: 'ponta-dareia', label: "Ponta d'Areia - Niterói/RJ", cidade: 'Niterói', lat: -22.8827, lng: -43.1255, aliases: ['ponta d areia', 'ponta dareia'] },
  { id: 'fatima', label: 'Fátima - Niterói/RJ', cidade: 'Niterói', lat: -22.8944, lng: -43.1135, aliases: ['fatima'] },
  { id: 'morro-do-estado', label: 'Morro do Estado - Niterói/RJ', cidade: 'Niterói', lat: -22.8992, lng: -43.1166, aliases: ['morro do estado'] },
  { id: 'vital-brazil', label: 'Vital Brazil - Niterói/RJ', cidade: 'Niterói', lat: -22.9056, lng: -43.0994, aliases: ['vital brazil', 'vital brasil'] },
  { id: 'pe-pequeno', label: 'Pé Pequeno - Niterói/RJ', cidade: 'Niterói', lat: -22.9005, lng: -43.1018, aliases: ['pe pequeno'] },
  { id: 'viradouro', label: 'Viradouro - Niterói/RJ', cidade: 'Niterói', lat: -22.9082, lng: -43.0898, aliases: ['viradouro'] },
  { id: 'sao-francisco', label: 'São Francisco - Niterói/RJ', cidade: 'Niterói', lat: -22.9178, lng: -43.0958, aliases: ['sao francisco'] },
  { id: 'charitas', label: 'Charitas - Niterói/RJ', cidade: 'Niterói', lat: -22.9275, lng: -43.0981, aliases: ['charitas'] },
  { id: 'jurujuba', label: 'Jurujuba - Niterói/RJ', cidade: 'Niterói', lat: -22.9317, lng: -43.1144, aliases: ['jurujuba'] },
  { id: 'cachoeiras', label: 'Cachoeiras - Niterói/RJ', cidade: 'Niterói', lat: -22.9132, lng: -43.0846, aliases: ['cachoeiras'] },

  // Niterói — Zona Norte
  { id: 'fonseca', label: 'Fonseca - Niterói/RJ', cidade: 'Niterói', lat: -22.8834, lng: -43.0847, aliases: ['fonseca'] },
  { id: 'barreto', label: 'Barreto - Niterói/RJ', cidade: 'Niterói', lat: -22.8659, lng: -43.1038, aliases: ['barreto'] },
  { id: 'engenhoca', label: 'Engenhoca - Niterói/RJ', cidade: 'Niterói', lat: -22.8712, lng: -43.0953, aliases: ['engenhoca'] },
  { id: 'santana', label: 'Santana - Niterói/RJ', cidade: 'Niterói', lat: -22.8819, lng: -43.1112, aliases: ['santana'] },
  { id: 'sao-lourenco', label: 'São Lourenço - Niterói/RJ', cidade: 'Niterói', lat: -22.8856, lng: -43.1128, aliases: ['sao lourenco'] },
  { id: 'cubango', label: 'Cubango - Niterói/RJ', cidade: 'Niterói', lat: -22.8935, lng: -43.0952, aliases: ['cubango'] },
  { id: 'tenente-jardim', label: 'Tenente Jardim - Niterói/RJ', cidade: 'Niterói', lat: -22.8664, lng: -43.0835, aliases: ['tenente jardim'] },
  { id: 'caramujo', label: 'Caramujo - Niterói/RJ', cidade: 'Niterói', lat: -22.8851, lng: -43.0672, aliases: ['caramujo'] },
  { id: 'baldeador', label: 'Baldeador - Niterói/RJ', cidade: 'Niterói', lat: -22.8788, lng: -43.0598, aliases: ['baldeador'] },
  { id: 'ilha-da-conceicao', label: 'Ilha da Conceição - Niterói/RJ', cidade: 'Niterói', lat: -22.8705, lng: -43.1165, aliases: ['ilha da conceicao'] },
  { id: 'santa-barbara', label: 'Santa Bárbara - Niterói/RJ', cidade: 'Niterói', lat: -22.8742, lng: -43.0642, aliases: ['santa barbara'] },
  { id: 'vicoso-jardim', label: 'Viçoso Jardim - Niterói/RJ', cidade: 'Niterói', lat: -22.8918, lng: -43.0815, aliases: ['vicoso jardim'] },
  { id: 'riodades', label: 'Riodades - Niterói/RJ', cidade: 'Niterói', lat: -22.8832, lng: -43.0928, aliases: ['riodades'] },

  // Niterói — Pendotiba
  { id: 'pendotiba', label: 'Pendotiba - Niterói/RJ', cidade: 'Niterói', lat: -22.9082, lng: -43.0588, aliases: ['pendotiba'] },
  { id: 'largo-da-batalha', label: 'Largo da Batalha - Niterói/RJ', cidade: 'Niterói', lat: -22.9034, lng: -43.0631, aliases: ['largo da batalha'] },
  { id: 'badu', label: 'Badu - Niterói/RJ', cidade: 'Niterói', lat: -22.9096, lng: -43.0544, aliases: ['badu'] },
  { id: 'sape', label: 'Sapê - Niterói/RJ', cidade: 'Niterói', lat: -22.8952, lng: -43.0558, aliases: ['sape'] },
  { id: 'maria-paula', label: 'Maria Paula - Niterói/RJ', cidade: 'Niterói', lat: -22.8942, lng: -43.0389, aliases: ['maria paula'] },
  { id: 'ititioca', label: 'Ititioca - Niterói/RJ', cidade: 'Niterói', lat: -22.8995, lng: -43.0772, aliases: ['ititioca'] },
  { id: 'maceio', label: 'Maceió - Niterói/RJ', cidade: 'Niterói', lat: -22.9175, lng: -43.0735, aliases: ['maceio'] },
  { id: 'matapaca', label: 'Matapaca - Niterói/RJ', cidade: 'Niterói', lat: -22.9012, lng: -43.0468, aliases: ['matapaca'] },
  { id: 'cantagalo', label: 'Cantagalo - Niterói/RJ', cidade: 'Niterói', lat: -22.9182, lng: -43.0572, aliases: ['cantagalo'] },
  { id: 'vila-progresso', label: 'Vila Progresso - Niterói/RJ', cidade: 'Niterói', lat: -22.9154, lng: -43.0485, aliases: ['vila progresso'] },
  { id: 'muriqui', label: 'Muriqui - Niterói/RJ', cidade: 'Niterói', lat: -22.9068, lng: -43.0315, aliases: ['muriqui'] },

  // Niterói — Região Oceânica e Leste
  { id: 'regiao-oceanica', label: 'Região Oceânica - Niterói/RJ', cidade: 'Niterói', lat: -22.9498, lng: -43.0556, aliases: ['regiao oceanica'] },
  { id: 'piratininga', label: 'Piratininga - Niterói/RJ', cidade: 'Niterói', lat: -22.9447, lng: -43.0748, aliases: ['piratininga'] },
  { id: 'cafuba', label: 'Cafubá - Niterói/RJ', cidade: 'Niterói', lat: -22.9369, lng: -43.0674, aliases: ['cafuba'] },
  { id: 'camboinhas', label: 'Camboinhas - Niterói/RJ', cidade: 'Niterói', lat: -22.9571, lng: -43.0598, aliases: ['camboinhas'] },
  { id: 'itaipu', label: 'Itaipu - Niterói/RJ', cidade: 'Niterói', lat: -22.9612, lng: -43.0402, aliases: ['itaipu'] },
  { id: 'maravista', label: 'Maravista - Niterói/RJ', cidade: 'Niterói', lat: -22.9531, lng: -43.0408, aliases: ['maravista'] },
  { id: 'engenho-do-mato', label: 'Engenho do Mato - Niterói/RJ', cidade: 'Niterói', lat: -22.9445, lng: -43.0252, aliases: ['engenho do mato'] },
  { id: 'jacare', label: 'Jacaré - Niterói/RJ', cidade: 'Niterói', lat: -22.9308, lng: -43.0532, aliases: ['jacare'] },
  { id: 'jardim-imbui', label: 'Jardim Imbuí - Niterói/RJ', cidade: 'Niterói', lat: -22.9388, lng: -43.0792, aliases: ['jardim imbui'] },
  { id: 'santo-antonio', label: 'Santo Antônio - Niterói/RJ', cidade: 'Niterói', lat: -22.9402, lng: -43.0545, aliases: ['santo antonio'] },
  { id: 'serra-grande', label: 'Serra Grande - Niterói/RJ', cidade: 'Niterói', lat: -22.9478, lng: -43.0445, aliases: ['serra grande'] },
  { id: 'itacoatiara', label: 'Itacoatiara - Niterói/RJ', cidade: 'Niterói', lat: -22.9742, lng: -43.0332, aliases: ['itacoatiara'] },
  { id: 'rio-do-ouro', label: 'Rio do Ouro - Niterói/RJ', cidade: 'Niterói', lat: -22.8938, lng: -43.0145, aliases: ['rio do ouro'] },
  { id: 'varzea-das-mocas', label: 'Várzea das Moças - Niterói/RJ', cidade: 'Niterói', lat: -22.8985, lng: -42.9905, aliases: ['varzea das mocas'] },

  // São Gonçalo
  { id: 'alcantara', label: 'Alcântara - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8211, lng: -43.0056, aliases: ['alcantara'] },
  { id: 'centro-sg', label: 'Centro - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8268, lng: -43.0537, aliases: ['centro - sao goncalo', 'centro sao goncalo', 'ze garoto'] },
  { id: 'neves', label: 'Neves - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8594, lng: -43.0956, aliases: ['neves'] },
  { id: 'paraiso', label: 'Paraíso - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8453, lng: -43.0772, aliases: ['paraiso'] },
  { id: 'rocha', label: 'Rocha - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8384, lng: -43.0631, aliases: ['rocha'] },
  { id: 'mutua', label: 'Mutuá - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8152, lng: -43.0504, aliases: ['mutua'] },
  { id: 'trindade', label: 'Trindade - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8158, lng: -43.0258, aliases: ['trindade'] },
  { id: 'colubande', label: 'Colubandê - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8434, lng: -43.0112, aliases: ['colubande'] },
  { id: 'tribobo', label: 'Tribobó - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8632, lng: -43.0145, aliases: ['tribobo'] },
  { id: 'jardim-catarina', label: 'Jardim Catarina - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8012, lng: -42.9874, aliases: ['jardim catarina'] },
  { id: 'barro-vermelho', label: 'Barro Vermelho - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8492, lng: -43.0815, aliases: ['barro vermelho'] },
  { id: 'boacu', label: 'Boaçu - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8112, lng: -43.0628, aliases: ['boacu'] },
  { id: 'gradim', label: 'Gradim - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8398, lng: -43.0895, aliases: ['gradim'] },
  { id: 'porto-da-pedra', label: 'Porto da Pedra - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8285, lng: -43.0772, aliases: ['porto da pedra'] },
  { id: 'sao-miguel', label: 'São Miguel - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8205, lng: -43.0665, aliases: ['sao miguel'] },
  { id: 'galo-branco', label: 'Galo Branco - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8425, lng: -43.0472, aliases: ['galo branco'] },
  { id: 'santa-catarina', label: 'Santa Catarina - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8498, lng: -43.0635, aliases: ['santa catarina'] },
  { id: 'nova-cidade', label: 'Nova Cidade - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8078, lng: -43.0352, aliases: ['nova cidade'] },
  { id: 'pita', label: 'Pita - São Gonçalo/RJ', cidade: 'São Gonçalo', lat: -22.8528, lng: -43.0892, aliases: ['pita'] },

  // Maricá
  { id: 'itaipuacu', label: 'Itaipuaçu - Maricá/RJ', cidade: 'Maricá', lat: -22.9682, lng: -42.9684, aliases: ['itaipuacu'] },
  { id: 'inoa', label: 'Inoã - Maricá/RJ', cidade: 'Maricá', lat: -22.9175, lng: -42.9319, aliases: ['inoa'] },
  { id: 'sao-jose-imbassai', label: 'São José do Imbassaí - Maricá/RJ', cidade: 'Maricá', lat: -22.9182, lng: -42.8885, aliases: ['sao jose do imbassai', 'imbassai'] },
  { id: 'centro-marica', label: 'Centro - Maricá/RJ', cidade: 'Maricá', lat: -22.9194, lng: -42.8186, aliases: ['centro - marica', 'marica'] },
  { id: 'aracatiba', label: 'Araçatiba - Maricá/RJ', cidade: 'Maricá', lat: -22.9278, lng: -42.8235, aliases: ['aracatiba'] },
  { id: 'barra-marica', label: 'Barra de Maricá - Maricá/RJ', cidade: 'Maricá', lat: -22.9579, lng: -42.8195, aliases: ['barra de marica'] },
  { id: 'cordeirinho', label: 'Cordeirinho - Maricá/RJ', cidade: 'Maricá', lat: -22.9548, lng: -42.7682, aliases: ['cordeirinho'] },
  { id: 'ponta-negra', label: 'Ponta Negra - Maricá/RJ', cidade: 'Maricá', lat: -22.9585, lng: -42.6952, aliases: ['ponta negra'] },

  // Itaboraí e Rio de Janeiro
  { id: 'manilha', label: 'Manilha - Itaboraí/RJ', cidade: 'Itaboraí', lat: -22.7432, lng: -42.9195, aliases: ['manilha'] },
  { id: 'venda-das-pedras', label: 'Venda das Pedras - Itaboraí/RJ', cidade: 'Itaboraí', lat: -22.7518, lng: -42.8862, aliases: ['venda das pedras'] },
  { id: 'itaborai', label: 'Centro - Itaboraí/RJ', cidade: 'Itaboraí', lat: -22.7445, lng: -42.8594, aliases: ['itaborai', 'outeiro das pedras'] },
  { id: 'rio-centro', label: 'Centro - Rio de Janeiro/RJ', cidade: 'Rio de Janeiro', lat: -22.9068, lng: -43.1729, aliases: ['centro - rio de janeiro', 'rio de janeiro'] },
  { id: 'botafogo', label: 'Botafogo - Rio de Janeiro/RJ', cidade: 'Rio de Janeiro', lat: -22.9519, lng: -43.1857, aliases: ['botafogo'] },
  { id: 'copacabana', label: 'Copacabana - Rio de Janeiro/RJ', cidade: 'Rio de Janeiro', lat: -22.9711, lng: -43.1822, aliases: ['copacabana'] },
  { id: 'flamengo', label: 'Flamengo - Rio de Janeiro/RJ', cidade: 'Rio de Janeiro', lat: -22.9333, lng: -43.1764, aliases: ['flamengo'] },
  { id: 'tijuca', label: 'Tijuca - Rio de Janeiro/RJ', cidade: 'Rio de Janeiro', lat: -22.9249, lng: -43.2325, aliases: ['tijuca'] },
  { id: 'barra-tijuca', label: 'Barra da Tijuca - Rio de Janeiro/RJ', cidade: 'Rio de Janeiro', lat: -23.0004, lng: -43.3659, aliases: ['barra da tijuca'] }
];

const CIDADES_FALLBACK: Array<{ match: string; label: string; coord: GeoPoint }> = [
  { match: 'sao goncalo', label: 'São Gonçalo/RJ', coord: { lat: -22.8268, lng: -43.0537 } },
  { match: 'marica', label: 'Maricá/RJ', coord: { lat: -22.9194, lng: -42.8186 } },
  { match: 'itaborai', label: 'Itaboraí/RJ', coord: { lat: -22.7445, lng: -42.8594 } },
  { match: 'rio de janeiro', label: 'Rio de Janeiro/RJ', coord: { lat: -22.9068, lng: -43.1729 } },
  { match: 'niteroi', label: 'Niterói/RJ', coord: CENTRO_NITEROI }
];

export function normalizarTextoGeo(valor: string): string {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function calcularDistanciaKm(a: GeoPoint, b: GeoPoint): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
  return Number((R * c).toFixed(2));
}

export function formatarDistancia(km: number): string {
  if (km < 1) {
    return `${Math.max(100, Math.round(km * 1000))} m`;
  }
  return `${km.toFixed(1).replace('.', ',')} km`;
}

export function resolverCoordenadaLocalizacao(localizacao?: string | null): {
  coord: GeoPoint;
  label: string;
} | null {
  const norm = normalizarTextoGeo(localizacao || '');
  if (!norm) return null;

  let melhor: BairroGeoOption | null = null;
  let melhorTam = 0;

  for (const bairro of BAIRROS_GEO) {
    for (const alias of bairro.aliases) {
      if (norm.includes(alias) && alias.length > melhorTam) {
        melhor = bairro;
        melhorTam = alias.length;
      }
    }
  }

  if (melhor) {
    return {
      coord: { lat: melhor.lat, lng: melhor.lng },
      label: melhor.label
    };
  }

  for (const cidade of CIDADES_FALLBACK) {
    if (norm.includes(cidade.match)) {
      return {
        coord: cidade.coord,
        label: cidade.label
      };
    }
  }

  return {
    coord: CENTRO_NITEROI,
    label: localizacao?.trim() || 'Niterói e Região'
  };
}

export async function geocodificarEndereco(
  enderecoCompleto: string,
  localizacao: string
): Promise<GeocodeResult | null> {
  const rua = enderecoCompleto.trim();
  const bairro = localizacao.trim();
  if (!rua) return null;

  const consultas = [
    `${rua}, ${bairro || 'Niterói, RJ'}, Brasil`,
    `${rua}, Niterói, RJ, Brasil`
  ];

  for (const q of consultas) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'Accept-Language': 'pt-BR'
        }
      });
      if (!res.ok) continue;
      const lista = (await res.json()) as Array<{ lat?: string; lon?: string; display_name?: string }>;
      if (Array.isArray(lista) && lista.length > 0 && lista[0].lat && lista[0].lon) {
        const lat = Number(lista[0].lat);
        const lng = Number(lista[0].lon);
        if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
          return {
            lat: Number(lat.toFixed(6)),
            lng: Number(lng.toFixed(6)),
            displayName: lista[0].display_name || `${rua}, ${bairro}`
          };
        }
      }
    } catch {
      // Tenta próxima variação ou retorna null
    }
  }
  return null;
}

export function mapearEmpreendedoresComGeo(
  empreendedores: Empreendedor[],
  referencia: GeoPoint | null
): EmpreendedorComGeo[] {
  return empreendedores
    .map((emp) => {
      const temCoordExata =
        Boolean(emp.exibirEnderecoCompleto) &&
        typeof emp.latitude === 'number' &&
        typeof emp.longitude === 'number' &&
        !Number.isNaN(emp.latitude) &&
        !Number.isNaN(emp.longitude);

      if (temCoordExata) {
        const coord = { lat: emp.latitude as number, lng: emp.longitude as number };
        const enderecoExibido = emp.enderecoCompleto
          ? `${emp.enderecoCompleto} • ${emp.localizacao}`
          : emp.localizacao;
        return {
          empreendedor: emp,
          coord,
          bairroLabel: emp.enderecoCompleto || emp.localizacao,
          enderecoExato: true,
          enderecoExibido,
          distanciaKm: referencia ? calcularDistanciaKm(referencia, coord) : null
        };
      }

      const geo = resolverCoordenadaLocalizacao(emp.localizacao);
      if (!geo) return null;
      const distanciaKm = referencia ? calcularDistanciaKm(referencia, geo.coord) : null;
      return {
        empreendedor: emp,
        coord: geo.coord,
        bairroLabel: geo.label,
        enderecoExato: false,
        enderecoExibido: emp.localizacao,
        distanciaKm
      };
    })
    .filter((item): item is EmpreendedorComGeo => item !== null);
}

export function filtrarPorRaioKm(
  itens: EmpreendedorComGeo[],
  raioKm: number | null
): EmpreendedorComGeo[] {
  if (raioKm === null || raioKm <= 0) {
    return itens;
  }
  return itens
    .filter((item) => item.distanciaKm !== null && item.distanciaKm <= raioKm)
    .sort((a, b) => (a.distanciaKm ?? 9999) - (b.distanciaKm ?? 9999));
}

export function agruparPorBairro(itens: EmpreendedorComGeo[]): ClusterBairro[] {
  const map = new Map<string, ClusterBairro>();

  for (const item of itens) {
    const key = `${item.coord.lat.toFixed(4)},${item.coord.lng.toFixed(4)}`;
    const existente = map.get(key);
    if (existente) {
      existente.itens.push(item);
      existente.temEnderecoExato = existente.temEnderecoExato || item.enderecoExato;
    } else {
      map.set(key, {
        key,
        label: item.enderecoExato
          ? `${item.empreendedor.enderecoCompleto || item.bairroLabel} (${item.empreendedor.localizacao})`
          : item.bairroLabel,
        coord: item.coord,
        distanciaKm: item.distanciaKm,
        temEnderecoExato: item.enderecoExato,
        itens: [item]
      });
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => (a.distanciaKm ?? 9999) - (b.distanciaKm ?? 9999)
  );
}
