import { motion } from 'framer-motion';
import { ArrowRight, Heart, Sparkles } from 'lucide-react';
import type { SiteContent } from '../../types/birthday';

interface Exp07FinaleProps {
  content: SiteContent;
  onFireworkPulse: () => void;
  onNext: () => void;
}

export function Exp07Finale({ content, onFireworkPulse, onNext }: Exp07FinaleProps) {
  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center justify-center min-h-[68vh] text-center px-2">
      <div className="h-32 sm:h-40 pointer-events-none" aria-hidden="true" />

      <motion.div
        initial={{ opacity: 0, y: 22, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        className="royal-glass-elevated rounded-3xl p-8 sm:p-12 md:p-14 w-full flex flex-col items-center"
      >
        <p className="text-xs text-[#D43D75] tracking-[0.16em] mb-3.5 font-semibold uppercase">
          Experience 07 · The Grand Finale From Benjamin
        </p>

        <h2 className="font-serif font-semibold text-4xl sm:text-5xl md:text-6xl text-[#351023] leading-[1.06] mb-4">
          {content.exp07Headline}
        </h2>

        <div className="editorial-rule w-40 mb-5">
          <Sparkles className="w-3.5 h-3.5 text-[#D43D75]" />
        </div>

        <p className="text-sm sm:text-base md:text-lg text-[#54223B] leading-[1.85] max-w-2xl mb-7">
          {content.exp07Message}
        </p>

        <div className="flex items-center justify-center gap-3 mb-9">
          <span className="font-serif italic font-semibold text-3xl sm:text-4xl rose-gold-text">
            {content.exp07Closing}
          </span>
          <Heart className="w-6 h-6 text-[#D43D75] fill-[#D43D75] shrink-0" />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={onFireworkPulse}
            className="pink-outline-btn inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-xs font-semibold whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 text-[#D43D75]" />
            <span>Launch More Fireworks</span>
          </button>
          <button
            type="button"
            onClick={onNext}
            className="rosegold-btn inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full text-xs sm:text-sm font-semibold tracking-[0.08em] whitespace-nowrap"
          >
            <span>Hear Benjamin’s Voice Note</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
