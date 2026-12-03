import React, { useState } from 'react';
import { ArrowLeft, Award, CheckCircle2, Clock, LogIn, MessageCircle, RotateCcw, Star } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { STORE_INFO } from '../data/seedMenu';
import { Order, OrderStatus } from '../types';
import { formatBRL, formatDateTime, formatPaymentMethod, ORDER_STATUS_META } from '../utils/format';

const STEPS_DELIVERY: { key: OrderStatus; label: string }[] = [
  { key: 'received', label: 'Recebido' },
  { key: 'preparing', label: 'Na brasa' },
  { key: 'delivering', label: 'Em entrega' },
  { key: 'delivered', label: 'Entregue' },
];

const STEPS_PICKUP: { key: OrderStatus; label: string }[] = [
  { key: 'received', label: 'Recebido' },
  { key: 'preparing', label: 'Na brasa' },
  { key: 'ready', label: 'Pronto' },
  { key: 'delivered', label: 'Retirado' },
];

const ReviewBox: React.FC<{ order: Order }> = ({ order }) => {
  const { submitReview } = useApp();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await submitReview(order.id, rating, comment);
    } catch {
      // Error toast is surfaced by AppContext
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 pt-4 border-t border-[var(--line)] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--ink)]">
          Avalie seu pedido e fortaleça seu histórico de fidelidade
        </span>
        <div className="flex items-center gap-1" role="radiogroup" aria-label="Nota de 1 a 5 estrelas">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              aria-label={`${value} estrela${value > 1 ? 's' : ''}`}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[var(--acc)]"
            >
              <Star className={`w-5 h-5 ${value <= rating ? 'fill-current' : 'opacity-25'}`} />
            </button>
          ))}
        </div>
      </div>

      <textarea
        rows={2}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Conte como estava o ponto da carne, embalagem ou entrega..."
        className="w-full px-3 py-2 bg-[var(--bg)] border border-[var(--line)] text-sm rounded-[3px]"
      />

      <button
        type="submit"
        disabled={saving}
        className="min-h-[40px] px-4 py-2 bg-[var(--acc)] text-[var(--accink)] text-xs font-semibold rounded-[3px] disabled:opacity-50"
      >
        {saving ? 'Enviando avaliação...' : 'Enviar avaliação'}
      </button>
    </form>
  );
};

export const OrdersView: React.FC = () => {
  const { user, userProfile, orders, signIn, setActiveView, storeConfig, reorderOrder } = useApp();

  const myOrders = user ? orders.filter((o) => o.userId === user.uid) : [];

  const buildOrderWhatsAppHref = (order: Order) => {
    const itemsText = order.items
      .map((it) => `${it.quantity}x ${it.name} – ${formatBRL(it.price * it.quantity)}`)
      .join('\n');
    let text = `*Pedido ${order.orderNumber} – ${STORE_INFO.name}*\n`;
    text += `Cliente: ${order.customerName}\n`;
    text += `Tipo: ${order.mode === 'entrega' ? 'Entrega' : 'Retirada no balcão'}\n`;
    if (order.address) text += `Endereço: ${order.address}\n`;
    text += `Pagamento: ${order.paymentRef}\n\n${itemsText}\n`;
    if (order.note) text += `\nObs: ${order.note}\n`;
    text += `\n*Total: ${formatBRL(order.total)}*`;
    return `https://wa.me/${STORE_INFO.whatsapp}?text=${encodeURIComponent(text)}`;
  };

  return (
    <section className="max-w-[1080px] mx-auto px-5 py-10 space-y-8 min-h-[70vh]">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <div>
          <button
            type="button"
            onClick={() => setActiveView('store')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--mut)] hover:text-[var(--ink)] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Voltar ao cardápio</span>
          </button>
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">Meus pedidos</h1>
          <p className="text-sm text-[var(--mut)] mt-1">
            Acompanhamento em tempo real, resumo dos itens e avaliações pós-venda.
          </p>
        </div>

        {user && userProfile && (
          <div className="border border-[var(--line)] bg-[var(--bg2)] px-5 py-3.5 flex items-center gap-4 rounded-[3px]">
            <Award className="w-6 h-6 text-[var(--acc)] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-xs text-[var(--mut)]">Programa de Fidelidade</p>
              <p className="font-mono-num text-lg font-bold tabular-nums text-[var(--ink)]">
                {userProfile.loyaltyPoints} Pontos Brasa
              </p>
            </div>
          </div>
        )}
      </div>

      {!user ? (
        <div className="border border-[var(--line)] bg-[var(--bg2)] p-8 text-center space-y-4 max-w-lg mx-auto rounded-[3px]">
          <h2 className="font-display text-2xl font-bold">Entre para acompanhar seus pedidos</h2>
          <p className="text-sm text-[var(--mut)]">
            Faça login com sua conta Google para visualizar o status em tempo real, histórico e Pontos Brasa.
          </p>
          <button
            type="button"
            onClick={signIn}
            className="min-h-[44px] px-6 py-2.5 bg-[var(--acc)] text-[var(--accink)] text-sm font-semibold inline-flex items-center gap-2 rounded-[3px]"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>Entrar com Google</span>
          </button>
        </div>
      ) : myOrders.length === 0 ? (
        <div className="border border-[var(--line)] bg-[var(--bg2)] p-8 text-center space-y-3 rounded-[3px]">
          <p className="text-sm text-[var(--mut)]">Você ainda não realizou nenhum pedido com esta conta.</p>
          <button
            type="button"
            onClick={() => setActiveView('store')}
            className="min-h-[42px] px-5 py-2 bg-[var(--acc)] text-[var(--accink)] text-xs font-semibold rounded-[3px]"
          >
            Ver cardápio agora
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {myOrders.map((order) => {
            const meta = ORDER_STATUS_META[order.status];
            const steps = order.mode === 'entrega' ? STEPS_DELIVERY : STEPS_PICKUP;
            const currentIdx = steps.findIndex((s) => s.key === order.status);
            const isActive = order.status !== 'delivered' && order.status !== 'cancelled';

            return (
              <article key={order.id} className="border border-[var(--line)] bg-[var(--bg2)] p-5 md:p-6 space-y-4 rounded-[3px]">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-base font-bold text-[var(--ink)]">{order.orderNumber}</span>
                      <span className="text-xs text-[var(--mut)]">·</span>
                      <span className="text-xs text-[var(--mut)] font-mono-num">{formatDateTime(order.createdAt)}</span>
                      <span className="text-xs text-[var(--mut)]">·</span>
                      <span className="text-xs font-medium text-[var(--ink)]">
                        {order.mode === 'entrega' ? 'Entrega' : 'Retirada'}
                      </span>
                      <span className="text-xs text-[var(--mut)]">·</span>
                      <span className="text-xs font-medium text-[var(--ink)]">
                        {formatPaymentMethod(order.paymentMethod)}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--mut)] mt-1">
                      {meta.customerHint}
                      {isActive ? ` · Previsão: ${storeConfig.estimatedTime}` : ''}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--acc)]">
                      {order.status === 'delivered' ? (
                        <CheckCircle2 className="w-4 h-4 text-[var(--ok)]" aria-hidden="true" />
                      ) : (
                        <Clock className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>{meta.label}</span>
                    </span>
                    <div className="font-mono-num text-base font-bold tabular-nums mt-0.5">
                      {formatBRL(order.total)}
                    </div>
                  </div>
                </div>

                {/* Progress Steps */}
                {order.status !== 'cancelled' && (
                  <div className="grid grid-cols-4 gap-2 pt-2">
                    {steps.map((step, idx) => {
                      const reached = currentIdx >= idx;
                      return (
                        <div key={step.key} className="space-y-1.5">
                          <div
                            className={`h-1.5 w-full transition-colors ${
                              reached ? 'bg-[var(--acc)]' : 'bg-[var(--line)]'
                            }`}
                          />
                          <p
                            className={`text-[11px] font-medium truncate ${
                              reached ? 'text-[var(--ink)]' : 'text-[var(--mut)]'
                            }`}
                          >
                            {step.label}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Line Items */}
                <div className="pt-3 border-t border-[var(--line)] space-y-1 text-sm">
                  {order.items.map((item, i) => (
                    <div key={i} className="flex justify-between text-[var(--mut)]">
                      <span>
                        <strong className="font-mono-num text-[var(--ink)]">{item.quantity}x</strong> {item.name}
                      </span>
                      <span className="font-mono-num tabular-nums">{formatBRL(item.price * item.quantity)}</span>
                    </div>
                  ))}
                  {order.deliveryFee > 0 && (
                    <div className="flex justify-between text-xs text-[var(--mut)] pt-1">
                      <span>Taxa de entrega</span>
                      <span className="font-mono-num tabular-nums">{formatBRL(order.deliveryFee)}</span>
                    </div>
                  )}
                  {order.address && (
                    <p className="text-xs text-[var(--mut)] pt-2">
                      Entrega em: <span className="text-[var(--ink)]">{order.address}</span>
                    </p>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <p className="text-xs text-[var(--mut)]">
                      Pagamento: <span className="font-mono-num text-[var(--ink)]">{order.paymentRef}</span> ·{' '}
                      <span className={order.paymentStatus === 'paid' ? 'text-[var(--ok)] font-medium' : ''}>
                        {order.paymentStatus === 'paid' ? 'Pago' : 'Na entrega/balcão'}
                      </span>{' '}
                      · +{order.loyaltyPointsEarned} Pontos Brasa
                    </p>

                    <div className="flex items-center gap-2">
                      {isActive ? (
                        <a
                          href={buildOrderWhatsAppHref(order)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 min-h-[34px] px-3 border border-[var(--line)] text-xs font-medium text-[var(--ink)] hover:border-[var(--acc)] rounded-[3px]"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>WhatsApp</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => reorderOrder(order)}
                          className="inline-flex items-center gap-1.5 min-h-[34px] px-3 border border-[var(--acc)] text-xs font-semibold text-[var(--acc)] hover:bg-[var(--acc)] hover:text-[var(--accink)] rounded-[3px] transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Pedir novamente</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Post-sale Rating */}
                {order.status === 'delivered' && !order.reviewed && <ReviewBox order={order} />}
                {order.reviewed && (
                  <p className="text-xs font-medium text-[var(--ok)] pt-2 border-t border-[var(--line)]">
                    Avaliação registrada. Obrigado por escolher a Brasa & Brito!
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
