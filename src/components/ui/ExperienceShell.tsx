import { type ReactNode } from 'react';
import { ChevronLeft, Link2, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { STEP_META, STEP_ORDER, type ExperienceStep } from '../../types/birthday';

interface ExperienceShellProps {
  brandTitle: string;
  currentStep: ExperienceStep;
  unlocked: boolean;
  soundOn: boolean;
  musicAvailable: boolean;
  isPreview?: boolean;
  copiedLink?: boolean;
  onToggleSound: () => void;
  onGoBack: () => void;
  onReplay: () => void;
  onJumpToStep: (step: ExperienceStep) => void;
  onCopyShareLink: () => void;
  onExitPreview?: () => void;
  children: ReactNode;
}

export function ExperienceShell({
  brandTitle,
  currentStep,
  unlocked,
  soundOn,
  musicAvailable,
  isPreview = false,
  copiedLink = false,
  onToggleSound,
  onGoBack,
  onReplay,
  onJumpToStep,
  onCopyShareLink,
  onExitPreview,
  children,
}: ExperienceShellProps) {
  const stepIndex = STEP_ORDER.indexOf(currentStep);
  const progressPct = ((stepIndex + 1) / STEP_ORDER.length) * 100;
  const meta = STEP_META[currentStep];

  return (
    <div className="relative z-10 min-h-screen w-full flex flex-col justify-between">
      {/* Clean 3-zone top bar */}
      <header className="w-full px-5 sm:px-8 pt-5 pb-3 flex items-center justify-between gap-4 sm:gap-8">
        <button
          type="button"
          onClick={onReplay}
          className="font-serif font-semibold text-lg sm:text-xl tracking-wide text-[#351023] hover:text-[#D43D75] transition-colors whitespace-nowrap shrink-0"
        >
          {brandTitle}
        </button>

        <div className="hidden md:flex items-center gap-3 text-xs text-[#703E56] whitespace-nowrap shrink-0">
          {currentStep !== 'opening' && (
            <>
              <span className="tabular-nums font-semibold text-[#D43D75]">{meta.num}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#351023]">{meta.label}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {stepIndex + 1} / {STEP_ORDER.length}
              </span>
            </>
          )}
          {isPreview && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#D43D75] font-semibold">Preview Mode</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {isPreview && onExitPreview && (
            <button
              type="button"
              onClick={onExitPreview}
              className="pink-outline-btn px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0"
            >
              Back to Admin
            </button>
          )}
          {musicAvailable && (
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundOn ? 'Mute background music' : 'Play background music'}
              className="pink-outline-btn flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0"
            >
              {soundOn ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-[#D44D7E]" />
                  <span className="hidden sm:inline">Sound On</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-[#703E56]" />
                  <span className="hidden sm:inline">Sound Off</span>
                </>
              )}
            </button>
          )}
        </div>
      </header>

      {/* Main step stage */}
      <main className="flex-1 w-full flex flex-col justify-center px-5 sm:px-8 py-4 sm:py-6">
        {children}
      </main>

      {/* Neat blush footer & progress bar */}
      <footer className="w-full px-5 sm:px-8 pb-5 pt-2 flex flex-col gap-3">
        <div className="w-full max-w-5xl mx-auto h-1 bg-[#ECC2D2] relative overflow-hidden rounded-full">
          <div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#F27AA6] via-[#D43D75] to-[#A82558] transition-transform duration-500 ease-out origin-left rounded-full"
            style={{ width: '100%', transform: `scaleX(${progressPct / 100})` }}
          />
        </div>

        <div className="w-full max-w-5xl mx-auto flex items-center justify-between gap-4 text-xs text-[#703E56]">
          <div className="flex items-center gap-3">
            {stepIndex > 0 ? (
              <button
                type="button"
                onClick={onGoBack}
                className="flex items-center gap-1.5 text-[#703E56] hover:text-[#D44D7E] font-medium transition-colors py-1 whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>
            ) : (
              <span className="text-[#703E56] whitespace-nowrap">Made with love by Benjamin</span>
            )}
          </div>

          {/* Step jump dots — locked until she enters Benjamin */}
          <div className="hidden sm:flex items-center gap-2" role="navigation" aria-label="Journey steps">
            {STEP_ORDER.map((s, idx) => {
              const active = idx === stepIndex;
              const visited = idx < stepIndex;
              const locked = !unlocked && idx > 0;
              return (
                <button
                  key={s}
                  type="button"
                  disabled={locked}
                  title={locked ? 'Enter Benjamin’s name first to unlock' : STEP_META[s].label}
                  aria-label={`Go to ${STEP_META[s].label}`}
                  onClick={() => onJumpToStep(s)}
                  className={`rounded-full transition-all duration-300 ${
                    active
                      ? 'w-7 h-1.5 bg-[#D43D75]'
                      : visited
                      ? 'w-1.5 h-1.5 bg-[#EC6495] hover:bg-[#A82558]'
                      : locked
                      ? 'w-1.5 h-1.5 bg-[#351023]/15 cursor-not-allowed'
                      : 'w-1.5 h-1.5 bg-[#351023]/25 hover:bg-[#D43D75]/70'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={onCopyShareLink}
              className="flex items-center gap-1.5 text-[#703E56] hover:text-[#D44D7E] font-medium transition-colors py-1 whitespace-nowrap shrink-0"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>{copiedLink ? 'Link Copied' : 'Share'}</span>
            </button>
            {currentStep !== 'opening' && (
              <button
                type="button"
                onClick={onReplay}
                className="flex items-center gap-1.5 text-[#703E56] hover:text-[#D44D7E] font-medium transition-colors py-1 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Replay</span>
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
