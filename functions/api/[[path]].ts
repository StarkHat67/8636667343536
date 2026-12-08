import {
  computeOrderPricing,
  DEFAULT_STORE_CONFIG,
  SEED_PRODUCTS,
} from '../../src/config/restaurant';
import type { CategoryId, Order, OrderStatus, PaymentMethod, Product, Review, StoreConfig } from '../../src/types';

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<T[]>;
}

interface Env {
  DB?: D1Database;
  ADMIN_PASSWORD?: string;
  ADMIN_SESSION_SECRET?: string;
  STORE_ID?: string;
}

interface EventContext {
  request: Request;
  env: Env;
  params: { path?: string | string[] };
}

type PagesFunction = (context: EventContext) => Promise<Response>;

const VALID_CATEGORIES = new Set<CategoryId>([
  'burgers',
  'dogs',
  'porcoes',
  'salgados',
  'combos',
  'bebidas',
  'doces',
]);
const VALID_STATUSES = new Set<OrderStatus>([
  'received',
  'preparing',
  'ready',
  'delivering',
  'delivered',
  'cancelled',
]);

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function resolveStoreId(request: Request, env: Env): string {
  const configured = (env.STORE_ID || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '-').slice(0, 80);
  if (configured) return configured;

  try {
    const hostname = new URL(request.url).hostname.toLowerCase();
    if (!hostname || hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '0.0.0.0') {
      return 'default';
    }
    if (hostname.endsWith('.pages.dev')) {
      const parts = hostname.split('.');
      if (parts.length > 3) {
        return parts.slice(-3).join('.').slice(0, 80);
      }
      return hostname.slice(0, 80);
    }
    return hostname.replace(/^www\./, '').slice(0, 80) || 'default';
  } catch {
    return 'default';
  }
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.length % 2 === 0 ? hex : '';
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return bytesToHex(new Uint8Array(digest));
}

async function hashPasswordPbkdf2(password: string, saltHex?: string): Promise<{ salt: string; hashHex: string }> {
  const salt = saltHex || bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: hexToBytes(salt) as unknown as BufferSource,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    key,
    256,
  );
  return { salt, hashHex: bytesToHex(new Uint8Array(bits)) };
}

async function verifyPasswordPbkdf2(
  password: string,
  record: { salt: string; hashHex: string },
): Promise<boolean> {
  const candidate = await hashPasswordPbkdf2(password, record.salt);
  return constantTimeEqual(candidate.hashHex, record.hashHex);
}

async function signHmac(payloadB64: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadB64));
  return toBase64Url(new Uint8Array(sig));
}

const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;

async function issueAdminToken(secret: string, storeId: string): Promise<string> {
  const now = Date.now();
  const payload = toBase64Url(
    new TextEncoder().encode(
      JSON.stringify({
        role: 'admin',
        storeId,
        iat: now,
        exp: now + ADMIN_SESSION_TTL_MS,
      }),
    ),
  );
  const sig = await signHmac(payload, secret);
  return `${payload}.${sig}`;
}

async function verifyAdminToken(token: string, secret: string, storeId: string): Promise<boolean> {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;
  const expectedSig = await signHmac(payloadB64, secret);
  if (!constantTimeEqual(sigB64, expectedSig)) return false;

  try {
    const decoded = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64))) as {
      role?: string;
      storeId?: string;
      exp?: number;
    };
    return (
      decoded.role === 'admin' &&
      decoded.storeId === storeId &&
      typeof decoded.exp === 'number' &&
      decoded.exp > Date.now()
    );
  } catch {
    return false;
  }
}

// Per-isolate rate limiter scoped by store + IP
const authAttempts = new Map<string, { count: number; resetAt: number }>();
const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 8;

function getClientKey(request: Request, storeId: string): string {
  const ip =
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'unknown';
  return `${storeId}:${ip}`;
}

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = authAttempts.get(key);
  if (!entry || entry.resetAt <= now) return true;
  return entry.count < AUTH_MAX_ATTEMPTS;
}

function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = authAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    authAttempts.set(key, { count: 1, resetAt: now + AUTH_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearAttempts(key: string): void {
  authAttempts.delete(key);
}

let schemaReady = false;
const seededStores = new Set<string>();

async function ensureMultiTenantTables(db: D1Database, initialStoreId: string): Promise<void> {
  if (schemaReady) return;

  const existingTable = await db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'products'")
    .first<{ sql?: string }>();

  if (existingTable?.sql && !existingTable.sql.includes('store_id')) {
    // Upgrade legacy single-tenant tables to multi-tenant without losing data
    await db.batch([
      db.prepare('ALTER TABLE products RENAME TO _legacy_products'),
      db.prepare('ALTER TABLE store_config RENAME TO _legacy_store_config'),
      db.prepare('ALTER TABLE orders RENAME TO _legacy_orders'),
      db.prepare('ALTER TABLE reviews RENAME TO _legacy_reviews'),
      db.prepare('ALTER TABLE app_secrets RENAME TO _legacy_app_secrets'),
    ]);
  }

  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS products (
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
    )`),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_products_store ON products(store_id)'),
    db.prepare(`CREATE TABLE IF NOT EXISTS store_config (
      store_id TEXT PRIMARY KEY,
      is_open INTEGER NOT NULL DEFAULT 1,
      delivery_fee REAL NOT NULL DEFAULT 6,
      free_delivery_threshold REAL NOT NULL DEFAULT 80,
      estimated_time TEXT NOT NULL DEFAULT '35 a 50 min',
      updated_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS orders (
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
    )`),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_orders_store_created ON orders(store_id, created_at DESC)'),
    db.prepare(`CREATE TABLE IF NOT EXISTS reviews (
      store_id TEXT NOT NULL DEFAULT 'default',
      id TEXT NOT NULL,
      order_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (store_id, id)
    )`),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_reviews_store_created ON reviews(store_id, created_at DESC)'),
    db.prepare(`CREATE TABLE IF NOT EXISTS app_secrets (
      store_id TEXT NOT NULL DEFAULT 'default',
      key TEXT NOT NULL,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (store_id, key)
    )`),
  ]);

  if (existingTable?.sql && !existingTable.sql.includes('store_id')) {
    await db.batch([
      db
        .prepare(
          `INSERT OR IGNORE INTO products (store_id, id, cat, name, desc, price, emoji, img, tag, off, unit, updated_at)
           SELECT ?, id, cat, name, desc, price, emoji, img, tag, off, unit, updated_at FROM _legacy_products`,
        )
        .bind(initialStoreId),
      db
        .prepare(
          `INSERT OR IGNORE INTO store_config (store_id, is_open, delivery_fee, free_delivery_threshold, estimated_time, updated_at)
           SELECT ?, is_open, delivery_fee, free_delivery_threshold, estimated_time, updated_at FROM _legacy_store_config WHERE id = 'main'`,
        )
        .bind(initialStoreId),
      db
        .prepare(
          `INSERT OR IGNORE INTO orders (store_id, id, order_number, customer_name, mode, address, note, items_json, subtotal, delivery_fee, total, payment_method, payment_status, payment_ref, status, reviewed, created_at, updated_at)
           SELECT ?, id, order_number, customer_name, mode, address, note, items_json, subtotal, delivery_fee, total, payment_method, payment_status, payment_ref, status, reviewed, created_at, updated_at FROM _legacy_orders`,
        )
        .bind(initialStoreId),
      db
        .prepare(
          `INSERT OR IGNORE INTO reviews (store_id, id, order_id, author_name, rating, comment, created_at)
           SELECT ?, id, order_id, author_name, rating, comment, created_at FROM _legacy_reviews`,
        )
        .bind(initialStoreId),
      db
        .prepare(
          `INSERT OR IGNORE INTO app_secrets (store_id, key, value, updated_at)
           SELECT ?, key, value, updated_at FROM _legacy_app_secrets`,
        )
        .bind(initialStoreId),
      db.prepare('DROP TABLE IF EXISTS _legacy_products'),
      db.prepare('DROP TABLE IF EXISTS _legacy_store_config'),
      db.prepare('DROP TABLE IF EXISTS _legacy_orders'),
      db.prepare('DROP TABLE IF EXISTS _legacy_reviews'),
      db.prepare('DROP TABLE IF EXISTS _legacy_app_secrets'),
    ]);
  }

  schemaReady = true;
}

async function ensureSchemaAndSeed(db: D1Database, storeId: string): Promise<void> {
  await ensureMultiTenantTables(db, storeId);
  if (seededStores.has(storeId)) return;

  const cfgRow = await db
    .prepare('SELECT store_id FROM store_config WHERE store_id = ?')
    .bind(storeId)
    .first<{ store_id: string }>();

  if (!cfgRow) {
    const prodCount = await db
      .prepare('SELECT COUNT(*) as cnt FROM products WHERE store_id = ?')
      .bind(storeId)
      .first<{ cnt: number }>();

    const now = new Date().toISOString();
    const stmts: D1PreparedStatement[] = [];

    if (!prodCount || Number(prodCount.cnt) === 0) {
      for (const p of SEED_PRODUCTS) {
        stmts.push(
          db
            .prepare(
              'INSERT OR IGNORE INTO products (store_id, id, cat, name, desc, price, emoji, img, tag, off, unit, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            )
            .bind(
              storeId,
              p.id,
              p.cat,
              p.name,
              p.desc,
              p.price,
              p.emoji || null,
              p.img || null,
              p.tag || null,
              p.off ? 1 : 0,
              p.unit,
              now,
            ),
        );
      }
    }

    stmts.push(
      db
        .prepare(
          'INSERT OR IGNORE INTO store_config (store_id, is_open, delivery_fee, free_delivery_threshold, estimated_time, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .bind(
          storeId,
          DEFAULT_STORE_CONFIG.isOpen ? 1 : 0,
          DEFAULT_STORE_CONFIG.deliveryFee,
          DEFAULT_STORE_CONFIG.freeDeliveryThreshold,
          DEFAULT_STORE_CONFIG.estimatedTime,
          now,
        ),
    );

    await db.batch(stmts);
  }

  seededStores.add(storeId);
}

async function getSessionSecret(db: D1Database, env: Env, storeId: string): Promise<string> {
  const fromEnv = (env.ADMIN_SESSION_SECRET || '').trim();
  if (fromEnv) return `${storeId}:${fromEnv}`;

  const existing = await db
    .prepare("SELECT value FROM app_secrets WHERE store_id = ? AND key = 'session_secret'")
    .bind(storeId)
    .first<{ value: string }>();
  if (existing?.value) return existing.value;

  const generated = bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
  await db
    .prepare("INSERT OR IGNORE INTO app_secrets (store_id, key, value, updated_at) VALUES (?, 'session_secret', ?, ?)")
    .bind(storeId, generated, new Date().toISOString())
    .run();

  const stored = await db
    .prepare("SELECT value FROM app_secrets WHERE store_id = ? AND key = 'session_secret'")
    .bind(storeId)
    .first<{ value: string }>();
  return stored?.value || generated;
}

async function getClaimedPasswordRecord(
  db: D1Database,
  storeId: string,
): Promise<{ salt: string; hashHex: string } | null> {
  const row = await db
    .prepare("SELECT value FROM app_secrets WHERE store_id = ? AND key = 'admin_password_hash'")
    .bind(storeId)
    .first<{ value: string }>();
  if (!row?.value) return null;
  try {
    const parsed = JSON.parse(row.value) as { salt?: string; hashHex?: string };
    if (parsed.salt && parsed.hashHex) {
      return { salt: parsed.salt, hashHex: parsed.hashHex };
    }
  } catch {
    // Ignore malformed record
  }
  return null;
}

async function getAuthSource(db: D1Database, env: Env, storeId: string): Promise<'env' | 'claimed' | 'unclaimed'> {
  if ((env.ADMIN_PASSWORD || '').trim().length > 0) return 'env';
  const claimed = await getClaimedPasswordRecord(db, storeId);
  return claimed ? 'claimed' : 'unclaimed';
}

async function verifyAdminPasswordInput(
  password: string,
  db: D1Database,
  env: Env,
  storeId: string,
): Promise<boolean> {
  const envPass = (env.ADMIN_PASSWORD || '').trim();
  if (envPass.length > 0) {
    const [a, b] = await Promise.all([sha256Hex(password), sha256Hex(envPass)]);
    return constantTimeEqual(a, b);
  }
  const claimed = await getClaimedPasswordRecord(db, storeId);
  if (claimed) {
    return verifyPasswordPbkdf2(password, claimed);
  }
  return false;
}

function extractBearer(request: Request): string | null {
  const auth = request.headers.get('Authorization');
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return auth.slice(7).trim() || null;
}

function mapProductRow(row: Record<string, unknown>): Product {
  return {
    id: String(row.id),
    cat: (VALID_CATEGORIES.has(row.cat as CategoryId) ? row.cat : 'burgers') as CategoryId,
    name: String(row.name),
    desc: String(row.desc),
    price: Number(row.price) || 0,
    ...(row.emoji ? { emoji: String(row.emoji) } : {}),
    ...(row.img ? { img: String(row.img) } : {}),
    ...(row.tag ? { tag: String(row.tag) } : {}),
    off: Boolean(Number(row.off)),
    unit: String(row.unit || 'un'),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapStoreConfigRow(row: Record<string, unknown> | null): StoreConfig {
  if (!row) return DEFAULT_STORE_CONFIG;
  return {
    isOpen: Boolean(Number(row.is_open)),
    deliveryFee: Number(row.delivery_fee) || 0,
    freeDeliveryThreshold: Number(row.free_delivery_threshold) || 0,
    estimatedTime: String(row.estimated_time || DEFAULT_STORE_CONFIG.estimatedTime),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapOrderRow(row: Record<string, unknown>, includePii: boolean): Order {
  let items: Order['items'] = [];
  try {
    items = JSON.parse(String(row.items_json || '[]')) as Order['items'];
  } catch {
    items = [];
  }
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    userId: 'customer',
    customerName: String(row.customer_name),
    mode: row.mode === 'retirada' ? 'retirada' : 'entrega',
    ...(includePii && row.address ? { address: String(row.address) } : {}),
    ...(includePii && row.note ? { note: String(row.note) } : {}),
    items,
    subtotal: Number(row.subtotal) || 0,
    deliveryFee: Number(row.delivery_fee) || 0,
    total: Number(row.total) || 0,
    paymentMethod: (row.payment_method === 'cash' ? 'cash' : 'card_delivery') as PaymentMethod,
    paymentStatus: (row.payment_status === 'paid' ? 'paid' : 'pending') as 'pending' | 'paid',
    paymentRef: String(row.payment_ref || ''),
    status: (VALID_STATUSES.has(row.status as OrderStatus) ? row.status : 'received') as OrderStatus,
    reviewed: Boolean(Number(row.reviewed)),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapReviewRow(row: Record<string, unknown>): Review {
  return {
    id: String(row.id),
    orderId: String(row.order_id),
    userId: 'customer',
    authorName: String(row.author_name),
    rating: Number(row.rating) || 5,
    comment: String(row.comment || ''),
    createdAt: String(row.created_at),
  };
}

async function readStoreData(db: D1Database, storeId: string) {
  const [prodRes, cfgRow, revRes] = await Promise.all([
    db.prepare('SELECT * FROM products WHERE store_id = ? ORDER BY id ASC').bind(storeId).all<Record<string, unknown>>(),
    db.prepare('SELECT * FROM store_config WHERE store_id = ?').bind(storeId).first<Record<string, unknown>>(),
    db
      .prepare('SELECT * FROM reviews WHERE store_id = ? ORDER BY created_at DESC LIMIT 50')
      .bind(storeId)
      .all<Record<string, unknown>>(),
  ]);
  return {
    products: prodRes.results.map(mapProductRow),
    storeConfig: mapStoreConfigRow(cfgRow),
    reviews: revRes.results.map(mapReviewRow),
  };
}

export const onRequest: PagesFunction = async ({ request, env }) => {
  const url = new URL(request.url);
  const subPath = url.pathname.replace(/^\/api/, '') || '/';
  const method = request.method.toUpperCase();
  const storeId = resolveStoreId(request, env);

  if (method === 'GET' && subPath === '/health') {
    return jsonResponse({
      status: 'ok',
      service: 'brasa-e-brito-api',
      storage: env.DB ? 'd1' : 'unconfigured',
      storeId,
      timestamp: new Date().toISOString(),
    });
  }

  if (!env.DB) {
    if (method === 'GET' && subPath === '/store') {
      return jsonResponse({
        storage: 'unconfigured',
        storeId,
        products: SEED_PRODUCTS,
        storeConfig: DEFAULT_STORE_CONFIG,
        reviews: [],
      });
    }
    return jsonResponse(
      { error: 'Banco Cloudflare D1 (binding DB) não configurado nas configurações do Pages.' },
      503,
    );
  }

  const db = env.DB;
  await ensureSchemaAndSeed(db, storeId);
  const sessionSecret = await getSessionSecret(db, env, storeId);

  // Public store data
  if (method === 'GET' && subPath === '/store') {
    const data = await readStoreData(db, storeId);
    return jsonResponse({ storage: 'd1', storeId, ...data });
  }

  // Public customer order tracking by IDs (redacts street address & phone PII)
  if (method === 'GET' && subPath === '/orders') {
    const idsParam = url.searchParams.get('ids') || '';
    const ids = idsParam
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && s.length <= 64)
      .slice(0, 30);

    if (ids.length === 0) {
      return jsonResponse({ orders: [] });
    }

    const placeholders = ids.map(() => '?').join(', ');
    const res = await db
      .prepare(`SELECT * FROM orders WHERE store_id = ? AND id IN (${placeholders}) ORDER BY created_at DESC`)
      .bind(storeId, ...ids)
      .all<Record<string, unknown>>();

    return jsonResponse({
      orders: res.results.map((r) => mapOrderRow(r, false)),
    });
  }

  // Place order (recalculates authoritative prices from D1 catalog)
  if (method === 'POST' && subPath === '/orders') {
    const body = (await request.json().catch(() => null)) as {
      customerName?: unknown;
      phone?: unknown;
      mode?: unknown;
      address?: unknown;
      note?: unknown;
      paymentMethod?: unknown;
      paymentRef?: unknown;
      items?: Array<{ productId?: unknown; quantity?: unknown }>;
    } | null;

    if (!body) return jsonResponse({ error: 'Dados inválidos.' }, 400);

    const customerName = typeof body.customerName === 'string' ? body.customerName.trim().slice(0, 100) : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 30) : '';
    const mode = body.mode === 'retirada' ? 'retirada' : body.mode === 'entrega' ? 'entrega' : null;
    const address = typeof body.address === 'string' ? body.address.trim().slice(0, 240) : '';
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 240) : '';
    const paymentMethod: PaymentMethod = body.paymentMethod === 'cash' ? 'cash' : 'card_delivery';
    const paymentRef = typeof body.paymentRef === 'string' ? body.paymentRef.trim().slice(0, 120) : '';

    if (!customerName) return jsonResponse({ error: 'Informe seu nome para identificar o pedido.' }, 400);
    if (!mode) return jsonResponse({ error: 'Modalidade de entrega inválida.' }, 400);
    if (mode === 'entrega' && !address) {
      return jsonResponse({ error: 'Informe o endereço completo para entrega.' }, 400);
    }
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return jsonResponse({ error: 'Nenhum item informado no pedido.' }, 400);
    }

    const store = await readStoreData(db, storeId);
    let pricing;
    try {
      pricing = computeOrderPricing(
        body.items.map((it) => ({
          productId: typeof it.productId === 'string' ? it.productId.trim() : '',
          quantity: Number(it.quantity),
        })),
        store.products,
        store.storeConfig,
        mode,
      );
    } catch (err) {
      return jsonResponse(
        { error: err instanceof Error ? err.message : 'Não foi possível validar o pedido.' },
        400,
      );
    }

    const randSuffix = bytesToHex(crypto.getRandomValues(new Uint8Array(6)));
    const orderId = `ord_${Date.now()}_${randSuffix}`;
    const orderNumber = `#BB-${String(Date.now()).slice(-4)}`;
    const nowIso = new Date().toISOString();
    const combinedNote = phone ? (note ? `Tel: ${phone} · ${note}` : `Tel: ${phone}`) : note;

    await db
      .prepare(
        `INSERT INTO orders (
          store_id, id, order_number, customer_name, mode, address, note, items_json,
          subtotal, delivery_fee, total, payment_method, payment_status,
          payment_ref, status, reviewed, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, 'received', 0, ?, ?)`,
      )
      .bind(
        storeId,
        orderId,
        orderNumber,
        customerName,
        mode,
        mode === 'entrega' ? address : null,
        combinedNote ? combinedNote.slice(0, 300) : null,
        JSON.stringify(pricing.items),
        pricing.subtotal,
        pricing.deliveryFee,
        pricing.total,
        paymentMethod,
        paymentRef || (paymentMethod === 'cash' ? 'Dinheiro' : 'Maquininha'),
        nowIso,
        nowIso,
      )
      .run();

    const order: Order = {
      id: orderId,
      orderNumber,
      userId: 'customer',
      customerName,
      mode,
      ...(mode === 'entrega' ? { address } : {}),
      ...(combinedNote ? { note: combinedNote.slice(0, 300) } : {}),
      items: pricing.items,
      subtotal: pricing.subtotal,
      deliveryFee: pricing.deliveryFee,
      total: pricing.total,
      paymentMethod,
      paymentStatus: 'pending',
      paymentRef: paymentRef || (paymentMethod === 'cash' ? 'Dinheiro' : 'Maquininha'),
      status: 'received',
      reviewed: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    return jsonResponse({ order }, 201);
  }

  // Submit review for delivered order
  if (method === 'POST' && subPath === '/reviews') {
    const body = (await request.json().catch(() => null)) as {
      orderId?: unknown;
      rating?: unknown;
      comment?: unknown;
    } | null;

    const orderId = typeof body?.orderId === 'string' ? body.orderId.trim().slice(0, 64) : '';
    const rating = Math.min(5, Math.max(1, Math.round(Number(body?.rating) || 5)));
    const comment = typeof body?.comment === 'string' ? body.comment.trim().slice(0, 500) : '';

    if (!orderId) return jsonResponse({ error: 'Pedido inválido.' }, 400);

    const orderRow = await db
      .prepare('SELECT id, customer_name, status, reviewed FROM orders WHERE store_id = ? AND id = ?')
      .bind(storeId, orderId)
      .first<{ id: string; customer_name: string; status: string; reviewed: number }>();

    if (!orderRow) return jsonResponse({ error: 'Pedido não encontrado.' }, 404);
    if (orderRow.status !== 'delivered') {
      return jsonResponse({ error: 'Só é possível avaliar após o pedido ser entregue.' }, 400);
    }
    if (Number(orderRow.reviewed) === 1) {
      return jsonResponse({ error: 'Este pedido já foi avaliado.' }, 409);
    }

    const reviewId = `rev_${orderId}`;
    const nowIso = new Date().toISOString();
    await db.batch([
      db
        .prepare(
          'INSERT OR REPLACE INTO reviews (store_id, id, order_id, author_name, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(storeId, reviewId, orderId, orderRow.customer_name, rating, comment, nowIso),
      db
        .prepare('UPDATE orders SET reviewed = 1, updated_at = ? WHERE store_id = ? AND id = ?')
        .bind(nowIso, storeId, orderId),
    ]);

    const review: Review = {
      id: reviewId,
      orderId,
      userId: 'customer',
      authorName: orderRow.customer_name,
      rating,
      comment,
      createdAt: nowIso,
    };

    return jsonResponse({ review }, 201);
  }

  // Admin auth status
  if (method === 'GET' && subPath === '/admin/auth-status') {
    const token = extractBearer(request);
    const source = await getAuthSource(db, env, storeId);
    const authenticated = Boolean(token && (await verifyAdminToken(token, sessionSecret, storeId)));
    return jsonResponse({
      configured: source !== 'unclaimed',
      source,
      authenticated,
      storage: 'd1',
      storeId,
    });
  }

  // Admin one-time setup
  if (method === 'POST' && subPath === '/admin/setup') {
    const clientKey = getClientKey(request, storeId);
    if (!checkRateLimit(clientKey)) {
      return jsonResponse({ error: 'Muitas tentativas. Aguarde alguns minutos.' }, 429);
    }

    if ((await getAuthSource(db, env, storeId)) !== 'unclaimed') {
      return jsonResponse({ error: 'Uma senha administrativa já foi definida.' }, 409);
    }

    const body = (await request.json().catch(() => null)) as { password?: unknown } | null;
    const password = typeof body?.password === 'string' ? body.password.trim() : '';
    if (password.length < 6 || password.length > 128) {
      recordFailedAttempt(clientKey);
      return jsonResponse({ error: 'A senha deve ter entre 6 e 128 caracteres.' }, 400);
    }

    const record = await hashPasswordPbkdf2(password);
    await db
      .prepare(
        "INSERT OR REPLACE INTO app_secrets (store_id, key, value, updated_at) VALUES (?, 'admin_password_hash', ?, ?)",
      )
      .bind(storeId, JSON.stringify(record), new Date().toISOString())
      .run();

    clearAttempts(clientKey);
    const token = await issueAdminToken(sessionSecret, storeId);
    return jsonResponse({ ok: true, token, source: 'claimed' });
  }

  // Admin login
  if (method === 'POST' && subPath === '/admin/login') {
    const clientKey = getClientKey(request, storeId);
    if (!checkRateLimit(clientKey)) {
      return jsonResponse({ error: 'Muitas tentativas incorretas. Aguarde 15 minutos.' }, 429);
    }

    const source = await getAuthSource(db, env, storeId);
    if (source === 'unclaimed') {
      return jsonResponse({ error: 'Nenhuma senha configurada ainda. Defina a senha inicial.' }, 409);
    }

    const body = (await request.json().catch(() => null)) as { password?: unknown } | null;
    const password = typeof body?.password === 'string' ? body.password.trim() : '';
    if (!password || !(await verifyAdminPasswordInput(password, db, env, storeId))) {
      recordFailedAttempt(clientKey);
      return jsonResponse({ error: 'Senha incorreta.' }, 401);
    }

    clearAttempts(clientKey);
    const token = await issueAdminToken(sessionSecret, storeId);
    return jsonResponse({ ok: true, token, source });
  }

  // All remaining /admin/* routes require valid Bearer token for this store
  if (subPath.startsWith('/admin/')) {
    const token = extractBearer(request);
    if (!token || !(await verifyAdminToken(token, sessionSecret, storeId))) {
      return jsonResponse({ error: 'Sessão administrativa inválida ou expirada.' }, 401);
    }

    if (method === 'POST' && subPath === '/admin/change-password') {
      const clientKey = getClientKey(request, storeId);
      if (!checkRateLimit(clientKey)) {
        return jsonResponse({ error: 'Muitas tentativas. Aguarde alguns minutos.' }, 429);
      }

      if ((await getAuthSource(db, env, storeId)) === 'env') {
        return jsonResponse(
          {
            error:
              'A senha está definida pela variável de ambiente ADMIN_PASSWORD no painel da Cloudflare. Altere-a nas configurações do Pages.',
          },
          400,
        );
      }

      const body = (await request.json().catch(() => null)) as {
        currentPassword?: unknown;
        newPassword?: unknown;
      } | null;
      const currentPassword =
        typeof body?.currentPassword === 'string' ? body.currentPassword.trim() : '';
      const newPassword = typeof body?.newPassword === 'string' ? body.newPassword.trim() : '';

      if (!currentPassword || !(await verifyAdminPasswordInput(currentPassword, db, env, storeId))) {
        recordFailedAttempt(clientKey);
        return jsonResponse({ error: 'A senha atual está incorreta.' }, 401);
      }
      if (newPassword.length < 6 || newPassword.length > 128) {
        return jsonResponse({ error: 'A nova senha deve ter entre 6 e 128 caracteres.' }, 400);
      }

      const nextRecord = await hashPasswordPbkdf2(newPassword);
      await db
        .prepare(
          "INSERT OR REPLACE INTO app_secrets (store_id, key, value, updated_at) VALUES (?, 'admin_password_hash', ?, ?)",
        )
        .bind(storeId, JSON.stringify(nextRecord), new Date().toISOString())
        .run();

      clearAttempts(clientKey);
      const nextToken = await issueAdminToken(sessionSecret, storeId);
      return jsonResponse({ ok: true, token: nextToken });
    }

    if (method === 'GET' && subPath === '/admin/orders') {
      const res = await db
        .prepare('SELECT * FROM orders WHERE store_id = ? ORDER BY created_at DESC LIMIT 250')
        .bind(storeId)
        .all<Record<string, unknown>>();
      return jsonResponse({
        orders: res.results.map((r) => mapOrderRow(r, true)),
      });
    }

    if (method === 'PATCH' && subPath === '/admin/orders') {
      const body = (await request.json().catch(() => null)) as {
        orderId?: unknown;
        status?: unknown;
        paymentStatus?: unknown;
      } | null;
      const orderId = typeof body?.orderId === 'string' ? body.orderId.trim().slice(0, 64) : '';
      if (!orderId) return jsonResponse({ error: 'Pedido inválido.' }, 400);

      const nowIso = new Date().toISOString();
      if (typeof body?.status === 'string') {
        if (!VALID_STATUSES.has(body.status as OrderStatus)) {
          return jsonResponse({ error: 'Status de pedido inválido.' }, 400);
        }
        await db
          .prepare('UPDATE orders SET status = ?, updated_at = ? WHERE store_id = ? AND id = ?')
          .bind(body.status, nowIso, storeId, orderId)
          .run();
      }
      if (body?.paymentStatus === 'paid' || body?.paymentStatus === 'pending') {
        await db
          .prepare('UPDATE orders SET payment_status = ?, updated_at = ? WHERE store_id = ? AND id = ?')
          .bind(body.paymentStatus, nowIso, storeId, orderId)
          .run();
      }
      return jsonResponse({ ok: true });
    }

    if (method === 'POST' && subPath === '/admin/products') {
      const body = (await request.json().catch(() => null)) as Partial<Product> | null;
      const id = typeof body?.id === 'string' ? body.id.trim().slice(0, 64) : '';
      const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 120) : '';
      const cat = VALID_CATEGORIES.has(body?.cat as CategoryId) ? (body?.cat as CategoryId) : 'burgers';
      const desc = typeof body?.desc === 'string' ? body.desc.trim().slice(0, 500) : '';
      const price = Math.min(10000, Math.max(0, Number(body?.price) || 0));
      const off = Boolean(body?.off);
      const unit = typeof body?.unit === 'string' && body.unit.trim() ? body.unit.trim().slice(0, 30) : 'un';
      const emoji = typeof body?.emoji === 'string' && body.emoji.trim() ? body.emoji.trim().slice(0, 16) : null;
      const img = typeof body?.img === 'string' && body.img.trim() ? body.img.trim().slice(0, 500) : null;
      const tag = typeof body?.tag === 'string' && body.tag.trim() ? body.tag.trim().slice(0, 40) : null;

      if (!id || name.length < 2) {
        return jsonResponse({ error: 'Informe um ID e nome válidos (mínimo 2 caracteres).' }, 400);
      }

      const nowIso = new Date().toISOString();
      await db
        .prepare(
          `INSERT OR REPLACE INTO products (store_id, id, cat, name, desc, price, emoji, img, tag, off, unit, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(storeId, id, cat, name, desc, price, emoji, img, tag, off ? 1 : 0, unit, nowIso)
        .run();

      const product: Product = {
        id,
        cat,
        name,
        desc,
        price,
        off,
        unit,
        ...(emoji ? { emoji } : {}),
        ...(img ? { img } : {}),
        ...(tag ? { tag } : {}),
        updatedAt: nowIso,
      };
      return jsonResponse({ ok: true, product });
    }

    if (method === 'DELETE' && subPath === '/admin/products') {
      const id = (url.searchParams.get('id') || '').trim().slice(0, 64);
      if (!id) return jsonResponse({ error: 'ID do produto ausente.' }, 400);
      await db.prepare('DELETE FROM products WHERE store_id = ? AND id = ?').bind(storeId, id).run();
      return jsonResponse({ ok: true });
    }

    if (method === 'PUT' && subPath === '/admin/store-config') {
      const body = (await request.json().catch(() => null)) as Partial<StoreConfig> | null;
      const isOpen = Boolean(body?.isOpen);
      const deliveryFee = Math.min(500, Math.max(0, Number(body?.deliveryFee) || 0));
      const freeDeliveryThreshold = Math.min(
        5000,
        Math.max(0, Number(body?.freeDeliveryThreshold) || 0),
      );
      const estimatedTimeRaw =
        typeof body?.estimatedTime === 'string' ? body.estimatedTime.trim().slice(0, 50) : '';
      const estimatedTime =
        estimatedTimeRaw.length >= 2 ? estimatedTimeRaw : DEFAULT_STORE_CONFIG.estimatedTime;
      const nowIso = new Date().toISOString();

      await db
        .prepare(
          `INSERT OR REPLACE INTO store_config (store_id, is_open, delivery_fee, free_delivery_threshold, estimated_time, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .bind(storeId, isOpen ? 1 : 0, deliveryFee, freeDeliveryThreshold, estimatedTime, nowIso)
        .run();

      return jsonResponse({
        ok: true,
        storeConfig: { isOpen, deliveryFee, freeDeliveryThreshold, estimatedTime, updatedAt: nowIso },
      });
    }

    if (method === 'POST' && subPath === '/admin/reset-catalog') {
      const nowIso = new Date().toISOString();
      await db.batch([
        db.prepare('DELETE FROM products WHERE store_id = ?').bind(storeId),
        ...SEED_PRODUCTS.map((p) =>
          db
            .prepare(
              'INSERT INTO products (store_id, id, cat, name, desc, price, emoji, img, tag, off, unit, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            )
            .bind(
              storeId,
              p.id,
              p.cat,
              p.name,
              p.desc,
              p.price,
              p.emoji || null,
              p.img || null,
              p.tag || null,
              p.off ? 1 : 0,
              p.unit,
              nowIso,
            ),
        ),
        db
          .prepare(
            'INSERT OR REPLACE INTO store_config (store_id, is_open, delivery_fee, free_delivery_threshold, estimated_time, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
          )
          .bind(
            storeId,
            DEFAULT_STORE_CONFIG.isOpen ? 1 : 0,
            DEFAULT_STORE_CONFIG.deliveryFee,
            DEFAULT_STORE_CONFIG.freeDeliveryThreshold,
            DEFAULT_STORE_CONFIG.estimatedTime,
            nowIso,
          ),
      ]);
      const data = await readStoreData(db, storeId);
      return jsonResponse({ ok: true, ...data });
    }
  }

  return jsonResponse({ error: 'Rota não encontrada.' }, 404);
};
