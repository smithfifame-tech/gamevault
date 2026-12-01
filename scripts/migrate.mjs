// Applique les migrations SQL (db/migrations/*.sql) puis les données d'initialisation.
// Usage : DATABASE_URL=postgres://… node scripts/migrate.mjs  (exécuté automatiquement au build Vercel)
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import postgres from 'postgres';

const url = process.env.DATABASE_MIGRATION_URL || process.env.DATABASE_URL;
if (!url) {
  console.warn('[migrate] DATABASE_URL absent : migrations ignorées.');
  process.exit(0);
}
const local = /@(localhost|127\.0\.0\.1)|host=\//.test(url);
const sql = postgres(url, {
  ssl: local ? false : 'require', max: 1, prepare: false, onnotice: () => {},
  connection: { search_path: 'gamevault' }, max_pipeline: 1,
});
const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'db', 'migrations');

function masterKey() {
  const k = process.env.LICENSE_ENCRYPTION_KEY || '';
  return k.length >= 32 ? crypto.createHash('sha256').update(k).digest() : null;
}
function encrypt(key, plain) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return `v1:${Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64')}`;
}

try {
  const done = new Set((await sql`select name from gamevault.schema_migrations`).map((r) => r.name));
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) {
    if (done.has(f)) { console.log(`✓ ${f}`); continue; }
    await sql.begin(async (tx) => {
      await tx.unsafe(readFileSync(join(dir, f), 'utf8').replace(/CREATE SCHEMA IF NOT EXISTS gamevault;/gi, ''));
      await tx`insert into gamevault.schema_migrations (name) values (${f})`;
    });
    console.log(`→ ${f} appliquée`);
  }

  // Administrateur initial (une seule fois, s'il n'existe aucun administrateur)
  const email = process.env.INITIAL_ADMIN_EMAIL;
  const hash = process.env.INITIAL_ADMIN_PASSWORD_HASH;
  if (email && hash) {
    const [{ n }] = await sql`select count(*)::int as n from gamevault.users where role = 'admin'`;
    if (n === 0) {
      await sql`insert into gamevault.users (email, password_hash, first_name, role, must_change_password)
                values (${email.toLowerCase()}, ${hash}, 'Administrateur', 'admin', true)
                on conflict (email) do update set role = 'admin', password_hash = excluded.password_hash, must_change_password = true`;
      console.log(`→ administrateur initial créé : ${email}`);
    }
  }

  // Clés de TEST (fictives, réservées au mode test) : 6 par plateforme et par jeu, une seule fois.
  const key = masterKey();
  const [{ t }] = await sql`select count(*)::int as t from gamevault.license_keys where is_test`;
  if (key && t === 0 && process.env.SEED_TEST_KEYS !== 'off') {
    const prods = await sql`select id, slug, platforms from gamevault.products where product_type = 'key'`;
    let count = 0;
    for (const p of prods) {
      for (const pf of p.platforms) {
        for (let i = 0; i < 6; i++) {
          const raw = `TEST-${pf.toUpperCase().replace(/[^A-Z0-9]/g, '')}-${crypto.randomBytes(6).toString('hex').toUpperCase().match(/.{4}/g).join('-')}`;
          const hashK = crypto.createHmac('sha256', key).update(raw.toUpperCase()).digest('hex');
          await sql`insert into gamevault.license_keys (product_id, platform, key_ciphertext, key_hash, key_hint, is_test)
                    values (${p.id}, ${pf}, ${encrypt(key, raw)}, ${hashK}, ${'…' + raw.slice(-4)}, true) on conflict do nothing`;
          count++;
        }
      }
    }
    console.log(`→ ${count} clés de test générées`);
  }
} finally {
  await sql.end();
}
