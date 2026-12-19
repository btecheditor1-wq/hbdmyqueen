import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import type { SiteContent } from '../../types/birthday';

interface Exp06WishProps {
  content: SiteContent;
  wishMade: boolean;
  onMakeWish: () => void;
  onRelight: () => void;
  onNext: () => void;
}

export function Exp06Wish({
  content,
  wishMade,
  onMakeWish,
  onRelight,
  onNext,
}: Exp06WishProps) {
  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center justify-between min-h-[68vh] text-center px-2">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65 }}
        className="max-w-xl"
      >
        <p className="text-xs text-[#D43D75] tracking-[0.16em] mb-2 font-semibold uppercase">
          Experience 06 · Make a Wish
        </p>
        <h2 className="font-serif font-semibold text-4xl sm:text-5xl md:text-[54px] text-[#351023]">
          {content.exp06Title}
        </h2>
        <div className="editorial-rule max-w-[140px] mx-auto mt-3">
          <Sparkles className="w-3.5 h-3.5 text-[#D43D75]" />
        </div>
      </motion.div>

      {/* Open window for the 3D macaron-pink birthday cake & glowing candles */}
      <div className="h-56 sm:h-72 pointer-events-none" aria-hidden="true" />

      <div className="w-full max-w-2xl">
        <AnimatePresence mode="wait">
          {!wishMade ? (
            <motion.div
              key="prompt"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.5 }}
              className="royal-glass-elevated rounded-3xl p-7 sm:p-9 flex flex-col items-center gap-5"
            >
              <p className="font-serif italic text-xl sm:text-2xl text-[#351023]">
                {content.exp06Prompt}
              </p>
              <button
                type="button"
                onClick={onMakeWish}
                className="rosegold-btn inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full text-xs sm:text-sm font-semibold tracking-[0.08em] whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                <span>I Made My Wish</span>
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="revealed"
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="royal-glass-elevated rounded-3xl p-8 sm:p-10 flex flex-col items-center gap-6"
            >
              <p className="text-xs text-[#D43D75] tracking-[0.16em] font-semibold uppercase">
                Wish Sent Into the Pink Sky
              </p>
              <p className="font-serif italic text-xl sm:text-2xl md:text-3xl text-[#351023] leading-[1.5]">
                “{content.exp06RevealMessage}”
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3.5">
                <button
                  type="button"
                  onClick={onRelight}
                  className="pink-outline-btn px-5 py-2.5 rounded-full text-xs font-medium"
                >
                  Relight Candles
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  className="rosegold-btn inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full text-xs sm:text-sm font-semibold tracking-[0.08em] whitespace-nowrap"
                >
                  <span>One Last Surprise</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
