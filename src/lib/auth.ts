import 'server-only';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import { db } from './db';
import { HttpError } from './security';

export const SESSION_COOKIE = 'gv_session';
const CUSTOMER_TTL = 60 * 60 * 24 * 14; // 14 jours
const ADMIN_TTL = 60 * 60 * 8;          // 8 heures

function secretKey() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error('AUTH_SECRET manquant ou trop court (32 caractères minimum).');
  return new TextEncoder().encode(s);
}

export async function hashPassword(pw: string) { return bcrypt.hash(pw, 12); }
export async function checkPassword(pw: string, hash: string) { return bcrypt.compare(pw, hash); }

export function passwordPolicy(pw: string): string | null {
  if (pw.length < 10) return 'Le mot de passe doit contenir au moins 10 caractères.';
  if (pw.length > 200) return 'Mot de passe trop long.';
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return 'Le mot de passe doit contenir des lettres et des chiffres.';
  return null;
}

export interface SessionUser {
  id: number; email: string; first_name: string; last_name: string;
  role: 'customer' | 'admin'; must_change_password: boolean; created_at: string;
}

export async function startSession(user: { id: number; role: string; must_change_password: boolean }) {
  const ttl = user.role === 'admin' ? ADMIN_TTL : CUSTOMER_TTL;
  const token = await new SignJWT({ sub: String(user.id), role: user.role, mcp: user.must_change_password })
    .setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setAudience('gv').setExpirationTime(`${ttl}s`).sign(secretKey());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: ttl,
  });
  await db()`update users set last_login_at = now() where id = ${user.id}`;
}

export async function endSession() { (await cookies()).delete(SESSION_COOKIE); }

export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { audience: 'gv' });
    if (!payload.sub) return null;
    const rows = await db()<SessionUser[]>`
      select id, email, first_name, last_name, role, must_change_password, created_at
      from users where id = ${Number(payload.sub)} and is_active`;
    return rows[0] ? { ...rows[0], id: Number(rows[0].id) } : null;
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<SessionUser> {
  const u = await getCurrentUser();
  if (!u) throw new HttpError(401, 'Veuillez vous connecter.');
  return u;
}

/** Routes API d'administration : rôle admin ET mot de passe initial changé. */
export async function requireAdmin(opts: { allowMustChange?: boolean } = {}): Promise<SessionUser> {
  const u = await getCurrentUser();
  if (!u || u.role !== 'admin') throw new HttpError(403, 'Accès réservé aux administrateurs.');
  if (u.must_change_password && !opts.allowMustChange) throw new HttpError(403, 'Veuillez d\'abord changer votre mot de passe.');
  return u;
}

// ------------------------------------------------------------------ limitation des tentatives
const WINDOW_MIN = 15;
const LIMITS: Record<string, [number, number]> = {
  login: [5, 25], reset: [3, 10], register: [5, 10], support: [5, 10], newsletter: [5, 20], review: [5, 20], coupon: [10, 30], checkout: [10, 30],
};

export async function assertNotRateLimited(scope: keyof typeof LIMITS, identifier: string, ip: string) {
  const [perId, perIp] = LIMITS[scope];
  const [row] = await db()<{ by_id: number; by_ip: number }[]>`
    select count(*) filter (where identifier = ${identifier} and not success)::int as by_id,
           count(*) filter (where ip = ${ip} and not success)::int as by_ip
    from login_attempts where scope = ${scope} and created_at > now() - make_interval(mins => ${WINDOW_MIN})`;
  if ((row?.by_id ?? 0) >= perId || (ip && (row?.by_ip ?? 0) >= perIp)) {
    throw new HttpError(429, `Trop de tentatives. Réessayez dans ${WINDOW_MIN} minutes.`);
  }
}

export async function recordAttempt(scope: string, identifier: string, ip: string, success: boolean) {
  await db()`insert into login_attempts (scope, identifier, ip, success) values (${scope}, ${identifier}, ${ip}, ${success})`;
  if (success) await db()`delete from login_attempts where scope = ${scope} and identifier = ${identifier} and not success`;
}

export async function logActivity(userId: number | null, action: string, details = '', ip = '') {
  await db()`insert into activity_logs (user_id, action, details, ip) values (${userId}, ${action}, ${details.slice(0, 500)}, ${ip})`
    .catch((e) => console.error('[activity] journalisation impossible', (e as Error).message));
}
