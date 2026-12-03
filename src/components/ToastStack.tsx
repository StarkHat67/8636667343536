import React from 'react';
import { X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-20 right-4 z-50 flex flex-col gap-2 w-[min(340px,calc(100vw-2rem))]"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="border border-[var(--line)] bg-[var(--bg2)] p-3.5 shadow-lg flex items-start justify-between gap-3"
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--ink)]">{t.title}</p>
            <p className="text-xs text-[var(--mut)] mt-0.5">{t.message}</p>
          </div>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dispensar aviso"
            className="text-[var(--mut)] hover:text-[var(--ink)] p-1 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
