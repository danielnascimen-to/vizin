import { describe, expect, it } from 'vitest';
import type { Empreendedor } from '../types/api';
import {
  agruparPorBairro,
  BAIRROS_GEO,
  calcularDistanciaKm,
  filtrarPorRaioKm,
  formatarDistancia,
  mapearEmpreendedoresComGeo,
  normalizarTextoGeo,
  resolverCoordenadaLocalizacao
} from './geoHelpers';

function mockEmp(id: number, nomeNegocio: string, localizacao: string): Empreendedor {
  return {
    id,
    nome: 'Responsável',
    nomeNegocio,
    ramoAtuacao: 'Gastronomia',
    telefone: '(21) 99999-0000',
    email: `negocio${id}@exemplo.com`,
    localizacao,
    tipoAtendimento: 'PRESENCIAL',
    instagram: null,
    sitePortfolio: null,
    imagemUrl: null,
    status: 'APROVADO',
    motivoRejeicao: null,
    usuarioId: 1,
    criadoEm: '2026-12-01T10:00:00'
  };
}

describe('geoHelpers', () => {
  it('normaliza acentos, maiúsculas e pontuação', () => {
    expect(normalizarTextoGeo('Icaraí - Niterói/RJ!')).toBe('icarai - niteroi rj');
  });

  it('calcula distância Haversine coerente entre Icaraí e Centro de Niterói', () => {
    const icarai = BAIRROS_GEO.find((b) => b.id === 'icarai')!;
    const centro = BAIRROS_GEO.find((b) => b.id === 'centro-niteroi')!;

    expect(calcularDistanciaKm(icarai, icarai)).toBe(0);
    const dist = calcularDistanciaKm(icarai, centro);
    expect(dist).toBeGreaterThan(1);
    expect(dist).toBeLessThan(4);
  });

  it('formata distâncias em metros e quilômetros', () => {
    expect(formatarDistancia(0.45)).toBe('450 m');
    expect(formatarDistancia(3.25)).toBe('3,3 km');
  });

  it('resolve bairros conhecidos e aplica fallback regional', () => {
    const icarai = resolverCoordenadaLocalizacao('Icaraí - Niterói/RJ');
    expect(icarai?.label).toBe('Icaraí - Niterói/RJ');

    const sg = resolverCoordenadaLocalizacao('Algum Bairro - São Gonçalo/RJ');
    expect(sg?.label).toBe('São Gonçalo/RJ');
  });

  it('filtra por raio de proximidade e agrupa negócios no mesmo bairro', () => {
    const icarai = BAIRROS_GEO.find((b) => b.id === 'icarai')!;
    const lista = [
      mockEmp(1, 'Café Icaraí', 'Icaraí - Niterói/RJ'),
      mockEmp(2, 'Padaria Icaraí', 'Icaraí - Niterói/RJ'),
      mockEmp(3, 'Ateliê Itaipuaçu', 'Itaipuaçu - Maricá/RJ')
    ];

    const mapeados = mapearEmpreendedoresComGeo(lista, icarai);
    const ate5km = filtrarPorRaioKm(mapeados, 5);

    expect(ate5km).toHaveLength(2);
    const clusters = agruparPorBairro(ate5km);
    expect(clusters).toHaveLength(1);
    expect(clusters[0].itens).toHaveLength(2);
  });

  it('resolve novos bairros oficiais de Niterói (Ilha da Conceição e Jacaré)', () => {
    expect(resolverCoordenadaLocalizacao('Ilha da Conceição - Niterói/RJ')?.label).toBe(
      'Ilha da Conceição - Niterói/RJ'
    );
    expect(resolverCoordenadaLocalizacao('Jacaré - Niterói/RJ')?.label).toBe(
      'Jacaré - Niterói/RJ'
    );
  });

  it('usa coordenada exata quando exibirEnderecoCompleto está ativo e centro do bairro quando inativo', () => {
    const publico: Empreendedor = {
      ...mockEmp(10, 'Café Rua Exata', 'Icaraí - Niterói/RJ'),
      enderecoCompleto: 'Rua Moreira César, 250',
      exibirEnderecoCompleto: true,
      latitude: -22.9061,
      longitude: -43.1098
    };
    const privado: Empreendedor = {
      ...mockEmp(11, 'Ateliê Privado', 'Icaraí - Niterói/RJ'),
      enderecoCompleto: 'Rua Secreta, 99',
      exibirEnderecoCompleto: false,
      latitude: -22.9999,
      longitude: -43.9999
    };

    const [geoPublico, geoPrivado] = mapearEmpreendedoresComGeo([publico, privado], null);
    expect(geoPublico.enderecoExato).toBe(true);
    expect(geoPublico.coord).toEqual({ lat: -22.9061, lng: -43.1098 });
    expect(geoPrivado.enderecoExato).toBe(false);
    expect(geoPrivado.coord.lat).not.toBe(-22.9999);
  });
});
