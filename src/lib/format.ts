import type { FreteStatus, Modal, Papel, PropostaStatus } from './types';

export const brl = (v: number | null | undefined) =>
  v == null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const kg = (v: number) =>
  v >= 1000 ? `${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} t` : `${v} kg`;

export const data = (iso: string | null | undefined) => {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
};

/** Aceita "dd/mm/aaaa" e devolve "aaaa-mm-dd", ou null se inválida. */
export function dataParaIso(br: string): string | null {
  const m = br.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  return Number.isNaN(Date.parse(iso)) ? null : iso;
}

export const numero = (s: string) => {
  const n = Number(s.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};

export const nomePapel: Record<Papel, string> = {
  empresa: 'Empresa',
  motorista: 'Motorista',
  barqueiro: 'Barqueiro',
  admin: 'Admin',
};

export const nomeModal: Record<Modal, string> = {
  rodoviario: 'Rodoviário',
  fluvial: 'Fluvial',
  misto: 'Rodo + fluvial',
};

export const nomeStatus: Record<FreteStatus, string> = {
  aberto: 'Aberto',
  em_negociacao: 'Em negociação',
  confirmado: 'Confirmado',
  em_transito: 'Em trânsito',
  entregue: 'Entregue',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
};

export const nomeStatusProposta: Record<PropostaStatus, string> = {
  enviada: 'Enviada',
  aceita: 'Aceita',
  recusada: 'Recusada',
  retirada: 'Retirada',
};

export const whatsappUrl = (telefone: string, texto: string) =>
  `https://wa.me/${telefone.replace(/\D/g, '')}?text=${encodeURIComponent(texto)}`;
