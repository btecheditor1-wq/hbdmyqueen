import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Mic, Play, Save, Square, Trash2, Upload, Volume2 } from 'lucide-react';
import {
  deleteVoiceNote,
  fetchVoiceNoteFull,
  formatFriendlyError,
  saveVoiceNote,
  updateVoiceNoteDetails,
} from '../../lib/firebase';
import {
  describeMicrophoneError,
  formatDuration,
  measureAudioDuration,
  pickSupportedAudioMimeType,
} from '../../lib/voiceNoteUtils';
import type { VoiceNoteMeta } from '../../types/birthday';

interface VoiceNoteTabProps {
  onNotice: (type: 'ok' | 'err', text: string) => void;
  onMetaChanged: (meta: VoiceNoteMeta | null) => void;
}

const MAX_RECORD_SECONDS = 300; // 5 minutes max at 32 kbps speech (~1.2 MB)
const MAX_UPLOAD_BYTES = 3.8 * 1024 * 1024; // ~3.8 MB raw audio

export function VoiceNoteTab({ onNotice, onMetaChanged }: VoiceNoteTabProps) {
  const [loading, setLoading] = useState(true);
  const [savedMeta, setSavedMeta] = useState<VoiceNoteMeta | null>(null);
  const [savedBlobUrl, setSavedBlobUrl] = useState<string>('');

  const [title, setTitle] = useState('One Last Thing From Benjamin');
  const [note, setNote] = useState('Put on your earphones and press play, my Queen.');

  // Recording state
  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [recordError, setRecordError] = useState<string | null>(null);

  // Pending draft audio (recorded or uploaded, waiting to be saved)
  const [pendingBlob, setPendingBlob] = useState<Blob | null>(null);
  const [pendingMime, setPendingMime] = useState('');
  const [pendingDuration, setPendingDuration] = useState(0);
  const [pendingUrl, setPendingUrl] = useState('');

  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [savingDetails, setSavingDetails] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const meterRafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const startedAtRef = useRef<number>(0);

  const cleanupRecordingHandles = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (meterRafRef.current !== null) {
      cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    recorderRef.current = null;
    setMicLevel(0);
  };

  useEffect(() => {
    let active = true;
    let initialUrl = '';

    async function load() {
      setLoading(true);
      try {
        const data = await fetchVoiceNoteFull();
        if (!active) {
          if (data?.blobUrl) URL.revokeObjectURL(data.blobUrl);
          return;
        }
        if (data) {
          initialUrl = data.blobUrl;
          setSavedMeta({
            title: data.title,
            note: data.note,
            mimeType: data.mimeType,
            durationSec: data.durationSec,
            chunkCount: data.chunkCount,
            updatedAt: data.updatedAt,
          });
          setSavedBlobUrl(data.blobUrl);
          setTitle(data.title);
          setNote(data.note);
          onMetaChanged({
            title: data.title,
            note: data.note,
            mimeType: data.mimeType,
            durationSec: data.durationSec,
            chunkCount: data.chunkCount,
            updatedAt: data.updatedAt,
          });
        } else {
          onMetaChanged(null);
        }
      } catch (err) {
        if (active) {
          onNotice('err', formatFriendlyError(err, 'Could not load saved voice note.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
      cleanupRecordingHandles();
      if (initialUrl) URL.revokeObjectURL(initialUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (pendingUrl) URL.revokeObjectURL(pendingUrl);
    };
  }, [pendingUrl]);

  const startRecording = async () => {
    setRecordError(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      setRecordError(
        'Direct microphone recording is not supported in this browser. Please upload a voice note file (M4A, MP3, WAV) below.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const chosenMime = pickSupportedAudioMimeType();
      const options: MediaRecorderOptions = {
        audioBitsPerSecond: 32000,
      };
      if (chosenMime) options.mimeType = chosenMime;

      const recorder = new MediaRecorder(stream, options);
      recorderRef.current = recorder;

      // Live microphone volume meter
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          const buf = new Uint8Array(analyser.frequencyBinCount);
          const updateMeter = () => {
            analyser.getByteTimeDomainData(buf);
            let sum = 0;
            for (let i = 0; i < buf.length; i++) {
              const v = (buf[i] - 128) / 128;
              sum += v * v;
            }
            const rms = Math.sqrt(sum / buf.length);
            setMicLevel(Math.min(1, rms * 4.5));
            meterRafRef.current = requestAnimationFrame(updateMeter);
          };
          meterRafRef.current = requestAnimationFrame(updateMeter);
        }
      } catch {
        // Level meter is optional
      }

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const elapsedSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
        const finalMime = recorder.mimeType || chosenMime || 'audio/mp4';
        const blob = new Blob(chunksRef.current, { type: finalMime });
        cleanupRecordingHandles();
        setRecording(false);

        if (blob.size < 200) {
          setRecordError('Recording was too short. Please try again and speak closer to the mic.');
          return;
        }
        if (blob.size > MAX_UPLOAD_BYTES) {
          setRecordError('Recording exceeded the ~3.8 MB limit. Please keep it a little shorter.');
          return;
        }

        if (pendingUrl) URL.revokeObjectURL(pendingUrl);
        const url = URL.createObjectURL(blob);
        setPendingBlob(blob);
        setPendingMime(finalMime);
        setPendingUrl(url);
        setPendingDuration(elapsedSec);
        setRecordSec(elapsedSec);
      };

      startedAtRef.current = Date.now();
      setRecordSec(0);
      setRecording(true);
      recorder.start(250);

      timerRef.current = window.setInterval(() => {
        const secs = Math.floor((Date.now() - startedAtRef.current) / 1000);
        setRecordSec(secs);
        if (secs >= MAX_RECORD_SECONDS && recorderRef.current?.state === 'recording') {
          recorderRef.current.stop();
        }
      }, 250);
    } catch (err) {
      cleanupRecordingHandles();
      setRecording(false);
      setRecordError(describeMicrophoneError(err));
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setRecordError(null);

    if (!file.type.startsWith('audio/') && !/\.(mp3|m4a|mp4|wav|ogg|webm|aac)$/i.test(file.name)) {
      setRecordError('Please choose an audio file (MP3, M4A, WAV, OGG, or WebM).');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setRecordError(
        `This file is ${(file.size / (1024 * 1024)).toFixed(1)} MB. Please choose an audio file under 3.8 MB.`
      );
      return;
    }

    if (pendingUrl) URL.revokeObjectURL(pendingUrl);
    const url = URL.createObjectURL(file);
    const measured = await measureAudioDuration(url);
    setPendingBlob(file);
    setPendingMime(file.type || 'audio/mpeg');
    setPendingUrl(url);
    setPendingDuration(measured);
    onNotice('ok', 'Audio ready to preview! Press "Save & Publish Voice Note" when you love it.');
  };

  const discardPending = () => {
    if (pendingUrl) URL.revokeObjectURL(pendingUrl);
    setPendingBlob(null);
    setPendingMime('');
    setPendingUrl('');
    setPendingDuration(0);
    setRecordSec(0);
  };

  const handlePublishVoiceNote = async () => {
    if (!pendingBlob) return;
    setUploading(true);
    setUploadPct(5);
    try {
      const meta = await saveVoiceNote({
        blob: pendingBlob,
        mimeType: pendingMime,
        durationSec: pendingDuration,
        title,
        note,
        onProgress: setUploadPct,
      });

      if (savedBlobUrl) URL.revokeObjectURL(savedBlobUrl);
      const livePreviewUrl = URL.createObjectURL(pendingBlob);
      setSavedBlobUrl(livePreviewUrl);
      setSavedMeta(meta);
      onMetaChanged(meta);
      discardPending();
      onNotice('ok', 'Voice note published! ASMAT will hear it right after the Grand Finale.');
    } catch (err) {
      onNotice('err', formatFriendlyError(err, 'Could not upload voice note.'));
    } finally {
      setUploading(false);
      setUploadPct(0);
    }
  };

  const handleSaveDetailsOnly = async () => {
    if (!savedMeta) return;
    setSavingDetails(true);
    try {
      await updateVoiceNoteDetails(title, note);
      const updated = { ...savedMeta, title: title.trim() || savedMeta.title, note: note.trim() };
      setSavedMeta(updated);
      onMetaChanged(updated);
      onNotice('ok', 'Voice note title and message updated.');
    } catch (err) {
      onNotice('err', formatFriendlyError(err, 'Could not update voice note details.'));
    } finally {
      setSavingDetails(false);
    }
  };

  const handleDeleteSaved = async () => {
    try {
      await deleteVoiceNote();
      if (savedBlobUrl) URL.revokeObjectURL(savedBlobUrl);
      setSavedBlobUrl('');
      setSavedMeta(null);
      onMetaChanged(null);
      onNotice('ok', 'Saved voice note removed.');
    } catch (err) {
      onNotice('err', formatFriendlyError(err, 'Could not delete voice note.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="royal-glass-elevated rounded-2xl p-6 sm:p-8 space-y-5">
        <div>
          <h2 className="font-serif font-semibold text-3xl text-[#351023]">
            Experience 08 · Final Voice Note
          </h2>
          <p className="text-xs text-[#6E3752] mt-1 leading-relaxed">
            Record straight from your microphone or upload a voice note (MP3, M4A, WAV up to 3.8 MB). Saved directly to your private Firebase database — no Cloudinary needed.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#351023] mb-1.5">
              Heading Shown to ASMAT
            </label>
            <input
              type="text"
              value={title}
              maxLength={120}
              onChange={(e) => setTitle(e.target.value)}
              className="pink-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#351023] mb-1.5">
              Little Note Above Play Button
            </label>
            <input
              type="text"
              value={note}
              maxLength={450}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Put on your earphones and press play, my Queen."
              className="pink-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        {/* Record or Upload Controls */}
        <div className="rounded-2xl border border-[#D43D75]/25 bg-[#FFF6FA] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            {!recording ? (
              <button
                type="button"
                onClick={() => void startRecording()}
                className="rosegold-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold"
              >
                <Mic className="w-4 h-4" />
                <span>{pendingBlob || savedMeta ? 'Record New Voice Note' : 'Start Recording'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#B8285C] text-white hover:bg-[#961E49] transition-colors"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop Recording · {formatDuration(recordSec)}</span>
              </button>
            )}

            {!recording && (
              <label className="pink-outline-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#D43D75]" />
                <span>Upload Audio File</span>
                <input
                  type="file"
                  accept="audio/*,.mp3,.m4a,.mp4,.wav,.ogg,.webm"
                  className="sr-only"
                  onChange={(e) => void handleFileUpload(e)}
                />
              </label>
            )}
          </div>

          {recording && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs text-[#B8285C] font-medium">
                <span>Recording your voice… speak from the heart</span>
                <span className="tabular-nums">
                  {formatDuration(recordSec)} / {formatDuration(MAX_RECORD_SECONDS)}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#F5D0DE] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#EC6495] to-[#B8285C] transition-all duration-75"
                  style={{ width: `${Math.max(4, micLevel * 100)}%` }}
                />
              </div>
            </div>
          )}

          {recordError && (
            <p role="alert" className="text-xs text-[#B8285C] font-medium leading-relaxed">
              {recordError}
            </p>
          )}

          {/* Pending Draft Preview */}
          {pendingUrl && pendingBlob && !recording && (
            <div className="rounded-xl border border-[#D43D75]/30 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#D43D75]">
                  <Play className="w-3.5 h-3.5 fill-current" />
                  New Recording Ready to Publish
                </span>
                <span className="text-[#6E3752] tabular-nums">
                  {pendingDuration > 0 ? `${formatDuration(pendingDuration)} · ` : ''}
                  {(pendingBlob.size / 1024).toFixed(0)} KB
                </span>
              </div>
              <audio controls src={pendingUrl} className="w-full h-10" playsInline />
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => void handlePublishVoiceNote()}
                  className="rosegold-btn inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-semibold disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {uploading ? `Uploading… ${uploadPct}%` : 'Save & Publish Voice Note'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={discardPending}
                  className="pink-outline-btn px-4 py-2.5 rounded-full text-xs font-medium disabled:opacity-60"
                >
                  Discard
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Currently Saved Live Voice Note */}
      <div className="royal-glass-elevated rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h3 className="font-serif font-semibold text-2xl text-[#351023]">
            Live Voice Note on Website
          </h3>
          {savedMeta && (
            <span className="text-xs font-semibold text-[#D43D75] tabular-nums">
              {savedMeta.durationSec > 0 ? `${formatDuration(savedMeta.durationSec)} · ` : ''}
              Ready for ASMAT
            </span>
          )}
        </div>

        {loading ? (
          <p className="text-sm text-[#6E3752]">Checking saved voice note…</p>
        ) : !savedMeta ? (
          <div className="rounded-xl bg-[#FFF6FA] border border-[#D43D75]/15 p-6 text-sm text-[#6E3752]">
            No voice note published yet. Record or upload one above whenever you’re ready!
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-[#6E3752]">
              <Volume2 className="w-4 h-4 text-[#D43D75]" />
              <span>{savedMeta.title}</span>
            </div>
            {savedBlobUrl && (
              <audio controls src={savedBlobUrl} className="w-full h-10" playsInline />
            )}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={savingDetails}
                onClick={() => void handleSaveDetailsOnly()}
                className="pink-outline-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingDetails ? 'Saving…' : 'Save Title & Note'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteSaved()}
                className="pink-outline-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium text-[#B8285C]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Voice Note</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
