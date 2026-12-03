import React from 'react';
import { AboutAndLocation } from './components/AboutAndLocation';
import { AdminDashboard } from './components/AdminDashboard';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { MenuSection } from './components/MenuSection';
import { MobileBottomBar } from './components/MobileBottomBar';
import { OrdersView } from './components/OrdersView';
import { OfflineBanner } from './components/PWAInstallButton';
import { ToastStack } from './components/ToastStack';
import { AppProvider, useApp } from './contexts/AppContext';
import { formatBRL } from './utils/format';

const MainRouter: React.FC = () => {
  const { activeView, isAdmin, setIsCartOpen, cartCount, cartSubtotal } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)]">
      <Header />

      <main className="flex-1">
        {activeView === 'store' && (
          <>
            <Hero />
            <MenuSection />
            <AboutAndLocation />
          </>
        )}
        {activeView === 'orders' && <OrdersView />}
        {activeView === 'admin' && isAdmin && <AdminDashboard />}
      </main>

      <Footer />

      {/* Desktop Floating Cart Action (hidden on mobile because MobileBottomBar handles it) */}
      {cartCount > 0 && activeView === 'store' && (
        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          aria-label="Abrir sacola de pedido"
          className="hidden md:inline-flex items-center gap-2.5 fixed right-6 bottom-6 z-30 min-h-[46px] px-5 py-3 bg-[var(--acc)] text-[var(--accink)] text-sm font-bold shadow-xl rounded-[3px] hover:opacity-95 transition-opacity tabular-nums"
        >
          <span>Sacola ({cartCount})</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">{formatBRL(cartSubtotal)}</span>
        </button>
      )}

      <MobileBottomBar />
      <CartDrawer />
      <ToastStack />
      <OfflineBanner />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MainRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
