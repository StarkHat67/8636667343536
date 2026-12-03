import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { STORE_INFO } from '../data/seedMenu';

export const Hero: React.FC = () => {
  const {
    theme,
    toggleTheme,
    user,
    userProfile,
    signIn,
    signOut,
    setIsCartOpen,
    pushPermission,
    enablePushNotifications,
    storeConfig,
  } = useApp();

  const [imgError, setImgError] = useState(false);

  return (
    <section id="inicio" className="max-w-[1080px] mx-auto px-5 pt-10 pb-14 md:pt-16 md:pb-16">
      <div className="grid grid-cols-1 md:grid-cols-[1.1fr_0.9fr] gap-8 md:gap-12 items-center">
        <div className="space-y-5">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--acc)]">
            {STORE_INFO.eyebrow}
          </p>
          <h1
            className="font-display font-bold tracking-tight leading-[1.04] text-[clamp(2.5rem,6vw,4.75rem)]"
            style={{ textWrap: 'balance' }}
          >
            {STORE_INFO.taglinePrefix}
            <em className="text-[var(--acc)] italic">{STORE_INFO.taglineEmphasis}</em>.
          </h1>
          <p className="text-[var(--mut)] text-base md:text-lg max-w-[44ch] leading-relaxed">
            {STORE_INFO.description}
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href="#cardapio"
              className="inline-flex items-center justify-center min-h-[46px] px-6 py-3 bg-[var(--acc)] text-[var(--accink)] text-sm font-semibold rounded-[3px] hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
            >
              Ver cardápio
            </a>
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="inline-flex items-center justify-center min-h-[46px] px-6 py-3 border border-[var(--ink)] text-[var(--ink)] text-sm font-semibold rounded-[3px] hover:bg-[var(--bg2)] transition-colors whitespace-nowrap shrink-0"
            >
              Fazer pedido
            </button>
          </div>

          {/* Quiet unboxed status & quick preferences */}
          <div className="pt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--mut)]">
            <span className={!storeConfig.isOpen ? 'text-[var(--warn)] font-medium' : ''}>
              {storeConfig.isOpen ? 'Aberto agora' : 'Fechado no momento'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{storeConfig.estimatedTime}</span>
            <span aria-hidden="true">·</span>
            {user ? (
              <>
                <span className="text-[var(--ink)]">
                  {user.displayName?.split(' ')[0]}
                  {userProfile ? ` (${userProfile.loyaltyPoints} pts)` : ''}
                </span>
                <span aria-hidden="true">·</span>
                <button type="button" onClick={signOut} className="hover:text-[var(--ink)] underline underline-offset-2">
                  Sair
                </button>
              </>
            ) : (
              <button type="button" onClick={signIn} className="text-[var(--ink)] hover:text-[var(--acc)] underline underline-offset-2">
                Entrar com Google
              </button>
            )}
            <span aria-hidden="true">·</span>
            <button type="button" onClick={toggleTheme} className="hover:text-[var(--ink)] underline underline-offset-2">
              {theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
            </button>
            {pushPermission !== 'granted' && pushPermission !== 'unsupported' && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={enablePushNotifications}
                  className="hover:text-[var(--ink)] underline underline-offset-2"
                >
                  Ativar notificações
                </button>
              </>
            )}
          </div>
        </div>

        <div className="relative aspect-[16/10] md:aspect-[4/5] bg-[var(--bg2)] border border-[var(--line)] rounded-[4px] overflow-hidden order-first md:order-last">
          {!imgError ? (
            <img
              src={STORE_INFO.heroImage}
              alt="Hambúrguer artesanal na brasa com cheddar derretido"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-sm uppercase tracking-[0.16em] text-[var(--mut)]">
              {STORE_INFO.name}
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/30 to-transparent pointer-events-none" />
          <span className="absolute left-4 bottom-3.5 text-[11px] font-medium tracking-[0.14em] uppercase text-white/90">
            {STORE_INFO.name}
          </span>
        </div>
      </div>
    </section>
  );
};
