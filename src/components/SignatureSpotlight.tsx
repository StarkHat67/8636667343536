import React, { useMemo, useState } from 'react';
import { ArrowRight, Award, Flame, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { STORE_INFO } from '../config/restaurant';
import { useApp } from '../contexts/AppContext';
import { formatBRL } from '../utils/format';

export const SignatureSpotlight: React.FC = () => {
  const { products, reviews, addToCart } = useApp();
  const [imgErr, setImgErr] = useState(false);

  const featured = useMemo(() => {
    const active = products.filter((p) => !p.off);
    return (
      active.find((p) => p.tag?.toLowerCase().includes('mais pedido')) ||
      active.find((p) => p.cat === 'burgers') ||
      active[0]
    );
  }, [products]);

  if (!featured) return null;

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '4.9';

  return (
    <section id="destaque" className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-12">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-2xl border border-[var(--line)] bg-[var(--bg2)] p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-8 items-stretch overflow-hidden"
      >
        <div className="flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--acc)]">
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Nossa Assinatura</span>
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight leading-none text-[var(--ink)]">
                {featured.name}
              </h2>
              <span className="font-mono-num text-2xl sm:text-3xl font-bold text-[var(--acc)] tabular-nums">
                {formatBRL(featured.price)}
              </span>
            </div>

            <p className="text-sm sm:text-base text-[var(--mut)] leading-relaxed max-w-[48ch]">
              {featured.desc}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono-num uppercase tracking-[0.1em] text-[var(--mut)]">
              <span>Blend na brasa</span>
              <span aria-hidden="true">·</span>
              <span>Cheddar duplo</span>
              <span aria-hidden="true">·</span>
              <span>Brioche selado</span>
              <span aria-hidden="true">·</span>
              <span>Molho da casa</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-[var(--line)]">
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => addToCart(featured)}
              className="group inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 bg-[var(--acc)] text-[var(--accink)] text-sm font-bold rounded-full hover:brightness-110 transition-all whitespace-nowrap shrink-0"
            >
              <span>Adicionar ao pedido</span>
              <ArrowRight
                className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-200"
                aria-hidden="true"
              />
            </motion.button>

            <a
              href="#cardapio"
              className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--mut)] hover:text-[var(--ink)] transition-colors"
            >
              Ver cardápio completo
            </a>
          </div>
        </div>

        <div className="flex flex-col gap-4 justify-between">
          <motion.div
            whileHover={{ scale: 1.015 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="relative aspect-[16/10] rounded-xl overflow-hidden border border-[var(--line)] bg-[#0A0908]"
          >
            {featured.img && !imgErr ? (
              <>
                <motion.img
                  src={featured.img}
                  alt={featured.name}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImgErr(true)}
                  animate={{ scale: [1, 1.035, 1] }}
                  transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-full h-full object-cover will-change-transform"
                />
                <motion.div
                  aria-hidden="true"
                  animate={{ x: ['-120%', '220%'] }}
                  transition={{ duration: 4.5, repeat: Infinity, repeatDelay: 3, ease: 'easeInOut' }}
                  className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-[-20deg] pointer-events-none"
                />
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs uppercase tracking-[0.16em] text-[#9F968C]">
                {STORE_INFO.name}
              </div>
            )}
          </motion.div>

          <ul className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)] text-xs sm:text-sm">
            <li className="py-2.5 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-[var(--mut)]">
                <Flame className="w-4 h-4 text-[var(--acc)]" aria-hidden="true" />
                <span>100% Blend fresco preparado na casa</span>
              </span>
              <span className="font-mono-num text-xs text-[var(--ink)] font-semibold">Diário</span>
            </li>
            <li className="py-2.5 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-[var(--mut)]">
                <Award className="w-4 h-4 text-[var(--acc)]" aria-hidden="true" />
                <span>Chapa em alta temperatura (crosta smash)</span>
              </span>
              <span className="font-mono-num text-xs text-[var(--ink)] font-semibold">286°C</span>
            </li>
            <li className="py-2.5 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-[var(--mut)]">
                <Star className="w-4 h-4 text-[var(--acc)] fill-current" aria-hidden="true" />
                <span>Avaliação dos clientes</span>
              </span>
              <span className="font-mono-num text-xs text-[var(--ink)] font-semibold tabular-nums">
                {avgRating} / 5.0
              </span>
            </li>
          </ul>
        </div>
      </motion.div>
    </section>
  );
};
