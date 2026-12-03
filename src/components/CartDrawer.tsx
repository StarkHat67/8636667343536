import React, { useEffect, useRef, useState } from 'react';
import { Banknote, CreditCard, LogIn, Trash2, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatBRL } from '../utils/format';

export const CartDrawer: React.FC = () => {
  const {
    user,
    userPrivate,
    signIn,
    isCartOpen,
    setIsCartOpen,
    cartItems,
    cartCount,
    cartSubtotal,
    deliveryMode,
    setDeliveryMode,
    deliveryFee,
    cartTotal,
    updateCartQty,
    removeFromCart,
    placeOrder,
    storeConfig,
  } = useApp();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [payMethod, setPayMethod] = useState<'card_delivery' | 'cash'>('card_delivery');
  const [cashChangeFor, setCashChangeFor] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const prefilledUidRef = useRef<string | null>(null);
  const prefilledPrivateRef = useRef(false);

  useEffect(() => {
    if (!user) {
      prefilledUidRef.current = null;
      prefilledPrivateRef.current = false;
      return;
    }
    if (prefilledUidRef.current !== user.uid && user.displayName) {
      setCustomerName((prev) => prev || user.displayName || '');
      prefilledUidRef.current = user.uid;
    }
    if (!prefilledPrivateRef.current && userPrivate) {
      if (userPrivate.defaultAddress) {
        setAddress((prev) => prev || userPrivate.defaultAddress || '');
      }
      if (userPrivate.phone) {
        setPhone((prev) => prev || userPrivate.phone || '');
      }
      prefilledPrivateRef.current = true;
    }
  }, [user, userPrivate]);

  useEffect(() => {
    if (isCartOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isCartOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isCartOpen) setIsCartOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isCartOpen, setIsCartOpen]);

  const freeThreshold = storeConfig.freeDeliveryThreshold;
  const remainingForFree = Math.max(0, freeThreshold - cartSubtotal);
  const freeProgressPct = freeThreshold > 0 ? Math.min(100, Math.round((cartSubtotal / freeThreshold) * 100)) : 0;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!customerName.trim()) {
      setErrorMsg('Informe seu nome para identificar o pedido.');
      return;
    }
    if (deliveryMode === 'entrega' && !address.trim()) {
      setErrorMsg('Informe o endereço de entrega.');
      return;
    }

    const paymentLabel =
      payMethod === 'card_delivery'
        ? deliveryMode === 'entrega'
          ? 'Maquininha na entrega'
          : 'Maquininha no balcão'
        : cashChangeFor.trim()
          ? `Dinheiro (troco p/ ${cashChangeFor.trim()})`
          : 'Dinheiro sem troco';

    setSubmitting(true);
    try {
      await placeOrder({
        customerName,
        phone,
        mode: deliveryMode,
        address,
        note,
        paymentMethod: payMethod,
        paymentStatus: 'pending',
        paymentRef: paymentLabel,
      });

      setNote('');
      setCashChangeFor('');
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      let friendly = raw || 'Não foi possível enviar o pedido.';
      try {
        const parsed = JSON.parse(raw);
        if (parsed?.error) {
          friendly = 'Não foi possível concluir o pedido no momento. Verifique os itens e tente novamente.';
        }
      } catch {
        // plain error message
      }
      setErrorMsg(friendly);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/65 transition-opacity"
        onClick={() => setIsCartOpen(false)}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Seu pedido"
        className="relative z-10 w-full max-w-[440px] h-full bg-[var(--bg)] border-l border-[var(--line)] flex flex-col animate-slide-right"
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold">Seu pedido</h2>
            <p className="text-xs text-[var(--mut)] tabular-nums">
              {cartCount} {cartCount === 1 ? 'item selecionado' : 'itens selecionados'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Fechar sacola"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--mut)] hover:text-[var(--ink)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Slim Free Delivery Progress */}
        {cartItems.length > 0 && deliveryMode === 'entrega' && freeThreshold > 0 && (
          <div className="px-5 py-2.5 border-b border-[var(--line)] bg-[var(--bg2)] space-y-1.5">
            <p className="text-xs text-[var(--mut)] tabular-nums">
              {remainingForFree === 0 ? (
                <span className="font-semibold text-[var(--ok)]">Entrega grátis liberada neste pedido</span>
              ) : (
                <>
                  Faltam <strong className="text-[var(--ink)]">{formatBRL(remainingForFree)}</strong> para entrega grátis
                </>
              )}
            </p>
            <div className="h-1 w-full bg-[var(--line)] overflow-hidden">
              <div
                className="h-full bg-[var(--acc)] transition-all duration-300"
                style={{ width: `${freeProgressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {cartItems.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm text-[var(--mut)]">
                Seu pedido está vazio. Adicione itens do cardápio para continuar.
              </p>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="min-h-[42px] px-5 py-2 border border-[var(--line)] text-xs font-semibold rounded-[3px] hover:border-[var(--acc)]"
              >
                Explorar cardápio
              </button>
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-5">
              {/* Cart items list */}
              <div className="divide-y divide-[var(--line)] border-b border-[var(--line)]">
                {cartItems.map(({ product, quantity }) => (
                  <div key={product.id} className="py-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-sm font-semibold text-[var(--ink)]">{product.name}</span>
                      <span className="font-mono-num text-sm font-bold text-[var(--acc)] tabular-nums shrink-0">
                        {formatBRL(product.price * quantity)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="inline-flex items-center border border-[var(--line)] rounded-[3px]">
                        <button
                          type="button"
                          onClick={() => updateCartQty(product.id, -1)}
                          aria-label={`Diminuir ${product.name}`}
                          className="w-9 h-9 flex items-center justify-center text-base hover:bg-[var(--bg2)]"
                        >
                          −
                        </button>
                        <span className="w-8 text-center text-sm font-mono-num tabular-nums">{quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(product.id, 1)}
                          aria-label={`Aumentar ${product.name}`}
                          className="w-9 h-9 flex items-center justify-center text-base hover:bg-[var(--bg2)]"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(product.id)}
                        className="inline-flex items-center gap-1 min-h-[36px] px-2 text-xs text-[var(--mut)] hover:text-[var(--err)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remover</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Delivery Mode */}
              <div className="space-y-2.5">
                <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
                  Modalidade
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={deliveryMode === 'entrega'}
                    onClick={() => setDeliveryMode('entrega')}
                    className={`min-h-[42px] px-3 py-2 border text-sm font-medium rounded-[3px] transition-colors ${
                      deliveryMode === 'entrega'
                        ? 'border-[var(--acc)] text-[var(--acc)] bg-[var(--bg2)]'
                        : 'border-[var(--line)] text-[var(--mut)]'
                    }`}
                  >
                    Entrega
                  </button>
                  <button
                    type="button"
                    aria-pressed={deliveryMode === 'retirada'}
                    onClick={() => setDeliveryMode('retirada')}
                    className={`min-h-[42px] px-3 py-2 border text-sm font-medium rounded-[3px] transition-colors ${
                      deliveryMode === 'retirada'
                        ? 'border-[var(--acc)] text-[var(--acc)] bg-[var(--bg2)]'
                        : 'border-[var(--line)] text-[var(--mut)]'
                    }`}
                  >
                    Retirar / comer aqui
                  </button>
                </div>
              </div>

              {/* Customer Details */}
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Seu nome"
                    autoComplete="name"
                    className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg2)] border border-[var(--line)] text-sm text-[var(--ink)] placeholder:text-[var(--mut)] rounded-[3px]"
                  />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="WhatsApp (opcional)"
                    autoComplete="tel"
                    className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg2)] border border-[var(--line)] text-sm text-[var(--ink)] placeholder:text-[var(--mut)] rounded-[3px]"
                  />
                </div>
                {deliveryMode === 'entrega' && (
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Endereço de entrega (Rua, nº, bairro)"
                    autoComplete="street-address"
                    className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg2)] border border-[var(--line)] text-sm text-[var(--ink)] placeholder:text-[var(--mut)] rounded-[3px]"
                  />
                )}
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Observações (sem cebola, ponto da carne...)"
                  className="w-full px-3 py-2 bg-[var(--bg2)] border border-[var(--line)] text-sm text-[var(--ink)] placeholder:text-[var(--mut)] rounded-[3px]"
                />
              </div>

              {/* Pay on Delivery / Pickup */}
              <div className="space-y-3 pt-2 border-t border-[var(--line)]">
                <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
                  Pagamento {deliveryMode === 'entrega' ? 'na entrega' : 'no balcão'}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={payMethod === 'card_delivery'}
                    onClick={() => setPayMethod('card_delivery')}
                    className={`min-h-[42px] px-3 py-2 border text-sm font-medium inline-flex items-center justify-center gap-2 rounded-[3px] ${
                      payMethod === 'card_delivery'
                        ? 'border-[var(--acc)] text-[var(--acc)] bg-[var(--bg2)]'
                        : 'border-[var(--line)] text-[var(--mut)]'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" aria-hidden="true" />
                    <span>Cartão</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={payMethod === 'cash'}
                    onClick={() => setPayMethod('cash')}
                    className={`min-h-[42px] px-3 py-2 border text-sm font-medium inline-flex items-center justify-center gap-2 rounded-[3px] ${
                      payMethod === 'cash'
                        ? 'border-[var(--acc)] text-[var(--acc)] bg-[var(--bg2)]'
                        : 'border-[var(--line)] text-[var(--mut)]'
                    }`}
                  >
                    <Banknote className="w-4 h-4" aria-hidden="true" />
                    <span>Dinheiro</span>
                  </button>
                </div>

                {payMethod === 'card_delivery' ? (
                  <p className="text-xs text-[var(--mut)]">
                    Levamos a maquininha (crédito ou débito) até você.
                  </p>
                ) : (
                  <input
                    type="text"
                    value={cashChangeFor}
                    onChange={(e) => setCashChangeFor(e.target.value)}
                    placeholder="Troco para quanto? (ex: R$ 100 — deixe vazio se não precisar)"
                    className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg2)] border border-[var(--line)] text-sm text-[var(--ink)] placeholder:text-[var(--mut)] rounded-[3px]"
                  />
                )}

                <p className="text-xs text-[var(--mut)]">
                  Após enviar, você pode acompanhar o preparo ao vivo ou enviar o resumo no WhatsApp na aba Pedidos.
                </p>

                {errorMsg && (
                  <p role="alert" className="text-xs font-medium text-[var(--err)]">
                    {errorMsg}
                  </p>
                )}

                {!user ? (
                  <div className="border border-[var(--line)] bg-[var(--bg2)] p-4 space-y-3 rounded-[3px]">
                    <p className="text-xs text-[var(--mut)] leading-relaxed">
                      Entre com sua conta Google para enviar o pedido, acompanhar o preparo ao vivo e somar Pontos Brasa.
                    </p>
                    <button
                      type="button"
                      onClick={signIn}
                      className="w-full min-h-[44px] bg-[var(--ink)] text-[var(--bg)] text-sm font-semibold inline-flex items-center justify-center gap-2 rounded-[3px]"
                    >
                      <LogIn className="w-4 h-4" aria-hidden="true" />
                      <span>Entrar com Google</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting || !storeConfig.isOpen}
                    className="w-full min-h-[46px] bg-[var(--acc)] text-[var(--accink)] text-sm font-semibold rounded-[3px] disabled:opacity-50"
                  >
                    {submitting
                      ? 'Enviando pedido...'
                      : !storeConfig.isOpen
                        ? 'Loja fechada no momento'
                        : `Enviar pedido · ${formatBRL(cartTotal)}`}
                  </button>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Drawer Totals Footer */}
        {cartItems.length > 0 && (
          <div className="px-5 py-4 border-t border-[var(--line)] bg-[var(--bg)] space-y-1.5 text-sm">
            <div className="flex justify-between text-[var(--mut)]">
              <span>Subtotal</span>
              <span className="font-mono-num tabular-nums">{formatBRL(cartSubtotal)}</span>
            </div>
            {deliveryMode === 'entrega' && (
              <div className="flex justify-between text-[var(--mut)]">
                <span>Taxa de entrega</span>
                <span className="font-mono-num tabular-nums">{deliveryFee > 0 ? formatBRL(deliveryFee) : 'Grátis'}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold pt-1 border-t border-[var(--line)]">
              <span>Total</span>
              <span className="font-mono-num tabular-nums text-[var(--acc)]">{formatBRL(cartTotal)}</span>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
