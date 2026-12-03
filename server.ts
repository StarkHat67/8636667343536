import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  computeOrderPricing,
  DEFAULT_STORE_CONFIG,
  SEED_PRODUCTS,
} from './src/config/restaurant';
import type { CategoryId, Order, OrderStatus, PaymentMethod, Product, Review, StoreConfig } from './src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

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

function decodeBase64UrlJson<T>(segment: string): T {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((segment.length + 3) % 4);
  return JSON.parse(Buffer.from(padded, 'base64').toString('utf-8')) as T;
}

function extractBearerToken(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
}

// --- Password-based Admin Authentication ---
interface PasswordHashRecord {
  salt: string;
  hashHex: string;
}

const SESSION_SECRET =
  (process.env.ADMIN_SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');
const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;

let claimedAdminHash: PasswordHashRecord | null = null;

function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')): PasswordHashRecord {
  const derived = crypto.scryptSync(password, salt, 64);
  return { salt, hashHex: derived.toString('hex') };
}

function verifyPasswordAgainstRecord(password: string, record: PasswordHashRecord): boolean {
  const candidate = crypto.scryptSync(password, record.salt, 64);
  const expected = Buffer.from(record.hashHex, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function getAdminAuthSource(): 'env' | 'claimed' | 'unclaimed' {
  if (getEnvAdminPassword().length > 0) return 'env';
  if (claimedAdminHash) return 'claimed';
  return 'unclaimed';
}

function verifyAdminPassword(password: string): boolean {
  const envPass = getEnvAdminPassword();
  if (envPass.length > 0) {
    const a = crypto.createHash('sha256').update(password).digest();
    const b = crypto.createHash('sha256').update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }
  if (claimedAdminHash) {
    return verifyPasswordAgainstRecord(password, claimedAdminHash);
  }
  return false;
}

function issueAdminSessionToken(): string {
  const now = Date.now();
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      iat: now,
      exp: now + ADMIN_SESSION_TTL_MS,
    }),
    'utf-8',
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminSessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url');
  const a = Buffer.from(sigB64, 'utf-8');
  const b = Buffer.from(expectedSig, 'utf-8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return false;
  }

  try {
    const decoded = decodeBase64UrlJson<{ role?: string; exp?: number }>(payloadB64);
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

// Per-IP rate limiter
const authAttempts = new Map<string, { count: number; resetAt: number }>();
const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 8;

function getClientIp(req: express.Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function checkAuthRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = authAttempts.get(ip);
  if (!entry || entry.resetAt <= now) return true;
  return entry.count < AUTH_MAX_ATTEMPTS;
}

function recordFailedAuthAttempt(ip: string): void {
  const now = Date.now();
  const entry = authAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    authAttempts.set(ip, { count: 1, resetAt: now + AUTH_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearAuthAttempts(ip: string): void {
  authAttempts.delete(ip);
}

// Local dev store mirroring Cloudflare D1 schema
let storeProducts: Product[] = SEED_PRODUCTS.map((p) => ({ ...p }));
let storeConfig: StoreConfig = { ...DEFAULT_STORE_CONFIG };
const storeOrders: Order[] = [];
const storeReviews: Review[] = [];

function redactOrderPii(order: Order): Order {
  const copy: Order = { ...order };
  delete copy.address;
  delete copy.note;
  return copy;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'brasa-e-brito-api',
      storage: 'memory',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/store', (_req, res) => {
    res.json({
      storage: 'memory',
      products: storeProducts,
      storeConfig,
      reviews: storeReviews,
    });
  });

  app.get('/api/orders', (req, res) => {
    const idsRaw = typeof req.query.ids === 'string' ? req.query.ids : '';
    const ids = new Set(
      idsRaw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && s.length <= 64)
        .slice(0, 30),
    );
    if (ids.size === 0) {
      res.json({ orders: [] });
      return;
    }
    res.json({
      orders: storeOrders.filter((o) => ids.has(o.id)).map(redactOrderPii),
    });
  });

  app.post('/api/orders', (req, res) => {
    const body = req.body as {
      customerName?: unknown;
      phone?: unknown;
      mode?: unknown;
      address?: unknown;
      note?: unknown;
      paymentMethod?: unknown;
      paymentRef?: unknown;
      items?: Array<{ productId?: unknown; quantity?: unknown }>;
    };

    const customerName = typeof body?.customerName === 'string' ? body.customerName.trim().slice(0, 100) : '';
    const phone = typeof body?.phone === 'string' ? body.phone.trim().slice(0, 30) : '';
    const mode = body?.mode === 'retirada' ? 'retirada' : body?.mode === 'entrega' ? 'entrega' : null;
    const address = typeof body?.address === 'string' ? body.address.trim().slice(0, 240) : '';
    const note = typeof body?.note === 'string' ? body.note.trim().slice(0, 240) : '';
    const paymentMethod: PaymentMethod = body?.paymentMethod === 'cash' ? 'cash' : 'card_delivery';
    const paymentRef = typeof body?.paymentRef === 'string' ? body.paymentRef.trim().slice(0, 120) : '';

    if (!customerName) {
      res.status(400).json({ error: 'Informe seu nome para identificar o pedido.' });
      return;
    }
    if (!mode) {
      res.status(400).json({ error: 'Modalidade de entrega inválida.' });
      return;
    }
    if (mode === 'entrega' && !address) {
      res.status(400).json({ error: 'Informe o endereço completo para entrega.' });
      return;
    }
    if (!Array.isArray(body?.items) || body.items.length === 0) {
      res.status(400).json({ error: 'Nenhum item informado no pedido.' });
      return;
    }

    try {
      const pricing = computeOrderPricing(
        body.items.map((it) => ({
          productId: typeof it.productId === 'string' ? it.productId.trim() : '',
          quantity: Number(it.quantity),
        })),
        storeProducts,
        storeConfig,
        mode,
      );

      const orderId = `ord_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
      const orderNumber = `#BB-${String(Date.now()).slice(-4)}`;
      const nowIso = new Date().toISOString();
      const combinedNote = phone ? (note ? `Tel: ${phone} · ${note}` : `Tel: ${phone}`) : note;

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

      storeOrders.unshift(order);
      if (storeOrders.length > 250) storeOrders.pop();

      res.status(201).json({ order });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao validar pedido.' });
    }
  });

  app.post('/api/reviews', (req, res) => {
    const body = req.body as { orderId?: unknown; rating?: unknown; comment?: unknown };
    const orderId = typeof body?.orderId === 'string' ? body.orderId.trim().slice(0, 64) : '';
    const rating = Math.min(5, Math.max(1, Math.round(Number(body?.rating) || 5)));
    const comment = typeof body?.comment === 'string' ? body.comment.trim().slice(0, 500) : '';

    if (!orderId) {
      res.status(400).json({ error: 'Pedido inválido.' });
      return;
    }

    const order = storeOrders.find((o) => o.id === orderId);
    if (!order) {
      res.status(404).json({ error: 'Pedido não encontrado.' });
      return;
    }
    if (order.status !== 'delivered') {
      res.status(400).json({ error: 'Só é possível avaliar após o pedido ser entregue.' });
      return;
    }
    if (order.reviewed) {
      res.status(409).json({ error: 'Este pedido já foi avaliado.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const review: Review = {
      id: `rev_${orderId}`,
      orderId,
      userId: 'customer',
      authorName: order.customerName,
      rating,
      comment,
      createdAt: nowIso,
    };

    order.reviewed = true;
    order.updatedAt = nowIso;
    storeReviews.unshift(review);

    res.status(201).json({ review });
  });

  app.get('/api/admin/auth-status', (req, res) => {
    const token = extractBearerToken(req);
    const source = getAdminAuthSource();
    const authenticated = Boolean(token && verifyAdminSessionToken(token));
    res.json({
      configured: source !== 'unclaimed',
      source,
      authenticated,
      storage: 'memory',
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    const ip = getClientIp(req);
    if (!checkAuthRateLimit(ip)) {
      res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.' });
      return;
    }

    if (getAdminAuthSource() !== 'unclaimed') {
      res.status(409).json({ error: 'Uma senha administrativa já foi definida.' });
      return;
    }

    const body = req.body as { password?: unknown };
    const password = typeof body?.password === 'string' ? body.password.trim() : '';
    if (password.length < 6 || password.length > 128) {
      recordFailedAuthAttempt(ip);
      res.status(400).json({ error: 'A senha deve ter entre 6 e 128 caracteres.' });
      return;
    }

    claimedAdminHash = hashPassword(password);
    clearAuthAttempts(ip);
    const token = issueAdminSessionToken();
    res.json({ ok: true, token, source: 'claimed' });
  });

  app.post('/api/admin/login', (req, res) => {
    const ip = getClientIp(req);
    if (!checkAuthRateLimit(ip)) {
      res.status(429).json({ error: 'Muitas tentativas incorretas. Aguarde 15 minutos.' });
      return;
    }

    const source = getAdminAuthSource();
    if (source === 'unclaimed') {
      res.status(409).json({ error: 'Nenhuma senha configurada ainda. Defina a senha inicial.' });
      return;
    }

    const body = req.body as { password?: unknown };
    const password = typeof body?.password === 'string' ? body.password.trim() : '';
    if (!password || !verifyAdminPassword(password)) {
      recordFailedAuthAttempt(ip);
      res.status(401).json({ error: 'Senha incorreta.' });
      return;
    }

    clearAuthAttempts(ip);
    const token = issueAdminSessionToken();
    res.json({ ok: true, token, source });
  });

  const requireAdmin: express.RequestHandler = (req, res, next) => {
    const token = extractBearerToken(req);
    if (!token || !verifyAdminSessionToken(token)) {
      res.status(401).json({ error: 'Sessão administrativa inválida ou expirada.' });
      return;
    }
    next();
  };

  app.post('/api/admin/change-password', requireAdmin, (req, res) => {
    const ip = getClientIp(req);
    if (!checkAuthRateLimit(ip)) {
      res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos.' });
      return;
    }

    if (getAdminAuthSource() === 'env') {
      res.status(400).json({
        error:
          'A senha está definida pela variável de ambiente ADMIN_PASSWORD. Altere-a nas configurações de ambiente do servidor.',
      });
      return;
    }

    const body = req.body as { currentPassword?: unknown; newPassword?: unknown };
    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword.trim() : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword.trim() : '';

    if (!currentPassword || !verifyAdminPassword(currentPassword)) {
      recordFailedAuthAttempt(ip);
      res.status(401).json({ error: 'A senha atual está incorreta.' });
      return;
    }

    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'A nova senha deve ter entre 6 e 128 caracteres.' });
      return;
    }

    claimedAdminHash = hashPassword(newPassword);
    clearAuthAttempts(ip);
    const nextToken = issueAdminSessionToken();
    res.json({ ok: true, token: nextToken });
  });

  app.get('/api/admin/orders', requireAdmin, (_req, res) => {
    res.json({ orders: storeOrders });
  });

  app.patch('/api/admin/orders', requireAdmin, (req, res) => {
    const body = req.body as { orderId?: unknown; status?: unknown; paymentStatus?: unknown };
    const orderId = typeof body?.orderId === 'string' ? body.orderId.trim().slice(0, 64) : '';
    const target = storeOrders.find((o) => o.id === orderId);
    if (!target) {
      res.status(404).json({ error: 'Pedido não encontrado.' });
      return;
    }

    if (typeof body?.status === 'string') {
      if (!VALID_STATUSES.has(body.status as OrderStatus)) {
        res.status(400).json({ error: 'Status de pedido inválido.' });
        return;
      }
      target.status = body.status as OrderStatus;
    }
    if (body?.paymentStatus === 'paid' || body?.paymentStatus === 'pending') {
      target.paymentStatus = body.paymentStatus;
    }
    target.updatedAt = new Date().toISOString();
    res.json({ ok: true });
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const body = req.body as Partial<Product>;
    const id = typeof body?.id === 'string' ? body.id.trim().slice(0, 64) : '';
    const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 120) : '';
    const cat = VALID_CATEGORIES.has(body?.cat as CategoryId) ? (body?.cat as CategoryId) : 'burgers';
    const desc = typeof body?.desc === 'string' ? body.desc.trim().slice(0, 500) : '';
    const price = Math.min(10000, Math.max(0, Number(body?.price) || 0));
    const off = Boolean(body?.off);
    const unit = typeof body?.unit === 'string' && body.unit.trim() ? body.unit.trim().slice(0, 30) : 'un';
    const emoji = typeof body?.emoji === 'string' && body.emoji.trim() ? body.emoji.trim().slice(0, 16) : undefined;
    const img = typeof body?.img === 'string' && body.img.trim() ? body.img.trim().slice(0, 500) : undefined;
    const tag = typeof body?.tag === 'string' && body.tag.trim() ? body.tag.trim().slice(0, 40) : undefined;

    if (!id || name.length < 2) {
      res.status(400).json({ error: 'Informe um ID e nome válidos (mínimo 2 caracteres).' });
      return;
    }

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
      updatedAt: new Date().toISOString(),
    };

    const idx = storeProducts.findIndex((p) => p.id === id);
    if (idx >= 0) {
      storeProducts[idx] = product;
    } else {
      storeProducts.push(product);
    }

    res.json({ ok: true, product });
  });

  app.delete('/api/admin/products', requireAdmin, (req, res) => {
    const id = typeof req.query.id === 'string' ? req.query.id.trim().slice(0, 64) : '';
    if (!id) {
      res.status(400).json({ error: 'ID do produto ausente.' });
      return;
    }
    storeProducts = storeProducts.filter((p) => p.id !== id);
    res.json({ ok: true });
  });

  app.put('/api/admin/store-config', requireAdmin, (req, res) => {
    const body = req.body as Partial<StoreConfig>;
    const trimmedTime = typeof body?.estimatedTime === 'string' ? body.estimatedTime.trim().slice(0, 50) : '';
    storeConfig = {
      isOpen: Boolean(body?.isOpen),
      deliveryFee: Math.min(500, Math.max(0, Number(body?.deliveryFee) || 0)),
      freeDeliveryThreshold: Math.min(5000, Math.max(0, Number(body?.freeDeliveryThreshold) || 0)),
      estimatedTime: trimmedTime.length >= 2 ? trimmedTime : DEFAULT_STORE_CONFIG.estimatedTime,
      updatedAt: new Date().toISOString(),
    };
    res.json({ ok: true, storeConfig });
  });

  app.post('/api/admin/reset-catalog', requireAdmin, (_req, res) => {
    storeProducts = SEED_PRODUCTS.map((p) => ({ ...p }));
    storeConfig = { ...DEFAULT_STORE_CONFIG };
    res.json({ ok: true, products: storeProducts, storeConfig, reviews: storeReviews });
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
