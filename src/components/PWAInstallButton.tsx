import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 text-xs text-[var(--mut)] hover:text-[var(--ink)] underline underline-offset-2 whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Instalar App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 text-xs text-[var(--mut)] hover:text-[var(--ink)] underline underline-offset-2 whitespace-nowrap shrink-0"
        >
          <Share className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Instalar no iOS</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm bg-[var(--bg)] border border-[var(--line)] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 id="ios-install-title" className="font-display text-xl font-bold">
                  Instalar no iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fechar guia de instalação"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--mut)] hover:text-[var(--ink)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="space-y-2.5 text-sm text-[var(--mut)] list-decimal list-inside">
                <li>
                  Toque no ícone <strong className="text-[var(--ink)]">Compartilhar</strong> na barra do Safari.
                </li>
                <li>
                  Role as opções e selecione <strong className="text-[var(--ink)]">Adicionar à Tela de Início</strong>.
                </li>
                <li>
                  Toque em <strong className="text-[var(--ink)]">Adicionar</strong> para abrir como aplicativo nativo.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] bg-[var(--acc)] text-[var(--accink)] text-sm font-semibold rounded-[2px]"
              >
                Entendi
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 border border-[var(--line)] bg-[var(--bg2)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[var(--warn)]" aria-hidden="true" />
      <span>Modo offline — cardápio em cache</span>
    </div>
  );
};
