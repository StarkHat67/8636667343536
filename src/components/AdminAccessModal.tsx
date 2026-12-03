import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export const AdminAccessModal: React.FC = () => {
  const {
    isAdminModalOpen,
    setIsAdminModalOpen,
    storageMode,
    adminAuthSource,
    refreshAdminStatus,
    setupAdminPassword,
    loginAdminWithPassword,
  } = useApp();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isAdminModalOpen) {
      setPassword('');
      setConfirmPassword('');
      setErrorMsg(null);
      setShowPass(false);
      void refreshAdminStatus();
    }
  }, [isAdminModalOpen, refreshAdminStatus]);

  useEffect(() => {
    if (!isAdminModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsAdminModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isAdminModalOpen, setIsAdminModalOpen]);

  if (!isAdminModalOpen) return null;

  const isSetup = adminAuthSource === 'unclaimed';
  const isUnconfigured = storageMode === 'unconfigured';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (isSetup) {
      if (password.trim().length < 6) {
        setErrorMsg('A senha deve ter pelo menos 6 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('As senhas digitadas não conferem.');
        return;
      }
    } else if (!password.trim()) {
      setErrorMsg('Digite a senha administrativa.');
      return;
    }

    setSubmitting(true);
    try {
      if (isSetup) {
        await setupAdminPassword(password.trim());
      } else {
        await loginAdminWithPassword(password.trim());
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível validar o acesso.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/70"
        onClick={() => setIsAdminModalOpen(false)}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-access-title"
        className="relative z-10 w-full max-w-[400px] bg-[var(--bg)] border border-[var(--line)] rounded-[4px] p-6 space-y-5 animate-fade-slide"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--acc)]">
              {isSetup ? <ShieldCheck className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span>{isSetup ? 'Primeiro acesso' : 'Acesso restrito'}</span>
            </div>
            <h2 id="admin-access-title" className="font-display text-2xl font-bold tracking-tight">
              {isSetup ? 'Definir senha do painel' : 'Área do proprietário'}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setIsAdminModalOpen(false)}
            aria-label="Fechar janela"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[var(--mut)] hover:text-[var(--ink)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isUnconfigured ? (
          <div className="border border-[var(--warn)]/40 bg-[var(--bg2)] p-3.5 rounded-[3px] text-xs text-[var(--mut)] leading-relaxed space-y-1.5">
            <p className="font-semibold text-[var(--warn)]">Banco de dados D1 não vinculado</p>
            <p>
              Para ativar o painel administrativo e sincronizar cardápio, preços e pedidos na nuvem, crie um banco{' '}
              <strong className="text-[var(--ink)]">Cloudflare D1</strong> e vincule-o no Cloudflare Pages com o nome{' '}
              <span className="font-mono-num text-[var(--ink)]">DB</span>.
            </p>
          </div>
        ) : (
          <p className="text-xs text-[var(--mut)] leading-relaxed">
            {isSetup
              ? 'Crie uma senha para proteger o painel de pedidos, cardápio e configurações. Você também pode defini-la via variável de ambiente ADMIN_PASSWORD.'
              : 'Informe a senha de administrador para gerenciar pedidos, cardápio, taxas e relatórios.'}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="admin-password-input" className="block text-xs text-[var(--mut)] mb-1">
              {isSetup ? 'Nova senha (mín. 6 caracteres)' : 'Senha administrativa'}
            </label>
            <div className="relative">
              <input
                id="admin-password-input"
                type={showPass ? 'text' : 'password'}
                required
                autoFocus
                autoComplete={isSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[42px] pl-3 pr-10 bg-[var(--bg2)] border border-[var(--line)] text-sm text-[var(--ink)] rounded-[3px]"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] flex items-center justify-center text-[var(--mut)] hover:text-[var(--ink)]"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {isSetup && (
            <div>
              <label htmlFor="admin-password-confirm" className="block text-xs text-[var(--mut)] mb-1">
                Confirmar senha
              </label>
              <input
                id="admin-password-confirm"
                type={showPass ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita a senha"
                className="w-full min-h-[42px] px-3 bg-[var(--bg2)] border border-[var(--line)] text-sm text-[var(--ink)] rounded-[3px]"
              />
            </div>
          )}

          {errorMsg && (
            <p role="alert" className="text-xs font-medium text-[var(--err)]">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || adminAuthSource === 'loading' || isUnconfigured}
            className="w-full min-h-[44px] bg-[var(--acc)] text-[var(--accink)] text-sm font-semibold rounded-[3px] disabled:opacity-50"
          >
            {submitting
              ? 'Validando...'
              : isSetup
                ? 'Salvar senha e entrar'
                : 'Entrar no painel'}
          </button>
        </form>
      </div>
    </div>
  );
};
