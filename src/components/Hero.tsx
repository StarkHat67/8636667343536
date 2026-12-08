import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, Flame, ShieldCheck, UtensilsCrossed, Zap } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { STORE_INFO } from '../config/restaurant';
import { useApp } from '../contexts/AppContext';

export const Hero: React.FC = () => {
  const {
    theme,
    toggleTheme,
    setIsCartOpen,
    pushPermission,
    enablePushNotifications,
    storeConfig,
  } = useApp();

  const [imgError, setImgError] = useState(false);
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const parallaxY = useTransform(scrollYProgress, [0, 1], [0, 56]);
  const parallaxScale = useTransform(scrollYProgress, [0, 1], [1, 1.1]);
  const textParallaxY = useTransform(scrollYProgress, [0, 1], [0, -18]);

  const embers = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        left: `${6 + ((i * 5.2) % 88)}%`,
        size: i % 3 === 0 ? 5 : i % 2 === 0 ? 3.5 : 2.5,
        duration: 3.4 + (i % 5) * 0.75,
        delay: (i % 6) * 0.45,
        driftX: (i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 6),
      })),
    [],
  );

  const pillars = [
    {
      icon: Flame,
      title: 'Carne Fresca Todo Dia',
      desc: 'Blend selecionado e prensado na chapa na hora, nunca congelado.',
    },
    {
      icon: Zap,
      title: 'Entrega Rápida',
      desc: `Embalagem térmica direto para sua mesa em ${storeConfig.estimatedTime}.`,
    },
    {
      icon: ShieldCheck,
      title: 'Sabor de Assinatura',
      desc: 'Pão brioche selado na manteiga e molhos autorais da cozinha.',
    },
  ];

  return (
    <section ref={heroRef} id="inicio" className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-5 pb-12 space-y-5">
      <div className="rounded-2xl overflow-hidden border border-[var(--line)] bg-[#0A0908] text-[#F7F3EC]">
        <div className="relative h-[320px] sm:h-[420px] md:h-[500px] overflow-hidden bg-[#080706]">
          {/* Ambient pulsing firelight glow */}
          <motion.div
            aria-hidden="true"
            animate={{ opacity: [0.35, 0.75, 0.35], scale: [0.96, 1.06, 0.96] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(255,106,0,0.28),transparent_60%)] pointer-events-none"
          />

          {/* Floating + scroll-linked exploded burger */}
          <motion.div
            style={{ y: parallaxY, scale: parallaxScale }}
            className="w-full h-full will-change-transform"
          >
            <motion.div
              initial={{ opacity: 0, scale: 1.08 }}
              animate={{
                opacity: 1,
                scale: [1.02, 1.05, 1.02],
                y: [-10, 10, -10],
              }}
              transition={{
                opacity: { duration: 0.7, ease: [0.16, 1, 0.3, 1] },
                scale: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' },
                y: { duration: 4.4, repeat: Infinity, ease: 'easeInOut' },
              }}
              className="w-full h-full will-change-transform"
            >
              {!imgError ? (
                <img
                  src={STORE_INFO.heroImage}
                  alt={STORE_INFO.heroImageAlt}
                  fetchPriority="high"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-sm uppercase tracking-[0.16em] text-[#9F968C]">
                  {STORE_INFO.name}
                </div>
              )}
            </motion.div>
          </motion.div>

          {/* Rising ember sparks */}
          <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
            {embers.map((mote) => (
              <motion.span
                key={mote.id}
                style={{ left: mote.left, width: mote.size, height: mote.size }}
                initial={{ y: 16, opacity: 0 }}
                animate={{
                  y: [16, -240, -480],
                  x: [0, mote.driftX, mote.driftX * -0.5],
                  opacity: [0, 0.95, 0],
                  scale: [0.65, 1.2, 0.35],
                }}
                transition={{
                  duration: mote.duration,
                  delay: mote.delay,
                  repeat: Infinity,
                  ease: 'easeOut',
                }}
                className="absolute bottom-0 rounded-full bg-[#FF8A2B] shadow-[0_0_12px_2px_rgba(255,106,0,0.9)]"
              />
            ))}
          </div>

          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#0A0908] via-[#0A0908]/70 to-transparent pointer-events-none" />
        </div>

        <motion.div
          style={{ y: textParallaxY }}
          className="px-6 sm:px-10 pb-8 sm:pb-10 pt-1 grid grid-cols-1 lg:grid-cols-[1.25fr_0.75fr] gap-6 items-end"
        >
          <div className="space-y-4">
            <motion.div
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--acc)]"
            >
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{STORE_INFO.eyebrow}</span>
            </motion.div>

            <h1
              className="font-display font-extrabold uppercase tracking-tight leading-[0.94] text-[clamp(2.6rem,5.8vw,4.9rem)] text-[#F7F3EC] overflow-hidden"
              style={{ textWrap: 'balance' }}
            >
              <motion.span
                initial={{ opacity: 0, y: 36 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="block"
              >
                {STORE_INFO.taglinePrefix}
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 36 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="block text-[var(--acc)]"
              >
                {STORE_INFO.taglineEmphasis}.
              </motion.span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className="text-[#A89E93] text-sm sm:text-base max-w-[52ch] leading-relaxed"
            >
              {STORE_INFO.description}
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col lg:items-end gap-4"
          >
            <div className="flex flex-wrap items-center gap-3">
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setIsCartOpen(true)}
                className="group inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 bg-[var(--acc)] text-[var(--accink)] text-sm font-bold rounded-full hover:brightness-110 transition-all whitespace-nowrap shrink-0"
              >
                <span>Pedir agora</span>
                <ArrowRight
                  className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-200"
                  aria-hidden="true"
                />
              </motion.button>

              <motion.a
                href="#cardapio"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 border border-[#352E28] bg-[#161311] text-[#F7F3EC] text-sm font-semibold rounded-full hover:border-[var(--acc)] transition-colors whitespace-nowrap shrink-0"
              >
                <UtensilsCrossed className="w-4 h-4 text-[var(--acc)]" aria-hidden="true" />
                <span>Ver cardápio</span>
              </motion.a>
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#9F968C]">
              <span className={!storeConfig.isOpen ? 'text-[var(--warn)] font-medium' : 'text-[#E5DDD2]'}>
                {storeConfig.isOpen ? 'Aberto agora' : 'Fechado no momento'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{storeConfig.estimatedTime}</span>
              <span aria-hidden="true">·</span>
              <button type="button" onClick={toggleTheme} className="hover:text-[#F7F3EC] underline underline-offset-2">
                {theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
              </button>
              {pushPermission !== 'granted' && pushPermission !== 'unsupported' && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={enablePushNotifications}
                    className="hover:text-[#F7F3EC] underline underline-offset-2"
                  >
                    Ativar notificações
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-2xl border border-[var(--line)] bg-[var(--bg2)] p-6 md:p-7 space-y-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight">
              Por que {STORE_INFO.name}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--mut)]">
              Feito na brasa para quem não aceita lanche comum.
            </p>
          </div>
          <span className="text-xs font-mono-num uppercase tracking-[0.14em] text-[var(--mut)]">
            {STORE_INFO.city}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {pillars.map(({ icon: Icon, title, desc }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4 }}
              className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-4 sm:p-5 flex items-start gap-3.5 hover:border-[var(--acc)]/55 transition-colors"
            >
              <div className="w-10 h-10 rounded-lg bg-[var(--bg2)] border border-[var(--line)] flex items-center justify-center shrink-0 text-[var(--acc)]">
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[var(--ink)]">{title}</h3>
                <p className="text-xs text-[var(--mut)] mt-1 leading-relaxed">{desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </section>
  );
};
