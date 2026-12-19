import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import type { SiteContent } from '../../types/birthday';

interface Exp01UniverseProps {
  content: SiteContent;
  onNext: () => void;
}

export function Exp01Universe({ content, onNext }: Exp01UniverseProps) {
  return (
    <div className="w-full max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-center min-h-[68vh]">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        className="md:col-span-6 royal-glass-elevated rounded-3xl p-8 sm:p-11 mt-52 md:mt-0"
      >
        <p className="text-xs text-[#D43D75] tracking-[0.16em] mb-3 font-semibold uppercase">
          Experience 01 · From Benjamin
        </p>
        <h2 className="font-serif font-semibold text-4xl sm:text-5xl md:text-[54px] text-[#351023] leading-[1.06] mb-4">
          {content.exp01Title}
        </h2>
        <div className="editorial-rule max-w-[140px] mb-5">
          <Sparkles className="w-3.5 h-3.5 text-[#D43D75]" />
        </div>
        <p className="font-serif italic text-xl sm:text-2xl text-[#4E2036] leading-[1.68] mb-8">
          “{content.exp01Message}”
        </p>

        <button
          type="button"
          onClick={onNext}
          className="rosegold-btn inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full text-xs sm:text-sm font-semibold tracking-[0.08em] whitespace-nowrap"
        >
          <span>See Your Reminders</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </motion.div>

      <div className="md:col-span-6 hidden md:block min-h-[400px]" aria-hidden="true" />
    </div>
  );
}
