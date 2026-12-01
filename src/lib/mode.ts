import 'server-only';
import { getSettings } from './settings';

/* ==========================================================================
   Mode de paiement actif
   - « saspay » : clés et secret SaaSPay présents et cohérents → paiements réels, clés réelles.
   - « test »   : aucune passerelle configurée, mode test autorisé → passerelle simulée, clés de test.
   - « none »   : rien de configuré et mode test désactivé → le paiement est fermé.
   ========================================================================== */

export type PaymentMode = 'saspay' | 'test' | 'none';

export function saspayConfig() {
  const env = (process.env.SASPAY_ENVIRONMENT === 'live' ? 'live' : 'sandbox') as 'live' | 'sandbox';
  return {
    env,
    baseUrl: (process.env.SASPAY_API_BASE_URL || (env === 'live' ? 'https://api.saspay.me/api/v1' : 'https://sandbox-api.saspay.me/api/v1')).replace(/\/$/, ''),
    secretKey: process.env.SASPAY_SECRET_KEY || '',
    webhookSecret: process.env.SASPAY_WEBHOOK_SECRET || '',
  };
}

/** Clé de test uniquement vers le bac à sable, clé réelle uniquement vers l'hôte réel. */
export function saspayKeyMatchesEnv() {
  const c = saspayConfig();
  if (!c.secretKey) return false;
  if (process.env.SASPAY_API_BASE_URL) return true;
  return c.env === 'live' ? c.secretKey.startsWith('sk_live_') : c.secretKey.startsWith('sk_test_');
}

export function saspayConfigured() {
  const c = saspayConfig();
  return Boolean(c.secretKey && c.webhookSecret && saspayKeyMatchesEnv());
}

export async function getPaymentMode(): Promise<PaymentMode> {
  if (saspayConfigured()) return 'saspay';
  if (process.env.PAYMENT_TEST_MODE === 'off') return 'none';
  const s = await getSettings();
  return s.payments.test_mode_enabled ? 'test' : 'none';
}

/** Les clés de test ne sont délivrées qu'aux commandes passées en mode test, et inversement. */
export async function isTestKeyMode() {
  return (await getPaymentMode()) === 'test';
}
