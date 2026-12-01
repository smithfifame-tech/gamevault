import { NextResponse } from 'next/server';
import { HttpError } from '@/lib/security';
import { processTestWebhook } from './handler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 64 * 1024) return NextResponse.json({ ok: false }, { status: 413 });
  try {
    const r = await processTestWebhook(raw, req.headers.get('x-webhook-signature'), req.headers.get('x-webhook-timestamp'));
    return NextResponse.json({ ok: true, outcome: r.outcome });
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status });
  }
}
