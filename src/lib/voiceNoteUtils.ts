// Cross-browser voice note recording & formatting helpers

export function pickSupportedAudioMimeType(): string {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return '';
  }
  // Prefer MP4/AAC first because Safari/iOS, Chrome, Edge, and modern Firefox all play it natively
  const candidates = [
    'audio/mp4',
    'audio/mp4;codecs=mp4a.40.2',
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    } catch {
      // Continue checking fallbacks
    }
  }
  return '';
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read audio data.'));
    reader.readAsDataURL(blob);
  });
}

export function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType || 'audio/mp4' });
}

export function measureAudioDuration(blobUrl: string): Promise<number> {
  return new Promise((resolve) => {
    const audio = new Audio();
    let settled = false;
    const finish = (dur: number) => {
      if (settled) return;
      settled = true;
      audio.src = '';
      resolve(Number.isFinite(dur) && dur > 0 ? Math.min(900, Math.round(dur)) : 0);
    };
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      if (audio.duration === Infinity) {
        // Chrome WebM duration quirk workaround
        audio.currentTime = 1e6;
        audio.ontimeupdate = () => {
          audio.ontimeupdate = null;
          finish(audio.duration);
        };
      } else {
        finish(audio.duration);
      }
    };
    audio.onerror = () => finish(0);
    window.setTimeout(() => finish(0), 2500);
    audio.src = blobUrl;
  });
}

export function describeMicrophoneError(err: unknown): string {
  const name =
    typeof err === 'object' && err && 'name' in err
      ? String((err as { name?: unknown }).name)
      : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Microphone permission was blocked. Please allow microphone access in your browser settings, or upload a voice note file instead.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No microphone was found on this device. You can still upload an audio file (MP3, M4A, WAV).';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Your microphone is currently busy in another app. Close that app and try again, or upload an audio file.';
  }
  if (name === 'NotSupportedError') {
    return 'Direct recording is not supported in this browser. Please upload an audio file or try Chrome/Safari.';
  }
  return 'Could not start recording. Please allow microphone access or upload an audio file below.';
}
