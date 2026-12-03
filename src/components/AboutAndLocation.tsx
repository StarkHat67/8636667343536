import React from 'react';
import { Star } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { STORE_INFO } from '../data/seedMenu';
import { formatBRL, formatDateTime } from '../utils/format';

export const AboutAndLocation: React.FC = () => {
  const { storeConfig, reviews } = useApp();

  const avgRating =
    reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;

  return (
    <>
      {/* Sobre nós */}
      <section id="sobre" className="border-t border-[var(--line)] py-14">
        <div className="max-w-[1080px] mx-auto px-5 grid grid-cols-1 md:grid-cols-2 gap-10">
          <div>
            <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight" style={{ textWrap: 'balance' }}>
              {STORE_INFO.about.title}
            </h2>
            <p className="mt-4 text-[var(--mut)] text-base leading-relaxed">{STORE_INFO.about.text}</p>
          </div>

          <ul className="divide-y divide-[var(--line)]">
            {STORE_INFO.about.perks.map(([label, value]) => (
              <li key={label} className="py-3.5 flex items-center justify-between gap-4 text-sm">
                <span className="text-[var(--mut)]">{label}</span>
                <strong className="text-[var(--ink)] font-semibold text-right">{value}</strong>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Avaliações Pós-Venda */}
      {reviews.length > 0 && (
        <section className="border-t border-[var(--line)] py-14">
          <div className="max-w-[1080px] mx-auto px-5">
            <div className="flex flex-wrap items-baseline justify-between gap-4 mb-8">
              <div>
                <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
                  Quem já provou recomenda
                </h2>
                <p className="text-[var(--mut)] text-sm mt-1">
                  Avaliações verificadas de pedidos entregues recentemente.
                </p>
              </div>
              <div className="flex items-center gap-2 text-sm text-[var(--mut)] font-mono-num tabular-nums">
                <Star className="w-4 h-4 text-[var(--acc)] fill-current" aria-hidden="true" />
                <strong className="text-[var(--ink)]">{avgRating.toFixed(1)}</strong>
                <span aria-hidden="true">·</span>
                <span>
                  {reviews.length} {reviews.length === 1 ? 'avaliação' : 'avaliações'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {reviews.slice(0, 6).map((rev) => (
                <article key={rev.id} className="border-t border-[var(--line)] pt-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--ink)] truncate">{rev.authorName}</span>
                    <div className="flex items-center gap-0.5 text-[var(--acc)]" aria-label={`${rev.rating} de 5 estrelas`}>
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`w-3.5 h-3.5 ${idx < rev.rating ? 'fill-current' : 'opacity-25'}`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                  </div>
                  {rev.comment && <p className="text-sm text-[var(--mut)] leading-relaxed">{rev.comment}</p>}
                  <p className="text-xs text-[var(--mut)] font-mono-num">{formatDateTime(rev.createdAt)}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Localização & Atendimento */}
      <section id="local" className="border-t border-[var(--line)] py-14">
        <div className="max-w-[1080px] mx-auto px-5 grid grid-cols-1 md:grid-cols-2 gap-10">
          <div>
            <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight">Atendimento</h2>
            <p className="text-[var(--mut)] mt-2 mb-6 text-sm md:text-base">
              Trabalhamos com delivery próprio e atendimento no local.
            </p>
            <ul className="divide-y divide-[var(--line)]">
              <li className="py-3.5 flex items-center justify-between gap-4 text-sm">
                <span className="text-[var(--mut)]">Taxa de entrega</span>
                <strong className="font-mono-num text-[var(--ink)] font-semibold text-right">
                  {formatBRL(storeConfig.deliveryFee)}
                  {storeConfig.freeDeliveryThreshold > 0
                    ? ` (grátis acima de ${formatBRL(storeConfig.freeDeliveryThreshold)})`
                    : ''}
                </strong>
              </li>
              <li className="py-3.5 flex items-center justify-between gap-4 text-sm">
                <span className="text-[var(--mut)]">Regiões atendidas</span>
                <strong className="text-[var(--ink)] font-semibold text-right">{STORE_INFO.deliveryAreas}</strong>
              </li>
              <li className="py-3.5 flex items-center justify-between gap-4 text-sm">
                <span className="text-[var(--mut)]">Tempo médio</span>
                <strong className="text-[var(--ink)] font-semibold text-right">{storeConfig.estimatedTime}</strong>
              </li>
            </ul>
          </div>

          <ul className="divide-y divide-[var(--line)] self-start">
            <li className="py-3.5 flex items-start justify-between gap-4 text-sm">
              <span className="text-[var(--mut)]">Endereço</span>
              <strong className="text-[var(--ink)] font-semibold text-right">
                {STORE_INFO.address}
                <br />
                {STORE_INFO.city}
              </strong>
            </li>
            {STORE_INFO.hours.map(([days, time]) => (
              <li key={days} className="py-3.5 flex items-center justify-between gap-4 text-sm">
                <span className="text-[var(--mut)]">{days}</span>
                <strong className="text-[var(--ink)] font-semibold text-right font-mono-num">{time}</strong>
              </li>
            ))}
            <li className="py-3.5 flex items-center justify-between gap-4 text-sm">
              <span className="text-[var(--mut)]">No local</span>
              <strong className="text-[var(--ink)] font-semibold text-right">{STORE_INFO.dineInNote}</strong>
            </li>
            <li className="py-3.5 flex items-center justify-between gap-4 text-sm">
              <span className="text-[var(--mut)]">Mapa</span>
              <a
                href={STORE_INFO.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--acc)] hover:underline"
              >
                Abrir no Google Maps
              </a>
            </li>
          </ul>
        </div>
      </section>
    </>
  );
};
