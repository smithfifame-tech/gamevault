import 'server-only';
import crypto from 'node:crypto';

/* Chiffrement des clés de licence (AES-256-GCM). La clé maîtresse vient de LICENSE_ENCRYPTION_KEY
   (variable d'environnement, jamais en base ni dans le navigateur). Le hash HMAC permet de refuser
   les doublons sans stocker la clé en clair. */

function masterKey() {
  const k = process.env.LICENSE_ENCRYPTION_KEY;
  if (!k || k.length < 32) throw new Error('LICENSE_ENCRYPTION_KEY manquant ou trop court (32 caractères minimum).');
  return crypto.createHash('sha256').update(k).digest();
}

export function normalizeKey(raw: string) {
  return raw.trim().replace(/\s+/g, ' ');
}

export function encryptKey(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', masterKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return `v1:${Buffer.concat([iv, cipher.getAuthTag(), enc]).toString('base64')}`;
}

export function decryptKey(payload: string): string {
  if (!payload.startsWith('v1:')) throw new Error('Format de clé chiffrée inconnu');
  const buf = Buffer.from(payload.slice(3), 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', masterKey(), buf.subarray(0, 12));
  decipher.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]).toString('utf8');
}

export function keyHash(plain: string) {
  return crypto.createHmac('sha256', masterKey()).update(normalizeKey(plain).toUpperCase()).digest('hex');
}

export function keyHint(plain: string) {
  const p = normalizeKey(plain);
  return `…${p.slice(-4)}`;
}
