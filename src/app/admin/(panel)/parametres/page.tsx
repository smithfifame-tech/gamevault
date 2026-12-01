import { CheckCircle2, XCircle } from 'lucide-react';
import { db } from '@/lib/db';
import { getSettings, siteUrl } from '@/lib/settings';
import { getPaymentMode, saspayConfig, saspayKeyMatchesEnv } from '@/lib/mode';
import { mailTransportName } from '@/lib/mailer';
import { AdminTitle } from '@/components/admin/ui';
import { SettingsForm } from '@/components/admin/SettingsForm';

function Row({ ok, label, detail }: { ok: boolean; label: string; detail?: string }) {
  return <li className="flex items-start gap-3 py-2 text-sm">{ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />}<span>{label}{detail && <span className="block text-xs text-muted">{detail}</span>}</span></li>;
}

export default async function AdminSettings() {
  const [s, mode, products] = await Promise.all([getSettings(), getPaymentMode(), db()<{ slug: string; title: string }[]>`select slug, title from products where is_active order by sort, title`]);
  const c = saspayConfig();
  return (
    <>
      <AdminTitle title="Paramètres" />
      <section className="card mb-6 grid gap-6 p-6 lg:grid-cols-2">
        <div>
          <h2 className="font-display font-semibold uppercase">Paiement SaaSPay</h2>
          <p className="mt-1 text-sm text-muted">Mode actuel : <b className="text-white">{mode === 'saspay' ? `SaaSPay ${c.env === 'live' ? '(réel)' : '(bac à sable)'}` : mode === 'test' ? 'Test (simulation)' : 'Fermé'}</b></p>
          <ul className="mt-3 divide-y divide-white/[0.05]">
            <Row ok={!!c.secretKey} label="SASPAY_SECRET_KEY" detail="Clé secrète (sk_test_… ou sk_live_…), uniquement côté serveur." />
            <Row ok={!!c.secretKey && saspayKeyMatchesEnv()} label={`SASPAY_ENVIRONMENT = ${c.env}`} detail="« sandbox » avec sk_test_, « live » avec sk_live_." />
            <Row ok={!!c.webhookSecret} label="SASPAY_WEBHOOK_SECRET" detail="signing_secret affiché une seule fois à la création du webhook." />
          </ul>
          <div className="mt-4 rounded-xl bg-ink/60 p-4 text-xs leading-relaxed text-white/70">
            <p className="font-semibold text-white">Mise en service</p>
            <ol className="mt-2 list-decimal space-y-1 pl-4">
              <li>Dans app.saspay.me, créez un webhook vers <code className="text-accent">{siteUrl()}/api/webhooks/saspay</code> (événement <code>transaction.success</code>).</li>
              <li>Dans Vercel → Settings → Environment Variables, ajoutez les trois variables ci-dessus, puis redéployez.</li>
              <li>Ajoutez des clés RÉELLES dans chaque produit (les clés de test ne sont jamais vendues en mode réel).</li>
            </ol>
          </div>
        </div>
        <div>
          <h2 className="font-display font-semibold uppercase">Sécurité et services</h2>
          <ul className="mt-3 divide-y divide-white/[0.05]">
            <Row ok={!!process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 32} label="AUTH_SECRET" detail="Signature des sessions." />
            <Row ok={!!process.env.LICENSE_ENCRYPTION_KEY && process.env.LICENSE_ENCRYPTION_KEY.length >= 32} label="LICENSE_ENCRYPTION_KEY" detail="Chiffrement des clés de licence. Ne jamais la changer sans migrer les clés." />
            <Row ok={mailTransportName() !== 'none'} label={`E-mails : ${mailTransportName() === 'none' ? 'non configurés' : mailTransportName().toUpperCase()}`} detail="RESEND_API_KEY ou SMTP_* + MAIL_FROM." />
            <Row ok={!!process.env.SITE_URL} label={`SITE_URL = ${siteUrl()}`} detail="Utilisée dans les e-mails et les retours de paiement." />
          </ul>
          <p className="mt-4 text-xs text-muted">Sauvegardes : la base PostgreSQL est hébergée chez Supabase (sauvegardes quotidiennes automatiques du projet). Exportez aussi régulièrement le schéma <code>gamevault</code>.</p>
        </div>
      </section>
      <SettingsForm initial={s} products={products} />
    </>
  );
}
