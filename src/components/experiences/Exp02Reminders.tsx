import { useState, type MouseEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Heart } from 'lucide-react';
import type { SiteContent } from '../../types/birthday';

interface Exp02RemindersProps {
  content: SiteContent;
  onCardReveal?: () => void;
  onNext: () => void;
}

interface TiltCardProps {
  index: number;
  message: string;
  revealed: boolean;
  onToggle: () => void;
}

function ReminderTiltCard({ index, message, revealed, onToggle }: TiltCardProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMove = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 10, ry: px * 10 });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });
  const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][index] || String(index + 1);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: index * 0.06 }}
      style={{ perspective: 900 }}
      className="w-full"
    >
      <button
        type="button"
        onClick={onToggle}
        onMouseMove={handleMove}
        onMouseLeave={resetTilt}
        aria-pressed={revealed}
        className={`w-full min-h-[192px] rounded-2xl p-6 text-left flex flex-col justify-between transition-all duration-300 ${
          revealed ? 'royal-glass-elevated border-[#D44D7E]/45' : 'royal-glass hover:border-[#E86F96]/55'
        }`}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(0)`,
          transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1), border-color 220ms ease, background 220ms ease',
        }}
      >
        <div className="w-full flex items-center justify-between text-xs text-[#D44D7E]">
          <span className="font-serif font-semibold tracking-[0.16em]">Note {roman}</span>
          <Heart
            className={`w-4 h-4 transition-all duration-300 ${
              revealed ? 'text-[#D44D7E] fill-[#D44D7E] scale-110' : 'text-[#E86F96]/65'
            }`}
          />
        </div>

        <div className="my-3.5">
          {revealed ? (
            <motion.p
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="font-serif italic text-xl sm:text-2xl text-[#3B1528] leading-snug"
            >
              “{message}”
            </motion.p>
          ) : (
            <div className="flex flex-col items-start gap-1">
              <span className="font-serif font-semibold text-2xl text-[#6A2848]">Tap to smile</span>
              <span className="text-xs text-[#703E56]">A sweet note from Benjamin</span>
            </div>
          )}
        </div>

        <div className="text-[11px] font-medium tracking-[0.06em] text-[#703E56]/80">
          {revealed ? 'Always true' : 'Open note'}
        </div>
      </button>
    </motion.div>
  );
}

export function Exp02Reminders({ content, onCardReveal, onNext }: Exp02RemindersProps) {
  const cards = content.exp02Cards.length > 0 ? content.exp02Cards : [];
  const [revealedIds, setRevealedIds] = useState<Set<number>>(() => new Set([0]));

  const toggleCard = (idx: number) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (!next.has(idx)) {
        next.add(idx);
        onCardReveal?.();
      } else {
        next.delete(idx);
      }
      return next;
    });
  };

  const revealAll = () => {
    setRevealedIds(new Set(cards.map((_, i) => i)));
    onCardReveal?.();
  };

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col items-center">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65 }}
        className="text-center max-w-2xl mb-8"
      >
        <p className="text-xs text-[#D44D7E] tracking-[0.14em] mb-2 font-semibold">
          Experience 02 · Just To Make You Smile
        </p>
        <h2 className="font-serif font-semibold text-4xl sm:text-5xl text-[#3B1528] mb-3">
          {content.exp02Title}
        </h2>
        <div className="flex items-center justify-center gap-3 text-xs text-[#703E56]">
          <span className="tabular-nums font-medium">
            {revealedIds.size} of {cards.length} notes opened
          </span>
          {revealedIds.size < cards.length && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={revealAll}
                className="text-[#D44D7E] font-semibold hover:underline"
              >
                Open all notes
              </button>
            </>
          )}
        </div>
      </motion.div>

      <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-9">
        {cards.map((msg, idx) => (
          <ReminderTiltCard
            key={`${idx}-${msg.slice(0, 12)}`}
            index={idx}
            message={msg}
            revealed={revealedIds.has(idx)}
            onToggle={() => toggleCard(idx)}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={onNext}
        className="rosegold-btn inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full text-xs sm:text-sm font-semibold tracking-[0.08em] whitespace-nowrap"
      >
        <span>Unwrap Benjamin’s Gift</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
