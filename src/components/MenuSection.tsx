import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Cookie,
  CupSoda,
  Flame,
  LayoutGrid,
  Minus,
  Package,
  Plus,
  Rows3,
  Search,
  Utensils,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CATEGORIES, STORE_INFO } from '../config/restaurant';
import { useApp } from '../contexts/AppContext';
import { CategoryId, Product } from '../types';
import { formatBRL } from '../utils/format';

const CategoryIcon: React.FC<{ cat: CategoryId; className?: string }> = ({ cat, className = 'w-6 h-6' }) => {
  switch (cat) {
    case 'burgers':
      return <Flame className={className} aria-hidden="true" />;
    case 'bebidas':
      return <CupSoda className={className} aria-hidden="true" />;
    case 'combos':
      return <Package className={className} aria-hidden="true" />;
    case 'doces':
      return <Cookie className={className} aria-hidden="true" />;
    default:
      return <Utensils className={className} aria-hidden="true" />;
  }
};

const ProductThumbnail: React.FC<{ product: Product; size?: 'sm' | 'lg' }> = ({ product, size = 'sm' }) => {
  const [imgErr, setImgErr] = useState(false);

  if (product.img && !imgErr) {
    return (
      <img
        src={product.img}
        alt={product.name}
        loading={size === 'sm' ? 'lazy' : 'eager'}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setImgErr(true)}
        className={`w-full h-full object-cover ${
          size === 'sm' ? 'group-hover:scale-[1.08] transition-transform duration-500 ease-out' : ''
        }`}
      />
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-[#171311] to-[#0A0908] flex flex-col items-center justify-center gap-1.5 text-[#9F968C]">
      <CategoryIcon cat={product.cat} className={size === 'lg' ? 'w-11 h-11 text-[var(--acc)]/85' : 'w-8 h-8 text-[var(--acc)]/85'} />
      <span className="text-[11px] font-mono-num uppercase tracking-[0.14em] text-[#9F968C]">
        {CATEGORIES.find((c) => c.id === product.cat)?.label || STORE_INFO.name}
      </span>
    </div>
  );
};

const MenuItemCard: React.FC<{
  index: number;
  product: Product;
  inCartQty: number;
  isRail?: boolean;
  onAdd: (p: Product) => void;
  onUpdateQty: (id: string, delta: number) => void;
  onInspect: (p: Product) => void;
}> = ({ index, product, inCartQty, isRail = false, onAdd, onUpdateQty, onInspect }) => {
  const unavailable = product.off;
  const idxLabel = String(index + 1).padStart(2, '0');

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.36, delay: Math.min((index % 4) * 0.06, 0.24), ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -6 }}
      className={`group relative rounded-2xl border border-[var(--line)] bg-[var(--bg2)] overflow-hidden flex flex-col hover:border-[var(--acc)]/70 hover:shadow-[0_18px_36px_-18px_rgba(255,106,0,0.4)] transition-[border-color,box-shadow] duration-300 ${
        isRail ? 'snap-start shrink-0 w-[82vw] sm:w-[310px] lg:w-[332px]' : ''
      }`}
    >
      {/* Top animated ember underline on hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[var(--acc)] to-transparent scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-center"
      />

      <div className="px-4 pt-3.5 pb-2 flex items-center justify-between gap-2 text-[11px] font-mono-num uppercase tracking-[0.12em] text-[var(--mut)]">
        <span className="group-hover:text-[var(--acc)] transition-colors">{idxLabel}</span>
        {unavailable ? (
          <span className="text-[var(--err)]">Indisponível</span>
        ) : product.tag ? (
          <span className="text-[var(--acc)]">{product.tag}</span>
        ) : (
          <span>{CATEGORIES.find((c) => c.id === product.cat)?.label}</span>
        )}
      </div>

      <button
        type="button"
        onClick={() => onInspect(product)}
        aria-label={`Ver detalhes de ${product.name}`}
        className="relative mx-3 rounded-xl aspect-[4/3] bg-[#0B0A09] border border-[var(--line)] overflow-hidden block text-left"
      >
        <ProductThumbnail product={product} />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0908]/45 via-transparent to-transparent opacity-80 group-hover:opacity-40 transition-opacity"
        />
      </button>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <button
              type="button"
              onClick={() => onInspect(product)}
              className="text-left font-display text-2xl font-bold tracking-tight text-[var(--ink)] leading-tight hover:text-[var(--acc)] transition-colors"
            >
              {product.name}
            </button>
            <span className="font-mono-num text-base font-bold text-[var(--acc)] tabular-nums shrink-0">
              {formatBRL(product.price)}
            </span>
          </div>
          <p className="mt-1.5 text-sm text-[var(--mut)] leading-relaxed line-clamp-2">{product.desc}</p>
        </div>

        {inCartQty > 0 && !unavailable ? (
          <div className="w-full min-h-[42px] inline-flex items-center justify-between border border-[var(--acc)] rounded-full overflow-hidden bg-[var(--bg)]">
            <button
              type="button"
              onClick={() => onUpdateQty(product.id, -1)}
              aria-label={`Remover uma unidade de ${product.name}`}
              className="w-12 h-[42px] flex items-center justify-center text-[var(--acc)] hover:bg-[var(--bg2)] active:scale-90 transition-all"
            >
              <Minus className="w-4 h-4" aria-hidden="true" />
            </button>
            <motion.span
              key={inCartQty}
              initial={{ scale: 0.75, opacity: 0.4 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 460, damping: 24 }}
              className="text-xs font-mono-num font-bold text-[var(--ink)] tabular-nums"
            >
              {inCartQty} no pedido
            </motion.span>
            <button
              type="button"
              onClick={() => onUpdateQty(product.id, 1)}
              aria-label={`Adicionar mais uma unidade de ${product.name}`}
              className="w-12 h-[42px] flex items-center justify-center bg-[var(--acc)] text-[var(--accink)] hover:brightness-110 active:scale-90 transition-all"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={unavailable}
            onClick={() => onAdd(product)}
            className="w-full min-h-[42px] px-4 py-2 bg-[var(--acc)] text-[var(--accink)] text-xs font-bold rounded-full inline-flex items-center justify-center gap-1.5 hover:brightness-110 active:scale-[0.97] disabled:bg-transparent disabled:border disabled:border-[var(--line)] disabled:text-[var(--mut)] disabled:cursor-not-allowed transition-all whitespace-nowrap"
          >
            <span>{unavailable ? 'Indisponível' : 'Adicionar ao pedido'}</span>
            {!unavailable && (
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
            )}
          </button>
        )}
      </div>
    </motion.article>
  );
};

export const MenuSection: React.FC = () => {
  const { products, addToCart, updateCartQty, cart } = useApp();
  const [selectedCat, setSelectedCat] = useState<'all' | CategoryId>('all');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'rail' | 'grid'>('rail');
  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);
  const [modalQty, setModalQty] = useState(1);
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && inspectedProduct) setInspectedProduct(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inspectedProduct]);

  useEffect(() => {
    if (railRef.current) {
      railRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  }, [selectedCat, search]);

  const availableCategories = useMemo(() => {
    return [
      { id: 'all' as const, label: 'Todos' },
      ...CATEGORIES.filter((c) => products.some((p) => p.cat === c.id)),
    ];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const catMatch = selectedCat === 'all' || p.cat === selectedCat;
      const textMatch = !q || p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [products, selectedCat, search]);

  const scrollRail = (direction: -1 | 1) => {
    const el = railRef.current;
    if (!el) return;
    const step = Math.min(el.clientWidth * 0.85, 680);
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  const openInspect = (product: Product) => {
    setInspectedProduct(product);
    setModalQty(1);
  };

  const handleModalAdd = () => {
    if (!inspectedProduct || inspectedProduct.off) return;
    const remaining = Math.max(0, 50 - (cart[inspectedProduct.id] || 0));
    const count = Math.min(modalQty, remaining);
    for (let i = 0; i < count; i++) {
      addToCart(inspectedProduct);
    }
    setInspectedProduct(null);
  };

  return (
    <section id="cardapio" className="py-12 border-t border-[var(--line)]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-7"
        >
          <div className="space-y-1.5">
            <p className="text-xs font-mono-num uppercase tracking-[0.16em] text-[var(--mut)]">
              O Cardápio · Seleção da Casa
            </p>
            <h2
              className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight leading-[0.96]"
              style={{ textWrap: 'balance' }}
            >
              Na brasa. <span className="text-[var(--acc)]">Feito para escorrer.</span>
            </h2>
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search
                className="w-4 h-4 text-[var(--mut)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar no cardápio..."
                aria-label="Buscar no cardápio"
                className="w-full min-h-[42px] pl-10 pr-3.5 py-2 bg-[var(--bg2)] border border-[var(--line)] rounded-full text-sm text-[var(--ink)] placeholder:text-[var(--mut)] focus:outline-none focus:border-[var(--acc)] transition-colors"
              />
            </div>

            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'rail' ? 'grid' : 'rail'))}
              aria-label={viewMode === 'rail' ? 'Mostrar em grade completa' : 'Mostrar em carrossel'}
              title={viewMode === 'rail' ? 'Ver em grade' : 'Ver em carrossel'}
              className="min-h-[42px] px-3.5 bg-[var(--bg2)] border border-[var(--line)] rounded-full text-xs font-semibold text-[var(--ink)] hover:border-[var(--acc)] transition-colors inline-flex items-center gap-1.5 shrink-0"
            >
              {viewMode === 'rail' ? (
                <>
                  <LayoutGrid className="w-3.5 h-3.5 text-[var(--acc)]" aria-hidden="true" />
                  <span className="hidden sm:inline">Grade</span>
                </>
              ) : (
                <>
                  <Rows3 className="w-3.5 h-3.5 text-[var(--acc)]" aria-hidden="true" />
                  <span className="hidden sm:inline">Carrossel</span>
                </>
              )}
            </button>
          </div>
        </motion.div>

        <div className="flex items-center justify-between gap-4 mb-7">
          <div
            className="flex gap-2 overflow-x-auto no-scrollbar pb-1"
            role="group"
            aria-label="Categorias do cardápio"
          >
            {availableCategories.map((cat) => {
              const active = selectedCat === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCat(cat.id)}
                  className={`relative min-h-[40px] px-4 py-1.5 border text-xs sm:text-sm whitespace-nowrap shrink-0 transition-colors rounded-full ${
                    active
                      ? 'border-[var(--acc)] text-[var(--accink)] font-bold'
                      : 'border-[var(--line)] bg-[var(--bg2)] text-[var(--mut)] hover:text-[var(--ink)] hover:border-[var(--ink)]/40'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="menuCatHighlight"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 bg-[var(--acc)] rounded-full -z-0"
                    />
                  )}
                  <span className="relative z-10">{cat.label}</span>
                </button>
              );
            })}
          </div>

          {viewMode === 'rail' && filteredProducts.length > 1 && (
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => scrollRail(-1)}
                aria-label="Rolar cardápio para esquerda"
                className="w-10 h-10 rounded-full border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] hover:border-[var(--acc)] hover:text-[var(--acc)] active:scale-95 transition-all flex items-center justify-center"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollRail(1)}
                aria-label="Rolar cardápio para direita"
                className="w-10 h-10 rounded-full border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] hover:border-[var(--acc)] hover:text-[var(--acc)] active:scale-95 transition-all flex items-center justify-center"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {filteredProducts.length === 0 ? (
          <div className="py-12 rounded-2xl border border-[var(--line)] bg-[var(--bg2)] text-center space-y-2">
            <p className="text-sm text-[var(--mut)]">Nenhum item encontrado para "{search}".</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedCat('all');
              }}
              className="text-xs font-semibold text-[var(--acc)] underline"
            >
              Limpar filtros
            </button>
          </div>
        ) : viewMode === 'rail' ? (
          <div
            ref={railRef}
            className="flex gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar pt-2 pb-4 -mx-4 px-4 sm:mx-0 sm:px-0"
          >
            {filteredProducts.map((p, idx) => (
              <MenuItemCard
                key={p.id}
                index={idx}
                product={p}
                isRail
                onAdd={addToCart}
                onUpdateQty={updateCartQty}
                onInspect={openInspect}
                inCartQty={cart[p.id] || 0}
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredProducts.map((p, idx) => (
              <MenuItemCard
                key={p.id}
                index={idx}
                product={p}
                onAdd={addToCart}
                onUpdateQty={updateCartQty}
                onInspect={openInspect}
                inCartQty={cart[p.id] || 0}
              />
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {inspectedProduct && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 bg-black/75 backdrop-blur-xs"
              onClick={() => setInspectedProduct(null)}
              aria-hidden="true"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="product-modal-title"
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full sm:max-w-[460px] bg-[var(--bg)] border border-[var(--line)] rounded-t-2xl sm:rounded-2xl overflow-hidden"
            >
              <div className="relative aspect-[16/10] bg-[#0B0A09] border-b border-[var(--line)] overflow-hidden">
                <ProductThumbnail product={inspectedProduct} size="lg" />
                <button
                  type="button"
                  onClick={() => setInspectedProduct(null)}
                  aria-label="Fechar detalhes"
                  className="absolute top-3 right-3 min-w-[40px] min-h-[40px] flex items-center justify-center bg-[#0A0908]/85 border border-[#2D2620] text-[#F7F3EC] rounded-full hover:border-[var(--acc)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <p className="text-[11px] font-mono-num uppercase tracking-[0.14em] text-[var(--mut)]">
                    {CATEGORIES.find((c) => c.id === inspectedProduct.cat)?.label}
                    {inspectedProduct.tag ? ` · ${inspectedProduct.tag}` : ''}
                  </p>
                  <div className="flex items-baseline justify-between gap-3 mt-1">
                    <h3 id="product-modal-title" className="font-display text-3xl font-bold text-[var(--ink)]">
                      {inspectedProduct.name}
                    </h3>
                    <span className="font-mono-num text-xl font-bold text-[var(--acc)] tabular-nums">
                      {formatBRL(inspectedProduct.price)}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--mut)] leading-relaxed mt-2">{inspectedProduct.desc}</p>
                </div>

                {inspectedProduct.off ? (
                  <p className="text-xs font-medium text-[var(--err)] pt-3 border-t border-[var(--line)]">
                    Item temporariamente pausado no cardápio.
                  </p>
                ) : (() => {
                  const remainingLimit = Math.max(0, 50 - (cart[inspectedProduct.id] || 0));
                  if (remainingLimit === 0) {
                    return (
                      <p className="text-xs font-medium text-[var(--mut)] pt-3 border-t border-[var(--line)]">
                        Quantidade máxima por pedido já adicionada à sua sacola.
                      </p>
                    );
                  }
                  const safeQty = Math.min(modalQty, remainingLimit);
                  return (
                    <div className="pt-3 border-t border-[var(--line)] flex items-center justify-between gap-3">
                      <div className="inline-flex items-center border border-[var(--line)] rounded-full overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setModalQty((q) => Math.max(1, Math.min(remainingLimit, q) - 1))}
                          aria-label="Diminuir quantidade"
                          className="w-10 h-10 flex items-center justify-center hover:bg-[var(--bg2)]"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-9 text-center text-sm font-mono-num tabular-nums">{safeQty}</span>
                        <button
                          type="button"
                          onClick={() => setModalQty((q) => Math.min(remainingLimit, q + 1))}
                          aria-label="Aumentar quantidade"
                          className="w-10 h-10 flex items-center justify-center hover:bg-[var(--bg2)]"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={handleModalAdd}
                        className="flex-1 min-h-[44px] px-5 bg-[var(--acc)] text-[var(--accink)] text-sm font-bold rounded-full hover:brightness-110 tabular-nums"
                      >
                        Adicionar · {formatBRL(inspectedProduct.price * safeQty)}
                      </button>
                    </div>
                  );
                })()}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};
