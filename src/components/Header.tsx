import React, { useState } from 'react';
import { Flame, Menu, ShoppingBag, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { STORE_INFO } from '../config/restaurant';
import { useApp } from '../contexts/AppContext';

export const Header: React.FC = () => {
  const { activeView, setActiveView, cartCount, setIsCartOpen, isAdmin } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigateSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (activeView !== 'store') {
      setActiveView('store');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const openView = (view: 'store' | 'orders' | 'admin') => {
    setMobileMenuOpen(false);
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const accentIdx = STORE_INFO.name.indexOf(STORE_INFO.nameAccent);

  return (
    <header className="sticky top-0 z-30 bg-[var(--bg)]/90 backdrop-blur-md border-b border-[var(--line)]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#inicio"
          onClick={(e) => {
            e.preventDefault();
            openView('store');
          }}
          className="inline-flex items-center gap-2 font-display text-2xl font-extrabold uppercase tracking-tight whitespace-nowrap shrink-0"
        >
          <Flame className="w-5 h-5 text-[var(--acc)] shrink-0" aria-hidden="true" />
          <span>
            {accentIdx >= 0 ? (
              <>
                {STORE_INFO.name.slice(0, accentIdx)}
                <span className="text-[var(--acc)]">{STORE_INFO.nameAccent}</span>
                {STORE_INFO.name.slice(accentIdx + 1)}
              </>
            ) : (
              STORE_INFO.name
            )}
          </span>
        </a>

        <nav aria-label="Principal" className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--mut)]">
          <a
            href="#destaque"
            onClick={(e) => {
              e.preventDefault();
              navigateSection('destaque');
            }}
            className="hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0"
          >
            Destaque
          </a>
          <a
            href="#cardapio"
            onClick={(e) => {
              e.preventDefault();
              navigateSection('cardapio');
            }}
            className="hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0"
          >
            Cardápio
          </a>
          <a
            href="#sobre"
            onClick={(e) => {
              e.preventDefault();
              navigateSection('sobre');
            }}
            className="hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0"
          >
            História
          </a>
          <button
            type="button"
            onClick={() => openView('orders')}
            className={`hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'orders'
                ? 'text-[var(--ink)] font-semibold underline underline-offset-4 decoration-[var(--acc)]'
                : ''
            }`}
          >
            Meus pedidos
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => openView('admin')}
              className={`hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'admin'
                  ? 'text-[var(--acc)] font-semibold underline underline-offset-4 decoration-[var(--acc)]'
                  : ''
              }`}
            >
              Painel admin
            </button>
          )}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="hidden md:inline-flex items-center gap-2 min-h-[40px] px-5 py-2 bg-[var(--acc)] text-[var(--accink)] text-xs font-bold rounded-full hover:brightness-110 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Fazer pedido</span>
            {cartCount > 0 && <span className="font-mono-num">({cartCount})</span>}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--ink)]"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden border-t border-[var(--line)] bg-[var(--bg)] px-5 pb-4 flex flex-col"
          >
            <button
              type="button"
              onClick={() => navigateSection('destaque')}
              className="py-3.5 text-left text-sm border-b border-[var(--line)] min-h-[44px]"
            >
              Destaque
            </button>
            <button
              type="button"
              onClick={() => navigateSection('cardapio')}
              className="py-3.5 text-left text-sm border-b border-[var(--line)] min-h-[44px]"
            >
              Cardápio
            </button>
            <button
              type="button"
              onClick={() => navigateSection('sobre')}
              className="py-3.5 text-left text-sm border-b border-[var(--line)] min-h-[44px]"
            >
              História
            </button>
            <button
              type="button"
              onClick={() => navigateSection('local')}
              className="py-3.5 text-left text-sm border-b border-[var(--line)] min-h-[44px]"
            >
              Atendimento
            </button>
            <button
              type="button"
              onClick={() => openView('orders')}
              className={`py-3.5 text-left text-sm min-h-[44px] ${isAdmin ? 'border-b border-[var(--line)]' : ''}`}
            >
              Meus pedidos
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => openView('admin')}
                className="py-3.5 text-left text-sm font-semibold text-[var(--acc)] min-h-[44px]"
              >
                Painel administrativo
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
