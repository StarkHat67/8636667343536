import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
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
    <header className="sticky top-0 z-30 bg-[var(--bg)]/95 backdrop-blur-md border-b border-[var(--line)]">
      <div className="max-w-[1080px] mx-auto px-5 h-16 flex items-center justify-between gap-8">
        <a
          href="#inicio"
          onClick={(e) => {
            e.preventDefault();
            openView('store');
          }}
          className="font-display text-xl font-bold tracking-tight whitespace-nowrap shrink-0"
        >
          {accentIdx >= 0 ? (
            <>
              {STORE_INFO.name.slice(0, accentIdx)}
              <span className="text-[var(--acc)]">{STORE_INFO.nameAccent}</span>
              {STORE_INFO.name.slice(accentIdx + 1)}
            </>
          ) : (
            STORE_INFO.name
          )}
        </a>

        <nav aria-label="Principal" className="hidden md:flex items-center gap-7 text-sm text-[var(--mut)]">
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
            Sobre nós
          </a>
          <a
            href="#local"
            onClick={(e) => {
              e.preventDefault();
              navigateSection('local');
            }}
            className="hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0"
          >
            Localização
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
            className="hidden md:inline-flex items-center gap-2 min-h-[42px] px-5 py-2 bg-[var(--acc)] text-[var(--accink)] text-sm font-semibold rounded-[3px] hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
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

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[var(--line)] bg-[var(--bg)] px-5 pb-4 flex flex-col">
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
            Sobre nós
          </button>
          <button
            type="button"
            onClick={() => navigateSection('local')}
            className="py-3.5 text-left text-sm min-h-[44px] border-b border-[var(--line)]"
          >
            Localização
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
        </div>
      )}
    </header>
  );
};
