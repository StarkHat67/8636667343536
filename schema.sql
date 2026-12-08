-- Schema multi-loja para Cloudflare D1 (1 banco compartilhado para todas as lanchonetes)
-- As tabelas são criadas automaticamente na primeira visita de cada loja.

CREATE TABLE IF NOT EXISTS products (
  store_id TEXT NOT NULL DEFAULT 'default',
  id TEXT NOT NULL,
  cat TEXT NOT NULL,
  name TEXT NOT NULL,
  desc TEXT NOT NULL,
  price REAL NOT NULL,
  emoji TEXT,
  img TEXT,
  tag TEXT,
  off INTEGER NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'un',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (store_id, id)
);

CREATE INDEX IF NOT EXISTS idx_products_store ON products(store_id);

CREATE TABLE IF NOT EXISTS store_config (
  store_id TEXT PRIMARY KEY,
  is_open INTEGER NOT NULL DEFAULT 1,
  delivery_fee REAL NOT NULL DEFAULT 6,
  free_delivery_threshold REAL NOT NULL DEFAULT 80,
  estimated_time TEXT NOT NULL DEFAULT '35 a 50 min',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  store_id TEXT NOT NULL DEFAULT 'default',
  id TEXT NOT NULL,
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
  updated_at TEXT NOT NULL,
  PRIMARY KEY (store_id, id)
);

CREATE INDEX IF NOT EXISTS idx_orders_store_created ON orders(store_id, created_at DESC);

CREATE TABLE IF NOT EXISTS reviews (
  store_id TEXT NOT NULL DEFAULT 'default',
  id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  rating INTEGER NOT NULL,
  comment TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (store_id, id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_store_created ON reviews(store_id, created_at DESC);

CREATE TABLE IF NOT EXISTS app_secrets (
  store_id TEXT NOT NULL DEFAULT 'default',
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (store_id, key)
);
