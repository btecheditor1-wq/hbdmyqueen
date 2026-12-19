import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Gift, Sparkles } from 'lucide-react';
import type { SiteContent } from '../../types/birthday';

interface Exp03GiftProps {
  content: SiteContent;
  giftOpened: boolean;
  onOpenGift: () => void;
  onNext: () => void;
}

export function Exp03Gift({ content, giftOpened, onOpenGift, onNext }: Exp03GiftProps) {
  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center justify-between min-h-[68vh] text-center px-2">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65 }}
        className="max-w-xl"
      >
        <p className="text-xs text-[#D43D75] tracking-[0.16em] mb-2 font-semibold uppercase">
          Experience 03 · Tied With Love
        </p>
        <h2 className="font-serif font-semibold text-4xl sm:text-5xl md:text-[54px] text-[#351023]">
          {content.exp03Title}
        </h2>
        <div className="editorial-rule max-w-[140px] mx-auto mt-3">
          <Sparkles className="w-3.5 h-3.5 text-[#D43D75]" />
        </div>
      </motion.div>

      {/* Interactive hotspot over the 3D hot-rose velvet gift box */}
      <button
        type="button"
        onClick={onOpenGift}
        aria-label={giftOpened ? 'Gift box is open' : 'Click to open your gift box'}
        className="w-64 h-64 sm:w-76 sm:h-76 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D43D75] bg-transparent"
      />

      <div className="w-full max-w-2xl">
        <AnimatePresence mode="wait">
          {!giftOpened ? (
            <motion.div
              key="closed"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45 }}
              className="royal-glass-elevated rounded-3xl p-6 sm:p-7 flex flex-col items-center gap-4"
            >
              <p className="text-sm text-[#54223B]">
                Tap the pink ribboned box above or press the button to open Benjamin’s gift.
              </p>
              <button
                type="button"
                onClick={onOpenGift}
                className="rosegold-btn inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full text-xs sm:text-sm font-semibold tracking-[0.08em] whitespace-nowrap"
              >
                <Gift className="w-4 h-4" />
                <span>Open the Gift</span>
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="opened"
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="royal-glass-elevated rounded-3xl p-8 sm:p-10 flex flex-col items-center gap-6"
            >
              <p className="font-serif italic text-xl sm:text-2xl md:text-3xl text-[#351023] leading-[1.55]">
                “{content.exp03Message}”
              </p>
              <button
                type="button"
                onClick={onNext}
                className="rosegold-btn inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full text-xs sm:text-sm font-semibold tracking-[0.08em] whitespace-nowrap"
              >
                <span>Read Benjamin’s Letter</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
