-- GAMEVAULT — schéma PostgreSQL (toutes les tables vivent dans le schéma "gamevault")
CREATE SCHEMA IF NOT EXISTS gamevault;
SET search_path TO gamevault;

create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists users (
  id bigserial primary key,
  email text not null unique,
  password_hash text not null,
  first_name text not null default '',
  last_name text not null default '',
  role text not null default 'customer' check (role in ('customer','admin')),
  is_active boolean not null default true,
  must_change_password boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_login_at timestamptz
);

create table if not exists platforms (
  id serial primary key,
  slug text not null unique,
  name text not null,
  short_name text not null default '',
  activation text not null default '',             -- où le client active sa clé
  sort int not null default 0
);

create table if not exists categories (
  id serial primary key,
  slug text not null unique,
  name text not null,
  sort int not null default 0
);

create table if not exists products (
  id bigserial primary key,
  slug text not null unique,
  title text not null,
  tagline text not null default '',
  description text not null default '',
  publisher text not null default '',
  developer text not null default '',
  release_date date,
  release_status text not null default '',        -- statut éditeur vérifié (ex. « Sorti le 19 novembre 2026 »)
  product_type text not null default 'key' check (product_type in ('key','download')),
  platforms text[] not null default '{}',
  categories text[] not null default '{}',
  activation_platform text not null default '',   -- où activer la clé (PlayStation Store, Steam…)
  region text not null default '',
  languages text not null default '',
  compatibility text not null default '',
  delivery_info text not null default '',
  refund_info text not null default '',
  price numeric(12,2) not null check (price >= 0),
  sale_price numeric(12,2) check (sale_price is null or sale_price >= 0),
  sale_ends_at timestamptz,
  max_per_order int not null default 5 check (max_per_order between 1 and 50),
  cover_url text not null default '',
  hero_url text not null default '',
  is_active boolean not null default true,
  is_featured boolean not null default false,
  is_demo boolean not null default false,
  rights_confirmed boolean not null default false, -- droits de distribution des fichiers confirmés par l'admin
  sort int not null default 0,
  sales_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_active_idx on products (is_active, sort);
create index if not exists products_platforms_idx on products using gin (platforms);
create index if not exists products_categories_idx on products using gin (categories);

create table if not exists product_images (
  id bigserial primary key,
  product_id bigint not null references products(id) on delete cascade,
  url text not null,
  alt text not null default '',
  sort int not null default 0
);
create index if not exists product_images_product_idx on product_images (product_id, sort);

-- Images téléversées depuis l'administration (servies par /api/media/:id)
create table if not exists media (
  id bigserial primary key,
  filename text not null,
  content_type text not null,
  size int not null,
  data bytea not null,
  created_at timestamptz not null default now()
);

-- Clés / licences officielles (chiffrées AES-256-GCM, jamais en clair en base)
create table if not exists license_keys (
  id bigserial primary key,
  product_id bigint not null references products(id) on delete cascade,
  platform text not null default '',               -- plateforme d'activation (ps5, pc…)
  key_ciphertext text not null,
  key_hash text not null,
  key_hint text not null default '',              -- 4 derniers caractères, pour l'administration
  is_test boolean not null default false,          -- clé fictive réservée au mode test
  status text not null default 'available' check (status in ('available','delivered','revoked')),
  order_item_id bigint,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  unique (product_id, key_hash)
);
create index if not exists license_keys_stock_idx on license_keys (product_id, platform, is_test, status);

-- Fichiers numériques distribuables (stockés en base, jamais exposés par un chemin public)
create table if not exists digital_files (
  id bigserial primary key,
  product_id bigint not null references products(id) on delete cascade,
  filename text not null,
  content_type text not null default 'application/octet-stream',
  size bigint not null,
  sha256 text not null,
  data bytea not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists digital_files_product_idx on digital_files (product_id, is_active);

create table if not exists coupons (
  id bigserial primary key,
  code text not null unique,
  kind text not null check (kind in ('percent','amount')),
  value numeric(12,2) not null check (value > 0),
  min_total numeric(12,2) not null default 0,
  max_uses int,
  uses int not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists orders (
  id bigserial primary key,
  order_number text not null unique,
  user_id bigint references users(id) on delete set null,
  email text not null,
  first_name text not null default '',
  last_name text not null default '',
  phone text not null default '',
  status text not null default 'pending_payment'
    check (status in ('pending_payment','paid','delivered','partially_delivered','failed','cancelled','refunded')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','pending','paid','failed','refunded')),
  subtotal numeric(12,2) not null,
  discount numeric(12,2) not null default 0,
  total numeric(12,2) not null,
  currency text not null,
  coupon_code text,
  access_token text not null,
  is_test boolean not null default false,
  ip text not null default '',
  paid_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_user_idx on orders (user_id, created_at desc);
create index if not exists orders_status_idx on orders (status, created_at desc);
create index if not exists orders_email_idx on orders (lower(email));

create table if not exists order_items (
  id bigserial primary key,
  order_id bigint not null references orders(id) on delete cascade,
  product_id bigint references products(id) on delete set null,
  title text not null,
  platform text not null default '',
  product_type text not null,
  unit_price numeric(12,2) not null,
  quantity int not null check (quantity between 1 and 50),
  line_total numeric(12,2) not null,
  delivered_qty int not null default 0,
  delivery_status text not null default 'pending'
    check (delivery_status in ('pending','delivered','awaiting_stock','revoked')),
  downloads_used int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists order_items_order_idx on order_items (order_id);

alter table license_keys drop constraint if exists license_keys_order_item_fk;
alter table license_keys add constraint license_keys_order_item_fk foreign key (order_item_id) references order_items(id) on delete set null;

create table if not exists payment_transactions (
  id bigserial primary key,
  public_id text not null unique,
  order_id bigint not null references orders(id) on delete cascade,
  provider text not null,
  status text not null default 'created' check (status in ('created','pending','succeeded','failed','cancelled')),
  amount numeric(12,2) not null,
  currency text not null,
  provider_tx_id text,
  checkout_url text,
  failure_reason text,
  raw_last_event jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists payment_tx_order_idx on payment_transactions (order_id, created_at desc);

create table if not exists webhook_events (
  id bigserial primary key,
  provider text not null,
  event_id text not null,
  payload jsonb,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, event_id)
);

-- Journal de livraison (chaque clé délivrée, chaque accès fichier accordé, chaque anomalie)
create table if not exists delivery_logs (
  id bigserial primary key,
  order_id bigint not null references orders(id) on delete cascade,
  order_item_id bigint references order_items(id) on delete cascade,
  event text not null,
  message text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists delivery_logs_order_idx on delivery_logs (order_id, created_at);

-- Liens de téléchargement temporaires (seul le hash du jeton est stocké)
create table if not exists download_tokens (
  id bigserial primary key,
  token_hash text not null unique,
  order_item_id bigint not null references order_items(id) on delete cascade,
  file_id bigint not null references digital_files(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists download_events (
  id bigserial primary key,
  order_id bigint not null references orders(id) on delete cascade,
  order_item_id bigint not null references order_items(id) on delete cascade,
  file_id bigint references digital_files(id) on delete set null,
  outcome text not null,
  ip text not null default '',
  user_agent text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists download_events_order_idx on download_events (order_id, created_at desc);

create table if not exists reviews (
  id bigserial primary key,
  product_id bigint not null references products(id) on delete cascade,
  user_id bigint not null references users(id) on delete cascade,
  order_id bigint not null references orders(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text not null default '',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);

create table if not exists newsletter_subscribers (
  id bigserial primary key,
  email text not null unique,
  unsubscribe_token text not null,
  created_at timestamptz not null default now()
);

create table if not exists support_tickets (
  id bigserial primary key,
  reference text not null unique,
  user_id bigint references users(id) on delete set null,
  email text not null,
  name text not null default '',
  order_number text not null default '',
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open','answered','closed')),
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists email_logs (
  id bigserial primary key,
  order_id bigint references orders(id) on delete set null,
  template text not null,
  recipient text not null,
  subject text not null,
  status text not null,
  error text not null default '',
  provider_id text not null default '',
  attempts int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists email_logs_created_idx on email_logs (created_at desc);

create table if not exists login_attempts (
  id bigserial primary key,
  scope text not null,
  identifier text not null,
  ip text not null default '',
  success boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists login_attempts_idx on login_attempts (scope, identifier, created_at desc);

create table if not exists password_resets (
  id bigserial primary key,
  user_id bigint not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists activity_logs (
  id bigserial primary key,
  user_id bigint references users(id) on delete set null,
  action text not null,
  details text not null default '',
  ip text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists activity_logs_created_idx on activity_logs (created_at desc);

create table if not exists schema_migrations (
  name text primary key,
  applied_at timestamptz not null default now()
);
