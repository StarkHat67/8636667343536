import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Bell,
  BellOff,
  Check,
  CheckCircle2,
  Download,
  Package,
  Plus,
  Printer,
  Search,
  ShoppingBag,
  Star,
  Trash2,
  Utensils,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { CATEGORIES, STORE_INFO } from '../data/seedMenu';
import { CategoryId, Order, OrderStatus, Product } from '../types';
import {
  exportOrdersCSV,
  formatBRL,
  formatDateTime,
  formatPaymentMethod,
  ORDER_STATUS_META,
  toMillis,
} from '../utils/format';

type AdminTab = 'overview' | 'orders' | 'menu' | 'inventory';
type OrderFilter = 'active' | 'received' | 'preparing' | 'ready_delivering' | 'all';

function playKitchenChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [587.33, 880]; // D5 -> A5
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.3);
    });
  } catch {
    // Ignore autoplay restriction errors
  }
}

export const AdminDashboard: React.FC = () => {
  const {
    isAdmin,
    setActiveView,
    orders,
    products,
    reviews,
    inventoryLogs,
    storeConfig,
    updateOrderStatus,
    updateOrderPaymentStatus,
    saveProduct,
    deleteProduct,
    adjustStock,
    updateStoreConfig,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('active');
  const [orderSearch, setOrderSearch] = useState('');
  const [menuSearch, setMenuSearch] = useState('');
  const [inventorySearch, setInventorySearch] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [ticketOrder, setTicketOrder] = useState<Order | null>(null);
  const prevReceivedCountRef = useRef<number | null>(null);

  // Menu Editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formCat, setFormCat] = useState<CategoryId>('burgers');
  const [formPrice, setFormPrice] = useState('28');
  const [formDesc, setFormDesc] = useState('');
  const [formTag, setFormTag] = useState('');
  const [formEmoji, setFormEmoji] = useState('🍔');
  const [formImg, setFormImg] = useState('');
  const [formStock, setFormStock] = useState('20');
  const [formMinStock, setFormMinStock] = useState('5');
  const [formUnit, setFormUnit] = useState('un');
  const [formOff, setFormOff] = useState(false);

  // Store Config state
  const [cfgOpen, setCfgOpen] = useState(storeConfig.isOpen);
  const [cfgFee, setCfgFee] = useState(String(storeConfig.deliveryFee));
  const [cfgFree, setCfgFree] = useState(String(storeConfig.freeDeliveryThreshold));
  const [cfgTime, setCfgTime] = useState(storeConfig.estimatedTime);

  useEffect(() => {
    setCfgOpen(storeConfig.isOpen);
    setCfgFee(String(storeConfig.deliveryFee));
    setCfgFree(String(storeConfig.freeDeliveryThreshold));
    setCfgTime(storeConfig.estimatedTime);
  }, [storeConfig]);

  // Kitchen chime when a new 'received' order arrives
  useEffect(() => {
    if (!isAdmin) return;
    const receivedCount = orders.filter((o) => o.status === 'received').length;
    if (prevReceivedCountRef.current !== null && receivedCount > prevReceivedCountRef.current && soundEnabled) {
      playKitchenChime();
    }
    prevReceivedCountRef.current = receivedCount;
  }, [orders, isAdmin, soundEnabled]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && ticketOrder) setTicketOrder(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ticketOrder]);

  // Analytics & KPIs
  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'cancelled');
    const revenue = validOrders.reduce((s, o) => s + o.total, 0);
    const activeOrders = orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled');
    const avgTicket = validOrders.length ? revenue / validOrders.length : 0;
    const avgRating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 5.0;

    const cardTotal = validOrders
      .filter((o) => o.paymentMethod === 'card_delivery' || o.paymentMethod === 'credit_card')
      .reduce((s, o) => s + o.total, 0);
    const cashTotal = validOrders
      .filter((o) => o.paymentMethod === 'cash' || o.paymentMethod === 'pix')
      .reduce((s, o) => s + o.total, 0);

    const paidTotal = validOrders
      .filter((o) => o.paymentStatus === 'paid')
      .reduce((s, o) => s + o.total, 0);
    const pendingTotal = Math.max(0, revenue - paidTotal);

    const prodMap = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const o of validOrders) {
      for (const item of o.items) {
        const cur = prodMap.get(item.productId) || { name: item.name, qty: 0, revenue: 0 };
        cur.qty += item.quantity;
        cur.revenue += item.price * item.quantity;
        prodMap.set(item.productId, cur);
      }
    }
    const topProducts = Array.from(prodMap.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6);

    const hourBuckets = Array.from({ length: 8 }, (_, i) => ({
      label: `${17 + i}h`,
      hour: 17 + i,
      total: 0,
    }));
    for (const o of validOrders) {
      const ms = toMillis(o.createdAt);
      if (ms > 0) {
        const h = new Date(ms).getHours();
        const bucket = hourBuckets.find((b) => b.hour === h);
        if (bucket) bucket.total += o.total;
      }
    }
    const maxBucket = Math.max(100, ...hourBuckets.map((b) => b.total));

    return {
      revenue,
      totalCount: validOrders.length,
      activeCount: activeOrders.length,
      receivedCount: orders.filter((o) => o.status === 'received').length,
      preparingCount: orders.filter((o) => o.status === 'preparing').length,
      readyDeliveringCount: orders.filter((o) => o.status === 'ready' || o.status === 'delivering').length,
      avgTicket,
      avgRating,
      cardTotal,
      cashTotal,
      paidTotal,
      pendingTotal,
      topProducts,
      hourBuckets,
      maxBucket,
    };
  }, [orders, reviews]);

  const lowStockProducts = useMemo(() => products.filter((p) => p.stock <= p.minStock), [products]);

  const displayedOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      let statusOk = true;
      if (orderFilter === 'active') statusOk = o.status !== 'delivered' && o.status !== 'cancelled';
      else if (orderFilter === 'received') statusOk = o.status === 'received';
      else if (orderFilter === 'preparing') statusOk = o.status === 'preparing';
      else if (orderFilter === 'ready_delivering') statusOk = o.status === 'ready' || o.status === 'delivering';

      if (!statusOk) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        (o.address || '').toLowerCase().includes(q)
      );
    });
  }, [orders, orderFilter, orderSearch]);

  const filteredMenuProducts = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q),
    );
  }, [products, menuSearch]);

  const filteredInventoryProducts = useMemo(() => {
    const q = inventorySearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.name.toLowerCase().includes(q));
  }, [products, inventorySearch]);

  if (!isAdmin) {
    return null;
  }

  const startEditProduct = (p: Product) => {
    setEditingId(p.id);
    setFormName(p.name);
    setFormCat(p.cat);
    setFormPrice(String(p.price));
    setFormDesc(p.desc);
    setFormTag(p.tag || '');
    setFormEmoji(p.emoji || '🍔');
    setFormImg(p.img || '');
    setFormStock(String(p.stock));
    setFormMinStock(String(p.minStock));
    setFormUnit(p.unit);
    setFormOff(p.off);
  };

  const resetProductForm = () => {
    setEditingId(null);
    setFormName('');
    setFormCat('burgers');
    setFormPrice('28');
    setFormDesc('');
    setFormTag('');
    setFormEmoji('🍔');
    setFormImg('');
    setFormStock('20');
    setFormMinStock('5');
    setFormUnit('un');
    setFormOff(false);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const isNew = !editingId;
    const id = editingId || `prod_${Date.now()}`;
    try {
      await saveProduct(
        {
          id,
          cat: formCat,
          name: formName,
          desc: formDesc,
          price: Number(formPrice) || 0,
          emoji: formEmoji,
          img: formImg,
          tag: formTag,
          off: formOff,
          stock: Number(formStock) || 0,
          minStock: Number(formMinStock) || 0,
          unit: formUnit,
        },
        isNew,
      );
      resetProductForm();
    } catch {
      // Handled with toast inside AppContext
    }
  };

  const handleSaveStoreConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateStoreConfig({
        isOpen: cfgOpen,
        deliveryFee: Number(cfgFee) || 0,
        freeDeliveryThreshold: Number(cfgFree) || 0,
        estimatedTime: cfgTime,
      });
    } catch {
      // Handled with toast inside AppContext
    }
  };

  const safeRun = (fn: () => Promise<void>) => {
    void fn().catch(() => {
      // Handled with toast inside AppContext
    });
  };

  const getNextStatusAction = (order: { status: OrderStatus; mode: 'entrega' | 'retirada' }): { next: OrderStatus; label: string } | null => {
    if (order.status === 'received') return { next: 'preparing', label: 'Iniciar preparo' };
    if (order.status === 'preparing') {
      return order.mode === 'entrega'
        ? { next: 'delivering', label: 'Enviar p/ entrega' }
        : { next: 'ready', label: 'Marcar pronto' };
    }
    if (order.status === 'ready' || order.status === 'delivering') {
      return { next: 'delivered', label: 'Concluir entrega' };
    }
    return null;
  };

  return (
    <section className="max-w-[1160px] mx-auto px-5 py-8 space-y-7 min-h-[75vh]">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <div>
          <button
            type="button"
            onClick={() => setActiveView('store')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--mut)] hover:text-[var(--ink)] mb-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ver loja do cliente</span>
          </button>
          <h1 className="font-display text-3xl font-bold tracking-tight">Painel Administrativo</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-pressed={soundEnabled}
            className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 border border-[var(--line)] text-xs font-medium hover:border-[var(--acc)] rounded-[3px]"
          >
            {soundEnabled ? (
              <Bell className="w-3.5 h-3.5 text-[var(--acc)]" aria-hidden="true" />
            ) : (
              <BellOff className="w-3.5 h-3.5 text-[var(--mut)]" aria-hidden="true" />
            )}
            <span>{soundEnabled ? 'Alerta sonoro ativo' : 'Alerta silenciado'}</span>
          </button>
          <button
            type="button"
            onClick={() => exportOrdersCSV(orders)}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 border border-[var(--line)] text-xs font-semibold hover:border-[var(--acc)] rounded-[3px]"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exportar relatório CSV</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            ['overview', 'Visão Geral & Relatórios', BarChart3],
            ['orders', `Pedidos (${metrics.activeCount})`, ShoppingBag],
            ['menu', `Cardápio (${products.length})`, UtensilsCrossed],
            ['inventory', `Estoque${lowStockProducts.length ? ` · ${lowStockProducts.length} baixo` : ''}`, Package],
          ] as const
        ).map(([id, label, Icon]) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => setTab(id)}
              className={`min-h-[42px] px-4 py-2 border text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-[3px] ${
                active
                  ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]'
                  : 'border-[var(--line)] text-[var(--mut)] hover:text-[var(--ink)]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW & REPORTS */}
      {tab === 'overview' && (
        <div className="space-y-8">
          {/* 4-Column KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="border border-[var(--line)] bg-[var(--bg2)] p-5 rounded-[3px]">
              <p className="text-xs text-[var(--mut)]">Faturamento total</p>
              <p className="font-mono-num text-2xl font-bold tabular-nums mt-1 text-[var(--acc)]">
                {formatBRL(metrics.revenue)}
              </p>
              <p className="text-xs text-[var(--mut)] mt-1 tabular-nums">{metrics.totalCount} pedidos válidos</p>
            </div>
            <div className="border border-[var(--line)] bg-[var(--bg2)] p-5 rounded-[3px]">
              <p className="text-xs text-[var(--mut)]">Pedidos na fila</p>
              <p className="font-mono-num text-2xl font-bold tabular-nums mt-1">{metrics.activeCount}</p>
              <p className="text-xs text-[var(--mut)] mt-1">Em preparo ou rota</p>
            </div>
            <div className="border border-[var(--line)] bg-[var(--bg2)] p-5 rounded-[3px]">
              <p className="text-xs text-[var(--mut)]">Ticket médio</p>
              <p className="font-mono-num text-2xl font-bold tabular-nums mt-1">{formatBRL(metrics.avgTicket)}</p>
              <p className="text-xs text-[var(--mut)] mt-1">Por pedido válido</p>
            </div>
            <div className="border border-[var(--line)] bg-[var(--bg2)] p-5 rounded-[3px]">
              <p className="text-xs text-[var(--mut)]">Avaliação média</p>
              <p className="font-mono-num text-2xl font-bold tabular-nums mt-1">{metrics.avgRating.toFixed(1)} / 5.0</p>
              <p className="text-xs text-[var(--mut)] mt-1 tabular-nums">{reviews.length} avaliações</p>
            </div>
          </div>

          {/* Low Stock Warning */}
          {lowStockProducts.length > 0 && (
            <div className="border border-[var(--warn)]/40 bg-[var(--bg2)] p-4 flex flex-wrap items-center justify-between gap-3 rounded-[3px]">
              <div className="flex items-center gap-2.5 text-sm">
                <AlertTriangle className="w-4 h-4 text-[var(--warn)] shrink-0" aria-hidden="true" />
                <span>
                  <strong className="text-[var(--ink)]">{lowStockProducts.length} itens</strong> atingiram o estoque mínimo:{' '}
                  <span className="text-[var(--mut)]">{lowStockProducts.map((p) => p.name).join(', ')}</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setTab('inventory')}
                className="text-xs font-semibold text-[var(--acc)] underline"
              >
                Gerenciar estoque
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Revenue by Hour Bar Chart */}
            <div className="border border-[var(--line)] bg-[var(--bg2)] p-5 space-y-4 rounded-[3px]">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold">Vendas por horário</h2>
                <span className="text-xs text-[var(--mut)]">Tempo real</span>
              </div>
              <div className="grid grid-cols-8 gap-2 items-end h-40 pt-4">
                {metrics.hourBuckets.map((b) => {
                  const pct = Math.max(4, Math.round((b.total / metrics.maxBucket) * 100));
                  return (
                    <div key={b.label} className="flex flex-col items-center justify-end h-full gap-1.5">
                      <span className="text-[10px] font-mono-num text-[var(--mut)] tabular-nums">
                        {b.total > 0 ? Math.round(b.total) : ''}
                      </span>
                      <div
                        className="w-full bg-[var(--acc)]/85 transition-all"
                        style={{ height: `${pct}%` }}
                        title={`${b.label}: ${formatBRL(b.total)}`}
                      />
                      <span className="text-[11px] font-mono-num text-[var(--mut)]">{b.label}</span>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-[var(--line)] flex flex-wrap justify-between gap-2 text-xs text-[var(--mut)]">
                <span>
                  Cartão: <strong className="font-mono-num text-[var(--ink)]">{formatBRL(metrics.cardTotal)}</strong>
                </span>
                <span>
                  Dinheiro / Outros: <strong className="font-mono-num text-[var(--ink)]">{formatBRL(metrics.cashTotal)}</strong>
                </span>
                <span>
                  Recebido: <strong className="font-mono-num text-[var(--ok)]">{formatBRL(metrics.paidTotal)}</strong>
                </span>
              </div>
            </div>

            {/* Top Selling Products Table */}
            <div className="border border-[var(--line)] bg-[var(--bg2)] p-5 space-y-4 rounded-[3px]">
              <h2 className="font-display text-xl font-bold">Itens mais vendidos</h2>
              {metrics.topProducts.length === 0 ? (
                <p className="text-sm text-[var(--mut)] py-6">
                  As vendas contabilizadas aparecerão aqui assim que os pedidos forem realizados.
                </p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--line)] text-xs text-[var(--mut)] text-left">
                      <th className="py-2 font-medium">Produto</th>
                      <th className="py-2 font-medium text-right">Qtd</th>
                      <th className="py-2 font-medium text-right">Receita</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)]">
                    {metrics.topProducts.map((tp) => (
                      <tr key={tp.name}>
                        <td className="py-2.5 font-medium">{tp.name}</td>
                        <td className="py-2.5 text-right font-mono-num tabular-nums">{tp.qty}</td>
                        <td className="py-2.5 text-right font-mono-num tabular-nums text-[var(--acc)]">
                          {formatBRL(tp.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Recent Customer Reviews */}
          <div className="border border-[var(--line)] bg-[var(--bg2)] p-5 space-y-4 rounded-[3px]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold">Avaliações recentes dos clientes</h2>
              <span className="text-xs font-mono-num text-[var(--mut)] tabular-nums">
                {reviews.length} registradas
              </span>
            </div>
            {reviews.length === 0 ? (
              <p className="text-sm text-[var(--mut)]">Nenhuma avaliação recebida ainda.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {reviews.slice(0, 6).map((rev) => (
                  <div key={rev.id} className="border-t border-[var(--line)] pt-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold truncate">{rev.authorName}</span>
                      <span className="inline-flex items-center gap-0.5 text-xs font-mono-num text-[var(--acc)]">
                        <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        {rev.rating}.0
                      </span>
                    </div>
                    {rev.comment && <p className="text-xs text-[var(--mut)] leading-relaxed">{rev.comment}</p>}
                    <p className="text-[11px] font-mono-num text-[var(--mut)]">{formatDateTime(rev.createdAt)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LIVE ORDERS QUEUE */}
      {tab === 'orders' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['active', `Em andamento (${metrics.activeCount})`],
                  ['received', `Novos (${metrics.receivedCount})`],
                  ['preparing', `Na brasa (${metrics.preparingCount})`],
                  ['ready_delivering', `Pronto / Rota (${metrics.readyDeliveringCount})`],
                  ['all', `Todos (${orders.length})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setOrderFilter(key)}
                  className={`min-h-[38px] px-3.5 py-1.5 border text-xs font-semibold rounded-[3px] ${
                    orderFilter === key
                      ? 'border-[var(--acc)] text-[var(--acc)] bg-[var(--bg2)]'
                      : 'border-[var(--line)] text-[var(--mut)] hover:text-[var(--ink)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[var(--mut)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Buscar pedido ou cliente..."
                className="w-full min-h-[38px] pl-9 pr-3 bg-[var(--bg2)] border border-[var(--line)] text-xs rounded-[3px]"
              />
            </div>
          </div>

          {displayedOrders.length === 0 ? (
            <div className="border border-[var(--line)] bg-[var(--bg2)] p-8 text-center text-sm text-[var(--mut)] rounded-[3px]">
              Nenhum pedido encontrado nesta fila.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {displayedOrders.map((order) => {
                const action = getNextStatusAction(order);
                const meta = ORDER_STATUS_META[order.status];
                return (
                  <article key={order.id} className="border border-[var(--line)] bg-[var(--bg2)] p-5 space-y-3 rounded-[3px]">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num text-base font-bold">{order.orderNumber}</span>
                          <span className="text-xs text-[var(--mut)]">· {formatDateTime(order.createdAt)}</span>
                        </div>
                        <p className="text-sm font-semibold mt-0.5">{order.customerName}</p>
                        <p className="text-xs text-[var(--mut)]">
                          {order.mode === 'entrega' ? `Entrega: ${order.address}` : 'Retirada no balcão'}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-semibold text-[var(--acc)]">{meta.label}</span>
                        <p className="font-mono-num text-base font-bold tabular-nums">{formatBRL(order.total)}</p>
                      </div>
                    </div>

                    <div className="border-t border-b border-[var(--line)] py-2.5 space-y-1 text-sm">
                      {order.items.map((it, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>
                            <strong className="font-mono-num">{it.quantity}x</strong> {it.name}
                          </span>
                          <span className="font-mono-num text-[var(--mut)] tabular-nums">
                            {formatBRL(it.price * it.quantity)}
                          </span>
                        </div>
                      ))}
                      {order.note && <p className="text-xs text-[var(--warn)] pt-1">Obs: {order.note}</p>}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <span className="block text-xs font-mono-num text-[var(--mut)]">
                          {formatPaymentMethod(order.paymentMethod)} · {order.paymentRef}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            safeRun(() =>
                              updateOrderPaymentStatus(order.id, order.paymentStatus === 'paid' ? 'pending' : 'paid'),
                            )
                          }
                          className={`inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-2 ${
                            order.paymentStatus === 'paid' ? 'text-[var(--ok)]' : 'text-[var(--warn)]'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{order.paymentStatus === 'paid' ? 'Pago (clique p/ estornar)' : 'Marcar como pago'}</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setTicketOrder(order)}
                          aria-label={`Abrir comanda ${order.orderNumber}`}
                          className="min-h-[38px] px-3 py-1.5 border border-[var(--line)] text-xs text-[var(--ink)] hover:border-[var(--acc)] inline-flex items-center gap-1.5 rounded-[3px]"
                        >
                          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Comanda</span>
                        </button>
                        {order.status !== 'delivered' && order.status !== 'cancelled' && (
                          <button
                            type="button"
                            onClick={() => safeRun(() => updateOrderStatus(order.id, 'cancelled'))}
                            className="min-h-[38px] px-3 py-1.5 border border-[var(--line)] text-xs text-[var(--err)] hover:border-[var(--err)] rounded-[3px]"
                          >
                            Cancelar
                          </button>
                        )}
                        {action && (
                          <button
                            type="button"
                            onClick={() => safeRun(() => updateOrderStatus(order.id, action.next))}
                            className="min-h-[38px] px-4 py-1.5 bg-[var(--acc)] text-[var(--accink)] text-xs font-semibold inline-flex items-center gap-1.5 rounded-[3px]"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{action.label}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MENU MANAGEMENT */}
      {tab === 'menu' && (
        <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-8 items-start">
          {/* Product Form */}
          <form onSubmit={handleSaveProduct} className="border border-[var(--line)] bg-[var(--bg2)] p-5 space-y-3 rounded-[3px]">
            <h2 className="font-display text-xl font-bold">
              {editingId ? 'Editar item do cardápio' : 'Novo item no cardápio'}
            </h2>

            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="Nome do produto"
              className="w-full min-h-[40px] px-3 bg-[var(--bg)] border border-[var(--line)] text-sm rounded-[3px]"
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                value={formCat}
                onChange={(e) => setFormCat(e.target.value as CategoryId)}
                className="w-full min-h-[40px] px-2.5 bg-[var(--bg)] border border-[var(--line)] text-sm rounded-[3px]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.5"
                min="0"
                max="10000"
                required
                value={formPrice}
                onChange={(e) => setFormPrice(e.target.value)}
                placeholder="Preço (R$)"
                className="w-full min-h-[40px] px-3 bg-[var(--bg)] border border-[var(--line)] text-sm font-mono-num rounded-[3px]"
              />
            </div>

            <textarea
              rows={2}
              required
              maxLength={500}
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="Descrição dos ingredientes"
              className="w-full px-3 py-2 bg-[var(--bg)] border border-[var(--line)] text-sm rounded-[3px]"
            />

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                maxLength={40}
                value={formTag}
                onChange={(e) => setFormTag(e.target.value)}
                placeholder="Destaque (ex: Mais pedido)"
                className="w-full min-h-[40px] px-3 bg-[var(--bg)] border border-[var(--line)] text-sm rounded-[3px]"
              />
              <input
                type="text"
                maxLength={16}
                value={formEmoji}
                onChange={(e) => setFormEmoji(e.target.value)}
                placeholder="Ícone texto (opcional)"
                className="w-full min-h-[40px] px-3 bg-[var(--bg)] border border-[var(--line)] text-sm rounded-[3px]"
              />
            </div>

            <input
              type="text"
              maxLength={500}
              value={formImg}
              onChange={(e) => setFormImg(e.target.value)}
              placeholder="Caminho da imagem (opcional)"
              className="w-full min-h-[40px] px-3 bg-[var(--bg)] border border-[var(--line)] text-sm rounded-[3px]"
            />

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] text-[var(--mut)] mb-1">Estoque</label>
                <input
                  type="number"
                  min="0"
                  max="100000"
                  value={formStock}
                  onChange={(e) => setFormStock(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 bg-[var(--bg)] border border-[var(--line)] text-sm font-mono-num rounded-[3px]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--mut)] mb-1">Mínimo</label>
                <input
                  type="number"
                  min="0"
                  max="10000"
                  value={formMinStock}
                  onChange={(e) => setFormMinStock(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 bg-[var(--bg)] border border-[var(--line)] text-sm font-mono-num rounded-[3px]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--mut)] mb-1">Unidade</label>
                <input
                  type="text"
                  maxLength={30}
                  value={formUnit}
                  onChange={(e) => setFormUnit(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 bg-[var(--bg)] border border-[var(--line)] text-sm rounded-[3px]"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={formOff}
                onChange={(e) => setFormOff(e.target.checked)}
                className="w-4 h-4 accent-[var(--acc)]"
              />
              <span>Marcar como indisponível no cardápio</span>
            </label>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 min-h-[42px] bg-[var(--acc)] text-[var(--accink)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 rounded-[3px]"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{editingId ? 'Salvar alterações' : 'Adicionar item'}</span>
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetProductForm}
                  className="min-h-[42px] px-4 border border-[var(--line)] text-xs font-semibold rounded-[3px]"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          {/* Product List */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--mut)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="search"
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Filtrar itens do cardápio..."
                className="w-full min-h-[40px] pl-9 pr-3 bg-[var(--bg2)] border border-[var(--line)] text-sm rounded-[3px]"
              />
            </div>

            <div className="border border-[var(--line)] bg-[var(--bg2)] divide-y divide-[var(--line)] rounded-[3px]">
              {filteredMenuProducts.map((p) => (
                <div key={p.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-11 h-11 bg-[var(--bg)] border border-[var(--line)] rounded-[3px] overflow-hidden flex items-center justify-center shrink-0">
                      {p.img ? (
                        <img src={p.img} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      ) : (
                        <Utensils className="w-4 h-4 text-[var(--acc)]" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <strong className="text-sm truncate">{p.name}</strong>
                        {p.off && <span className="text-xs text-[var(--err)]">· Pausado</span>}
                      </div>
                      <p className="text-xs text-[var(--mut)] mt-0.5 truncate">{p.desc}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-mono-num text-sm font-bold text-[var(--acc)] tabular-nums">
                      {formatBRL(p.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        safeRun(() =>
                          saveProduct(
                            {
                              id: p.id,
                              cat: p.cat,
                              name: p.name,
                              desc: p.desc,
                              price: p.price,
                              emoji: p.emoji,
                              img: p.img,
                              tag: p.tag,
                              off: !p.off,
                              stock: p.stock,
                              minStock: p.minStock,
                              unit: p.unit,
                            },
                            false,
                          ),
                        )
                      }
                      className="min-h-[36px] px-3 border border-[var(--line)] text-xs font-medium rounded-[3px] hover:border-[var(--ink)]"
                    >
                      {p.off ? 'Ativar' : 'Pausar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditProduct(p)}
                      className="min-h-[36px] px-3 border border-[var(--line)] text-xs font-medium rounded-[3px] hover:border-[var(--acc)]"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => safeRun(() => deleteProduct(p.id))}
                      aria-label={`Excluir ${p.name}`}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center border border-[var(--line)] text-[var(--err)] rounded-[3px] hover:border-[var(--err)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: INVENTORY & STORE CONFIG */}
      {tab === 'inventory' && (
        <div className="space-y-8">
          <div className="space-y-3">
            <div className="relative max-w-sm">
              <Search className="w-4 h-4 text-[var(--mut)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="search"
                value={inventorySearch}
                onChange={(e) => setInventorySearch(e.target.value)}
                placeholder="Buscar item no estoque..."
                className="w-full min-h-[40px] pl-9 pr-3 bg-[var(--bg2)] border border-[var(--line)] text-sm rounded-[3px]"
              />
            </div>

            <div className="border border-[var(--line)] bg-[var(--bg2)] overflow-x-auto rounded-[3px]">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] text-xs text-[var(--mut)] text-left">
                    <th className="py-3 px-4 font-medium">Item</th>
                    <th className="py-3 px-4 font-medium text-right">Atual</th>
                    <th className="py-3 px-4 font-medium text-right">Mínimo</th>
                    <th className="py-3 px-4 font-medium">Situação</th>
                    <th className="py-3 px-4 font-medium text-right">Reposição rápida</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {filteredInventoryProducts.map((p) => {
                    const isLow = p.stock <= p.minStock;
                    return (
                      <tr key={p.id}>
                        <td className="py-3 px-4 font-medium">{p.name}</td>
                        <td className="py-3 px-4 text-right font-mono-num tabular-nums">
                          {p.stock} {p.unit}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-[var(--mut)] tabular-nums">
                          {p.minStock} {p.unit}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`text-xs font-semibold ${isLow ? 'text-[var(--warn)]' : 'text-[var(--ok)]'}`}>
                            {p.stock === 0 ? 'Esgotado' : isLow ? 'Estoque baixo' : 'Normal'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => safeRun(() => adjustStock(p, -1, 'adjustment'))}
                              className="min-h-[34px] px-2.5 border border-[var(--line)] text-xs font-mono-num rounded-[3px]"
                            >
                              -1
                            </button>
                            <button
                              type="button"
                              onClick={() => safeRun(() => adjustStock(p, 10, 'restock'))}
                              className="min-h-[34px] px-2.5 border border-[var(--acc)] text-[var(--acc)] text-xs font-mono-num font-semibold rounded-[3px]"
                            >
                              +10
                            </button>
                            <button
                              type="button"
                              onClick={() => safeRun(() => adjustStock(p, 25, 'restock'))}
                              className="min-h-[34px] px-2.5 bg-[var(--acc)] text-[var(--accink)] text-xs font-mono-num font-semibold rounded-[3px]"
                            >
                              +25
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Store Settings */}
            <form onSubmit={handleSaveStoreConfig} className="border border-[var(--line)] bg-[var(--bg2)] p-5 space-y-3 rounded-[3px]">
              <h2 className="font-display text-xl font-bold">Parâmetros da Loja</h2>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfgOpen}
                  onChange={(e) => setCfgOpen(e.target.checked)}
                  className="w-4 h-4 accent-[var(--acc)]"
                />
                <span>Loja aberta para pedidos online</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--mut)] mb-1">Taxa de entrega (R$)</label>
                  <input
                    type="number"
                    min="0"
                    max="500"
                    step="0.5"
                    value={cfgFee}
                    onChange={(e) => setCfgFee(e.target.value)}
                    className="w-full min-h-[40px] px-3 bg-[var(--bg)] border border-[var(--line)] text-sm font-mono-num rounded-[3px]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--mut)] mb-1">Frete grátis acima de (R$)</label>
                  <input
                    type="number"
                    min="0"
                    max="5000"
                    step="1"
                    value={cfgFree}
                    onChange={(e) => setCfgFree(e.target.value)}
                    className="w-full min-h-[40px] px-3 bg-[var(--bg)] border border-[var(--line)] text-sm font-mono-num rounded-[3px]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-[var(--mut)] mb-1">Tempo estimado</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={50}
                  value={cfgTime}
                  onChange={(e) => setCfgTime(e.target.value)}
                  className="w-full min-h-[40px] px-3 bg-[var(--bg)] border border-[var(--line)] text-sm rounded-[3px]"
                />
              </div>
              <button
                type="submit"
                className="min-h-[42px] px-5 bg-[var(--acc)] text-[var(--accink)] text-xs font-semibold rounded-[3px]"
              >
                Salvar configurações
              </button>
            </form>

            {/* Inventory Logs */}
            <div className="border border-[var(--line)] bg-[var(--bg2)] p-5 space-y-3 rounded-[3px]">
              <h2 className="font-display text-xl font-bold">Histórico de movimentações</h2>
              {inventoryLogs.length === 0 ? (
                <p className="text-sm text-[var(--mut)]">Nenhuma movimentação registrada ainda.</p>
              ) : (
                <div className="divide-y divide-[var(--line)] max-h-64 overflow-y-auto text-xs">
                  {inventoryLogs.slice(0, 15).map((log) => (
                    <div key={log.id} className="py-2 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-[var(--ink)]">{log.productName}</span>
                        <span className="text-[var(--mut)] ml-2">
                          {log.reason === 'order' ? 'Venda' : log.reason === 'restock' ? 'Reposição' : 'Ajuste'}
                        </span>
                      </div>
                      <div className="text-right font-mono-num tabular-nums">
                        <span className={log.delta > 0 ? 'text-[var(--ok)]' : 'text-[var(--mut)]'}>
                          {log.delta > 0 ? `+${log.delta}` : log.delta}
                        </span>
                        <span className="text-[var(--mut)] ml-2">{formatDateTime(log.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Printable Kitchen Ticket Modal */}
      {ticketOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/70" onClick={() => setTicketOrder(null)} aria-hidden="true" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Comanda ${ticketOrder.orderNumber}`}
            className="relative z-10 w-full max-w-[360px] bg-[var(--bg)] border border-[var(--line)] rounded-[4px] p-5 space-y-4 animate-fade-slide"
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
                Comanda da cozinha
              </span>
              <button
                type="button"
                onClick={() => setTicketOrder(null)}
                aria-label="Fechar comanda"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[var(--mut)] hover:text-[var(--ink)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div id="kitchen-ticket-print" className="font-mono-num text-xs space-y-2.5 text-[var(--ink)]">
              <div className="text-center border-b border-dashed border-[var(--line)] pb-2">
                <p className="text-sm font-bold">{STORE_INFO.name.toUpperCase()}</p>
                <p className="text-base font-bold mt-0.5">{ticketOrder.orderNumber}</p>
                <p className="text-[11px] text-[var(--mut)]">{formatDateTime(ticketOrder.createdAt)}</p>
              </div>

              <div className="space-y-0.5">
                <p>
                  <strong>Cliente:</strong> {ticketOrder.customerName}
                </p>
                <p>
                  <strong>Tipo:</strong> {ticketOrder.mode === 'entrega' ? 'ENTREGA' : 'RETIRADA'}
                </p>
                {ticketOrder.address && (
                  <p>
                    <strong>End:</strong> {ticketOrder.address}
                  </p>
                )}
                <p>
                  <strong>Pgto:</strong> {formatPaymentMethod(ticketOrder.paymentMethod)} ({ticketOrder.paymentRef})
                </p>
              </div>

              <div className="border-t border-b border-dashed border-[var(--line)] py-2 space-y-1">
                {ticketOrder.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between gap-2">
                    <span>
                      {it.quantity}x {it.name}
                    </span>
                    <span>{formatBRL(it.price * it.quantity)}</span>
                  </div>
                ))}
              </div>

              {ticketOrder.note && (
                <div className="border border-dashed border-[var(--line)] p-2">
                  <strong>OBS:</strong> {ticketOrder.note}
                </div>
              )}

              <div className="flex justify-between text-sm font-bold pt-1">
                <span>TOTAL</span>
                <span>{formatBRL(ticketOrder.total)}</span>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 min-h-[42px] bg-[var(--acc)] text-[var(--accink)] text-xs font-semibold inline-flex items-center justify-center gap-2 rounded-[3px]"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>Imprimir comanda</span>
              </button>
              <button
                type="button"
                onClick={() => setTicketOrder(null)}
                className="min-h-[42px] px-4 border border-[var(--line)] text-xs font-medium rounded-[3px]"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
