import { useState, type MouseEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Heart, Sparkles } from 'lucide-react';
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
        className={`group relative w-full min-h-[200px] rounded-3xl p-6.5 text-left flex flex-col justify-between overflow-hidden transition-all duration-300 ${
          revealed ? 'royal-glass-elevated border-[#D43D75]/48' : 'royal-glass hover:border-[#EC6495]/55'
        }`}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(0)`,
          transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1), border-color 220ms ease, background 220ms ease',
        }}
      >
        <div
          aria-hidden="true"
          className={`absolute -bottom-14 -right-14 w-32 h-32 rounded-full pointer-events-none transition-opacity duration-300 ${
            revealed ? 'bg-[#FFD6E6]/65 opacity-100' : 'bg-[#FFE5EF]/50 opacity-0 group-hover:opacity-100'
          }`}
        />

        <div className="relative w-full flex items-center justify-between text-xs text-[#D43D75]">
          <span className="font-serif font-semibold tracking-[0.16em]">Note {roman}</span>
          <Heart
            className={`w-4 h-4 transition-all duration-300 ${
              revealed ? 'text-[#D43D75] fill-[#D43D75] scale-110' : 'text-[#EC6495]/70'
            }`}
          />
        </div>

        <div className="relative my-4">
          {revealed ? (
            <motion.p
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="font-serif italic text-xl sm:text-[23px] text-[#351023] leading-snug"
            >
              “{message}”
            </motion.p>
          ) : (
            <div className="flex flex-col items-start gap-1">
              <span className="font-serif font-semibold text-2xl text-[#6A2444]">Tap to smile</span>
              <span className="text-xs text-[#6E3752]">A sweet note from Benjamin</span>
            </div>
          )}
        </div>

        <div className="relative text-[11px] font-medium tracking-[0.06em] text-[#6E3752]/85">
          {revealed ? 'Always true · From Benjamin' : 'Open note →'}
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
        className="text-center max-w-2xl mb-9"
      >
        <p className="text-xs text-[#D43D75] tracking-[0.16em] mb-2.5 font-semibold uppercase">
          Experience 02 · Just To Make You Smile
        </p>
        <h2 className="font-serif font-semibold text-4xl sm:text-5xl md:text-[54px] text-[#351023] mb-3">
          {content.exp02Title}
        </h2>
        <div className="editorial-rule max-w-[160px] mx-auto mb-3.5">
          <Sparkles className="w-3.5 h-3.5 text-[#D43D75]" />
        </div>
        <div className="flex items-center justify-center gap-3 text-xs text-[#6E3752]">
          <span className="tabular-nums font-medium">
            {revealedIds.size} of {cards.length} notes opened
          </span>
          {revealedIds.size < cards.length && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={revealAll}
                className="text-[#D43D75] font-semibold hover:underline"
              >
                Open all notes
              </button>
            </>
          )}
        </div>
      </motion.div>

      <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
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
