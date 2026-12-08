import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_STORE_CONFIG,
  RESTAURANT_THEME,
  SEED_PRODUCTS,
} from '../config/restaurant';
import {
  dispatchPushNotification,
  getPushPermissionState,
  NotificationPermissionState,
  requestPushPermission,
} from '../services/notifications';
import {
  CartItem,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  Review,
  StoreConfig,
} from '../types';
import { ORDER_STATUS_META } from '../utils/format';

export type ActiveView = 'store' | 'orders' | 'admin';
export type AdminAuthSource = 'loading' | 'env' | 'claimed' | 'unclaimed';
export type StorageMode = 'd1' | 'memory' | 'unconfigured';

export interface ToastItem {
  id: string;
  title: string;
  message: string;
  tone?: 'neutral' | 'ok' | 'warn' | 'err';
}

export interface PlaceOrderInput {
  customerName: string;
  phone?: string;
  mode: 'entrega' | 'retirada';
  address: string;
  note: string;
  paymentMethod: PaymentMethod;
  paymentStatus?: 'pending' | 'paid';
  paymentRef: string;
}

const STORAGE_KEYS = {
  theme: 'bb_theme',
  myOrderIds: 'bb_my_order_ids_v1',
};

function loadOrderIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.myOrderIds);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveOrderId(orderId: string): string[] {
  const existing = loadOrderIds().filter((id) => id !== orderId);
  const next = [orderId, ...existing].slice(0, 30);
  try {
    localStorage.setItem(STORAGE_KEYS.myOrderIds, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export interface AppContextValue {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  activeView: ActiveView;
  setActiveView: (v: ActiveView) => void;
  storageMode: StorageMode;
  isAdmin: boolean;
  adminAuthSource: AdminAuthSource;
  isAdminModalOpen: boolean;
  setIsAdminModalOpen: (open: boolean) => void;
  refreshAdminStatus: () => Promise<void>;
  setupAdminPassword: (password: string) => Promise<void>;
  loginAdminWithPassword: (password: string) => Promise<void>;
  changeAdminPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  lockAdmin: () => void;
  products: Product[];
  productsLoading: boolean;
  storeConfig: StoreConfig;
  orders: Order[];
  reviews: Review[];
  cart: Record<string, number>;
  cartItems: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  deliveryMode: 'entrega' | 'retirada';
  setDeliveryMode: (m: 'entrega' | 'retirada') => void;
  deliveryFee: number;
  cartTotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product) => void;
  updateCartQty: (productId: string, delta: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  reorderOrder: (order: Order) => void;
  placeOrder: (input: PlaceOrderInput) => Promise<Order>;
  submitReview: (orderId: string, rating: number, comment: string) => Promise<void>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  updateOrderPaymentStatus: (orderId: string, paymentStatus: 'pending' | 'paid') => Promise<void>;
  saveProduct: (product: Omit<Product, 'updatedAt'>, isNew: boolean) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  updateStoreConfig: (cfg: Omit<StoreConfig, 'updatedAt'>) => Promise<void>;
  resetDefaultCatalog: () => Promise<void>;
  toasts: ToastItem[];
  pushToast: (title: string, message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  pushPermission: NotificationPermissionState;
  enablePushNotifications: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function applyThemePalette(theme: 'dark' | 'light') {
  const root = document.documentElement;
  const palette = theme === 'dark' ? RESTAURANT_THEME.dark : RESTAURANT_THEME.light;

  if (theme === 'dark') {
    root.classList.add('dark');
    root.dataset.theme = 'dark';
  } else {
    root.classList.remove('dark');
    root.dataset.theme = 'light';
  }

  root.style.setProperty('--bg', palette.bg);
  root.style.setProperty('--bg2', palette.bg2);
  root.style.setProperty('--ink', palette.ink);
  root.style.setProperty('--mut', palette.mut);
  root.style.setProperty('--line', palette.line);
  root.style.setProperty('--acc', palette.acc);
  root.style.setProperty('--accink', palette.accink);
  root.style.setProperty('--ok', palette.ok);
  root.style.setProperty('--warn', palette.warn);
  root.style.setProperty('--err', palette.err);

  localStorage.setItem(STORAGE_KEYS.theme, theme);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', palette.bg);
  }
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp deve ser usado dentro de AppProvider.');
  return ctx;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.theme) : null;
    if (saved === 'light' || saved === 'dark') return saved;
    return RESTAURANT_THEME.defaultMode;
  });

  const [activeView, setActiveView] = useState<ActiveView>('store');
  const [storageMode, setStorageMode] = useState<StorageMode>('memory');

  // Admin Bearer session token held ONLY in React memory
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminAuthSource, setAdminAuthSource] = useState<AdminAuthSource>('loading');
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [productsLoading, setProductsLoading] = useState(true);
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(DEFAULT_STORE_CONFIG);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);

  const [cart, setCart] = useState<Record<string, number>>({});
  const [deliveryMode, setDeliveryMode] = useState<'entrega' | 'retirada'>('entrega');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [pushPermission, setPushPermission] = useState<NotificationPermissionState>(() => getPushPermissionState());

  const prevStatusRef = useRef<Map<string, OrderStatus>>(new Map());
  const ordersBootstrappedRef = useRef(false);

  const isAdmin = Boolean(adminToken);

  useEffect(() => {
    if (!isAdmin && activeView === 'admin') {
      setActiveView('store');
    }
  }, [isAdmin, activeView]);

  const pushToast = useCallback((title: string, message: string, tone: ToastItem['tone'] = 'neutral') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ id, title, message, tone }, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    applyThemePalette(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  const fetchStoreData = useCallback(async () => {
    try {
      const resp = await fetch('/api/store', { cache: 'no-store' });
      if (!resp.ok) return;
      const data = (await resp.json()) as {
        storage?: StorageMode;
        products?: Product[];
        storeConfig?: StoreConfig;
        reviews?: Review[];
      };
      if (data.storage) setStorageMode(data.storage);
      if (Array.isArray(data.products) && data.products.length > 0) {
        setProducts(data.products);
      }
      if (data.storeConfig) {
        setStoreConfig(data.storeConfig);
      }
      if (Array.isArray(data.reviews)) {
        setReviews(data.reviews);
      }
    } catch {
      // Keep fallback seed data if offline
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const fetchOrders = useCallback(
    async (tokenOverride?: string | null) => {
      const token = tokenOverride !== undefined ? tokenOverride : adminToken;
      try {
        let nextList: Order[] = [];
        if (token) {
          const resp = await fetch('/api/admin/orders', {
            headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store',
          });
          if (resp.status === 401) {
            setAdminToken(null);
            return;
          }
          if (resp.ok) {
            const data = (await resp.json()) as { orders?: Order[] };
            nextList = Array.isArray(data.orders) ? data.orders : [];
          }
        } else {
          const ids = loadOrderIds();
          if (ids.length === 0) {
            setOrders([]);
            ordersBootstrappedRef.current = true;
            return;
          }
          const resp = await fetch(`/api/orders?ids=${encodeURIComponent(ids.join(','))}`, {
            cache: 'no-store',
          });
          if (resp.ok) {
            const data = (await resp.json()) as { orders?: Order[] };
            nextList = Array.isArray(data.orders) ? data.orders : [];
          }
        }

        if (ordersBootstrappedRef.current) {
          for (const order of nextList) {
            const prev = prevStatusRef.current.get(order.id);
            if (!prev && token) {
              const title = `Novo pedido ${order.orderNumber}`;
              const msg = `${order.customerName} · R$ ${order.total.toFixed(2).replace('.', ',')}`;
              pushToast(title, msg, 'warn');
              dispatchPushNotification(title, msg, order.id);
            } else if (prev && prev !== order.status && !token) {
              const meta = ORDER_STATUS_META[order.status];
              const title = `Pedido ${order.orderNumber}: ${meta.label}`;
              pushToast(title, meta.customerHint, meta.tone === 'err' ? 'err' : 'ok');
              dispatchPushNotification(title, meta.customerHint, order.id);
            }
          }
        }

        const nextMap = new Map<string, OrderStatus>();
        for (const o of nextList) nextMap.set(o.id, o.status);
        prevStatusRef.current = nextMap;
        ordersBootstrappedRef.current = true;
        setOrders(nextList);
      } catch {
        // Non-blocking polling error
      }
    },
    [adminToken, pushToast],
  );

  const hasActiveOrder = useMemo(
    () => orders.some((o) => o.status !== 'delivered' && o.status !== 'cancelled'),
    [orders],
  );

  // Initial load when view/session mounts
  useEffect(() => {
    void fetchStoreData();
    void fetchOrders();
  }, [fetchStoreData, fetchOrders]);

  // Adaptive polling while tab is visible (20s for kitchen/active orders, 60s for idle browsing)
  useEffect(() => {
    const pollMs = adminToken || hasActiveOrder ? 20000 : 60000;
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchStoreData();
        if (adminToken || hasActiveOrder) {
          void fetchOrders();
        }
      }
    }, pollMs);

    return () => window.clearInterval(interval);
  }, [adminToken, hasActiveOrder, fetchStoreData, fetchOrders]);

  const refreshAdminStatus = useCallback(async () => {
    try {
      const resp = await fetch('/api/admin/auth-status', {
        headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {},
        cache: 'no-store',
      });
      if (resp.status === 503) {
        setStorageMode('unconfigured');
        setAdminAuthSource('unclaimed');
        return;
      }
      if (!resp.ok) return;
      const data = (await resp.json()) as {
        source?: 'env' | 'claimed' | 'unclaimed';
        authenticated?: boolean;
        storage?: StorageMode;
      };
      if (data.storage) setStorageMode(data.storage);
      if (data.source) setAdminAuthSource(data.source);
      if (adminToken && data.authenticated === false) {
        setAdminToken(null);
      }
    } catch {
      // Ignore offline error
    }
  }, [adminToken]);

  useEffect(() => {
    void refreshAdminStatus();
  }, [refreshAdminStatus]);

  const setupAdminPassword = useCallback(
    async (password: string) => {
      const resp = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await resp.json()) as { ok?: boolean; token?: string; error?: string };
      if (!resp.ok || !data.token) {
        throw new Error(data.error || 'Não foi possível definir a senha.');
      }
      setAdminToken(data.token);
      setAdminAuthSource('claimed');
      setIsAdminModalOpen(false);
      setActiveView('admin');
      ordersBootstrappedRef.current = false;
      await fetchOrders(data.token);
      pushToast('Senha configurada', 'Painel administrativo liberado com segurança.', 'ok');
    },
    [fetchOrders, pushToast],
  );

  const loginAdminWithPassword = useCallback(
    async (password: string) => {
      const resp = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        token?: string;
        source?: 'env' | 'claimed';
        error?: string;
      };
      if (!resp.ok || !data.token) {
        throw new Error(data.error || 'Senha incorreta.');
      }
      setAdminToken(data.token);
      if (data.source) setAdminAuthSource(data.source);
      setIsAdminModalOpen(false);
      setActiveView('admin');
      ordersBootstrappedRef.current = false;
      await fetchOrders(data.token);
      pushToast('Painel liberado', 'Acesso administrativo autenticado.', 'ok');
    },
    [fetchOrders, pushToast],
  );

  const changeAdminPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!adminToken) throw new Error('Sessão administrativa expirada.');
      const resp = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await resp.json()) as { ok?: boolean; token?: string; error?: string };
      if (!resp.ok || !data.token) {
        throw new Error(data.error || 'Não foi possível alterar a senha.');
      }
      setAdminToken(data.token);
      pushToast('Senha atualizada', 'A nova senha do painel já está ativa.', 'ok');
    },
    [adminToken, pushToast],
  );

  const lockAdmin = useCallback(() => {
    setAdminToken(null);
    if (activeView === 'admin') {
      setActiveView('store');
    }
    ordersBootstrappedRef.current = false;
    void fetchOrders(null);
    pushToast('Painel bloqueado', 'Sessão administrativa encerrada.', 'neutral');
  }, [activeView, fetchOrders, pushToast]);

  const enablePushNotifications = useCallback(async () => {
    const res = await requestPushPermission();
    setPushPermission(res);
    if (res === 'granted') {
      pushToast('Notificações ativas', 'Você receberá alertas em tempo real dos seus pedidos.', 'ok');
      dispatchPushNotification('Brasa & Brito', 'Alertas ativados com sucesso.');
    } else if (res === 'denied') {
      pushToast('Permissão negada', 'Ative as notificações nas configurações do navegador.', 'warn');
    }
  }, [pushToast]);

  const cartItems = useMemo<CartItem[]>(() => {
    return Object.entries(cart)
      .map(([id, quantity]) => {
        const product = products.find((p) => p.id === id);
        return product ? { product, quantity } : null;
      })
      .filter((x): x is CartItem => x !== null && x.quantity > 0);
  }, [cart, products]);

  const cartCount = useMemo(() => cartItems.reduce((sum, i) => sum + i.quantity, 0), [cartItems]);
  const cartSubtotal = useMemo(
    () => cartItems.reduce((sum, i) => sum + i.product.price * i.quantity, 0),
    [cartItems],
  );
  const deliveryFee = useMemo(() => {
    if (deliveryMode !== 'entrega' || cartSubtotal <= 0) return 0;
    if (storeConfig.freeDeliveryThreshold > 0 && cartSubtotal >= storeConfig.freeDeliveryThreshold) {
      return 0;
    }
    return storeConfig.deliveryFee;
  }, [deliveryMode, cartSubtotal, storeConfig]);
  const cartTotal = cartSubtotal + deliveryFee;

  const addToCart = useCallback(
    (product: Product) => {
      if (product.off) {
        pushToast('Item indisponível', `${product.name} está pausado no cardápio no momento.`, 'warn');
        return;
      }
      setCart((prev) => {
        const current = prev[product.id] || 0;
        if (current >= 50) {
          pushToast('Limite por pedido', 'Máximo de 50 unidades por item.', 'warn');
          return prev;
        }
        return { ...prev, [product.id]: current + 1 };
      });
    },
    [pushToast],
  );

  const updateCartQty = useCallback((productId: string, delta: number) => {
    setCart((prev) => {
      const next = (prev[productId] || 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: Math.min(50, next) };
    });
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => {
      const copy = { ...prev };
      delete copy[productId];
      return copy;
    });
  }, []);

  const clearCart = useCallback(() => setCart({}), []);

  const placeOrder = useCallback(
    async (input: PlaceOrderInput): Promise<Order> => {
      if (cartItems.length === 0) throw new Error('Sua sacola está vazia.');
      if (cartItems.length > 30) throw new Error('Limite máximo de 30 itens diferentes por pedido.');

      const resp = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: input.customerName,
          phone: input.phone,
          mode: input.mode,
          address: input.address,
          note: input.note,
          paymentMethod: input.paymentMethod,
          paymentRef: input.paymentRef,
          items: cartItems.map((ci) => ({
            productId: ci.product.id,
            quantity: ci.quantity,
          })),
        }),
      });

      const data = (await resp.json()) as { order?: Order; error?: string };
      if (!resp.ok || !data.order) {
        throw new Error(data.error || 'Não foi possível enviar o pedido.');
      }

      saveOrderId(data.order.id);
      prevStatusRef.current.set(data.order.id, data.order.status);
      setOrders((prev) => [data.order!, ...prev.filter((o) => o.id !== data.order!.id)]);
      return data.order;
    },
    [cartItems],
  );

  const submitReview = useCallback(
    async (orderId: string, rating: number, comment: string) => {
      const resp = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, rating, comment }),
      });
      const data = (await resp.json()) as { review?: Review; error?: string };
      if (!resp.ok || !data.review) {
        pushToast('Erro ao avaliar', data.error || 'Tente novamente em instantes.', 'err');
        throw new Error(data.error || 'Erro ao avaliar pedido.');
      }

      setReviews((prev) => [data.review!, ...prev.filter((r) => r.id !== data.review!.id)]);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, reviewed: true } : o)));
      pushToast('Avaliação registrada', 'Obrigado pelo feedback! Sua opinião aparece na loja.', 'ok');
    },
    [pushToast],
  );

  const reorderOrder = useCallback(
    (order: Order) => {
      const nextCart: Record<string, number> = {};
      let addedCount = 0;
      let skippedCount = 0;

      for (const item of order.items) {
        const product = products.find((p) => p.id === item.productId);
        if (!product || product.off) {
          skippedCount += 1;
          continue;
        }
        const qty = Math.min(50, Math.max(1, item.quantity));
        nextCart[product.id] = qty;
        addedCount += 1;
      }

      if (addedCount === 0) {
        pushToast('Itens indisponíveis', 'Os itens desse pedido estão pausados no cardápio no momento.', 'warn');
        return;
      }

      setCart(nextCart);
      setDeliveryMode(order.mode);
      setIsCartOpen(true);
      if (skippedCount > 0) {
        pushToast('Sacola preenchida', 'Alguns itens indisponíveis foram removidos automaticamente.', 'warn');
      } else {
        pushToast('Pedido repetido', `Itens de ${order.orderNumber} adicionados à sacola.`, 'ok');
      }
    },
    [products, pushToast],
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      if (!adminToken) return;
      const resp = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ orderId, status }),
      });
      if (!resp.ok) {
        const err = (await resp.json().catch(() => ({}))) as { error?: string };
        pushToast('Erro ao atualizar pedido', err.error || 'Tente novamente.', 'err');
        return;
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status, updatedAt: new Date().toISOString() } : o)),
      );
      pushToast('Status atualizado', `Pedido alterado para ${ORDER_STATUS_META[status].label}.`, 'ok');
    },
    [adminToken, pushToast],
  );

  const updateOrderPaymentStatus = useCallback(
    async (orderId: string, paymentStatus: 'pending' | 'paid') => {
      if (!adminToken) return;
      const resp = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ orderId, paymentStatus }),
      });
      if (!resp.ok) {
        const err = (await resp.json().catch(() => ({}))) as { error?: string };
        pushToast('Erro ao atualizar pagamento', err.error || 'Tente novamente.', 'err');
        return;
      }
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, paymentStatus, updatedAt: new Date().toISOString() } : o,
        ),
      );
      pushToast(
        paymentStatus === 'paid' ? 'Pagamento confirmado' : 'Pagamento pendente',
        paymentStatus === 'paid' ? 'Marcado como pago.' : 'Marcado como a receber.',
        'ok',
      );
    },
    [adminToken, pushToast],
  );

  const saveProduct = useCallback(
    async (product: Omit<Product, 'updatedAt'>, isNew: boolean) => {
      if (!adminToken) return;
      const cleanName = product.name.trim().slice(0, 120);
      if (cleanName.length < 2) {
        pushToast('Nome muito curto', 'O nome do item deve ter pelo menos 2 caracteres.', 'warn');
        return;
      }

      const resp = await fetch('/api/admin/products', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(product),
      });
      const data = (await resp.json()) as { ok?: boolean; product?: Product; error?: string };
      if (!resp.ok || !data.product) {
        pushToast('Erro ao salvar item', data.error || 'Tente novamente.', 'err');
        return;
      }

      setProducts((prev) => {
        const exists = prev.some((p) => p.id === data.product!.id);
        return exists
          ? prev.map((p) => (p.id === data.product!.id ? data.product! : p))
          : [...prev, data.product!];
      });
      pushToast(isNew ? 'Item adicionado' : 'Item atualizado', `${cleanName} salvo para todos os clientes.`, 'ok');
    },
    [adminToken, pushToast],
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      if (!adminToken) return;
      const resp = await fetch(`/api/admin/products?id=${encodeURIComponent(productId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!resp.ok) {
        const err = (await resp.json().catch(() => ({}))) as { error?: string };
        pushToast('Erro ao excluir item', err.error || 'Tente novamente.', 'err');
        return;
      }
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      pushToast('Item removido', 'Produto excluído do cardápio.', 'neutral');
    },
    [adminToken, pushToast],
  );

  const updateStoreConfig = useCallback(
    async (cfg: Omit<StoreConfig, 'updatedAt'>) => {
      if (!adminToken) return;
      const resp = await fetch('/api/admin/store-config', {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(cfg),
      });
      const data = (await resp.json()) as { ok?: boolean; storeConfig?: StoreConfig; error?: string };
      if (!resp.ok || !data.storeConfig) {
        pushToast('Erro ao salvar configurações', data.error || 'Tente novamente.', 'err');
        return;
      }
      setStoreConfig(data.storeConfig);
      pushToast('Configurações salvas', 'Parâmetros da loja atualizados para todos os clientes.', 'ok');
    },
    [adminToken, pushToast],
  );

  const resetDefaultCatalog = useCallback(async () => {
    if (!adminToken) return;
    const resp = await fetch('/api/admin/reset-catalog', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = (await resp.json()) as {
      ok?: boolean;
      products?: Product[];
      storeConfig?: StoreConfig;
      error?: string;
    };
    if (!resp.ok) {
      pushToast('Erro ao restaurar', data.error || 'Tente novamente.', 'err');
      return;
    }
    if (Array.isArray(data.products)) setProducts(data.products);
    if (data.storeConfig) setStoreConfig(data.storeConfig);
    pushToast('Padrão restaurado', 'Cardápio e taxas voltaram ao padrão inicial.', 'ok');
  }, [adminToken, pushToast]);

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        activeView,
        setActiveView,
        storageMode,
        isAdmin,
        adminAuthSource,
        isAdminModalOpen,
        setIsAdminModalOpen,
        refreshAdminStatus,
        setupAdminPassword,
        loginAdminWithPassword,
        changeAdminPassword,
        lockAdmin,
        products,
        productsLoading,
        storeConfig,
        orders,
        reviews,
        cart,
        cartItems,
        cartCount,
        cartSubtotal,
        deliveryMode,
        setDeliveryMode,
        deliveryFee,
        cartTotal,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        reorderOrder,
        placeOrder,
        submitReview,
        updateOrderStatus,
        updateOrderPaymentStatus,
        saveProduct,
        deleteProduct,
        updateStoreConfig,
        resetDefaultCatalog,
        toasts,
        pushToast,
        dismissToast,
        pushPermission,
        enablePushNotifications,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
