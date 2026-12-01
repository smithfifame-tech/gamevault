import { db } from '@/lib/db';
import { clientIp, sha256 } from '@/lib/security';
import { getSettings } from '@/lib/settings';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function deny(message: string, status: number) {
  return new Response(`<!doctype html><meta charset="utf-8"><title>Téléchargement indisponible</title><body style="background:#08090D;color:#eee;font-family:system-ui;display:grid;place-items:center;min-height:100vh;margin:0"><div style="max-width:420px;text-align:center;padding:24px"><h1 style="font-size:20px">Téléchargement indisponible</h1><p style="color:#9AA3B2">${message}</p><p><a style="color:#E63946" href="/compte/produits">Générer un nouveau lien depuis mon espace</a></p></div>`, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

/** Lien temporaire à usage unique → flux du fichier. Le stockage n'est jamais exposé. */
export async function GET(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  if (!/^[A-Za-z0-9_-]{30,80}$/.test(token)) return deny('Lien invalide.', 404);
  const ip = clientIp(req);
  const ua = (req.headers.get('user-agent') || '').slice(0, 300);
  const settings = await getSettings();
  const result = await db().begin(async (sql) => {
    const [t] = await sql<{ id: number; order_item_id: number; file_id: number; expired: boolean; used_at: string | null }[]>`
      select id, order_item_id, file_id, expires_at < now() as expired, used_at from download_tokens where token_hash = ${sha256(token)} for update`;
    if (!t) return { error: 'Lien inconnu.', status: 404 } as const;
    const [it] = await sql<{ order_id: number; quantity: number; downloads_used: number; delivery_status: string; payment_status: string; product_id: number }[]>`
      select oi.order_id, oi.quantity, oi.downloads_used, oi.delivery_status, o.payment_status, oi.product_id
      from order_items oi join orders o on o.id = oi.order_id where oi.id = ${t.order_item_id} for update of oi`;
    const log = (outcome: string) => sql`insert into download_events (order_id, order_item_id, file_id, outcome, ip, user_agent)
                                         values (${it.order_id}, ${t.order_item_id}, ${t.file_id}, ${outcome}, ${ip}, ${ua})`;
    if (t.used_at) { await log('token_reused'); return { error: 'Ce lien a déjà été utilisé : chaque lien ne sert qu\'une fois.', status: 410 } as const; }
    if (t.expired) { await log('token_expired'); return { error: 'Ce lien a expiré.', status: 410 } as const; }
    if (it.payment_status !== 'paid' || it.delivery_status !== 'delivered') { await log('not_authorized'); return { error: 'Commande non payée ou accès révoqué.', status: 403 } as const; }
    if (it.downloads_used >= settings.delivery.max_downloads * it.quantity) { await log('limit_reached'); return { error: 'Limite de téléchargements atteinte.', status: 429 } as const; }
    const [f] = await sql<{ filename: string; content_type: string; data: Buffer; sha256: string }[]>`
      select f.filename, f.content_type, f.data, f.sha256 from digital_files f join products p on p.id = f.product_id
      where f.id = ${t.file_id} and f.product_id = ${it.product_id} and f.is_active and p.rights_confirmed`;
    if (!f) { await log('file_unavailable'); return { error: 'Fichier indisponible.', status: 404 } as const; }
    await sql`update download_tokens set used_at = now() where id = ${t.id}`;
    await sql`update order_items set downloads_used = downloads_used + 1 where id = ${t.order_item_id}`;
    await log('success');
    return { file: f } as const;
  });
  if ('error' in result) return deny(result.error!, result.status!);
  const f = result.file;
  const name = f.filename.replace(/[^\w.\- ]/g, '_');
  return new Response(new Uint8Array(f.data), {
    headers: {
      'Content-Type': f.content_type || 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${name}"; filename*=UTF-8''${encodeURIComponent(f.filename)}`,
      'Content-Length': String(f.data.length),
      'Cache-Control': 'no-store, private',
      'X-Content-Type-Options': 'nosniff',
      'Digest': `sha-256=${Buffer.from(f.sha256, 'hex').toString('base64')}`,
    },
  });
}
