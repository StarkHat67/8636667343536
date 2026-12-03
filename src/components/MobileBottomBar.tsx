import React from 'react';
import { ClipboardList, ShieldCheck, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export const MobileBottomBar: React.FC = () => {
  const { activeView, setActiveView, cartCount, setIsCartOpen, isAdmin } = useApp();

  const colsClass = isAdmin ? 'grid-cols-4' : 'grid-cols-3';

  return (
    <nav
      aria-label="Navegação rápida"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg)]/95 backdrop-blur-md border-t border-[var(--line)] pb-safe"
    >
      <div className={`grid ${colsClass} h-14 items-center`}>
        <button
          type="button"
          onClick={() => {
            setActiveView('store');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center justify-center h-full text-[11px] font-medium ${
            activeView === 'store' ? 'text-[var(--acc)]' : 'text-[var(--mut)]'
          }`}
        >
          <UtensilsCrossed className="w-5 h-5 mb-0.5" aria-hidden="true" />
          <span>Cardápio</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveView('orders');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center justify-center h-full text-[11px] font-medium ${
            activeView === 'orders' ? 'text-[var(--acc)]' : 'text-[var(--mut)]'
          }`}
        >
          <ClipboardList className="w-5 h-5 mb-0.5" aria-hidden="true" />
          <span>Pedidos</span>
        </button>

        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="flex flex-col items-center justify-center h-full text-[11px] font-medium text-[var(--ink)]"
        >
          <ShoppingBag className="w-5 h-5 mb-0.5 text-[var(--acc)]" aria-hidden="true" />
          <span className="tabular-nums">Sacola ({cartCount})</span>
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setActiveView('admin');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center h-full text-[11px] font-medium ${
              activeView === 'admin' ? 'text-[var(--acc)]' : 'text-[var(--mut)]'
            }`}
          >
            <ShieldCheck className="w-5 h-5 mb-0.5" aria-hidden="true" />
            <span>Admin</span>
          </button>
        )}
      </div>
    </nav>
  );
};
