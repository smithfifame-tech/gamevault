import 'server-only';
import { db } from './db';
import { sendMail } from './mailer';
import { getFullOrder, type FullOrder } from './orders';
import { getSettings, siteUrl } from './settings';
import { money, dateFr } from './format';

/* E-mails transactionnels GAMEVAULT — mise en page sombre, accent de la marque, version texte incluse. */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

async function layout(title: string, intro: string, body: string, cta?: { label: string; url: string }) {
  const s = await getSettings();
  const accent = /^#[0-9a-f]{6}$/i.test(s.store.accent) ? s.store.accent : '#E63946';
  const name = esc(s.store.name || 'GAMEVAULT');
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title></head>
<body style="margin:0;background:#08090D;font-family:Segoe UI,Helvetica,Arial,sans-serif;color:#E8EAF0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#08090D;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#11141B;border:1px solid #1f2430;border-radius:18px;overflow:hidden">
<tr><td style="padding:26px 32px;border-bottom:1px solid #1f2430;background:linear-gradient(135deg,#11141B 0%,#1a0d10 100%)">
<span style="display:inline-block;width:12px;height:12px;background:${accent};transform:rotate(45deg);margin-right:10px"></span>
<span style="font-weight:900;letter-spacing:6px;font-size:18px;color:#fff">${name}</span></td></tr>
<tr><td style="padding:32px">
<h1 style="margin:0 0 12px;font-size:22px;color:#fff">${esc(title)}</h1>
<p style="margin:0 0 20px;line-height:1.6;color:#B6BDCA">${intro}</p>
${body}
${cta ? `<p style="margin:28px 0 8px"><a href="${cta.url}" style="display:inline-block;background:${accent};color:#fff;text-decoration:none;font-weight:700;padding:14px 26px;border-radius:12px">${esc(cta.label)}</a></p>` : ''}
</td></tr>
<tr><td style="padding:20px 32px;border-top:1px solid #1f2430;color:#7C8495;font-size:12px;line-height:1.6">
${name} — boutique de jeux vidéo numériques. ${s.store.contact_email ? `Support : <a style="color:#B6BDCA" href="mailto:${esc(s.store.contact_email)}">${esc(s.store.contact_email)}</a>` : `Support : <a style="color:#B6BDCA" href="${siteUrl()}/support">${siteUrl()}/support</a>`}
</td></tr></table></td></tr></table></body></html>`;
}

function itemsTable(o: FullOrder) {
  const rows = o.items.map((i) => `<tr><td style="padding:10px 0;border-bottom:1px solid #1f2430;color:#E8EAF0">${esc(i.title)}${i.platform ? ` <span style="color:#7C8495">· ${esc(i.platform.toUpperCase())}</span>` : ''} × ${i.quantity}</td>
<td align="right" style="padding:10px 0;border-bottom:1px solid #1f2430;color:#E8EAF0;white-space:nowrap">${money(i.line_total, o.currency)}</td></tr>`).join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">${rows}
${o.discount > 0 ? `<tr><td style="padding:10px 0;color:#B6BDCA">Réduction${o.coupon_code ? ` (${esc(o.coupon_code)})` : ''}</td><td align="right" style="color:#B6BDCA">−${money(o.discount, o.currency)}</td></tr>` : ''}
<tr><td style="padding:14px 0 0;font-weight:700;color:#fff">Total</td><td align="right" style="padding:14px 0 0;font-weight:700;color:#fff">${money(o.total, o.currency)}</td></tr></table>
${o.is_test ? '<p style="margin:16px 0 0;padding:10px 12px;border-radius:10px;background:#2a1f0a;color:#F4C26B;font-size:13px">Commande passée en MODE TEST : aucun paiement réel, clés de test sans valeur.</p>' : ''}`;
}

const orderUrl = (o: FullOrder) => `${siteUrl()}/paiement/retour?order=${encodeURIComponent(o.order_number)}&t=${encodeURIComponent(o.access_token)}`;
const textItems = (o: FullOrder) => o.items.map((i) => `- ${i.title} (${i.platform || 'numérique'}) x${i.quantity} : ${money(i.line_total, o.currency)}`).join('\n') + `\nTotal : ${money(o.total, o.currency)}`;

async function alreadySent(template: string, orderId: number) {
  const r = await db()`select 1 from email_logs where template = ${template} and order_id = ${orderId} and status = 'sent' limit 1`;
  return r.length > 0;
}

export async function sendAccountCreatedEmail(user: { email: string; first_name: string }) {
  const s = await getSettings();
  const html = await layout(`Bienvenue sur ${s.store.name}`, `Bonjour ${esc(user.first_name || '')}, votre compte est prêt. Retrouvez-y vos commandes, vos clés et vos téléchargements.`,
    '<p style="color:#B6BDCA;line-height:1.6;margin:0">Conseil : gardez votre mot de passe pour vous et activez vos clés dès réception.</p>',
    { label: 'Accéder à mon espace', url: `${siteUrl()}/compte` });
  return sendMail({ to: user.email, subject: `Bienvenue sur ${s.store.name}`, html, text: `Votre compte ${s.store.name} est créé : ${siteUrl()}/compte`, template: 'account_created' });
}

export async function sendOrderCreatedEmail(orderId: number) {
  const o = await getFullOrder({ id: orderId });
  if (!o) return;
  const html = await layout(`Commande ${o.order_number} enregistrée`, `Merci ${esc(o.first_name)} ! Votre commande du ${dateFr(o.created_at, true)} est en attente de paiement. Vos produits seront livrés automatiquement dès la confirmation du paiement.`,
    itemsTable(o), { label: 'Suivre ma commande', url: orderUrl(o) });
  return sendMail({ to: o.email, subject: `Commande ${o.order_number} — en attente de paiement`, html, text: `Commande ${o.order_number} en attente de paiement.\n${textItems(o)}\nSuivi : ${orderUrl(o)}`, template: 'order_created', orderId: o.id });
}

export async function sendPaymentPendingEmail(orderId: number, onlyOnce = false) {
  if (onlyOnce && (await alreadySent('payment_pending', orderId))) return;
  const o = await getFullOrder({ id: orderId });
  if (!o) return;
  const html = await layout('Paiement en cours de confirmation', `Le paiement de la commande ${o.order_number} est en attente de confirmation par l'opérateur. Aucune action n'est nécessaire : vous recevrez vos produits automatiquement dès sa validation.`,
    itemsTable(o), { label: 'Voir le statut', url: orderUrl(o) });
  return sendMail({ to: o.email, subject: `Paiement en attente — ${o.order_number}`, html, text: `Paiement en attente pour ${o.order_number}. Statut : ${orderUrl(o)}`, template: 'payment_pending', orderId: o.id });
}

export async function sendPaymentFailedEmail(orderId: number) {
  const o = await getFullOrder({ id: orderId });
  if (!o || o.payment_status === 'paid') return;
  const html = await layout('Le paiement n\'a pas abouti', `Le paiement de la commande ${o.order_number} a échoué ou a été annulé. Aucun montant n'a été débité pour cette tentative. Vous pouvez réessayer en un clic.`,
    itemsTable(o), { label: 'Réessayer le paiement', url: orderUrl(o) });
  return sendMail({ to: o.email, subject: `Paiement échoué — ${o.order_number}`, html, text: `Le paiement de ${o.order_number} a échoué. Réessayer : ${orderUrl(o)}`, template: 'payment_failed', orderId: o.id });
}

export async function sendPaymentConfirmedEmail(orderId: number) {
  if (await alreadySent('payment_confirmed', orderId)) return;
  const o = await getFullOrder({ id: orderId });
  if (!o) return;
  const html = await layout('Paiement confirmé', `Votre paiement pour la commande ${o.order_number} est confirmé${o.paid_at ? ` le ${dateFr(o.paid_at, true)}` : ''}. Merci pour votre confiance !`,
    itemsTable(o), { label: 'Voir ma commande', url: orderUrl(o) });
  return sendMail({ to: o.email, subject: `Paiement confirmé — ${o.order_number}`, html, text: `Paiement confirmé pour ${o.order_number}.\n${textItems(o)}`, template: 'payment_confirmed', orderId: o.id });
}

/** Livraison numérique : lien vers la page sécurisée des clés et téléchargements (les clés ne circulent pas en clair par e-mail). */
export async function sendDeliveryEmail(orderId: number) {
  const o = await getFullOrder({ id: orderId });
  if (!o) return;
  const lines = o.items.map((i) => {
    const st = i.delivery_status === 'delivered' ? (i.product_type === 'download' ? 'Téléchargement disponible' : `${i.delivered_qty} clé(s) disponible(s)`)
      : i.delivery_status === 'awaiting_stock' ? `${i.delivered_qty}/${i.quantity} livrée(s) — le reste arrive automatiquement dès réapprovisionnement` : 'En attente';
    return `<tr><td style="padding:10px 0;border-bottom:1px solid #1f2430">${esc(i.title)}${i.platform ? ` · ${esc(i.platform.toUpperCase())}` : ''}</td><td align="right" style="padding:10px 0;border-bottom:1px solid #1f2430;color:#7EE2A8">${st}</td></tr>`;
  }).join('');
  const html = await layout('Vos produits sont prêts', `Votre commande ${o.order_number} est livrée. Cliquez ci-dessous pour afficher vos clés et télécharger vos fichiers sur une page sécurisée. Ils restent aussi disponibles dans votre espace client.`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;color:#E8EAF0">${lines}</table>
<p style="margin:18px 0 0;color:#7C8495;font-size:12px;line-height:1.6">Ne partagez jamais ce lien : il donne accès à vos clés. Les liens de téléchargement générés sont temporaires et à usage unique.</p>
${o.is_test ? '<p style="margin:12px 0 0;color:#F4C26B;font-size:13px">MODE TEST : les clés affichées sont fictives.</p>' : ''}`,
    { label: 'Afficher mes clés et téléchargements', url: orderUrl(o) });
  return sendMail({ to: o.email, subject: `Livraison de votre commande ${o.order_number}`, html, text: `Vos produits sont disponibles : ${orderUrl(o)}`, template: 'digital_delivery', orderId: o.id });
}

export async function sendPasswordResetEmail(email: string, link: string) {
  const html = await layout('Réinitialisation du mot de passe', 'Vous avez demandé à réinitialiser votre mot de passe. Ce lien est valable 1 heure et ne peut servir qu\'une fois. Si vous n\'êtes pas à l\'origine de cette demande, ignorez cet e-mail.', '', { label: 'Choisir un nouveau mot de passe', url: link });
  return sendMail({ to: email, subject: 'Réinitialisation de votre mot de passe', html, text: `Réinitialisez votre mot de passe (valable 1 h) : ${link}`, template: 'password_reset' });
}

export async function sendSupportEmails(t: { reference: string; email: string; name: string; subject: string; message: string; order_number: string }) {
  const s = await getSettings();
  const ack = await layout(`Demande ${t.reference} reçue`, `Bonjour ${esc(t.name || '')}, votre demande « ${esc(t.subject)} » a bien été reçue. Notre équipe vous répond ${esc(s.store.support_hours || 'rapidement')}.`,
    `<div style="padding:14px;border-radius:12px;background:#0d1017;color:#B6BDCA;white-space:pre-wrap;font-size:14px">${esc(t.message)}</div>`);
  await sendMail({ to: t.email, subject: `[${t.reference}] Demande reçue — ${t.subject}`, html: ack, text: `Demande ${t.reference} reçue.`, template: 'support_ack' });
  const to = s.store.contact_email || process.env.ORDER_NOTIFICATION_EMAIL;
  if (to) {
    const n = await layout(`Nouvelle demande ${t.reference}`, `De ${esc(t.name)} &lt;${esc(t.email)}&gt;${t.order_number ? ` — commande ${esc(t.order_number)}` : ''}`,
      `<div style="padding:14px;border-radius:12px;background:#0d1017;color:#E8EAF0;white-space:pre-wrap;font-size:14px"><b>${esc(t.subject)}</b>\n\n${esc(t.message)}</div>`,
      { label: 'Ouvrir le support', url: `${siteUrl()}/admin/support` });
    await sendMail({ to, subject: `[Support ${t.reference}] ${t.subject}`, html: n, text: `${t.email}: ${t.message}`, template: 'support_notification', replyTo: t.email });
  }
}

export async function sendAdminOrderNotification(orderId: number) {
  const s = await getSettings();
  const to = s.store.contact_email || process.env.ORDER_NOTIFICATION_EMAIL;
  const o = await getFullOrder({ id: orderId });
  if (!to || !o) return;
  const html = await layout(`Commande payée ${o.order_number}`, `${esc(o.first_name)} ${esc(o.last_name)} &lt;${esc(o.email)}&gt;`, itemsTable(o), { label: 'Voir dans l\'administration', url: `${siteUrl()}/admin/commandes/${o.id}` });
  return sendMail({ to, subject: `${o.is_test ? '[TEST] ' : ''}Commande payée ${o.order_number} — ${money(o.total, o.currency)}`, html, text: textItems(o), template: 'admin_order', orderId: o.id });
}
