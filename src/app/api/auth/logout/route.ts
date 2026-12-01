import { NextResponse } from 'next/server';
import { apiRoute } from '@/lib/security';
import { endSession } from '@/lib/auth';

export const POST = apiRoute(async () => {
  await endSession();
  return NextResponse.json({ ok: true });
});
