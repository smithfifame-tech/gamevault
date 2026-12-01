// Fonctions de mise en forme utilisables côté serveur ET navigateur.

const ZERO_DECIMAL = ['XOF', 'XAF', 'GNF', 'RWF', 'UGX', 'JPY', 'KRW', 'CLP', 'VND'];

export function isZeroDecimal(currency: string) {
  return ZERO_DECIMAL.includes(currency.toUpperCase());
}

export function money(amount: number, currency = 'XOF') {
  const zero = isZeroDecimal(currency);
  try {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency,
      minimumFractionDigits: zero ? 0 : 2,
      maximumFractionDigits: zero ? 0 : 2,
    }).format(amount).replace(/ /g, ' ');
  } catch {
    return `${amount.toFixed(zero ? 0 : 2)} ${currency}`;
  }
}

export function roundMoney(amount: number, currency = 'XOF') {
  return isZeroDecimal(currency) ? Math.round(amount) : Math.round(amount * 100) / 100;
}

export function toCents(amount: number) {
  return Math.round(amount * 100);
}

export function dateFr(d: string | Date | null | undefined, withTime = false) {
  if (!d) return '—';
  const date = typeof d === 'string' ? new Date(d) : d;
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit', month: 'long', year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    timeZone: 'Africa/Porto-Novo',
  }).format(date);
}

export const ORDER_STATUS: Record<string, { label: string; tone: 'ok' | 'warn' | 'bad' | 'info' }> = {
  pending_payment: { label: 'En attente de paiement', tone: 'warn' },
  paid: { label: 'Payée', tone: 'info' },
  delivered: { label: 'Livrée', tone: 'ok' },
  partially_delivered: { label: 'Livraison partielle', tone: 'warn' },
  failed: { label: 'Paiement échoué', tone: 'bad' },
  cancelled: { label: 'Annulée', tone: 'bad' },
  refunded: { label: 'Remboursée', tone: 'info' },
};

export const PAYMENT_STATUS: Record<string, { label: string; tone: 'ok' | 'warn' | 'bad' | 'info' }> = {
  unpaid: { label: 'Non payée', tone: 'warn' },
  pending: { label: 'Paiement en attente', tone: 'warn' },
  paid: { label: 'Paiement confirmé', tone: 'ok' },
  failed: { label: 'Paiement échoué', tone: 'bad' },
  refunded: { label: 'Remboursé', tone: 'info' },
};

export const DELIVERY_STATUS: Record<string, { label: string; tone: 'ok' | 'warn' | 'bad' | 'info' }> = {
  pending: { label: 'En attente du paiement', tone: 'warn' },
  delivered: { label: 'Livré', tone: 'ok' },
  awaiting_stock: { label: 'En attente de réapprovisionnement', tone: 'warn' },
  revoked: { label: 'Révoqué', tone: 'bad' },
};

export function slugify(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}
