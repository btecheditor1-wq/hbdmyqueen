import { useState, type MouseEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Heart, X } from 'lucide-react';
import {
  PLACEHOLDER_GALLERY_FRAMES,
  type MemoryPhoto,
  type SiteContent,
} from '../../types/birthday';

interface Exp05GalleryProps {
  content: SiteContent;
  memories: MemoryPhoto[];
  onNext: () => void;
}

interface GalleryItem {
  id: string;
  imageUrl: string;
  caption: string;
  dateLabel: string;
  isPlaceholder: boolean;
}

function TiltFrame({
  item,
  index,
  onSelect,
}: {
  item: GalleryItem;
  index: number;
  onSelect: () => void;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [imgFailed, setImgFailed] = useState(false);

  const onMove = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 10, ry: px * 10 });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: index * 0.08 }}
      style={{ perspective: 1000 }}
      className="w-full"
    >
      <button
        type="button"
        onClick={onSelect}
        onMouseMove={onMove}
        onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
        className="group w-full rounded-2xl p-2.5 royal-glass-elevated hover:border-[#D44D7E]/50 text-left transition-colors"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(0)`,
          transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1), border-color 220ms ease',
        }}
      >
        <div className="relative w-full aspect-[3/4] rounded-xl overflow-hidden bg-[#F7DCE6]">
          {!imgFailed ? (
            <img
              src={item.imageUrl}
              alt={item.caption || 'Memory frame'}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#FDE7EF] to-[#F3C8D8]">
              <Heart className="w-8 h-8 text-[#D44D7E]/70 mb-3" />
              <span className="font-serif italic text-base text-[#3B1528]">
                {item.caption || 'A cherished moment'}
              </span>
            </div>
          )}

          {/* Crisp measured bottom scrim */}
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#3B1528]/85 via-[#3B1528]/40 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 p-4">
            {item.dateLabel && (
              <p className="text-[11px] text-[#FFD7E5] tracking-wide mb-1 truncate">
                {item.dateLabel}
              </p>
            )}
            {item.caption && (
              <p className="font-serif italic text-base text-white leading-snug line-clamp-2">
                {item.caption}
              </p>
            )}
          </div>
        </div>
      </button>
    </motion.div>
  );
}

export function Exp05Gallery({ content, memories, onNext }: Exp05GalleryProps) {
  const hasRealPhotos = memories.length > 0;
  const items: GalleryItem[] = hasRealPhotos
    ? memories.map((m) => ({
        id: m.id,
        imageUrl: m.imageUrl,
        caption: m.caption,
        dateLabel: m.dateLabel,
        isPlaceholder: false,
      }))
    : PLACEHOLDER_GALLERY_FRAMES.map((p) => ({
        ...p,
        isPlaceholder: true,
      }));

  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const activeItem = activeIndex !== null ? items[activeIndex] : null;
  const showPrev = () => {
    if (activeIndex === null) return;
    setActiveIndex((activeIndex - 1 + items.length) % items.length);
  };
  const showNext = () => {
    if (activeIndex === null) return;
    setActiveIndex((activeIndex + 1) % items.length);
  };

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col items-center">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65 }}
        className="text-center max-w-2xl mb-8"
      >
        <p className="text-xs text-[#D44D7E] tracking-[0.14em] mb-2 font-semibold">
          Experience 05 · Benjamin’s Favorite View
        </p>
        <h2 className="font-serif font-semibold text-4xl sm:text-5xl text-[#3B1528] mb-3">
          {content.exp05Title}
        </h2>
        <p className="text-sm text-[#5E2E46] leading-relaxed">
          {content.exp05Subtitle}
        </p>
        {!hasRealPhotos && (
          <p className="text-xs text-[#D44D7E] mt-2">
            Showing curated placeholder frames until real photos are added from /admin.
          </p>
        )}
      </motion.div>

      <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-9">
        {items.map((item, idx) => (
          <TiltFrame
            key={item.id}
            item={item}
            index={idx}
            onSelect={() => setActiveIndex(idx)}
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

      {/* Lightbox Viewer */}
      <AnimatePresence>
        {activeItem && activeIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="Full screen memory viewer"
            className="fixed inset-0 z-50 bg-[#3B1528]/90 flex items-center justify-center p-4 sm:p-8"
            onClick={() => setActiveIndex(null)}
          >
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              aria-label="Close photo viewer"
              className="absolute top-5 right-5 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    showPrev();
                  }}
                  aria-label="Previous memory"
                  className="absolute left-4 sm:left-8 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    showNext();
                  }}
                  aria-label="Next memory"
                  className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <motion.figure
              key={activeItem.id}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-xl w-full flex flex-col items-center gap-4"
            >
              <img
                src={activeItem.imageUrl}
                alt={activeItem.caption || 'Memory photo'}
                referrerPolicy="no-referrer"
                className="max-h-[72vh] w-auto rounded-2xl border-2 border-white/40 shadow-2xl object-contain"
              />
              <figcaption className="text-center">
                {activeItem.dateLabel && (
                  <p className="text-xs text-[#FFD7E5] mb-1 tabular-nums">
                    {activeItem.dateLabel} · {activeIndex + 1} / {items.length}
                  </p>
                )}
                {activeItem.caption && (
                  <p className="font-serif italic text-xl text-white">
                    {activeItem.caption}
                  </p>
                )}
              </figcaption>
            </motion.figure>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
