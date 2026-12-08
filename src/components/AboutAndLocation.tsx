import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Flame, Star } from 'lucide-react';
import { animate, motion, useInView } from 'motion/react';
import { STORE_INFO } from '../config/restaurant';
import { useApp } from '../contexts/AppContext';
import { formatBRL, formatDateTime } from '../utils/format';

const PROCESS_TILES = [
  {
    code: '01',
    label: 'Chapa a 286°C',
    img: '/src/assets/images/cta_smashed_burger_1796768691225.jpg',
  },
  {
    code: '02',
    label: 'Smash na Hora',
    img: '/src/assets/images/menu_burger_classico.webp',
  },
  {
    code: '03',
    label: 'Cheddar Duplo',
    img: '/src/assets/images/menu_burger_bacon.webp',
  },
  {
    code: '04',
    label: 'Brasa & Fumaça',
    img: '/src/assets/images/menu_charcoal_burger_1796768691064.jpg',
  },
];

const CTA_EMBERS = [
  { id: 1, left: '52%', size: 4, duration: 3.4, delay: 0.1, drift: 10 },
  { id: 2, left: '61%', size: 5, duration: 4.1, delay: 0.7, drift: -14 },
  { id: 3, left: '68%', size: 3, duration: 3.1, delay: 1.4, drift: 8 },
  { id: 4, left: '74%', size: 6, duration: 4.6, delay: 0.4, drift: -10 },
  { id: 5, left: '80%', size: 4, duration: 3.7, delay: 1.8, drift: 14 },
  { id: 6, left: '86%', size: 5, duration: 4.3, delay: 1.0, drift: -12 },
  { id: 7, left: '91%', size: 3, duration: 3.2, delay: 2.1, drift: 9 },
  { id: 8, left: '57%', size: 4, duration: 3.9, delay: 2.5, drift: -8 },
];

const AnimatedMetric: React.FC<{
  target: number;
  suffix?: string;
  decimals?: number;
}> = ({ target, suffix = '', decimals = 0 }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, target, {
      duration: 1.35,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplay(latest),
    });
    return () => controls.stop();
  }, [inView, target]);

  const formatted = decimals > 0 ? display.toFixed(decimals) : Math.round(display).toString();
  return (
    <span ref={ref}>
      {formatted}
      {suffix}
    </span>
  );
};

export const AboutAndLocation: React.FC = () => {
  const { storeConfig, reviews, setIsCartOpen } = useApp();

  const avgNumeric =
    reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 4.9;
  const avgRating = avgNumeric.toFixed(1);

  return (
    <>
      <section id="sobre" className="border-t border-[var(--line)] py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-10">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-2xl border border-[var(--line)] bg-[var(--bg2)] p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-8 items-center"
          >
            <div className="relative aspect-[4/3] lg:aspect-[4/5] rounded-xl overflow-hidden border border-[var(--line)] bg-[#0A0908]">
              <motion.img
                src={STORE_INFO.storyImage}
                alt="Hambúrguer artesanal com bacon crocante e cheddar"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                animate={{ scale: [1, 1.045, 1] }}
                transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
                className="w-full h-full object-cover"
              />
              <motion.div
                aria-hidden="true"
                animate={{ opacity: [0.35, 0.7, 0.35] }}
                transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#FF6A00]/25 via-[#0A0908]/45 to-transparent pointer-events-none"
              />
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-mono-num uppercase tracking-[0.16em] text-[var(--acc)]">
                  <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Nossa História</span>
                </div>
                <h2
                  className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight leading-[0.96]"
                  style={{ textWrap: 'balance' }}
                >
                  {STORE_INFO.about.title}
                </h2>
              </div>

              <p className="text-[var(--mut)] text-sm sm:text-base leading-relaxed max-w-[56ch]">
                {STORE_INFO.about.text}
              </p>

              <ul className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
                {STORE_INFO.about.perks.map(([label, value], idx) => (
                  <motion.li
                    key={label}
                    initial={{ opacity: 0, x: -12 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.35, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                    className="py-3 flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="text-[var(--mut)]">{label}</span>
                    <strong className="text-[var(--ink)] font-semibold text-right">{value}</strong>
                  </motion.li>
                ))}
              </ul>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-8 items-center">
            <div className="grid grid-cols-2 gap-3.5">
              {PROCESS_TILES.map((tile, idx) => (
                <motion.div
                  key={tile.code}
                  initial={{ opacity: 0, y: 20, scale: 0.96 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.4, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -4 }}
                  className="group relative aspect-[16/10] rounded-xl overflow-hidden border border-[var(--line)] hover:border-[var(--acc)]/60 bg-[#0A0908] transition-colors"
                >
                  <img
                    src={tile.img}
                    alt={tile.label}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.08] transition-transform duration-500 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A0908]/90 via-[#0A0908]/20 to-transparent pointer-events-none" />
                  <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2 text-xs text-[#F7F3EC]">
                    <span className="font-semibold tracking-tight">{tile.label}</span>
                    <span className="font-mono-num text-[11px] text-[var(--acc)]">{tile.code}</span>
                  </div>
                </motion.div>
              ))}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-2xl border border-[var(--line)] bg-[var(--bg2)] p-6 sm:p-8 grid grid-cols-3 lg:grid-cols-1 gap-6 divide-y-0 lg:divide-y divide-[var(--line)]"
            >
              <div className="space-y-1">
                <div className="font-display text-4xl sm:text-5xl font-extrabold text-[var(--acc)] tabular-nums leading-none">
                  <AnimatedMetric target={286} suffix="°" />
                </div>
                <p className="text-xs sm:text-sm text-[var(--mut)]">Temperatura da chapa</p>
              </div>
              <div className="space-y-1 lg:pt-5">
                <div className="font-display text-4xl sm:text-5xl font-extrabold text-[var(--ink)] tabular-nums leading-none">
                  <AnimatedMetric target={100} suffix="%" />
                </div>
                <p className="text-xs sm:text-sm text-[var(--mut)]">Blend fresco diário</p>
              </div>
              <div className="space-y-1 lg:pt-5">
                <div className="font-display text-4xl sm:text-5xl font-extrabold text-[var(--ink)] tabular-nums leading-none">
                  <AnimatedMetric target={avgNumeric} decimals={1} suffix="★" />
                </div>
                <p className="text-xs sm:text-sm text-[var(--mut)]">
                  {reviews.length > 0 ? `${reviews.length} avaliações` : 'Nota dos clientes'}
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="border-t border-[var(--line)] py-14">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
            <div className="flex flex-wrap items-baseline justify-between gap-4 mb-8">
              <div>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight">
                  Quem já provou recomenda
                </h2>
                <p className="text-[var(--mut)] text-sm mt-1">
                  Avaliações verificadas de pedidos entregues recentemente.
                </p>
              </div>
              <div className="flex items-center gap-2 text-sm text-[var(--mut)] font-mono-num tabular-nums">
                <Star className="w-4 h-4 text-[var(--acc)] fill-current" aria-hidden="true" />
                <strong className="text-[var(--ink)]">{avgRating}</strong>
                <span aria-hidden="true">·</span>
                <span>
                  {reviews.length} {reviews.length === 1 ? 'avaliação' : 'avaliações'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {reviews.slice(0, 6).map((rev, idx) => (
                <motion.article
                  key={rev.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-xl border border-[var(--line)] bg-[var(--bg2)] p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--ink)] truncate">{rev.authorName}</span>
                    <div className="flex items-center gap-0.5 text-[var(--acc)]" aria-label={`${rev.rating} de 5 estrelas`}>
                      {Array.from({ length: 5 }).map((_, starIdx) => (
                        <Star
                          key={starIdx}
                          className={`w-3.5 h-3.5 ${starIdx < rev.rating ? 'fill-current' : 'opacity-25'}`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                  </div>
                  {rev.comment && <p className="text-sm text-[var(--mut)] leading-relaxed">{rev.comment}</p>}
                  <p className="text-xs text-[var(--mut)] font-mono-num">{formatDateTime(rev.createdAt)}</p>
                </motion.article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section id="local" className="border-t border-[var(--line)] py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight">
                Atendimento & Entrega
              </h2>
              <p className="text-[var(--mut)] mt-2 mb-6 text-sm sm:text-base">
                Delivery próprio embalado para manter o ponto e atendimento direto no balcão.
              </p>
              <ul className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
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
                  <strong className="font-mono-num text-[var(--ink)] font-semibold text-right">
                    {storeConfig.estimatedTime}
                  </strong>
                </li>
              </ul>
            </div>

            <ul className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)] self-start">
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

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="group relative rounded-2xl overflow-hidden border border-[var(--line)] bg-[#0A0908] min-h-[290px] sm:min-h-[350px] flex items-end"
          >
            {/* Slow breathing Ken Burns motion on the sizzling smash burger */}
            <motion.img
              src={STORE_INFO.ctaBannerImage}
              alt="Hambúrguer duplo saindo da chapa com cheddar derretido"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              animate={{ scale: [1.02, 1.09, 1.02] }}
              transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />

            {/* Pulsing firelight heat glow */}
            <motion.div
              aria-hidden="true"
              animate={{ opacity: [0.35, 0.72, 0.35] }}
              transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 74% 55%, rgba(255,112,20,0.28) 0%, rgba(255,70,0,0.08) 42%, transparent 72%)',
              }}
            />

            {/* Diagonal firelight shimmer sweep */}
            <motion.div
              aria-hidden="true"
              initial={{ x: '-110%' }}
              animate={{ x: ['-110%', '220%'] }}
              transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 3.2, ease: 'easeInOut' }}
              className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 skew-x-[-20deg] bg-gradient-to-r from-transparent via-amber-200/18 to-transparent"
            />

            {/* Rising glowing ember sparks */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              {CTA_EMBERS.map((ember) => (
                <motion.span
                  key={ember.id}
                  style={{
                    left: ember.left,
                    bottom: '6%',
                    width: ember.size,
                    height: ember.size,
                  }}
                  animate={{
                    y: [0, -180, -240],
                    x: [0, ember.drift, ember.drift * 1.4],
                    opacity: [0, 0.9, 0],
                    scale: [0.6, 1.15, 0.3],
                  }}
                  transition={{
                    duration: ember.duration,
                    delay: ember.delay,
                    repeat: Infinity,
                    ease: 'easeOut',
                  }}
                  className="absolute rounded-full bg-[#FFB347] shadow-[0_0_10px_2px_rgba(255,106,0,0.85)]"
                />
              ))}
            </div>

            <div className="absolute inset-0 bg-gradient-to-r from-[#0A0908]/95 via-[#0A0908]/75 to-[#0A0908]/20 pointer-events-none" />

            <motion.div
              initial={{ opacity: 0, x: -16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.48, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 p-7 sm:p-10 max-w-[600px] space-y-4"
            >
              <p className="text-xs font-mono-num uppercase tracking-[0.16em] text-[var(--acc)]">
                Direto da brasa
              </p>
              <h2
                className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight leading-[0.96] text-[#F7F3EC]"
                style={{ textWrap: 'balance' }}
              >
                Bateu a fome? Chegamos em {storeConfig.estimatedTime}.
              </h2>
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setIsCartOpen(true)}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 bg-[var(--acc)] text-[var(--accink)] text-sm font-bold rounded-full shadow-[0_10px_26px_-10px_rgba(255,106,0,0.85)] hover:brightness-110 transition-all"
              >
                <span>Fazer pedido agora</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </motion.button>
            </motion.div>
          </motion.div>
        </div>
      </section>
    </>
  );
};
