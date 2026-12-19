import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Heart } from 'lucide-react';
import {
  DEFAULT_LETTER_PLACEHOLDER,
  type SiteContent,
} from '../../types/birthday';

interface Exp04LetterProps {
  content: SiteContent;
  onSealBreak?: () => void;
  onNext: () => void;
}

export function Exp04Letter({ content, onSealBreak, onNext }: Exp04LetterProps) {
  const [opened, setOpened] = useState(false);
  const [visibleChars, setVisibleChars] = useState(0);

  const isPlaceholder =
    content.exp04IsPlaceholder || content.exp04LetterBody.trim().length === 0;

  const letterText = useMemo(
    () =>
      isPlaceholder ? DEFAULT_LETTER_PLACEHOLDER : content.exp04LetterBody.trim(),
    [isPlaceholder, content.exp04LetterBody]
  );

  useEffect(() => {
    if (!opened) {
      setVisibleChars(0);
      return;
    }
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisibleChars(letterText.length);
      return;
    }
    let idx = 0;
    const step = Math.max(2, Math.ceil(letterText.length / 190));
    const timer = window.setInterval(() => {
      idx += step;
      if (idx >= letterText.length) {
        setVisibleChars(letterText.length);
        window.clearInterval(timer);
      } else {
        setVisibleChars(idx);
      }
    }, 22);
    return () => window.clearInterval(timer);
  }, [opened, letterText]);

  const handleOpenEnvelope = () => {
    if (opened) return;
    setOpened(true);
    onSealBreak?.();
  };

  const revealAllNow = () => setVisibleChars(letterText.length);
  const typingDone = visibleChars >= letterText.length;

  return (
    <div className="relative w-full max-w-3xl mx-auto flex flex-col items-center justify-center min-h-[68vh]">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65 }}
        className="text-center mb-8"
      >
        <p className="text-xs text-[#D44D7E] tracking-[0.14em] mb-2 font-semibold">
          Experience 04 · Sealed With Love
        </p>
        <h2 className="font-serif font-semibold text-4xl sm:text-5xl text-[#3B1528]">
          {content.exp04Title}
        </h2>
      </motion.div>

      <AnimatePresence mode="wait">
        {!opened ? (
          <motion.div
            key="envelope"
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -20 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg flex flex-col items-center gap-6"
          >
            {/* Neat Blush-Pearl Envelope with Rose Wax Seal */}
            <button
              type="button"
              onClick={handleOpenEnvelope}
              aria-label="Break the wax seal and open Benjamin's letter"
              className="group relative w-full aspect-[16/10] rounded-2xl overflow-hidden shadow-[0_28px_64px_-22px_rgba(160,52,96,0.34)] transition-transform duration-300 hover:scale-[1.02] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D44D7E]"
              style={{
                background: 'linear-gradient(160deg, #fffafc 0%, #fde6ee 100%)',
                border: '1px solid rgba(212, 77, 126, 0.32)',
              }}
            >
              <svg
                viewBox="0 0 400 250"
                className="absolute inset-0 w-full h-full pointer-events-none"
                preserveAspectRatio="none"
              >
                <polygon
                  points="0,0 200,145 400,0"
                  fill="#fff3f7"
                  stroke="#eab8ca"
                  strokeWidth="1.2"
                />
                <line x1="0" y1="250" x2="170" y2="122" stroke="#eab8ca" strokeWidth="1" />
                <line x1="400" y1="250" x2="230" y2="122" stroke="#eab8ca" strokeWidth="1" />
              </svg>

              {/* Embossed Pink Wax Seal */}
              <div
                className="absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
                style={{
                  background:
                    'radial-gradient(circle at 35% 30%, #f076a0 0%, #d44d7e 58%, #9e2756 100%)',
                  boxShadow:
                    '0 10px 24px rgba(158, 39, 86, 0.38), inset 0 2px 6px rgba(255, 224, 236, 0.45)',
                }}
              >
                <div className="w-14 h-14 rounded-full border border-white/55 flex items-center justify-center">
                  <Heart className="w-6 h-6 text-white fill-white/90" />
                </div>
              </div>

              <span className="absolute bottom-4 left-1/2 -translate-x-1/2 font-serif italic text-sm text-[#703E56]">
                For {content.recipientName} · From Benjamin
              </span>
            </button>

            <p className="text-xs sm:text-sm text-[#703E56]">
              Tap the pink wax seal to open Benjamin’s letter.
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="letter"
            initial={{ opacity: 0, y: 36, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-2xl flex flex-col items-center gap-7"
          >
            <article className="letter-paper w-full rounded-3xl p-8 sm:p-12 md:p-14 relative overflow-hidden">
              {isPlaceholder && (
                <p className="text-[11px] tracking-[0.1em] text-[#D44D7E] mb-5 font-semibold">
                  Temporary Placeholder · Edit this letter anytime in /admin
                </p>
              )}

              <p className="font-serif italic font-semibold text-2xl sm:text-3xl text-[#9E2756] mb-6">
                {content.exp04Salutation}
              </p>

              <div className="font-serif italic text-lg sm:text-xl text-[#3B1528] leading-[1.9] whitespace-pre-wrap min-h-[160px]">
                {letterText.slice(0, visibleChars)}
                {!typingDone && (
                  <span className="inline-block w-0.5 h-5 bg-[#D44D7E] ml-0.5 align-middle" />
                )}
              </div>

              {typingDone && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55 }}
                  className="mt-10 pt-6 border-t border-[#eab8ca]/70 flex flex-col items-end text-right"
                >
                  <p className="font-serif italic text-lg text-[#703E56] mb-1">
                    {content.exp04Closing}
                  </p>
                  <p className="font-serif font-semibold text-2xl text-[#9E2756]">
                    {content.exp04SenderName}
                  </p>
                </motion.div>
              )}
            </article>

            <div className="flex flex-wrap items-center justify-center gap-3.5">
              {!typingDone && (
                <button
                  type="button"
                  onClick={revealAllNow}
                  className="pink-outline-btn px-5 py-2.5 rounded-full text-xs font-medium"
                >
                  Show Full Letter
                </button>
              )}
              <button
                type="button"
                onClick={onNext}
                className="rosegold-btn inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full text-xs sm:text-sm font-semibold tracking-[0.08em] whitespace-nowrap"
              >
                <span>Open Memory Gallery</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
