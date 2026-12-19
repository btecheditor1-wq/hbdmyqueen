import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Heart, Mic, Pause, Play, Sparkles, Volume2 } from 'lucide-react';
import { fetchVoiceNoteFull } from '../../lib/firebase';
import { formatDuration } from '../../lib/voiceNoteUtils';
import type { VoiceNoteData } from '../../types/birthday';

interface Exp08VoiceNoteProps {
  recipientName: string;
  onVoiceStart: () => void;
  onNext: () => void;
}

const WAVE_BARS = [
  0.32, 0.55, 0.78, 0.48, 0.92, 0.65, 0.42, 0.85,
  0.6, 0.96, 0.5, 0.72, 0.38, 0.88, 0.62, 0.45,
  0.8, 0.54, 0.9, 0.46, 0.7, 0.36, 0.64, 0.4,
];

export function Exp08VoiceNote({
  recipientName,
  onVoiceStart,
  onNext,
}: Exp08VoiceNoteProps) {
  const [voice, setVoice] = useState<VoiceNoteData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    let active = true;
    let createdUrl = '';

    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await fetchVoiceNoteFull();
        if (!active) {
          if (data?.blobUrl) URL.revokeObjectURL(data.blobUrl);
          return;
        }
        if (data) {
          createdUrl = data.blobUrl;
          setVoice(data);
          if (data.durationSec > 0) setDuration(data.durationSec);
        } else {
          setVoice(null);
        }
      } catch (err) {
        if (active) {
          console.error('Voice note load error:', err);
          setLoadError('Could not load the voice note right now.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, []);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      onVoiceStart();
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const handleSeek = (pct: number) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const nextTime = Math.max(0, Math.min(duration, pct * duration));
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center justify-center min-h-[68vh] text-center px-2">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65 }}
        className="mb-8"
      >
        <p className="text-xs text-[#D43D75] tracking-[0.16em] mb-2.5 font-semibold uppercase">
          Experience 08 · Final Touch From Benjamin
        </p>
        <h2 className="font-serif font-semibold text-4xl sm:text-5xl md:text-[54px] text-[#351023] leading-[1.06]">
          {voice?.title || 'A Voice Note For You'}
        </h2>
        <div className="editorial-rule max-w-[160px] mx-auto mt-3.5">
          <Sparkles className="w-3.5 h-3.5 text-[#D43D75]" />
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        className="w-full royal-glass-elevated rounded-3xl p-8 sm:p-11 flex flex-col items-center gap-6"
      >
        {loading ? (
          <div className="py-10 flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-[#FCE2EC] flex items-center justify-center">
              <Mic className="w-6 h-6 text-[#D43D75]" />
            </div>
            <p className="text-sm text-[#6E3752]">Preparing Benjamin’s voice note…</p>
          </div>
        ) : loadError ? (
          <div className="py-6 space-y-3">
            <p className="text-sm text-[#B8285C]">{loadError}</p>
          </div>
        ) : !voice ? (
          <div className="py-6 flex flex-col items-center gap-4 max-w-md">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#FFF0F6] to-[#FBD5E5] border border-[#D43D75]/30 flex items-center justify-center">
              <Mic className="w-7 h-7 text-[#D43D75]" />
            </div>
            <p className="font-serif italic text-2xl text-[#351023]">
              Benjamin saved this spot for a voice note just for you, {recipientName}.
            </p>
            <p className="text-xs text-[#6E3752] leading-relaxed">
              Record or upload your personal voice message in <strong className="text-[#D43D75]">/admin → Voice Note</strong> and it will appear right here with a glowing pink player.
            </p>
          </div>
        ) : (
          <>
            <audio
              ref={audioRef}
              src={voice.blobUrl}
              preload="metadata"
              playsInline
              onLoadedMetadata={(e) => {
                const dur = e.currentTarget.duration;
                if (Number.isFinite(dur) && dur > 0) setDuration(dur);
              }}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onEnded={() => {
                setIsPlaying(false);
                setCurrentTime(0);
              }}
              className="hidden"
            />

            <div className="flex items-center gap-2 text-xs text-[#6E3752]">
              <Volume2 className="w-3.5 h-3.5 text-[#D43D75]" />
              <span>{voice.note || 'Turn your volume up and press play, my Queen.'}</span>
            </div>

            {/* Luxury Pink Play Button + Animated Waveform */}
            <div className="w-full flex flex-col items-center gap-6 py-2">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause voice note' : 'Play voice note from Benjamin'}
                className="rosegold-btn w-20 h-20 rounded-full flex items-center justify-center shadow-xl"
              >
                {isPlaying ? (
                  <Pause className="w-8 h-8 fill-current" />
                ) : (
                  <Play className="w-8 h-8 fill-current translate-x-0.5" />
                )}
              </button>

              {/* Interactive Waveform Progress */}
              <div
                role="slider"
                tabIndex={0}
                aria-label="Voice note playback progress"
                aria-valuemin={0}
                aria-valuemax={Math.round(duration)}
                aria-valuenow={Math.round(currentTime)}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const pct = (e.clientX - rect.left) / rect.width;
                  handleSeek(pct);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') handleSeek(progress + 0.08);
                  else if (e.key === 'ArrowLeft') handleSeek(progress - 0.08);
                  else if (e.key === ' ') {
                    e.preventDefault();
                    togglePlay();
                  }
                }}
                className="w-full max-w-md flex items-center justify-between gap-1.5 h-16 px-2 cursor-pointer select-none"
              >
                {WAVE_BARS.map((heightPct, idx) => {
                  const barPct = idx / WAVE_BARS.length;
                  const active = barPct <= progress;
                  return (
                    <motion.span
                      key={idx}
                      animate={
                        isPlaying
                          ? {
                              scaleY: [
                                heightPct,
                                Math.min(1, heightPct + 0.35),
                                Math.max(0.22, heightPct - 0.2),
                                heightPct,
                              ],
                            }
                          : { scaleY: heightPct }
                      }
                      transition={
                        isPlaying
                          ? {
                              repeat: Infinity,
                              duration: 0.75 + (idx % 5) * 0.12,
                              ease: 'easeInOut',
                            }
                          : { duration: 0.25 }
                      }
                      className={`flex-1 h-12 rounded-full origin-center transition-colors duration-200 ${
                        active
                          ? 'bg-gradient-to-t from-[#B8285C] via-[#D43D75] to-[#F48AB2]'
                          : 'bg-[#E9C1D2]'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="w-full max-w-md flex items-center justify-between text-xs text-[#6E3752] tabular-nums">
                <span>{formatDuration(currentTime)}</span>
                <span className="inline-flex items-center gap-1.5 font-serif italic text-sm text-[#D43D75]">
                  <Heart className="w-3.5 h-3.5 fill-[#D43D75]" />
                  Benjamin
                </span>
                <span>{formatDuration(duration)}</span>
              </div>
            </div>
          </>
        )}

        <div className="pt-2">
          <button
            type="button"
            onClick={() => {
              if (audioRef.current) audioRef.current.pause();
              setIsPlaying(false);
              onNext();
            }}
            className="rosegold-btn inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full text-xs sm:text-sm font-semibold tracking-[0.08em] whitespace-nowrap"
          >
            <span>Rate Benjamin’s Surprise</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
