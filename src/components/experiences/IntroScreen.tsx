import { motion } from 'framer-motion';
import { ArrowRight, Heart } from 'lucide-react';
import type { SiteContent } from '../../types/birthday';

interface IntroScreenProps {
  content: SiteContent;
  onNext: () => void;
}

export function IntroScreen({ content, onNext }: IntroScreenProps) {
  return (
    <div className="w-full max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-center min-h-[68vh]">
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="md:col-span-6 royal-glass-elevated rounded-3xl p-7 sm:p-10 text-left order-2 md:order-1 mt-52 md:mt-0"
      >
        <p className="text-xs sm:text-sm text-[#D44D7E] tracking-[0.08em] mb-3 font-semibold">
          {content.introSubheadline}
        </p>

        <h1 className="font-serif font-semibold text-4xl sm:text-5xl lg:text-6xl text-[#3B1528] leading-[1.06] mb-3">
          {content.introHeadline}
        </h1>

        <div className="flex items-center gap-3 mb-6">
          <span className="font-serif italic font-semibold text-4xl sm:text-5xl text-[#D44D7E] tracking-wide">
            {content.recipientName}
          </span>
          <Heart className="w-6 h-6 text-[#D44D7E] fill-[#D44D7E] shrink-0" />
        </div>

        <p className="text-sm sm:text-base text-[#5E2E46] leading-[1.85] mb-8 max-w-xl">
          {content.introMessage}
        </p>

        <button
          type="button"
          onClick={onNext}
          className="rosegold-btn inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full text-xs sm:text-sm font-semibold tracking-[0.08em] whitespace-nowrap"
        >
          <span>Let the Magic Begin</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </motion.div>

      {/* Open space framing the 3D pink birthday cake */}
      <div className="md:col-span-6 hidden md:block min-h-[420px]" aria-hidden="true" />
    </div>
  );
}
