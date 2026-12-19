// Procedural romantic music-box & warm velvet pad synthesizer (zero external 404 assets)
// Cross-browser safe (reuses one AudioContext to satisfy iOS Safari / Chrome limits).

const MELODY_NOTES_HZ = [
  523.25, // C5
  659.25, // E5
  783.99, // G5
  987.77, // B5
  880.0,  // A5
  659.25, // E5
  587.33, // D5
  783.99, // G5
  698.46, // F5
  880.0,  // A5
  1046.5, // C6
  987.77, // B5
  880.0,  // A5
  783.99, // G5
  659.25, // E5
  587.33, // D5
];

const PAD_CHORDS_HZ: number[][] = [
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [146.83, 174.61, 220.0, 261.63], // Dm7
  [220.0, 261.63, 329.63, 392.0],  // Am7
  [196.0, 246.94, 293.66, 392.0],  // G
];

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return w.AudioContext || w.webkitAudioContext || null;
}

class RomanticAudioEngine {
  private ctx: AudioContext | null = null;
  private chimeCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noteTimer: number | null = null;
  private chordTimer: number | null = null;
  private noteIndex = 0;
  private chordIndex = 0;
  private htmlAudio: HTMLAudioElement | null = null;
  private currentUrl = '';
  private playing = false;

  public async start(customUrl?: string): Promise<void> {
    if (this.playing && this.currentUrl === (customUrl || '')) return;
    this.stop();

    const cleanUrl = (customUrl || '').trim();
    if (cleanUrl.startsWith('https://')) {
      this.currentUrl = cleanUrl;
      const audio = new Audio(cleanUrl);
      audio.loop = true;
      audio.volume = 0.42;
      audio.preload = 'auto';
      // Do NOT set crossOrigin='anonymous' so third-party HTTPS MP3s without CORS headers still play on Safari/Chrome
      this.htmlAudio = audio;
      try {
        await audio.play();
        this.playing = true;
        return;
      } catch (err) {
        console.warn('Custom audio playback failed; falling back to built-in nocturne.', err);
        this.htmlAudio = null;
        this.currentUrl = '';
      }
    }

    const AudioCtx = getAudioContextCtor();
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume().catch(() => {});
      }

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.001, this.ctx.currentTime);
      this.masterGain.gain.exponentialRampToValueAtTime(0.18, this.ctx.currentTime + 1.4);
      this.masterGain.connect(this.ctx.destination);

      this.playing = true;
      this.noteIndex = 0;
      this.chordIndex = 0;

      this.playPadChord();
      this.playMusicBoxNote();

      this.chordTimer = window.setInterval(() => {
        if (this.playing) this.playPadChord();
      }, 5200);

      this.noteTimer = window.setInterval(() => {
        if (this.playing) this.playMusicBoxNote();
      }, 1300);
    } catch (err) {
      console.warn('Web Audio start skipped:', err);
    }
  }

  public stop(): void {
    this.playing = false;
    if (this.noteTimer !== null) {
      window.clearInterval(this.noteTimer);
      this.noteTimer = null;
    }
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.htmlAudio) {
      try {
        this.htmlAudio.pause();
        this.htmlAudio.src = '';
      } catch {
        // Ignore teardown issues
      }
      this.htmlAudio = null;
      this.currentUrl = '';
    }
    if (this.ctx && this.masterGain) {
      const ctx = this.ctx;
      const gain = this.masterGain;
      try {
        gain.gain.cancelScheduledValues(ctx.currentTime);
        gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
        window.setTimeout(() => {
          ctx.close().catch(() => {});
        }, 450);
      } catch {
        ctx.close().catch(() => {});
      }
      this.ctx = null;
      this.masterGain = null;
    }
  }

  public playChime(freq = 880): void {
    try {
      let ctx = this.ctx;
      if (!ctx) {
        if (!this.chimeCtx || this.chimeCtx.state === 'closed') {
          const AudioCtx = getAudioContextCtor();
          if (!AudioCtx) return;
          this.chimeCtx = new AudioCtx();
        }
        ctx = this.chimeCtx;
      }
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.07, ctx.currentTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.95);
    } catch {
      // Audio feedback is optional
    }
  }

  private playMusicBoxNote(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const freq = MELODY_NOTES_HZ[this.noteIndex % MELODY_NOTES_HZ.length];
    this.noteIndex += 1;

    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.14, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.22, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0008, now + 2.4);

    osc.connect(env);
    overtone.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(this.masterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 2.5);
    overtone.stop(now + 2.5);
  }

  private playPadChord(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const chord = PAD_CHORDS_HZ[this.chordIndex % PAD_CHORDS_HZ.length];
    this.chordIndex += 1;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, now);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.16, now + 1.6);
    env.gain.linearRampToValueAtTime(0.12, now + 3.8);
    env.gain.exponentialRampToValueAtTime(0.0008, now + 5.6);

    filter.connect(env);
    env.connect(this.masterGain);

    for (const hz of chord) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + 5.7);
    }
  }
}

export const romanticAudio = new RomanticAudioEngine();
