import type { TipoAtendimento } from '../types/api';

export interface TipoAtendimentoOption {
  value: TipoAtendimento;
  label: string;
}

export interface InstagramLink {
  handle: string;
  url: string;
}

export const TIPO_ATENDIMENTO_OPTIONS: TipoAtendimentoOption[] = [
  { value: 'PRESENCIAL', label: 'Presencial' },
  { value: 'DOMICILIO', label: 'Em domicílio' },
  { value: 'ONLINE', label: 'Online' },
  { value: 'HIBRIDO', label: 'Híbrido (Presencial + Online)' }
];

export function formatTipoAtendimento(tipo?: TipoAtendimento | string | null): string {
  const found = TIPO_ATENDIMENTO_OPTIONS.find((opt) => opt.value === tipo);
  return found ? found.label : 'Presencial';
}

export function buildPhoneLink(telefone?: string | null): string | null {
  const digits = String(telefone || '').replace(/\D/g, '');
  if (digits.length < 8) return null;
  if (digits.length === 10 || digits.length === 11) {
    return `tel:+55${digits}`;
  }
  return `tel:${digits}`;
}

export function buildGoogleMapsUrl(
  localizacao?: string | null,
  tipoAtendimento?: TipoAtendimento | string | null,
  enderecoCompleto?: string | null,
  exibirEnderecoCompleto?: boolean | null
): string | null {
  const rua = exibirEnderecoCompleto && enderecoCompleto ? String(enderecoCompleto).trim() : '';
  const bairro = String(localizacao || '').trim();

  if (rua) {
    const query = bairro ? `${rua}, ${bairro}` : rua;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }

  if (tipoAtendimento !== 'PRESENCIAL' && tipoAtendimento !== 'HIBRIDO') {
    return null;
  }
  if (!bairro) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(bairro)}`;
}

export function buildWhatsAppUrl(
  telefone?: string | null,
  nomeNegocio?: string | null
): string | null {
  const digits = String(telefone || '').replace(/\D/g, '');
  if (digits.length < 10) return null;

  const numeroComDdi =
    digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;

  const mensagem = `Olá! Vi o negócio ${nomeNegocio || ''} na Vizin e gostaria de mais informações.`;
  return `https://wa.me/${numeroComDdi}?text=${encodeURIComponent(mensagem)}`;
}

export function buildInstagramLink(instagram?: string | null): InstagramLink | null {
  if (!instagram) return null;
  const clean = String(instagram)
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/[/?#].*$/, '')
    .replace(/^@+/, '');

  if (!/^[A-Za-z0-9._]{1,30}$/.test(clean)) return null;

  return {
    handle: `@${clean}`,
    url: `https://instagram.com/${clean}`
  };
}

export function sanitizeExternalUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || !String(rawUrl).trim()) return null;
  try {
    const parsed = new URL(String(rawUrl).trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

export function normalizeUrlWithHttps(rawUrl?: string | null): string | null {
  if (!rawUrl || !String(rawUrl).trim()) return null;
  const trimmed = String(rawUrl).trim();
  if (trimmed.startsWith('data:image/')) return trimmed;
  const withProto = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed.replace(/^\/+/, '')}`;
  return sanitizeExternalUrl(withProto) ?? withProto;
}
