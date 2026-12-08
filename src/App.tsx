import React, { Suspense } from 'react';
import { MotionConfig } from 'motion/react';
import { AboutAndLocation } from './components/AboutAndLocation';
import { AdminAccessModal } from './components/AdminAccessModal';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { MenuSection } from './components/MenuSection';
import { MobileBottomBar } from './components/MobileBottomBar';
import { OfflineBanner } from './components/PWAInstallButton';
import { SignatureSpotlight } from './components/SignatureSpotlight';
import { ToastStack } from './components/ToastStack';
import { AppProvider, useApp } from './contexts/AppContext';
import { formatBRL } from './utils/format';

const LazyOrdersView = React.lazy(() =>
  import('./components/OrdersView').then((m) => ({ default: m.OrdersView })),
);
const LazyAdminDashboard = React.lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
);

const MainRouter: React.FC = () => {
  const { activeView, isAdmin, setIsCartOpen, cartCount, cartSubtotal } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)]">
      <Header />

      <main className="flex-1">
        {activeView === 'store' && (
          <>
            <Hero />
            <SignatureSpotlight />
            <MenuSection />
            <AboutAndLocation />
          </>
        )}
        {activeView === 'orders' && (
          <Suspense fallback={<div className="max-w-[1200px] mx-auto px-5 py-14 text-sm text-[var(--mut)]">Carregando pedidos...</div>}>
            <LazyOrdersView />
          </Suspense>
        )}
        {activeView === 'admin' && isAdmin && (
          <Suspense fallback={<div className="max-w-[1200px] mx-auto px-5 py-14 text-sm text-[var(--mut)]">Carregando painel...</div>}>
            <LazyAdminDashboard />
          </Suspense>
        )}
      </main>

      <Footer />

      {cartCount > 0 && activeView === 'store' && (
        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          aria-label="Abrir sacola de pedido"
          className="hidden md:inline-flex items-center gap-2.5 fixed right-6 bottom-6 z-30 min-h-[46px] px-5 py-3 bg-[var(--acc)] text-[var(--accink)] text-sm font-bold shadow-xl rounded-full hover:brightness-110 active:scale-[0.98] transition-all tabular-nums"
        >
          <span>Sacola ({cartCount})</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">{formatBRL(cartSubtotal)}</span>
        </button>
      )}

      <MobileBottomBar />
      <CartDrawer />
      <AdminAccessModal />
      <ToastStack />
      <OfflineBanner />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AppProvider>
          <MainRouter />
        </AppProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
