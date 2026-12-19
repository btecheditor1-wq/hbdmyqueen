import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Heart, Lock } from 'lucide-react';
import type { SiteContent } from '../../types/birthday';

interface OpeningScreenProps {
  content: SiteContent;
  revealing: boolean;
  onUnlock: () => void;
}

export function OpeningScreen({ content, revealing, onUnlock }: OpeningScreenProps) {
  const [nameInput, setNameInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim().toLowerCase();
    if (cleaned === 'benjamin') {
      setErrorMsg(null);
      onUnlock();
      return;
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setShakeKey((k) => k + 1);
    if (!cleaned) {
      setErrorMsg('Go on, smile and type his name first to unlock your surprise.');
    } else if (nextAttempts >= 2) {
      setErrorMsg('So close! Hint: It starts with "B" and rhymes with "gentleman" — Benjamin.');
    } else {
      setErrorMsg('Hmm, not quite! Think of the guy who loves seeing you smile the most.');
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center justify-center text-center min-h-[70vh] px-2">
      {/* Space for the floating 3D pink crystal heart */}
      <div className="h-36 sm:h-44 pointer-events-none" aria-hidden="true" />

      <motion.div
        key={shakeKey}
        initial={{ opacity: 0, y: 16 }}
        animate={{
          opacity: revealing ? 0 : 1,
          y: revealing ? -18 : 0,
          x: shakeKey > 0 ? [0, -8, 8, -5, 5, 0] : 0,
        }}
        transition={{ duration: shakeKey > 0 ? 0.42 : 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="w-full royal-glass-elevated rounded-3xl p-7 sm:p-10 flex flex-col items-center"
      >
        <div className="w-11 h-11 rounded-full bg-[#FBE2EC] border border-[#E86F96]/35 flex items-center justify-center mb-4">
          <Lock className="w-4 h-4 text-[#D44D7E]" />
        </div>

        <p className="font-serif italic text-lg sm:text-xl text-[#703E56] mb-2">
          {content.openingLine1}
        </p>

        <h1 className="font-serif font-semibold text-3xl sm:text-4xl md:text-5xl text-[#3B1528] leading-[1.12] mb-6">
          {content.openingLine2}
        </h1>

        <form onSubmit={handleSubmit} className="w-full max-w-sm flex flex-col items-center gap-3.5">
          <label htmlFor="boyfriend-name" className="sr-only">
            Enter your boyfriend’s name
          </label>
          <input
            id="boyfriend-name"
            type="text"
            autoComplete="off"
            value={nameInput}
            onChange={(e) => {
              setNameInput(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Type his name here…"
            className="pink-input w-full rounded-full px-5 py-3.5 text-center text-sm sm:text-base font-medium"
          />

          {errorMsg && (
            <p role="alert" className="text-xs sm:text-sm text-[#BE3869] leading-relaxed px-2">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            className="rosegold-btn w-full inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-full text-xs sm:text-sm font-semibold tracking-[0.08em] whitespace-nowrap mt-1"
          >
            <span>{content.openingButtonText}</span>
            <Heart className="w-4 h-4 fill-current" />
          </button>
        </form>
      </motion.div>

      {/* Joyful Reveal Overlay when she enters Benjamin */}
      {revealing && (
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-40 flex flex-col items-center justify-center pointer-events-none px-6 text-center"
          style={{
            background:
              'radial-gradient(circle at center, rgba(255,244,248,0.96) 0%, rgba(248,214,226,0.96) 100%)',
          }}
        >
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 14 }}
            className="w-16 h-16 rounded-full bg-[#FBE0EA] border border-[#D44D7E]/35 flex items-center justify-center mb-5"
          >
            <Heart className="w-8 h-8 text-[#D44D7E] fill-[#D44D7E]" />
          </motion.div>
          <p className="font-serif italic text-xl sm:text-3xl text-[#703E56] mb-2">
            You got it right, my Queen
          </p>
          <h2 className="font-serif font-semibold text-4xl sm:text-6xl md:text-7xl text-[#3B1528] leading-[1.1] max-w-3xl mb-3">
            Benjamin did this all for you, {content.recipientName}
          </h2>
          <p className="text-sm sm:text-base text-[#703E56]">
            Get ready to smile at every single step…
          </p>
        </motion.div>
      )}
    </div>
  );
}
