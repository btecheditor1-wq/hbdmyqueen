import { useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Link2, RotateCcw, Sparkles, Star } from 'lucide-react';
import { formatFriendlyError, submitRating } from '../../lib/firebase';
import type { SiteContent } from '../../types/birthday';

interface RatingScreenProps {
  content: SiteContent;
  isPreview?: boolean;
  onCelebrationPulse: () => void;
  onReplay: () => void;
  onCopyShareLink: () => void;
  copiedLink: boolean;
}

const STAR_LABELS = [
  'Needs a little more pink magic',
  'Sweet try, Benjamin',
  'That made me smile',
  'So adorable & unforgettable',
  '10/10 — Benjamin nailed it!',
];

export function RatingScreen({
  content,
  isPreview = false,
  onCelebrationPulse,
  onReplay,
  onCopyShareLink,
  copiedLink,
}: RatingScreenProps) {
  const [stars, setStars] = useState(5);
  const [hovered, setHovered] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');
  const [savePreviewTest, setSavePreviewTest] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [savedToDb, setSavedToDb] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const displayStar = hovered ?? stars;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (stars < 1 || stars > 5) {
      setError('Please select a rating between 1 and 5 stars.');
      return;
    }

    if (isPreview && !savePreviewTest) {
      setSavedToDb(false);
      setSubmitted(true);
      onCelebrationPulse();
      return;
    }

    setSubmitting(true);
    try {
      await submitRating(stars, feedback);
      setSavedToDb(true);
      setSubmitted(true);
      onCelebrationPulse();
    } catch (err) {
      setError(
        formatFriendlyError(
          err,
          'Could not save your review right now. Please try again in a moment.'
        )
      );
      console.error('Rating submission failed:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center justify-center min-h-[68vh] text-center">
      <AnimatePresence mode="wait">
        {!submitted ? (
          <motion.form
            key="form"
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.65 }}
            className="w-full royal-glass-elevated rounded-3xl p-8 sm:p-11 flex flex-col items-center"
          >
            <p className="text-xs text-[#D43D75] tracking-[0.16em] mb-3 font-semibold uppercase">
              The Final Note
            </p>
            <h2 className="font-serif font-semibold text-4xl sm:text-5xl text-[#351023] mb-3 leading-[1.08]">
              {content.ratingHeadline}
            </h2>
            <div className="editorial-rule w-32 mb-4">
              <Sparkles className="w-3.5 h-3.5 text-[#D43D75]" />
            </div>
            <p className="text-sm sm:text-base text-[#54223B] mb-8 max-w-md">
              {content.ratingSubheadline}
            </p>

            {/* 5-Star Selector */}
            <div
              role="radiogroup"
              aria-label="Rate Benjamin's birthday surprise from 1 to 5 stars"
              className="flex items-center justify-center gap-2 sm:gap-3 mb-3"
              onMouseLeave={() => setHovered(null)}
            >
              {[1, 2, 3, 4, 5].map((num) => {
                const active = num <= displayStar;
                return (
                  <button
                    key={num}
                    type="button"
                    role="radio"
                    aria-checked={stars === num}
                    aria-label={`${num} star${num > 1 ? 's' : ''}`}
                    onMouseEnter={() => setHovered(num)}
                    onClick={() => setStars(num)}
                    className="p-2 rounded-full transition-transform duration-150 hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D43D75]"
                  >
                    <Star
                      className={`w-9 h-9 sm:w-11 sm:h-11 transition-colors duration-200 ${
                        active ? 'text-[#D43D75] fill-[#EC6495]' : 'text-[#D43D75]/25'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <p className="font-serif italic font-semibold text-lg text-[#D43D75] mb-7 min-h-[28px]">
              {STAR_LABELS[displayStar - 1]}
            </p>

            <label className="sr-only" htmlFor="asmat-feedback">
              Share your thoughts
            </label>
            <textarea
              id="asmat-feedback"
              rows={4}
              maxLength={1500}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Tell Benjamin what made you smile while exploring your surprise..."
              className="pink-input w-full rounded-2xl px-5 py-4 text-sm resize-none mb-2"
            />
            <div className="w-full flex items-center justify-between text-[11px] text-[#6E3752] mb-5 px-1">
              <span>Optional private note for Benjamin</span>
              <span className="tabular-nums">{feedback.length} / 1500</span>
            </div>

            {isPreview && (
              <label className="w-full flex items-center justify-center gap-2.5 text-xs text-[#54223B] mb-5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={savePreviewTest}
                  onChange={(e) => setSavePreviewTest(e.target.checked)}
                  className="accent-[#D43D75] w-4 h-4"
                />
                <span>Also save this test review to Admin Reviews</span>
              </label>
            )}

            {error && (
              <p role="alert" className="text-xs text-[#B8285C] mb-4 font-medium max-w-md">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="rosegold-btn inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full text-xs sm:text-sm font-semibold tracking-[0.08em] disabled:opacity-60 whitespace-nowrap"
            >
              <span>{submitting ? 'Sending…' : 'Submit My Review'}</span>
              <Heart className="w-4 h-4 fill-current" />
            </button>
          </motion.form>
        ) : (
          <motion.div
            key="thankyou"
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="w-full royal-glass-elevated rounded-3xl p-9 sm:p-12 flex flex-col items-center gap-6"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 220, damping: 14, delay: 0.1 }}
              className="w-16 h-16 rounded-full bg-gradient-to-br from-[#FFF0F6] to-[#FBD2E3] border border-[#D43D75]/35 flex items-center justify-center"
            >
              <Heart className="w-8 h-8 text-[#D43D75] fill-[#D43D75]" />
            </motion.div>

            <h2 className="font-serif font-semibold text-4xl sm:text-5xl rose-gold-text">
              Thank You, {content.recipientName}
            </h2>

            <p className="font-serif italic text-xl sm:text-2xl text-[#54223B] leading-[1.6] max-w-lg">
              {content.ratingThankYou}
            </p>

            <div className="flex items-center gap-1.5 text-[#D43D75]">
              {Array.from({ length: stars }).map((_, i) => (
                <Star key={i} className="w-5 h-5 fill-[#EC6495]" />
              ))}
            </div>

            {isPreview && (
              <p className="text-xs text-[#6E3752]">
                {savedToDb
                  ? 'Saved! Return to /admin → Reviews to see this submission.'
                  : 'Preview simulation only — not saved to database.'}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={onReplay}
                className="rosegold-btn inline-flex items-center gap-2 px-7 py-3 rounded-full text-xs font-semibold tracking-[0.08em] whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay the Experience</span>
              </button>
              <button
                type="button"
                onClick={onCopyShareLink}
                className="pink-outline-btn inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-medium whitespace-nowrap"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>{copiedLink ? 'Link Copied' : 'Copy Birthday Link'}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
