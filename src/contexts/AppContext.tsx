import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { SEED_PRODUCTS } from '../data/seedMenu';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  loginWithGoogle,
  logoutUser,
  OperationType,
  testFirestoreConnection,
} from '../services/firebase';
import {
  dispatchPushNotification,
  getPushPermissionState,
  NotificationPermissionState,
  requestPushPermission,
} from '../services/notifications';
import {
  CartItem,
  InventoryLog,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  Review,
  StoreConfig,
  UserPrivateInfo,
  UserProfile,
} from '../types';
import { ORDER_STATUS_META, toMillis } from '../utils/format';

export type ActiveView = 'store' | 'orders' | 'admin';

export interface ToastItem {
  id: string;
  title: string;
  message: string;
  tone?: 'neutral' | 'ok' | 'warn' | 'err';
}

interface PlaceOrderInput {
  customerName: string;
  phone?: string;
  mode: 'entrega' | 'retirada';
  address: string;
  note: string;
  paymentMethod: PaymentMethod;
  paymentStatus?: 'pending' | 'paid';
  paymentRef: string;
}

interface AppContextValue {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  activeView: ActiveView;
  setActiveView: (v: ActiveView) => void;
  user: User | null;
  authReady: boolean;
  userProfile: UserProfile | null;
  userPrivate: UserPrivateInfo | null;
  isAdmin: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  products: Product[];
  productsLoading: boolean;
  storeConfig: StoreConfig;
  orders: Order[];
  reviews: Review[];
  inventoryLogs: InventoryLog[];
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
  adjustStock: (product: Product, delta: number, reason: 'restock' | 'adjustment') => Promise<void>;
  updateStoreConfig: (cfg: Omit<StoreConfig, 'updatedAt'>) => Promise<void>;
  toasts: ToastItem[];
  pushToast: (title: string, message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  pushPermission: NotificationPermissionState;
  enablePushNotifications: () => Promise<void>;
}

const DEFAULT_STORE_CONFIG: StoreConfig = {
  isOpen: true,
  deliveryFee: 6,
  freeDeliveryThreshold: 80,
  estimatedTime: '35 a 50 min',
};

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('bb_theme') : null;
    if (saved === 'light' || saved === 'dark') return saved;
    return 'dark';
  });

  const [activeView, setActiveView] = useState<ActiveView>('store');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [userPrivate, setUserPrivate] = useState<UserPrivateInfo | null>(null);
  const [adminDocExists, setAdminDocExists] = useState(false);

  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [productsLoadedFromDb, setProductsLoadedFromDb] = useState(false);
  const [productsLoading, setProductsLoading] = useState(true);
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(DEFAULT_STORE_CONFIG);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [inventoryLogs, setInventoryLogs] = useState<InventoryLog[]>([]);

  const [cart, setCart] = useState<Record<string, number>>({});
  const [deliveryMode, setDeliveryMode] = useState<'entrega' | 'retirada'>('entrega');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [pushPermission, setPushPermission] = useState<NotificationPermissionState>(() => getPushPermissionState());

  const prevOrderStatusRef = useRef<Map<string, OrderStatus>>(new Map());
  const initialOrdersLoadedRef = useRef(false);
  const seededOnceRef = useRef(false);

  const isAdmin = useMemo(() => {
    if (!user) return false;
    const isBootstrapped =
      user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
    return isBootstrapped || adminDocExists;
  }, [user, adminDocExists]);

  useEffect(() => {
    if (authReady && !isAdmin && activeView === 'admin') {
      setActiveView('store');
    }
  }, [authReady, isAdmin, activeView]);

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

  // Theme sync
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.dataset.theme = 'dark';
    } else {
      root.classList.remove('dark');
      root.dataset.theme = 'light';
    }
    localStorage.setItem('bb_theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#14110f' : '#f6efe1');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  // Startup Firestore connectivity check
  useEffect(() => {
    testFirestoreConnection();
  }, []);

  // Auth listener & user profile bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (!firebaseUser) {
        setUserProfile(null);
        setUserPrivate(null);
        setAdminDocExists(false);
        setOrders([]);
        setInventoryLogs([]);
        prevOrderStatusRef.current.clear();
        initialOrdersLoadedRef.current = false;
        return;
      }

      try {
        const adminRef = doc(db, 'admins', firebaseUser.uid);
        const adminSnap = await getDoc(adminRef);
        setAdminDocExists(adminSnap.exists());

        const userRef = doc(db, 'users', firebaseUser.uid);
        const userSnap = await getDoc(userRef);
        const isBootstrapped =
          firebaseUser.emailVerified &&
          firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

        if (!userSnap.exists()) {
          const newProfile: UserProfile = {
            uid: firebaseUser.uid,
            displayName: (firebaseUser.displayName || 'Cliente Brasa').slice(0, 100),
            ...(firebaseUser.photoURL ? { photoURL: firebaseUser.photoURL.slice(0, 500) } : {}),
            loyaltyPoints: 0,
            ordersCount: 0,
            role: isBootstrapped ? 'admin' : 'customer',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfile);
          setUserProfile({ ...newProfile, createdAt: new Date(), updatedAt: new Date() });

          const privRef = doc(db, 'users', firebaseUser.uid, 'private', 'info');
          const privData: UserPrivateInfo = {
            email: (firebaseUser.email || '').slice(0, 120),
            updatedAt: serverTimestamp(),
          };
          await setDoc(privRef, privData);
          setUserPrivate({ ...privData, updatedAt: new Date() });
        }
      } catch (err) {
        console.error('Erro ao inicializar perfil:', err);
      }
    });
    return () => unsub();
  }, []);

  // Live user profile & private info listener
  useEffect(() => {
    if (!authReady || !user) return;
    const userRef = doc(db, 'users', user.uid);
    const privRef = doc(db, 'users', user.uid, 'private', 'info');

    const unsubProfile = onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        }
      },
      (err) => console.error('Erro ao acompanhar perfil:', err),
    );

    const unsubPrivate = onSnapshot(
      privRef,
      (snap) => {
        if (snap.exists()) {
          setUserPrivate(snap.data() as UserPrivateInfo);
        }
      },
      (err) => console.error('Erro ao acompanhar dados privados:', err),
    );

    return () => {
      unsubProfile();
      unsubPrivate();
    };
  }, [authReady, user]);

  // Public products listener
  useEffect(() => {
    const q = query(collection(db, 'products'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (!snap.empty) {
          const items = snap.docs
            .map((d) => d.data() as Product)
            .sort((a, b) => a.id.localeCompare(b.id));
          setProducts(items);
          setProductsLoadedFromDb(true);
        } else {
          setProducts(SEED_PRODUCTS);
          setProductsLoadedFromDb(false);
        }
        setProductsLoading(false);
      },
      (err) => {
        setProductsLoading(false);
        console.error('Erro ao carregar cardápio:', err);
      },
    );
    return () => unsub();
  }, []);

  // Auto-seed products & storeConfig once when admin connects to empty DB
  useEffect(() => {
    if (!authReady || !isAdmin || productsLoadedFromDb || productsLoading || seededOnceRef.current) return;
    seededOnceRef.current = true;
    const seedAll = async () => {
      try {
        const batch = writeBatch(db);
        for (const p of SEED_PRODUCTS) {
          batch.set(doc(db, 'products', p.id), {
            ...p,
            updatedAt: serverTimestamp(),
          });
        }
        batch.set(doc(db, 'storeConfig', 'main'), {
          ...DEFAULT_STORE_CONFIG,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (err) {
        console.error('Erro ao semear cardápio inicial:', err);
      }
    };
    seedAll();
  }, [authReady, isAdmin, productsLoadedFromDb, productsLoading]);

  // Store Config listener
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'storeConfig', 'main'),
      (snap) => {
        if (snap.exists()) {
          setStoreConfig(snap.data() as StoreConfig);
        }
      },
      (err) => console.error('Erro ao carregar configurações da loja:', err),
    );
    return () => unsub();
  }, []);

  // Public Reviews listener
  useEffect(() => {
    const q = query(collection(db, 'reviews'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setReviews(snap.docs.map((d) => d.data() as Review));
      },
      (err) => console.error('Erro ao carregar avaliações:', err),
    );
    return () => unsub();
  }, []);

  // Orders listener (Customer sees own orders; Admin sees all orders) + Real-time Push Notifications
  useEffect(() => {
    if (!authReady || !user) return;
    const ordersRef = collection(db, 'orders');
    // Avoid composite index requirement for non-admin users by filtering by userId and sorting client-side
    const q = isAdmin
      ? query(ordersRef, orderBy('createdAt', 'desc'))
      : query(ordersRef, where('userId', '==', user.uid));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as Order)
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));

        if (initialOrdersLoadedRef.current) {
          for (const order of list) {
            const prevStatus = prevOrderStatusRef.current.get(order.id);
            if (!prevStatus && isAdmin) {
              const title = `Novo pedido ${order.orderNumber}`;
              const msg = `${order.customerName} · R$ ${order.total.toFixed(2).replace('.', ',')}`;
              pushToast(title, msg, 'warn');
              dispatchPushNotification(title, msg, order.id);
            } else if (prevStatus && prevStatus !== order.status && order.userId === user.uid) {
              const meta = ORDER_STATUS_META[order.status];
              const title = `Pedido ${order.orderNumber}: ${meta.label}`;
              pushToast(title, meta.customerHint, meta.tone === 'err' ? 'err' : 'ok');
              dispatchPushNotification(title, meta.customerHint, order.id);
            }
          }
        }

        const nextMap = new Map<string, OrderStatus>();
        for (const o of list) nextMap.set(o.id, o.status);
        prevOrderStatusRef.current = nextMap;
        initialOrdersLoadedRef.current = true;
        setOrders(list);
      },
      (err) => {
        console.error('Erro ao carregar pedidos:', err);
        pushToast('Conexão com pedidos', 'Não foi possível atualizar a lista de pedidos agora.', 'warn');
      },
    );

    return () => unsub();
  }, [authReady, user, isAdmin, pushToast]);

  // Inventory logs listener (Admin only)
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setInventoryLogs([]);
      return;
    }
    const q = query(collection(db, 'inventoryLogs'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setInventoryLogs(snap.docs.slice(0, 50).map((d) => d.data() as InventoryLog));
      },
      (err) => console.error('Erro ao carregar movimentações de estoque:', err),
    );
    return () => unsub();
  }, [authReady, isAdmin]);

  const signIn = useCallback(async () => {
    try {
      const cred = await loginWithGoogle();
      const signedUser = cred.user;
      const isOwnerAccount =
        signedUser.emailVerified &&
        signedUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
      pushToast(
        'Sessão iniciada',
        isOwnerAccount
          ? 'Conta do proprietário conectada. Painel administrativo liberado.'
          : 'Bem-vindo de volta ao Brasa & Brito.',
        'ok',
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha no login social.';
      if (!msg.includes('popup-closed-by-user')) {
        pushToast('Erro no login', 'Não foi possível autenticar com o Google.', 'err');
      }
    }
  }, [pushToast]);

  const signOut = useCallback(async () => {
    await logoutUser();
    if (activeView === 'admin') setActiveView('store');
    pushToast('Sessão encerrada', 'Você saiu da sua conta.', 'neutral');
  }, [activeView, pushToast]);

  const enablePushNotifications = useCallback(async () => {
    const res = await requestPushPermission();
    setPushPermission(res);
    if (res === 'granted') {
      pushToast('Notificações ativas', 'Você receberá alertas em tempo real dos seus pedidos.', 'ok');
      dispatchPushNotification('Brasa & Brito', 'Alertas em tempo real ativados com sucesso.');
    } else if (res === 'denied') {
      pushToast('Permissão negada', 'Ative as notificações nas configurações do navegador.', 'warn');
    }
  }, [pushToast]);

  // Cart calculations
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
      if (product.off || product.stock <= 0) {
        pushToast('Item indisponível', `${product.name} está sem estoque no momento.`, 'warn');
        return;
      }
      setCart((prev) => {
        const current = prev[product.id] || 0;
        if (current + 1 > product.stock) {
          pushToast('Limite de estoque', `Temos apenas ${product.stock} ${product.unit} de ${product.name}.`, 'warn');
          return prev;
        }
        return { ...prev, [product.id]: current + 1 };
      });
    },
    [pushToast],
  );

  const updateCartQty = useCallback(
    (productId: string, delta: number) => {
      const product = products.find((p) => p.id === productId);
      setCart((prev) => {
        const next = (prev[productId] || 0) + delta;
        if (next <= 0) {
          const copy = { ...prev };
          delete copy[productId];
          return copy;
        }
        if (product && next > product.stock) {
          pushToast('Limite de estoque', `Estoque máximo: ${product.stock}.`, 'warn');
          return prev;
        }
        return { ...prev, [productId]: next };
      });
    },
    [products, pushToast],
  );

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => {
      const copy = { ...prev };
      delete copy[productId];
      return copy;
    });
  }, []);

  const clearCart = useCallback(() => setCart({}), []);

  // Place Order with atomic inventory deduction & loyalty points
  const placeOrder = useCallback(
    async (input: PlaceOrderInput): Promise<Order> => {
      if (!user) throw new Error('Faça login com sua conta Google para finalizar o pedido.');
      if (cartItems.length === 0) throw new Error('Sua sacola está vazia.');
      if (cartItems.length > 30) throw new Error('Limite máximo de 30 itens diferentes por pedido.');

      const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const orderNumber = `#BB-${String(Date.now()).slice(-4)}`;
      const loyaltyPointsEarned = Math.min(500, Math.max(1, Math.floor(cartTotal / 2)));

      const cleanPhone = input.phone?.trim().slice(0, 30) ?? '';
      const cleanNote = input.note.trim();
      const combinedNote = cleanPhone
        ? cleanNote
          ? `Tel: ${cleanPhone} · ${cleanNote}`
          : `Tel: ${cleanPhone}`
        : cleanNote;

      const orderDoc: Order = {
        id: orderId,
        orderNumber,
        userId: user.uid,
        customerName: input.customerName.trim().slice(0, 100),
        ...(user.email ? { customerEmail: user.email.slice(0, 120) } : {}),
        mode: input.mode,
        ...(input.mode === 'entrega' ? { address: input.address.trim().slice(0, 240) } : {}),
        ...(combinedNote ? { note: combinedNote.slice(0, 300) } : {}),
        items: cartItems.map((ci) => ({
          productId: ci.product.id,
          name: ci.product.name,
          price: ci.product.price,
          quantity: ci.quantity,
        })),
        subtotal: cartSubtotal,
        deliveryFee,
        total: cartTotal,
        paymentMethod: input.paymentMethod,
        paymentStatus: input.paymentStatus ?? 'pending',
        paymentRef: input.paymentRef.slice(0, 120),
        status: 'received',
        reviewed: false,
        loyaltyPointsEarned,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const batch = writeBatch(db);
      batch.set(doc(db, 'orders', orderId), orderDoc);

      // Update product stocks & append inventory logs if seeded in Firestore
      if (productsLoadedFromDb) {
        for (const ci of cartItems) {
          const newStock = Math.max(0, ci.product.stock - ci.quantity);
          batch.update(doc(db, 'products', ci.product.id), {
            stock: newStock,
            updatedAt: serverTimestamp(),
          });
          const logId = `log_${Date.now()}_${ci.product.id}`;
          batch.set(doc(db, 'inventoryLogs', logId), {
            id: logId,
            productId: ci.product.id,
            productName: ci.product.name.slice(0, 120),
            delta: -ci.quantity,
            reason: 'order',
            actorUid: user.uid,
            createdAt: serverTimestamp(),
          });
        }
      }

      // Increment user loyalty points & orders count
      if (userProfile) {
        batch.update(doc(db, 'users', user.uid), {
          loyaltyPoints: userProfile.loyaltyPoints + loyaltyPointsEarned,
          ordersCount: userProfile.ordersCount + 1,
          updatedAt: serverTimestamp(),
        });
      }

      // Persist last used address and phone in private PII subcollection
      if ((input.mode === 'entrega' && input.address.trim()) || cleanPhone) {
        batch.set(
          doc(db, 'users', user.uid, 'private', 'info'),
          {
            email: (user.email || '').slice(0, 120),
            ...(input.mode === 'entrega' && input.address.trim()
              ? { defaultAddress: input.address.trim().slice(0, 240) }
              : {}),
            ...(cleanPhone ? { phone: cleanPhone } : {}),
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
      }

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `orders/${orderId}`);
      }

      clearCart();
      setIsCartOpen(false);
      setActiveView('orders');
      pushToast(
        `Pedido ${orderNumber} enviado`,
        `Acompanhe o preparo em tempo real. Você ganhou +${loyaltyPointsEarned} Pontos Brasa.`,
        'ok',
      );
      dispatchPushNotification(
        `Pedido ${orderNumber} recebido`,
        'Seu pedido já foi encaminhado para a chapa.',
        orderId,
      );

      return orderDoc;
    },
    [
      user,
      cartItems,
      cartTotal,
      cartSubtotal,
      deliveryFee,
      productsLoadedFromDb,
      userProfile,
      clearCart,
      pushToast,
    ],
  );

  // Submit post-sale verified review
  const submitReview = useCallback(
    async (orderId: string, rating: number, comment: string) => {
      if (!user) throw new Error('Autenticação necessária.');
      const reviewId = `rev_${orderId}`;
      const batch = writeBatch(db);
      batch.set(doc(db, 'reviews', reviewId), {
        id: reviewId,
        orderId,
        userId: user.uid,
        authorName: (user.displayName || 'Cliente').slice(0, 80),
        rating: Math.min(5, Math.max(1, Math.round(rating))),
        comment: comment.trim().slice(0, 500),
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'orders', orderId), {
        reviewed: true,
        updatedAt: serverTimestamp(),
      });
      try {
        await batch.commit();
        pushToast('Avaliação enviada', 'Obrigado pelo feedback! Sua opinião fortalece nossa cozinha.', 'ok');
      } catch (err) {
        pushToast('Erro ao avaliar', 'Não foi possível enviar sua avaliação. Tente novamente.', 'err');
        handleFirestoreError(err, OperationType.WRITE, `reviews/${reviewId}`);
      }
    },
    [user, pushToast],
  );

  const reorderOrder = useCallback(
    (order: Order) => {
      const nextCart: Record<string, number> = {};
      let addedCount = 0;
      let skippedCount = 0;

      for (const item of order.items) {
        const product = products.find((p) => p.id === item.productId);
        if (!product || product.off || product.stock <= 0) {
          skippedCount += 1;
          continue;
        }
        const qty = Math.min(item.quantity, product.stock);
        if (qty > 0) {
          nextCart[product.id] = qty;
          addedCount += 1;
        }
      }

      if (addedCount === 0) {
        pushToast('Itens indisponíveis', 'Os itens desse pedido estão sem estoque no momento.', 'warn');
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

  // Admin: update order status
  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status,
          updatedAt: serverTimestamp(),
        });
        pushToast('Status atualizado', `Pedido alterado para ${ORDER_STATUS_META[status].label}.`, 'ok');
      } catch (err) {
        pushToast('Erro ao atualizar pedido', 'Verifique sua conexão e tente novamente.', 'err');
        handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
      }
    },
    [pushToast],
  );

  // Admin: mark order payment status
  const updateOrderPaymentStatus = useCallback(
    async (orderId: string, paymentStatus: 'pending' | 'paid') => {
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          paymentStatus,
          updatedAt: serverTimestamp(),
        });
        pushToast(
          paymentStatus === 'paid' ? 'Pagamento confirmado' : 'Pagamento pendente',
          paymentStatus === 'paid' ? 'Marcado como pago.' : 'Marcado como a receber.',
          'ok',
        );
      } catch (err) {
        pushToast('Erro ao atualizar pagamento', 'Não foi possível alterar o status de pagamento.', 'err');
        handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
      }
    },
    [pushToast],
  );

  // Admin: save or create product
  const saveProduct = useCallback(
    async (product: Omit<Product, 'updatedAt'>, isNew: boolean) => {
      try {
        const cleanName = product.name.trim().slice(0, 120);
        if (cleanName.length < 2) {
          pushToast('Nome muito curto', 'O nome do item deve ter pelo menos 2 caracteres.', 'warn');
          return;
        }
        const cleanData: Record<string, unknown> = {
          id: product.id,
          cat: product.cat,
          name: cleanName,
          desc: product.desc.trim().slice(0, 500),
          price: Math.min(10000, Math.max(0, Number(product.price) || 0)),
          off: Boolean(product.off),
          stock: Math.min(100000, Math.max(0, Math.round(Number(product.stock) || 0))),
          minStock: Math.min(10000, Math.max(0, Math.round(Number(product.minStock) || 0))),
          unit: product.unit.trim().slice(0, 30) || 'un',
          updatedAt: serverTimestamp(),
        };
        if (product.emoji?.trim()) cleanData.emoji = product.emoji.trim().slice(0, 16);
        if (product.img?.trim()) cleanData.img = product.img.trim().slice(0, 500);
        if (product.tag?.trim()) cleanData.tag = product.tag.trim().slice(0, 40);

        await setDoc(doc(db, 'products', product.id), cleanData);
        pushToast(isNew ? 'Item adicionado' : 'Item atualizado', `${cleanName} salvo no cardápio.`, 'ok');
      } catch (err) {
        pushToast('Erro ao salvar item', 'Verifique os dados e tente novamente.', 'err');
        handleFirestoreError(err, OperationType.WRITE, `products/${product.id}`);
      }
    },
    [pushToast],
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      try {
        await deleteDoc(doc(db, 'products', productId));
        pushToast('Item removido', 'Produto excluído do cardápio.', 'neutral');
      } catch (err) {
        pushToast('Erro ao excluir item', 'Não foi possível remover o item.', 'err');
        handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
      }
    },
    [pushToast],
  );

  const adjustStock = useCallback(
    async (product: Product, delta: number, reason: 'restock' | 'adjustment') => {
      if (!user) return;
      const newStock = Math.min(100000, Math.max(0, product.stock + delta));
      const actualDelta = newStock - product.stock;
      if (actualDelta === 0) return;
      const logId = `log_${Date.now()}_${product.id}`;

      const batch = writeBatch(db);
      batch.update(doc(db, 'products', product.id), {
        stock: newStock,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'inventoryLogs', logId), {
        id: logId,
        productId: product.id,
        productName: product.name.slice(0, 120),
        delta: actualDelta,
        reason,
        actorUid: user.uid,
        createdAt: serverTimestamp(),
      });

      try {
        await batch.commit();
        pushToast('Estoque atualizado', `${product.name}: ${newStock} ${product.unit}`, 'ok');
      } catch (err) {
        pushToast('Erro no estoque', 'Não foi possível atualizar o estoque.', 'err');
        handleFirestoreError(err, OperationType.WRITE, `products/${product.id}`);
      }
    },
    [user, pushToast],
  );

  const updateStoreConfig = useCallback(
    async (cfg: Omit<StoreConfig, 'updatedAt'>) => {
      try {
        const trimmedTime = cfg.estimatedTime.trim().slice(0, 50);
        await setDoc(doc(db, 'storeConfig', 'main'), {
          isOpen: Boolean(cfg.isOpen),
          deliveryFee: Math.min(500, Math.max(0, Number(cfg.deliveryFee) || 0)),
          freeDeliveryThreshold: Math.min(5000, Math.max(0, Number(cfg.freeDeliveryThreshold) || 0)),
          estimatedTime: trimmedTime.length >= 2 ? trimmedTime : '35 a 50 min',
          updatedAt: serverTimestamp(),
        });
        pushToast('Configurações salvas', 'Parâmetros da loja atualizados em tempo real.', 'ok');
      } catch (err) {
        pushToast('Erro ao salvar configurações', 'Verifique os valores informados.', 'err');
        handleFirestoreError(err, OperationType.WRITE, 'storeConfig/main');
      }
    },
    [pushToast],
  );

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        activeView,
        setActiveView,
        user,
        authReady,
        userProfile,
        userPrivate,
        isAdmin,
        signIn,
        signOut,
        products,
        productsLoading,
        storeConfig,
        orders,
        reviews,
        inventoryLogs,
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
        adjustStock,
        updateStoreConfig,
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

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp deve ser usado dentro de AppProvider.');
  return ctx;
}
