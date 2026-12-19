import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Heart, Lock, Sparkles } from 'lucide-react';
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
      setErrorMsg('So close! Hint: It starts with "B" and ends with "jamin" — Benjamin.');
    } else {
      setErrorMsg('Hmm, not quite! Think of the guy who loves seeing you smile the most.');
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center justify-center text-center min-h-[70vh] px-2">
      {/* Open air framing the floating 3D ruby-rose crystal heart */}
      <div className="h-36 sm:h-44 pointer-events-none" aria-hidden="true" />

      <motion.div
        key={shakeKey}
        initial={{ opacity: 0, y: 18 }}
        animate={{
          opacity: revealing ? 0 : 1,
          y: revealing ? -18 : 0,
          x: shakeKey > 0 ? [0, -8, 8, -5, 5, 0] : 0,
        }}
        transition={{ duration: shakeKey > 0 ? 0.42 : 0.72, ease: [0.16, 1, 0.3, 1] }}
        className="w-full royal-glass-elevated rounded-3xl p-8 sm:p-11 flex flex-col items-center"
      >
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#FFF0F6] to-[#FBD5E5] border border-[#D43D75]/30 shadow-inner flex items-center justify-center mb-4">
          <Lock className="w-5 h-5 text-[#D43D75]" />
        </div>

        <p className="font-serif italic text-lg sm:text-xl text-[#6E3752] mb-2">
          {content.openingLine1}
        </p>

        <h1 className="font-serif font-semibold text-3xl sm:text-4xl md:text-[46px] text-[#351023] leading-[1.1] mb-3.5">
          {content.openingLine2}
        </h1>

        <div className="editorial-rule w-36 mb-6">
          <Sparkles className="w-3.5 h-3.5 text-[#D43D75]" />
        </div>

        <form onSubmit={handleSubmit} className="w-full max-w-sm flex flex-col items-center gap-3.5">
          <label htmlFor="boyfriend-name" className="sr-only">
            Enter your boyfriend’s name
          </label>
          <input
            id="boyfriend-name"
            type="text"
            autoComplete="off"
            autoCapitalize="words"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            value={nameInput}
            onChange={(e) => {
              setNameInput(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Type his name here…"
            className="pink-input w-full rounded-full px-6 py-3.5 text-center text-base font-medium"
          />

          {errorMsg && (
            <p role="alert" className="text-xs sm:text-sm text-[#B8285C] leading-relaxed px-2 font-medium">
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

      {/* Joyful Couture Reveal Overlay when she enters Benjamin */}
      {revealing && (
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-40 flex flex-col items-center justify-center pointer-events-none px-6 text-center"
          style={{
            background:
              'radial-gradient(circle at center, rgba(255,248,251,0.97) 0%, rgba(248,208,224,0.96) 100%)',
          }}
        >
          <motion.div
            initial={{ scale: 0.45, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 14 }}
            className="w-20 h-20 rounded-full bg-gradient-to-br from-[#FFF1F6] to-[#F9CEE0] border border-[#D43D75]/35 shadow-lg flex items-center justify-center mb-6"
          >
            <Heart className="w-9 h-9 text-[#D43D75] fill-[#D43D75]" />
          </motion.div>
          <p className="font-serif italic text-xl sm:text-3xl text-[#6E3752] mb-2">
            You got it right, my Queen
          </p>
          <h2 className="font-serif font-semibold text-4xl sm:text-6xl md:text-7xl leading-[1.08] max-w-3xl mb-4 rose-gold-text">
            Benjamin did this all for you, {content.recipientName}
          </h2>
          <p className="text-sm sm:text-base text-[#6E3752]">
            Get ready to smile at every single step…
          </p>
        </motion.div>
      )}
    </div>
  );
}
