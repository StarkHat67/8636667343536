import React, { useEffect, useMemo, useState } from 'react';
import { Cookie, CupSoda, Flame, Minus, Package, Plus, Search, Utensils, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { CATEGORIES } from '../data/seedMenu';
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
        referrerPolicy="no-referrer"
        onError={() => setImgErr(true)}
        className={`w-full h-full object-cover ${
          size === 'sm' ? 'group-hover:scale-[1.04] transition-transform duration-300' : ''
        }`}
      />
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-[var(--bg2)] to-[var(--bg)] flex flex-col items-center justify-center gap-1 text-[var(--mut)]">
      <CategoryIcon cat={product.cat} className={size === 'lg' ? 'w-10 h-10 text-[var(--acc)]/80' : 'w-6 h-6 text-[var(--acc)]/80'} />
      {size === 'lg' && (
        <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--mut)]">
          {CATEGORIES.find((c) => c.id === product.cat)?.label || 'Brasa & Brito'}
        </span>
      )}
    </div>
  );
};

const MenuItemCard: React.FC<{
  product: Product;
  inCartQty: number;
  onAdd: (p: Product) => void;
  onUpdateQty: (id: string, delta: number) => void;
  onInspect: (p: Product) => void;
}> = ({ product, inCartQty, onAdd, onUpdateQty, onInspect }) => {
  const unavailable = product.off || product.stock <= 0;

  return (
    <article className="group grid grid-cols-[76px_1fr] sm:grid-cols-[88px_1fr] gap-4 py-5 border-b border-[var(--line)]">
      <button
        type="button"
        onClick={() => onInspect(product)}
        aria-label={`Ver detalhes de ${product.name}`}
        className="w-[76px] h-[76px] sm:w-[88px] sm:h-[88px] bg-[var(--bg2)] border border-[var(--line)] rounded-[3px] overflow-hidden flex items-center justify-center shrink-0 text-left"
      >
        <ProductThumbnail product={product} />
      </button>

      <div className="min-w-0 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-baseline gap-x-2">
            <button
              type="button"
              onClick={() => onInspect(product)}
              className="text-left text-base font-semibold text-[var(--ink)] leading-snug hover:text-[var(--acc)] transition-colors"
            >
              {product.name}
            </button>
            {product.tag && (
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--acc)]">
                · {product.tag}
              </span>
            )}
            {unavailable && (
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--mut)]">
                · Indisponível
              </span>
            )}
          </div>
          <p className="mt-1 mb-3 text-sm text-[var(--mut)] leading-relaxed">{product.desc}</p>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="font-mono-num text-base font-bold text-[var(--acc)] tabular-nums">
            {formatBRL(product.price)}
          </span>

          {inCartQty > 0 && !unavailable ? (
            <div className="inline-flex items-center border border-[var(--acc)] rounded-[3px] overflow-hidden shrink-0">
              <button
                type="button"
                onClick={() => onUpdateQty(product.id, -1)}
                aria-label={`Remover uma unidade de ${product.name}`}
                className="w-9 h-[36px] flex items-center justify-center text-[var(--acc)] hover:bg-[var(--bg2)] transition-colors"
              >
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <span className="w-8 text-center text-xs font-mono-num font-bold text-[var(--ink)] tabular-nums">
                {inCartQty}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQty(product.id, 1)}
                aria-label={`Adicionar mais uma unidade de ${product.name}`}
                className="w-9 h-[36px] flex items-center justify-center bg-[var(--acc)] text-[var(--accink)] hover:opacity-95 transition-opacity"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={unavailable}
              onClick={() => onAdd(product)}
              className="min-h-[38px] px-4 py-1.5 border border-[var(--acc)] text-[var(--acc)] text-xs font-semibold rounded-[3px] hover:bg-[var(--acc)] hover:text-[var(--accink)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              {unavailable ? 'Esgotado' : 'Adicionar'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

export const MenuSection: React.FC = () => {
  const { products, addToCart, updateCartQty, cart } = useApp();
  const [selectedCat, setSelectedCat] = useState<'all' | CategoryId>('all');
  const [search, setSearch] = useState('');
  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);
  const [modalQty, setModalQty] = useState(1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && inspectedProduct) setInspectedProduct(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inspectedProduct]);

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

  const openInspect = (product: Product) => {
    setInspectedProduct(product);
    setModalQty(1);
  };

  const handleModalAdd = () => {
    if (!inspectedProduct) return;
    const remaining = Math.max(0, inspectedProduct.stock - (cart[inspectedProduct.id] || 0));
    const count = Math.min(modalQty, remaining);
    for (let i = 0; i < count; i++) {
      addToCart(inspectedProduct);
    }
    setInspectedProduct(null);
  };

  return (
    <section id="cardapio" className="border-t border-[var(--line)] py-14">
      <div className="max-w-[1080px] mx-auto px-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight">Cardápio</h2>
            <p className="text-[var(--mut)] mt-1.5 text-sm md:text-base">
              Escolha por categoria, clique no item para detalhes ou adicione direto ao pedido.
            </p>
          </div>

          <div className="relative w-full md:w-64">
            <Search
              className="w-4 h-4 text-[var(--mut)] absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar no cardápio..."
              aria-label="Buscar no cardápio"
              className="w-full min-h-[40px] pl-6 pr-2 py-1.5 bg-transparent border-b border-[var(--line)] text-sm text-[var(--ink)] placeholder:text-[var(--mut)] focus:outline-none focus:border-[var(--acc)]"
            />
          </div>
        </div>

        {/* Category Tabs */}
        <div
          className="flex gap-2 overflow-x-auto no-scrollbar pb-2 mb-6"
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
                className={`min-h-[38px] px-4 py-1.5 border text-sm whitespace-nowrap shrink-0 transition-colors rounded-[3px] ${
                  active
                    ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)] font-medium'
                    : 'border-[var(--line)] text-[var(--mut)] hover:text-[var(--ink)] hover:border-[var(--ink)]/40'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* 2-Column Editorial Menu Grid */}
        {filteredProducts.length === 0 ? (
          <div className="py-12 border-t border-b border-[var(--line)] text-center space-y-2">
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
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10">
            {filteredProducts.map((p) => (
              <MenuItemCard
                key={p.id}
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

      {/* Product Detail Modal */}
      {inspectedProduct && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setInspectedProduct(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
            className="relative z-10 w-full sm:max-w-[460px] bg-[var(--bg)] border border-[var(--line)] rounded-t-[8px] sm:rounded-[4px] overflow-hidden animate-fade-slide"
          >
            <div className="relative aspect-[16/10] bg-[var(--bg2)] border-b border-[var(--line)] overflow-hidden">
              <ProductThumbnail product={inspectedProduct} size="lg" />
              <button
                type="button"
                onClick={() => setInspectedProduct(null)}
                aria-label="Fechar detalhes"
                className="absolute top-3 right-3 min-w-[40px] min-h-[40px] flex items-center justify-center bg-[var(--bg)]/90 border border-[var(--line)] text-[var(--ink)] rounded-[3px] hover:border-[var(--acc)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--mut)]">
                  {CATEGORIES.find((c) => c.id === inspectedProduct.cat)?.label}
                  {inspectedProduct.tag ? ` · ${inspectedProduct.tag}` : ''}
                </p>
                <h3 id="product-modal-title" className="font-display text-2xl font-bold mt-1 text-[var(--ink)]">
                  {inspectedProduct.name}
                </h3>
                <p className="text-sm text-[var(--mut)] leading-relaxed mt-2">{inspectedProduct.desc}</p>
              </div>

              {inspectedProduct.off || inspectedProduct.stock <= 0 ? (
                <p className="text-xs font-medium text-[var(--err)] pt-2 border-t border-[var(--line)]">
                  Item temporariamente esgotado ou pausado no cardápio.
                </p>
              ) : (() => {
                const remainingStock = Math.max(0, inspectedProduct.stock - (cart[inspectedProduct.id] || 0));
                if (remainingStock === 0) {
                  return (
                    <p className="text-xs font-medium text-[var(--mut)] pt-2 border-t border-[var(--line)]">
                      Quantidade máxima disponível já adicionada à sua sacola.
                    </p>
                  );
                }
                const safeQty = Math.min(modalQty, remainingStock);
                return (
                  <div className="pt-3 border-t border-[var(--line)] flex items-center justify-between gap-3">
                    <div className="inline-flex items-center border border-[var(--line)] rounded-[3px]">
                      <button
                        type="button"
                        onClick={() => setModalQty((q) => Math.max(1, Math.min(remainingStock, q) - 1))}
                        aria-label="Diminuir quantidade"
                        className="w-10 h-10 flex items-center justify-center hover:bg-[var(--bg2)]"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-9 text-center text-sm font-mono-num tabular-nums">{safeQty}</span>
                      <button
                        type="button"
                        onClick={() => setModalQty((q) => Math.min(remainingStock, q + 1))}
                        aria-label="Aumentar quantidade"
                        className="w-10 h-10 flex items-center justify-center hover:bg-[var(--bg2)]"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleModalAdd}
                      className="flex-1 min-h-[44px] px-5 bg-[var(--acc)] text-[var(--accink)] text-sm font-semibold rounded-[3px] hover:opacity-95 tabular-nums"
                    >
                      Adicionar · {formatBRL(inspectedProduct.price * safeQty)}
                    </button>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
