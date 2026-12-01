import { db } from '@/lib/db';

export const runtime = 'nodejs';

/** Images téléversées par l'administration (couvertures, galeries, logo). */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^\d{1,12}$/.test(id)) return new Response('Not found', { status: 404 });
  const [m] = await db()<{ content_type: string; data: Buffer }[]>`select content_type, data from media where id = ${Number(id)}`;
  if (!m || !m.content_type.startsWith('image/')) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(m.data), {
    headers: { 'Content-Type': m.content_type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'" },
  });
}
