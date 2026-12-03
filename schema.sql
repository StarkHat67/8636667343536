-- Schema para Cloudflare D1 (Brasa & Brito)
-- Execute no console D1 da Cloudflare ou via:
-- npx wrangler d1 execute brasa-brito-db --remote --file=./schema.sql

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  cat TEXT NOT NULL,
  name TEXT NOT NULL,
  desc TEXT NOT NULL,
  price REAL NOT NULL,
  emoji TEXT,
  img TEXT,
  tag TEXT,
  off INTEGER NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'un',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS store_config (
  id TEXT PRIMARY KEY,
  is_open INTEGER NOT NULL DEFAULT 1,
  delivery_fee REAL NOT NULL DEFAULT 6,
  free_delivery_threshold REAL NOT NULL DEFAULT 80,
  estimated_time TEXT NOT NULL DEFAULT '35 a 50 min',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  mode TEXT NOT NULL,
  address TEXT,
  note TEXT,
  items_json TEXT NOT NULL,
  subtotal REAL NOT NULL,
  delivery_fee REAL NOT NULL,
  total REAL NOT NULL,
  payment_method TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'pending',
  payment_ref TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'received',
  reviewed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  rating INTEGER NOT NULL,
  comment TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS app_secrets (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
