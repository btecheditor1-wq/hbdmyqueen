import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Heart, MailOpen, Sparkles } from 'lucide-react';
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
  const [flapOpen, setFlapOpen] = useState(false);
  const [opened, setOpened] = useState(false);
  const [visibleChars, setVisibleChars] = useState(0);
  const openTimerRef = useRef<number | null>(null);

  const rawBody = typeof content.exp04LetterBody === 'string' ? content.exp04LetterBody.trim() : '';
  const isPlaceholder = Boolean(content.exp04IsPlaceholder) || rawBody.length === 0;

  const letterText = useMemo(
    () => (isPlaceholder ? DEFAULT_LETTER_PLACEHOLDER : rawBody),
    [isPlaceholder, rawBody]
  );

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!opened) {
      setVisibleChars(0);
      return;
    }
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
    if (flapOpen || opened) return;
    setFlapOpen(true);
    onSealBreak?.();
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
    }
    openTimerRef.current = window.setTimeout(() => {
      setOpened(true);
      openTimerRef.current = null;
    }, 640);
  };

  const revealAllNow = () => setVisibleChars(letterText.length);
  const typingDone = visibleChars >= letterText.length;

  return (
    <div className="relative w-full max-w-3xl mx-auto flex flex-col items-center justify-center min-h-[68vh]">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65 }}
        className="text-center mb-9"
      >
        <p className="text-xs text-[#D43D75] tracking-[0.16em] mb-2.5 font-semibold uppercase">
          Experience 04 · Sealed With Love
        </p>
        <h2 className="font-serif font-semibold text-4xl sm:text-5xl md:text-[56px] text-[#351023] leading-[1.06]">
          {content.exp04Title}
        </h2>
        <div className="editorial-rule max-w-[160px] mx-auto mt-3.5">
          <Sparkles className="w-3.5 h-3.5 text-[#D43D75]" />
        </div>
      </motion.div>

      <AnimatePresence mode="wait">
        {!opened ? (
          <motion.div
            key="envelope"
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -22 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg flex flex-col items-center gap-6 envelope-stage"
          >
            {/* Outer flat button avoids mobile Chromium/WebKit preserve-3d hit-testing bugs */}
            <button
              type="button"
              onClick={handleOpenEnvelope}
              disabled={flapOpen}
              aria-label="Break the wax seal and open Benjamin's letter"
              className="group relative w-full aspect-[16/10] rounded-2xl shadow-[0_32px_72px_-22px_rgba(145,32,78,0.38)] transition-transform duration-300 hover:scale-[1.02] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D43D75] touch-manipulation"
              style={{
                background: 'linear-gradient(160deg, #fffdfd 0%, #fde3ed 100%)',
                border: '1px solid rgba(201, 134, 107, 0.38)',
              }}
            >
              <div
                className="relative w-full h-full rounded-2xl pointer-events-none"
                style={{ transformStyle: 'preserve-3d', WebkitTransformStyle: 'preserve-3d' }}
              >
                {/* Rising inner stationery peek */}
                <motion.div
                  animate={{
                    y: flapOpen ? -42 : 0,
                    opacity: flapOpen ? 1 : 0.85,
                  }}
                  transition={{ duration: 0.55, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-x-6 top-6 bottom-6 rounded-xl bg-white border border-[#F0C8D6] shadow-inner flex flex-col items-center justify-center px-6 text-center"
                >
                  <p className="font-serif italic text-xl text-[#A82558]">
                    {content.exp04Salutation}
                  </p>
                  <p className="text-[11px] text-[#6E3752] mt-1 tracking-wide">
                    Benjamin wrote something special for you…
                  </p>
                </motion.div>

                {/* Lower envelope body pocket */}
                <svg
                  viewBox="0 0 400 250"
                  className="absolute inset-0 w-full h-full rounded-2xl"
                  preserveAspectRatio="none"
                >
                  <polygon points="0,0 0,250 400,250 400,0 200,140" fill="#fff5f9" />
                  <polygon points="0,250 200,132 400,250" fill="#fde9f0" stroke="#e8b2c6" strokeWidth="1" />
                  <line x1="0" y1="250" x2="200" y2="132" stroke="#e4a4bc" strokeWidth="1.1" />
                  <line x1="400" y1="250" x2="200" y2="132" stroke="#e4a4bc" strokeWidth="1.1" />
                </svg>

                {/* 3D Flipping Top Flap */}
                <motion.div
                  animate={{ rotateX: flapOpen ? -175 : 0 }}
                  transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
                  className="envelope-flap absolute inset-x-0 top-0 h-[62%] origin-top"
                  style={{ zIndex: flapOpen ? 1 : 3 }}
                >
                  <svg
                    viewBox="0 0 400 155"
                    className="w-full h-full drop-shadow-[0_6px_12px_rgba(145,32,78,0.12)]"
                    preserveAspectRatio="none"
                  >
                    <polygon
                      points="0,0 200,148 400,0"
                      fill="#fff9fb"
                      stroke="#e5abc1"
                      strokeWidth="1.3"
                    />
                  </svg>
                </motion.div>

                {/* Embossed Ruby-Rose Wax Seal */}
                <motion.div
                  animate={{
                    scale: flapOpen ? 0.4 : 1,
                    opacity: flapOpen ? 0 : 1,
                  }}
                  transition={{ duration: 0.28 }}
                  className="absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full flex items-center justify-center transition-transform duration-300 group-hover:scale-110 z-10"
                  style={{
                    background:
                      'radial-gradient(circle at 34% 28%, #f27aa6 0%, #d43d75 56%, #941c4c 100%)',
                    boxShadow:
                      '0 12px 28px rgba(148, 28, 76, 0.44), inset 0 2px 6px rgba(255, 224, 236, 0.5)',
                  }}
                >
                  <div className="w-14 h-14 rounded-full border border-white/60 flex items-center justify-center">
                    <Heart className="w-6 h-6 text-white fill-white/95" />
                  </div>
                </motion.div>

                <span className="absolute bottom-4 left-1/2 -translate-x-1/2 font-serif italic text-sm text-[#6E3752] z-10 whitespace-nowrap">
                  For {content.recipientName} · From Benjamin
                </span>
              </div>
            </button>

            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={handleOpenEnvelope}
                disabled={flapOpen}
                className="rosegold-btn inline-flex items-center gap-2 px-7 py-3 rounded-full text-xs sm:text-sm font-semibold tracking-[0.06em] disabled:opacity-70"
              >
                <MailOpen className="w-4 h-4" />
                <span>{flapOpen ? 'Unfolding Your Letter…' : 'Open Love Letter'}</span>
              </button>
              <p className="text-xs text-[#6E3752]">
                {flapOpen
                  ? 'Breaking the pink wax seal…'
                  : 'Tap the pink wax seal or the button above.'}
              </p>
            </div>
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
                <p className="text-[11px] tracking-[0.1em] text-[#D43D75] mb-5 font-semibold">
                  Temporary Placeholder · Edit this letter anytime in /admin
                </p>
              )}

              <p className="font-serif italic font-semibold text-2xl sm:text-3xl text-[#A82558] mb-6">
                {content.exp04Salutation}
              </p>

              <div className="font-serif italic text-lg sm:text-xl text-[#351023] leading-[1.92] whitespace-pre-wrap min-h-[160px]">
                {letterText.slice(0, visibleChars)}
                {!typingDone && (
                  <span className="inline-block w-0.5 h-5 bg-[#D43D75] ml-0.5 align-middle" />
                )}
              </div>

              {typingDone && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55 }}
                  className="mt-10 pt-6 border-t border-[#E6B2C6]/75 flex flex-col items-end text-right"
                >
                  <p className="font-serif italic text-lg text-[#6E3752] mb-1">
                    {content.exp04Closing}
                  </p>
                  <p className="font-serif font-semibold text-3xl rose-gold-text">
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
                <span>Open “Remember When…”</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
