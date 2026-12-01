import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getPaymentMode } from '@/lib/mode';
import { mailTransportName } from '@/lib/mailer';

export const dynamic = 'force-dynamic';

export async function GET() {
  let database = 'ok';
  try { await db()`select 1`; } catch (e) { database = 'indisponible'; console.error('[health] base de données', (e as Error).message); }
  return NextResponse.json({ ok: database === 'ok', database, payment: await getPaymentMode().catch(() => 'inconnu'), email: mailTransportName() },
    { status: database === 'ok' ? 200 : 503 });
}
