import { useEffect, useState, type MouseEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Heart, Sparkles, X } from 'lucide-react';
import {
  PLACEHOLDER_MEMORY_NOTES,
  type MemoryNote,
  type SiteContent,
} from '../../types/birthday';

interface Exp05GalleryProps {
  content: SiteContent;
  notes: MemoryNote[];
  onNext: () => void;
}

const ROMAN_NUMERALS = [
  'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X',
  'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX',
];

function MemoryKeepsakeCard({
  note,
  index,
  onOpen,
}: {
  note: MemoryNote;
  index: number;
  onOpen: () => void;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const roman = ROMAN_NUMERALS[index] || String(index + 1);

  const handleMove = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 8, ry: px * 8 });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.58, delay: Math.min(index * 0.08, 0.48), ease: [0.16, 1, 0.3, 1] }}
      style={{ perspective: 1000 }}
      className="w-full h-full"
    >
      <button
        type="button"
        onClick={onOpen}
        onMouseMove={handleMove}
        onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
        className="group relative w-full h-full min-h-[250px] rounded-3xl p-7 text-left flex flex-col justify-between royal-glass-elevated hover:border-[#D43D75]/55 transition-colors overflow-hidden"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(0)`,
          transition: 'transform 170ms cubic-bezier(0.16, 1, 0.3, 1), border-color 220ms ease',
        }}
      >
        {/* Subtle blush corner sheen */}
        <div
          aria-hidden="true"
          className="absolute -top-16 -right-16 w-40 h-40 rounded-full bg-gradient-to-br from-[#FFD4E5]/65 to-transparent pointer-events-none transition-transform duration-500 group-hover:scale-125"
        />

        <div className="relative flex items-center justify-between gap-3 w-full">
          <span className="font-serif font-semibold text-sm tracking-[0.14em] text-[#D43D75]">
            Memory {roman}
          </span>
          <Heart className="w-4 h-4 text-[#EC6495] transition-all duration-300 group-hover:fill-[#D43D75] group-hover:text-[#D43D75] group-hover:scale-110 shrink-0" />
        </div>

        <div className="relative my-5 space-y-3">
          <h3 className="font-serif italic font-semibold text-2xl sm:text-[26px] text-[#351023] leading-[1.28]">
            {note.title}
          </h3>
          <p className="text-sm text-[#6E3752] leading-relaxed line-clamp-3">
            {note.message}
          </p>
        </div>

        <div className="relative pt-4 border-t border-[#D43D75]/15 flex items-center justify-between gap-2 text-[11px] font-medium tracking-[0.06em] text-[#6E3752]">
          <span className="truncate">{note.dateLabel || 'Kept by Benjamin'}</span>
          <span className="text-[#D43D75] shrink-0 group-hover:translate-x-0.5 transition-transform">
            Open note →
          </span>
        </div>
      </button>
    </motion.div>
  );
}

export function Exp05Gallery({ content, notes, onNext }: Exp05GalleryProps) {
  const hasRealNotes = notes.length > 0;
  const items = hasRealNotes ? notes : PLACEHOLDER_MEMORY_NOTES;
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const activeNote = activeIndex !== null ? items[activeIndex] : null;
  const showPrev = () => {
    if (activeIndex === null) return;
    setActiveIndex((activeIndex - 1 + items.length) % items.length);
  };
  const showNext = () => {
    if (activeIndex === null) return;
    setActiveIndex((activeIndex + 1) % items.length);
  };

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIndex(null);
      else if (e.key === 'ArrowLeft' && items.length > 1) {
        setActiveIndex((prev) => (prev === null ? null : (prev - 1 + items.length) % items.length));
      } else if (e.key === 'ArrowRight' && items.length > 1) {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % items.length));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, items.length]);

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col items-center">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65 }}
        className="text-center max-w-2xl mb-10"
      >
        <p className="text-xs text-[#D43D75] tracking-[0.16em] mb-2.5 font-semibold uppercase">
          Experience 05 · Benjamin’s Keepsakes
        </p>
        <h2 className="font-serif font-semibold text-4xl sm:text-5xl md:text-[56px] text-[#351023] leading-[1.06] mb-3.5">
          {content.exp05Title}
        </h2>
        <div className="editorial-rule max-w-[160px] mx-auto mb-4">
          <Sparkles className="w-3.5 h-3.5 text-[#D43D75]" />
        </div>
        <p className="text-sm sm:text-base text-[#6E3752] leading-relaxed">
          {content.exp05Subtitle}
        </p>
        {!hasRealNotes && (
          <p className="text-xs text-[#D43D75] mt-2.5 font-medium">
            Sample “Remember when…” notes shown — replace them with your real memories in /admin.
          </p>
        )}
      </motion.div>

      <div
        className={`w-full grid gap-5 sm:gap-6 mb-10 ${
          items.length === 1
            ? 'grid-cols-1 max-w-xl'
            : items.length === 2
            ? 'grid-cols-1 md:grid-cols-2 max-w-4xl'
            : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {items.map((note, idx) => (
          <MemoryKeepsakeCard
            key={note.id}
            note={note}
            index={idx}
            onOpen={() => setActiveIndex(idx)}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={onNext}
        className="rosegold-btn inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full text-xs sm:text-sm font-semibold tracking-[0.08em] whitespace-nowrap"
      >
        <span>Make a Birthday Wish</span>
        <ArrowRight className="w-4 h-4" />
      </button>

      {/* Keepsake Note Reader Modal */}
      <AnimatePresence>
        {activeNote && activeIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="Remember when keepsake note"
            className="fixed inset-0 z-50 bg-[#351023]/75 flex items-center justify-center p-4 sm:p-8"
            onClick={() => setActiveIndex(null)}
          >
            <motion.article
              key={activeNote.id}
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="letter-paper relative w-full max-w-xl rounded-3xl p-8 sm:p-11 flex flex-col gap-5"
            >
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="Close memory note"
                className="absolute top-5 right-5 w-9 h-9 rounded-full bg-[#FCE6EE] hover:bg-[#F7D1DF] flex items-center justify-center text-[#6E3752] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.12em] text-[#D43D75] pr-10">
                <span>Memory {ROMAN_NUMERALS[activeIndex] || activeIndex + 1}</span>
                {activeNote.dateLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#6E3752] font-medium">{activeNote.dateLabel}</span>
                  </>
                )}
              </div>

              <h3 className="font-serif italic font-semibold text-3xl sm:text-4xl text-[#351023] leading-[1.2]">
                {activeNote.title}
              </h3>

              <div className="editorial-rule max-w-[140px]">
                <Heart className="w-3.5 h-3.5 text-[#D43D75] fill-[#D43D75]" />
              </div>

              <p className="font-serif italic text-xl sm:text-2xl text-[#4A1C33] leading-[1.75] whitespace-pre-wrap">
                {activeNote.message}
              </p>

              <div className="pt-5 mt-2 border-t border-[#D43D75]/20 flex items-center justify-between gap-4">
                <span className="text-xs text-[#6E3752] tabular-nums">
                  {activeIndex + 1} of {items.length}
                </span>

                {items.length > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={showPrev}
                      aria-label="Previous memory"
                      className="pink-outline-btn w-9 h-9 rounded-full flex items-center justify-center"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={showNext}
                      aria-label="Next memory"
                      className="pink-outline-btn w-9 h-9 rounded-full flex items-center justify-center"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
