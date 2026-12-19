import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AdminPanel } from './components/admin/AdminPanel';
import { Exp01Universe } from './components/experiences/Exp01Universe';
import { Exp02Reminders } from './components/experiences/Exp02Reminders';
import { Exp03Gift } from './components/experiences/Exp03Gift';
import { Exp04Letter } from './components/experiences/Exp04Letter';
import { Exp05Gallery } from './components/experiences/Exp05Gallery';
import { Exp06Wish } from './components/experiences/Exp06Wish';
import { Exp07Finale } from './components/experiences/Exp07Finale';
import { Exp08VoiceNote } from './components/experiences/Exp08VoiceNote';
import { IntroScreen } from './components/experiences/IntroScreen';
import { OpeningScreen } from './components/experiences/OpeningScreen';
import { RatingScreen } from './components/experiences/RatingScreen';
import { RoyalSceneCanvas } from './components/three/RoyalSceneCanvas';
import { CustomCursor } from './components/ui/CustomCursor';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ExperienceShell } from './components/ui/ExperienceShell';
import { romanticAudio } from './lib/audioEngine';
import {
  fetchMemoryNotes,
  fetchSiteContent,
  recordVisitEvent,
  testConnection,
} from './lib/firebase';
import {
  DEFAULT_SITE_CONTENT,
  STEP_ORDER,
  type ExperienceStep,
  type MemoryNote,
  type SiteContent,
} from './types/birthday';

type RouteMode = 'experience' | 'admin' | 'preview';

function getRouteFromPath(pathname: string): RouteMode {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/admin') return 'admin';
  if (clean === '/preview') return 'preview';
  return 'experience';
}

function copyTextToClipboard(text: string): void {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).catch(() => {
      fallbackCopyText(text);
    });
    return;
  }
  fallbackCopyText(text);
}

function fallbackCopyText(text: string): void {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  } catch {
    // Ignore unsupported clipboard environments
  }
}

export default function App() {
  const [route, setRoute] = useState<RouteMode>(() =>
    typeof window !== 'undefined' ? getRouteFromPath(window.location.pathname) : 'experience'
  );
  const [content, setContent] = useState<SiteContent>({ ...DEFAULT_SITE_CONTENT });
  const [memoryNotes, setMemoryNotes] = useState<MemoryNote[]>([]);
  const [booting, setBooting] = useState(true);

  const [step, setStep] = useState<ExperienceStep>('opening');
  const [unlocked, setUnlocked] = useState(false);
  const [openingReveal, setOpeningReveal] = useState(false);
  const [giftOpened, setGiftOpened] = useState(false);
  const [wishMade, setWishMade] = useState(false);
  const [celebrationPulse, setCelebrationPulse] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const navigate = useCallback((nextRoute: RouteMode) => {
    const path = nextRoute === 'admin' ? '/admin' : nextRoute === 'preview' ? '/preview' : '/';
    if (typeof window !== 'undefined' && window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(nextRoute);
    if (nextRoute !== 'admin') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(getRouteFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        await testConnection();
        const [loadedContent, loadedNotes] = await Promise.all([
          fetchSiteContent().catch(() => ({ ...DEFAULT_SITE_CONTENT })),
          fetchMemoryNotes().catch(() => []),
        ]);
        if (!cancelled) {
          setContent(loadedContent);
          setMemoryNotes(loadedNotes);
        }
      } finally {
        if (!cancelled) {
          window.setTimeout(() => setBooting(false), 320);
        }
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.title = `${content.brandTitle} ❤️`;
  }, [content.brandTitle]);

  useEffect(() => {
    if (route === 'experience' || route === 'preview') {
      void recordVisitEvent(route === 'preview');
    }
  }, [route]);

  useEffect(() => {
    if (route === 'admin' && soundOn) {
      romanticAudio.stop();
      setSoundOn(false);
    }
  }, [route, soundOn]);

  useEffect(() => {
    return () => romanticAudio.stop();
  }, []);

  const handleToggleSound = async () => {
    if (!content.musicEnabled) return;
    if (soundOn) {
      romanticAudio.stop();
      setSoundOn(false);
    } else {
      await romanticAudio.start(content.musicUrl);
      setSoundOn(true);
    }
  };

  const handleUnlockSurprise = () => {
    if (openingReveal) return;
    setUnlocked(true);
    romanticAudio.playChime(659.25);
    if (content.musicEnabled && !soundOn) {
      void romanticAudio.start(content.musicUrl).then(() => setSoundOn(true));
    }
    setOpeningReveal(true);
    setCelebrationPulse((p) => p + 1);
    window.setTimeout(() => {
      setOpeningReveal(false);
      setStep('intro');
    }, 2200);
  };

  const handleGoNext = () => {
    if (!unlocked) return;
    const idx = STEP_ORDER.indexOf(step);
    if (idx >= 0 && idx < STEP_ORDER.length - 1) {
      romanticAudio.playChime(587.33 + idx * 45);
      setStep(STEP_ORDER[idx + 1]);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleGoBack = () => {
    const idx = STEP_ORDER.indexOf(step);
    if (idx > 0) {
      setStep(STEP_ORDER[idx - 1]);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleJumpToStep = (target: ExperienceStep) => {
    if (!unlocked && target !== 'opening') return;
    setStep(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReplay = () => {
    setGiftOpened(false);
    setWishMade(false);
    setOpeningReveal(false);
    setUnlocked(false);
    setStep('opening');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenGift = () => {
    if (!giftOpened) {
      setGiftOpened(true);
      romanticAudio.playChime(783.99);
      setCelebrationPulse((p) => p + 1);
    }
  };

  const handleMakeWish = () => {
    if (!wishMade) {
      setWishMade(true);
      romanticAudio.playChime(1046.5);
    }
  };

  const handleCopyShareLink = () => {
    const url = `${window.location.origin}/`;
    copyTextToClipboard(url);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2400);
  };

  const handleOpenPreview = () => {
    setGiftOpened(false);
    setWishMade(false);
    setUnlocked(false);
    setStep('opening');
    navigate('preview');
  };

  return (
    <ErrorBoundary>
      <div className="relative screen-safe w-full bg-[#FBE9F0] text-[#351023] overflow-x-hidden">
        <CustomCursor enabled={route !== 'admin'} />

        <RoyalSceneCanvas
          step={step}
          giftOpened={giftOpened}
          wishMade={wishMade}
          celebrationPulse={celebrationPulse}
          isAdminRoute={route === 'admin'}
        />

        {/* Delicate blush boot screen */}
        <AnimatePresence>
          {booting && (
            <motion.div
              key="loader"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55 }}
              className="fixed inset-0 z-[80] bg-[#FBEBF0] flex flex-col items-center justify-center gap-4 px-6"
            >
              <p className="font-serif italic font-semibold text-2xl sm:text-3xl text-[#3B1528] tracking-wide text-center">
                Benjamin is preparing your surprise, ASMAT
              </p>
              <div className="w-40 h-1 bg-[#EFC6D4] overflow-hidden relative rounded-full">
                <motion.div
                  initial={{ x: '-100%' }}
                  animate={{ x: '100%' }}
                  transition={{ repeat: Infinity, duration: 1.1, ease: 'easeInOut' }}
                  className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-[#D44D7E] to-transparent"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {route === 'admin' ? (
          <AdminPanel
            onContentSaved={(c) => setContent(c)}
            onMemoryNotesChanged={(n) => setMemoryNotes(n)}
            onOpenPreview={handleOpenPreview}
            onReturnPublic={() => navigate('experience')}
          />
        ) : (
          <ExperienceShell
            brandTitle={content.brandTitle}
            currentStep={step}
            unlocked={unlocked}
            soundOn={soundOn}
            musicAvailable={content.musicEnabled}
            isPreview={route === 'preview'}
            copiedLink={copiedLink}
            onToggleSound={() => void handleToggleSound()}
            onGoBack={handleGoBack}
            onReplay={handleReplay}
            onJumpToStep={handleJumpToStep}
            onCopyShareLink={handleCopyShareLink}
            onExitPreview={() => navigate('admin')}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="w-full"
              >
                {step === 'opening' && (
                  <OpeningScreen
                    content={content}
                    revealing={openingReveal}
                    onUnlock={handleUnlockSurprise}
                  />
                )}
                {step === 'intro' && (
                  <IntroScreen content={content} onNext={handleGoNext} />
                )}
                {step === 'exp01' && (
                  <Exp01Universe content={content} onNext={handleGoNext} />
                )}
                {step === 'exp02' && (
                  <Exp02Reminders
                    content={content}
                    onCardReveal={() => romanticAudio.playChime(740)}
                    onNext={handleGoNext}
                  />
                )}
                {step === 'exp03' && (
                  <Exp03Gift
                    content={content}
                    giftOpened={giftOpened}
                    onOpenGift={handleOpenGift}
                    onNext={handleGoNext}
                  />
                )}
                {step === 'exp04' && (
                  <Exp04Letter
                    content={content}
                    onSealBreak={() => romanticAudio.playChime(523.25)}
                    onNext={handleGoNext}
                  />
                )}
                {step === 'exp05' && (
                  <Exp05Gallery
                    content={content}
                    notes={memoryNotes}
                    onNext={handleGoNext}
                  />
                )}
                {step === 'exp06' && (
                  <Exp06Wish
                    content={content}
                    wishMade={wishMade}
                    onMakeWish={handleMakeWish}
                    onRelight={() => setWishMade(false)}
                    onNext={handleGoNext}
                  />
                )}
                {step === 'exp07' && (
                  <Exp07Finale
                    content={content}
                    onFireworkPulse={() => {
                      romanticAudio.playChime(880);
                      setCelebrationPulse((p) => p + 1);
                    }}
                    onNext={handleGoNext}
                  />
                )}
                {step === 'voicenote' && (
                  <Exp08VoiceNote
                    recipientName={content.recipientName}
                    onVoiceStart={() => {
                      if (soundOn) {
                        romanticAudio.stop();
                        setSoundOn(false);
                      }
                    }}
                    onNext={handleGoNext}
                  />
                )}
                {step === 'rating' && (
                  <RatingScreen
                    content={content}
                    isPreview={route === 'preview'}
                    onCelebrationPulse={() => {
                      romanticAudio.playChime(987.77);
                      setCelebrationPulse((p) => p + 1);
                    }}
                    onReplay={handleReplay}
                    onCopyShareLink={handleCopyShareLink}
                    copiedLink={copiedLink}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </ExperienceShell>
        )}
      </div>
    </ErrorBoundary>
  );
}
