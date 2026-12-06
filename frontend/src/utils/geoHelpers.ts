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
  distanciaKm: number | null;
}

export interface ClusterBairro {
  key: string;
  label: string;
  coord: GeoPoint;
  distanciaKm: number | null;
  itens: EmpreendedorComGeo[];
}

export const CENTRO_NITEROI: GeoPoint = {
  lat: -22.8969,
  lng: -43.1066
};

export const BAIRROS_GEO: BairroGeoOption[] = [
  // Niterói
  { id: 'icarai', label: 'Icaraí - Niterói/RJ', cidade: 'Niterói', lat: -22.9056, lng: -43.1095, aliases: ['icarai'] },
  { id: 'centro-niteroi', label: 'Centro - Niterói/RJ', cidade: 'Niterói', lat: -22.8932, lng: -43.1235, aliases: ['centro - niteroi', 'centro niteroi'] },
  { id: 'santa-rosa', label: 'Santa Rosa - Niterói/RJ', cidade: 'Niterói', lat: -22.8987, lng: -43.0956, aliases: ['santa rosa'] },
  { id: 'fonseca', label: 'Fonseca - Niterói/RJ', cidade: 'Niterói', lat: -22.8834, lng: -43.0847, aliases: ['fonseca'] },
  { id: 'inga', label: 'Ingá - Niterói/RJ', cidade: 'Niterói', lat: -22.9039, lng: -43.1246, aliases: ['inga'] },
  { id: 'boa-viagem', label: 'Boa Viagem - Niterói/RJ', cidade: 'Niterói', lat: -22.9092, lng: -43.1286, aliases: ['boa viagem'] },
  { id: 'sao-domingos', label: 'São Domingos - Niterói/RJ', cidade: 'Niterói', lat: -22.9001, lng: -43.1277, aliases: ['sao domingos'] },
  { id: 'gragoata', label: 'Gragoatá - Niterói/RJ', cidade: 'Niterói', lat: -22.8992, lng: -43.1332, aliases: ['gragoata'] },
  { id: 'ponta-dareia', label: "Ponta d'Areia - Niterói/RJ", cidade: 'Niterói', lat: -22.8827, lng: -43.1255, aliases: ['ponta d areia', 'ponta dareia'] },
  { id: 'barreto', label: 'Barreto - Niterói/RJ', cidade: 'Niterói', lat: -22.8659, lng: -43.1038, aliases: ['barreto'] },
  { id: 'engenhoca', label: 'Engenhoca - Niterói/RJ', cidade: 'Niterói', lat: -22.8712, lng: -43.0953, aliases: ['engenhoca'] },
  { id: 'santana', label: 'Santana - Niterói/RJ', cidade: 'Niterói', lat: -22.8819, lng: -43.1112, aliases: ['santana'] },
  { id: 'sao-lourenco', label: 'São Lourenço - Niterói/RJ', cidade: 'Niterói', lat: -22.8856, lng: -43.1128, aliases: ['sao lourenco'] },
  { id: 'cubango', label: 'Cubango - Niterói/RJ', cidade: 'Niterói', lat: -22.8935, lng: -43.0952, aliases: ['cubango'] },
  { id: 'vital-brazil', label: 'Vital Brazil - Niterói/RJ', cidade: 'Niterói', lat: -22.9056, lng: -43.0994, aliases: ['vital brazil', 'vital brasil'] },
  { id: 'pe-pequeno', label: 'Pé Pequeno - Niterói/RJ', cidade: 'Niterói', lat: -22.9005, lng: -43.1018, aliases: ['pe pequeno'] },
  { id: 'fatima', label: 'Fátima - Niterói/RJ', cidade: 'Niterói', lat: -22.8944, lng: -43.1135, aliases: ['fatima'] },
  { id: 'sao-francisco', label: 'São Francisco - Niterói/RJ', cidade: 'Niterói', lat: -22.9178, lng: -43.0958, aliases: ['sao francisco'] },
  { id: 'charitas', label: 'Charitas - Niterói/RJ', cidade: 'Niterói', lat: -22.9275, lng: -43.0981, aliases: ['charitas'] },
  { id: 'jurujuba', label: 'Jurujuba - Niterói/RJ', cidade: 'Niterói', lat: -22.9317, lng: -43.1144, aliases: ['jurujuba'] },
  { id: 'cachoeiras', label: 'Cachoeiras - Niterói/RJ', cidade: 'Niterói', lat: -22.9132, lng: -43.0846, aliases: ['cachoeiras'] },
  { id: 'largo-da-batalha', label: 'Largo da Batalha - Niterói/RJ', cidade: 'Niterói', lat: -22.9034, lng: -43.0631, aliases: ['largo da batalha'] },
  { id: 'pendotiba', label: 'Pendotiba - Niterói/RJ', cidade: 'Niterói', lat: -22.9082, lng: -43.0588, aliases: ['pendotiba'] },
  { id: 'badu', label: 'Badu - Niterói/RJ', cidade: 'Niterói', lat: -22.9096, lng: -43.0544, aliases: ['badu'] },
  { id: 'ititioca', label: 'Ititioca - Niterói/RJ', cidade: 'Niterói', lat: -22.8995, lng: -43.0772, aliases: ['ititioca'] },
  { id: 'sape', label: 'Sapê - Niterói/RJ', cidade: 'Niterói', lat: -22.8952, lng: -43.0558, aliases: ['sape'] },
  { id: 'caramujo', label: 'Caramujo - Niterói/RJ', cidade: 'Niterói', lat: -22.8851, lng: -43.0672, aliases: ['caramujo'] },
  { id: 'maria-paula', label: 'Maria Paula - Niterói/RJ', cidade: 'Niterói', lat: -22.8942, lng: -43.0389, aliases: ['maria paula'] },
  { id: 'rio-do-ouro', label: 'Rio do Ouro - Niterói/RJ', cidade: 'Niterói', lat: -22.8938, lng: -43.0145, aliases: ['rio do ouro'] },
  { id: 'piratininga', label: 'Piratininga - Niterói/RJ', cidade: 'Niterói', lat: -22.9447, lng: -43.0748, aliases: ['piratininga'] },
  { id: 'cafuba', label: 'Cafubá - Niterói/RJ', cidade: 'Niterói', lat: -22.9369, lng: -43.0674, aliases: ['cafuba'] },
  { id: 'camboinhas', label: 'Camboinhas - Niterói/RJ', cidade: 'Niterói', lat: -22.9571, lng: -43.0598, aliases: ['camboinhas'] },
  { id: 'itaipu', label: 'Itaipu - Niterói/RJ', cidade: 'Niterói', lat: -22.9612, lng: -43.0402, aliases: ['itaipu'] },
  { id: 'maravista', label: 'Maravista - Niterói/RJ', cidade: 'Niterói', lat: -22.9531, lng: -43.0408, aliases: ['maravista'] },
  { id: 'engenho-do-mato', label: 'Engenho do Mato - Niterói/RJ', cidade: 'Niterói', lat: -22.9445, lng: -43.0252, aliases: ['engenho do mato'] },
  { id: 'itacoatiara', label: 'Itacoatiara - Niterói/RJ', cidade: 'Niterói', lat: -22.9742, lng: -43.0332, aliases: ['itacoatiara'] },
  { id: 'serra-grande', label: 'Serra Grande - Niterói/RJ', cidade: 'Niterói', lat: -22.9478, lng: -43.0445, aliases: ['serra grande'] },
  { id: 'regiao-oceanica', label: 'Região Oceânica - Niterói/RJ', cidade: 'Niterói', lat: -22.9498, lng: -43.0556, aliases: ['regiao oceanica'] },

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

  // Maricá
  { id: 'itaipuacu', label: 'Itaipuaçu - Maricá/RJ', cidade: 'Maricá', lat: -22.9682, lng: -42.9684, aliases: ['itaipuacu'] },
  { id: 'inoa', label: 'Inoã - Maricá/RJ', cidade: 'Maricá', lat: -22.9175, lng: -42.9319, aliases: ['inoa'] },
  { id: 'centro-marica', label: 'Centro - Maricá/RJ', cidade: 'Maricá', lat: -22.9194, lng: -42.8186, aliases: ['centro - marica', 'marica'] },
  { id: 'barra-marica', label: 'Barra de Maricá - Maricá/RJ', cidade: 'Maricá', lat: -22.9579, lng: -42.8195, aliases: ['barra de marica'] },

  // Itaboraí e Rio
  { id: 'itaborai', label: 'Centro - Itaboraí/RJ', cidade: 'Itaboraí', lat: -22.7445, lng: -42.8594, aliases: ['itaborai', 'manilha'] },
  { id: 'rio-centro', label: 'Centro - Rio de Janeiro/RJ', cidade: 'Rio de Janeiro', lat: -22.9068, lng: -43.1729, aliases: ['rio de janeiro', 'botafogo', 'copacabana', 'tijuca', 'barra da tijuca'] }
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

  // 1. Casamento específico por bairro (prioriza aliases mais longos)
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

  // 2. Fallback por cidade
  for (const cidade of CIDADES_FALLBACK) {
    if (norm.includes(cidade.match)) {
      return {
        coord: cidade.coord,
        label: cidade.label
      };
    }
  }

  // 3. Fallback regional (Niterói)
  return {
    coord: CENTRO_NITEROI,
    label: localizacao?.trim() || 'Niterói e Região'
  };
}

export function mapearEmpreendedoresComGeo(
  empreendedores: Empreendedor[],
  referencia: GeoPoint | null
): EmpreendedorComGeo[] {
  return empreendedores
    .map((emp) => {
      const geo = resolverCoordenadaLocalizacao(emp.localizacao);
      if (!geo) return null;
      const distanciaKm = referencia ? calcularDistanciaKm(referencia, geo.coord) : null;
      return {
        empreendedor: emp,
        coord: geo.coord,
        bairroLabel: geo.label,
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
    } else {
      map.set(key, {
        key,
        label: item.bairroLabel,
        coord: item.coord,
        distanciaKm: item.distanciaKm,
        itens: [item]
      });
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => (a.distanciaKm ?? 9999) - (b.distanciaKm ?? 9999)
  );
}
