import React, { useEffect, useState } from 'react';
import { Banknote, Check, Copy, CreditCard, ExternalLink, MessageCircle, Trash2, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { GuestCustomerInfo } from '../types';
import { formatBRL } from '../utils/format';
import { buildWhatsAppOrderMessage, buildWhatsAppOrderUrl } from '../utils/whatsapp';

const GUEST_STORAGE_KEY = 'bb_guest_info';

interface WhatsAppReceipt {
  orderNumber: string;
  url: string;
  message: string;
  total: number;
}

export const CartDrawer: React.FC = () => {
  const {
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
    clearCart,
    placeOrder,
    storeConfig,
    pushToast,
  } = useApp();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [payMethod, setPayMethod] = useState<'card_delivery' | 'cash'>('card_delivery');
  const [cashChangeFor, setCashChangeFor] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [whatsAppReceipt, setWhatsAppReceipt] = useState<WhatsAppReceipt | null>(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  // Prefill from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(GUEST_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<GuestCustomerInfo>;
        if (parsed.customerName) setCustomerName((prev) => prev || parsed.customerName || '');
        if (parsed.phone) setPhone((prev) => prev || parsed.phone || '');
        if (parsed.address) setAddress((prev) => prev || parsed.address || '');
      }
    } catch {
      // Ignore malformed cache
    }
  }, []);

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

  const persistGuestInfo = () => {
    try {
      const info: GuestCustomerInfo = {
        customerName: customerName.trim(),
        phone: phone.trim(),
        address: address.trim(),
      };
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(info));
    } catch {
      // Ignore storage quota errors
    }
  };

  const buildPaymentLabel = () => {
    if (payMethod === 'card_delivery') {
      return deliveryMode === 'entrega' ? 'Maquininha na entrega' : 'Maquininha no balcão';
    }
    return cashChangeFor.trim()
      ? `Dinheiro (troco p/ ${cashChangeFor.trim()})`
      : 'Dinheiro sem troco';
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!storeConfig.isOpen) {
      setErrorMsg('A loja está fechada para novos pedidos no momento.');
      return;
    }
    if (!customerName.trim()) {
      setErrorMsg('Informe seu nome para identificar o pedido.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 8) {
      setErrorMsg('Informe seu telefone ou WhatsApp com DDD para contato.');
      return;
    }
    if (deliveryMode === 'entrega' && !address.trim()) {
      setErrorMsg('Informe o endereço completo para entrega.');
      return;
    }

    persistGuestInfo();
    setSubmitting(true);

    try {
      const savedOrder = await placeOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        mode: deliveryMode,
        address: deliveryMode === 'entrega' ? address.trim() : '',
        note: note.trim(),
        paymentMethod: payMethod,
        paymentStatus: 'pending',
        paymentRef: buildPaymentLabel(),
      });

      const payload = {
        orderNumber: savedOrder.orderNumber,
        customerName: savedOrder.customerName,
        phone: phone.trim(),
        mode: savedOrder.mode,
        address: savedOrder.address,
        note: note.trim(),
        paymentMethod: savedOrder.paymentMethod,
        paymentRef: savedOrder.paymentRef,
        items: savedOrder.items,
        subtotal: savedOrder.subtotal,
        deliveryFee: savedOrder.deliveryFee,
        total: savedOrder.total,
      };

      const url = buildWhatsAppOrderUrl(payload);
      const message = buildWhatsAppOrderMessage(payload);
      setWhatsAppReceipt({
        orderNumber: savedOrder.orderNumber,
        url,
        message,
        total: savedOrder.total,
      });
      setCopiedReceipt(false);
      pushToast(`Pedido ${savedOrder.orderNumber} pronto`, 'Toque em "Abrir WhatsApp agora" para enviar à cozinha.', 'ok');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível gerar o pedido.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyReceipt = async () => {
    if (!whatsAppReceipt) return;
    try {
      await navigator.clipboard.writeText(whatsAppReceipt.message);
      setCopiedReceipt(true);
      pushToast('Resumo copiado', 'Texto do pedido copiado para a área de transferência.', 'ok');
    } catch {
      pushToast('Não foi possível copiar', 'Use o botão Abrir WhatsApp abaixo.', 'warn');
    }
  };

  const finishWhatsAppReceipt = () => {
    clearCart();
    setNote('');
    setCashChangeFor('');
    setWhatsAppReceipt(null);
    setIsCartOpen(false);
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
          ) : whatsAppReceipt ? (
            <div className="border border-[var(--line)] bg-[var(--bg2)] p-5 space-y-4 rounded-[3px]">
              <div className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--ok)]">
                  Pedido {whatsAppReceipt.orderNumber} pronto
                </span>
                <h3 className="font-display text-2xl font-bold">
                  Enviar pelo WhatsApp · {formatBRL(whatsAppReceipt.total)}
                </h3>
                <p className="text-xs text-[var(--mut)] leading-relaxed">
                  Toque no botão abaixo para abrir o WhatsApp com todos os itens, endereço e forma de pagamento preenchidos.
                </p>
              </div>

              <pre className="whitespace-pre-wrap text-xs font-mono-num bg-[var(--bg)] border border-[var(--line)] p-3.5 rounded-[3px] text-[var(--ink)] max-h-56 overflow-y-auto">
                {whatsAppReceipt.message}
              </pre>

              <div className="space-y-2.5">
                <a
                  href={whatsAppReceipt.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[46px] px-4 bg-[var(--acc)] text-[var(--accink)] text-sm font-semibold rounded-[3px] inline-flex items-center justify-center gap-2 hover:opacity-95"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Abrir WhatsApp agora</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCopyReceipt}
                    className="min-h-[40px] px-3 border border-[var(--line)] text-xs font-medium rounded-[3px] inline-flex items-center justify-center gap-1.5 hover:border-[var(--acc)]"
                  >
                    {copiedReceipt ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[var(--ok)]" aria-hidden="true" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copiar resumo</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setWhatsAppReceipt(null)}
                    className="min-h-[40px] px-3 border border-[var(--line)] text-xs font-medium rounded-[3px] hover:border-[var(--ink)]"
                  >
                    Editar pedido
                  </button>
                </div>

                <button
                  type="button"
                  onClick={finishWhatsAppReceipt}
                  className="w-full min-h-[38px] text-xs text-[var(--mut)] hover:text-[var(--ink)] underline underline-offset-2"
                >
                  Já enviei — limpar sacola
                </button>
              </div>
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-5">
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

              <div className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Seu nome *"
                    autoComplete="name"
                    className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg2)] border border-[var(--line)] text-sm text-[var(--ink)] placeholder:text-[var(--mut)] rounded-[3px]"
                  />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="WhatsApp com DDD *"
                    autoComplete="tel"
                    className="w-full min-h-[42px] px-3 py-2 bg-[var(--bg2)] border border-[var(--line)] text-sm text-[var(--ink)] placeholder:text-[var(--mut)] rounded-[3px]"
                  />
                </div>
                {deliveryMode === 'entrega' && (
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Endereço de entrega (Rua, nº, bairro) *"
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

                {errorMsg && (
                  <p role="alert" className="text-xs font-medium text-[var(--err)]">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || !storeConfig.isOpen}
                  className="w-full min-h-[46px] bg-[var(--acc)] text-[var(--accink)] text-sm font-semibold inline-flex items-center justify-center gap-2 rounded-[3px] disabled:opacity-50"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {submitting
                      ? 'Gerando pedido...'
                      : !storeConfig.isOpen
                        ? 'Loja fechada no momento'
                        : `Pedir pelo WhatsApp · ${formatBRL(cartTotal)}`}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>

        {cartItems.length > 0 && !whatsAppReceipt && (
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
