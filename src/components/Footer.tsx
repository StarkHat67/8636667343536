import React from 'react';
import { STORE_INFO } from '../config/restaurant';
import { useApp } from '../contexts/AppContext';
import { PWAInstallButton } from './PWAInstallButton';

export const Footer: React.FC = () => {
  const { setActiveView, theme, toggleTheme, isAdmin, setIsAdminModalOpen } = useApp();
  const accentIdx = STORE_INFO.name.indexOf(STORE_INFO.nameAccent);

  return (
    <footer className="border-t border-[var(--line)] py-10 pb-24 md:pb-12 text-sm text-[var(--mut)]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-wrap justify-between gap-8">
        <div>
          <div className="font-display text-2xl font-extrabold uppercase tracking-tight text-[var(--ink)]">
            {accentIdx >= 0 ? (
              <>
                {STORE_INFO.name.slice(0, accentIdx)}
                <span className="text-[var(--acc)]">{STORE_INFO.nameAccent}</span>
                {STORE_INFO.name.slice(accentIdx + 1)}
              </>
            ) : (
              STORE_INFO.name
            )}
          </div>
          <p className="mt-1.5 text-xs">
            © {new Date().getFullYear()} {STORE_INFO.name}. Todos os direitos reservados.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="text-xs text-[var(--mut)] hover:text-[var(--ink)] underline underline-offset-2"
            >
              {theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
            </button>
            <PWAInstallButton />
          </div>
        </div>

        <div className="text-xs space-y-1 leading-relaxed">
          <p>
            {STORE_INFO.address} · {STORE_INFO.city}
          </p>
          <p>{STORE_INFO.hours.map(([d, h]) => `${d}: ${h}`).join(' · ')}</p>
          <p>
            <a
              href={`https://wa.me/${STORE_INFO.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--ink)] underline"
            >
              WhatsApp
            </a>{' '}
            ·{' '}
            <a
              href={`https://instagram.com/${STORE_INFO.instagram.replace('@', '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--ink)] underline"
            >
              {STORE_INFO.instagram}
            </a>
          </p>
        </div>

        <div className="flex flex-col gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => {
              setActiveView('store');
              setTimeout(() => document.getElementById('cardapio')?.scrollIntoView({ behavior: 'smooth' }), 50);
            }}
            className="text-left hover:text-[var(--ink)]"
          >
            Cardápio
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveView('orders');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-left hover:text-[var(--ink)]"
          >
            Meus pedidos
          </button>
          {isAdmin ? (
            <button
              type="button"
              onClick={() => {
                setActiveView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-left text-[var(--acc)] hover:underline"
            >
              Painel administrativo
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsAdminModalOpen(true)}
              className="text-left text-[var(--mut)] hover:text-[var(--ink)]"
            >
              Área do proprietário
            </button>
          )}
        </div>
      </div>
    </footer>
  );
};
