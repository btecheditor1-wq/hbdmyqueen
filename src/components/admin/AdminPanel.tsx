import { useEffect, useState, type FormEvent } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BookHeart,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Heart,
  Link2,
  Lock,
  LogOut,
  Mail,
  Mic,
  Music,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldAlert,
  Star,
  Trash2,
} from 'lucide-react';
import { VoiceNoteTab } from './VoiceNoteTab';
import {
  addMemoryNote,
  auth,
  checkIsAdminUser,
  consumeRedirectSignIn,
  deleteMemoryNote,
  deleteRating,
  fetchMemoryNotes,
  fetchSiteContent,
  fetchVisitCount,
  fetchVoiceNoteMeta,
  formatFriendlyError,
  saveSiteContent,
  signInAdminWithEmailPassword,
  signInAdminWithGoogle,
  signOutAdmin,
  subscribeToRatings,
  updateMemoryNote,
} from '../../lib/firebase';
import {
  DEFAULT_LETTER_PLACEHOLDER,
  DEFAULT_SITE_CONTENT,
  type MemoryNote,
  type RatingSubmission,
  type SiteContent,
  type VoiceNoteMeta,
} from '../../types/birthday';

type AdminTab = 'overview' | 'copy' | 'letter' | 'memories' | 'voicenote' | 'music' | 'reviews';

interface AdminPanelProps {
  onContentSaved: (content: SiteContent) => void;
  onMemoryNotesChanged: (notes: MemoryNote[]) => void;
  onOpenPreview: () => void;
  onReturnPublic: () => void;
}

export function AdminPanel({
  onContentSaved,
  onMemoryNotesChanged,
  onOpenPreview,
  onReturnPublic,
}: AdminPanelProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [draft, setDraft] = useState<SiteContent>({ ...DEFAULT_SITE_CONTENT });
  const [memoryNotes, setMemoryNotes] = useState<MemoryNote[]>([]);
  const [ratings, setRatings] = useState<RatingSubmission[]>([]);
  const [ratingsError, setRatingsError] = useState<string | null>(null);
  const [visitCount, setVisitCount] = useState<number | null>(null);
  const [voiceNoteMeta, setVoiceNoteMeta] = useState<VoiceNoteMeta | null>(null);

  const [dataLoading, setDataLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // "Remember when..." memory note form state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteDateLabel, setNoteDateLabel] = useState('');
  const [noteMessage, setNoteMessage] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [savingNote, setSavingNote] = useState(false);
  const [showLetterPreview, setShowLetterPreview] = useState(false);
  const [letterNotice, setLetterNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    void consumeRedirectSignIn();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const allowed = await checkIsAdminUser(nextUser);
        setIsAdmin(allowed);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 6500);
  };

  // Use Promise.allSettled so one failing query NEVER blocks the rest of the panel!
  const loadAdminData = async () => {
    setDataLoading(true);
    const errors: string[] = [];

    const [contentRes, notesRes, countRes, voiceRes] = await Promise.allSettled([
      fetchSiteContent(),
      fetchMemoryNotes(),
      fetchVisitCount(),
      fetchVoiceNoteMeta(),
    ]);

    if (contentRes.status === 'fulfilled') {
      setDraft(contentRes.value);
      onContentSaved(contentRes.value);
    } else {
      errors.push(`Settings: ${formatFriendlyError(contentRes.reason)}`);
    }

    if (notesRes.status === 'fulfilled') {
      setMemoryNotes(notesRes.value);
      onMemoryNotesChanged(notesRes.value);
    } else {
      errors.push(`Memories: ${formatFriendlyError(notesRes.reason)}`);
    }

    if (countRes.status === 'fulfilled') {
      setVisitCount(countRes.value);
    } else {
      setVisitCount(null);
    }

    if (voiceRes.status === 'fulfilled') {
      setVoiceNoteMeta(voiceRes.value);
    }

    if (errors.length > 0) {
      showNotice('err', errors.join(' · '));
    }
    setDataLoading(false);
  };

  useEffect(() => {
    if (authReady && user && isAdmin) {
      void loadAdminData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid, isAdmin]);

  // Real-time live listener for reviews so submitted ratings appear instantly!
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setRatings([]);
      return;
    }
    setRatingsError(null);
    const unsub = subscribeToRatings(
      (items) => {
        setRatings(items);
        setRatingsError(null);
      },
      (err) => {
        setRatingsError(formatFriendlyError(err, 'Could not stream live reviews.'));
      }
    );
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid, isAdmin]);

  const handleEmailPasswordLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!loginEmail.trim() || !loginPassword) {
      setAuthError('Please enter both your email address and password.');
      return;
    }
    setAuthLoading(true);
    try {
      const signedIn = await signInAdminWithEmailPassword(loginEmail, loginPassword);
      const allowed = await checkIsAdminUser(signedIn);
      setIsAdmin(allowed);
      if (allowed) {
        setLoginPassword('');
      } else {
        setAuthError(
          `Signed in as ${signedIn.email || 'unknown user'}, which does not have admin access to this private control room.`
        );
      }
    } catch (err) {
      setAuthError(formatFriendlyError(err, 'Sign-in failed. Please check your email and password.'));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const { user: signedIn, redirecting } = await signInAdminWithGoogle();
      if (redirecting) {
        setAuthError('Redirecting to Google Sign-In…');
        return;
      }
      if (!signedIn) return;
      const allowed = await checkIsAdminUser(signedIn);
      setIsAdmin(allowed);
      if (!allowed) {
        if (!signedIn.emailVerified) {
          setAuthError(
            `Signed in as ${signedIn.email || 'unknown user'}, but your email is not marked verified yet.`
          );
        } else {
          setAuthError(
            `Signed in as ${signedIn.email || 'unknown user'}, which does not have admin access to this private control room.`
          );
        }
      }
    } catch (err) {
      setAuthError(formatFriendlyError(err, 'Sign-in cancelled or failed.'));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveContent = async (nextContent?: SiteContent, fromLetterTab = false) => {
    const payload = nextContent ?? draft;
    const rawMusic = (payload.musicUrl || '').trim();
    if (rawMusic.length > 0 && !rawMusic.startsWith('https://')) {
      const msg =
        'Custom audio link in the Music tab must start with https:// (or leave it blank to use the built-in melody).';
      showNotice('err', msg);
      if (fromLetterTab) setLetterNotice({ type: 'err', text: msg });
      return;
    }
    setSaving(true);
    if (fromLetterTab) setLetterNotice(null);
    try {
      const savedClean = await saveSiteContent(payload);
      setDraft(savedClean);
      onContentSaved(savedClean);
      const okMsg = fromLetterTab
        ? savedClean.exp04IsPlaceholder || !savedClean.exp04LetterBody.trim()
          ? 'Saved — placeholder text is currently active.'
          : 'Personal letter saved! It is now live behind the pink wax seal.'
        : 'Saved! Every setting is live on the birthday experience.';
      showNotice('ok', okMsg);
      if (fromLetterTab) setLetterNotice({ type: 'ok', text: okMsg });
    } catch (err) {
      const errMsg = formatFriendlyError(err, 'Failed to save changes.');
      showNotice('err', errMsg);
      if (fromLetterTab) setLetterNotice({ type: 'err', text: errMsg });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}/`;
    const copyFallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        // Ignore clipboard restriction
      }
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(copyFallback);
    } else {
      copyFallback();
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2400);
  };

  const resetNoteForm = () => {
    setEditingNoteId(null);
    setNoteTitle('');
    setNoteDateLabel('');
    setNoteMessage('');
  };

  const handleSaveMemoryNote = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = noteTitle.trim();
    const trimmedMsg = noteMessage.trim();
    if (!trimmedTitle || !trimmedMsg) {
      showNotice('err', 'Please write both a "Remember when..." title and the memory story.');
      return;
    }

    setSavingNote(true);
    try {
      if (editingNoteId) {
        const existing = memoryNotes.find((m) => m.id === editingNoteId);
        await updateMemoryNote(editingNoteId, {
          title: trimmedTitle,
          dateLabel: noteDateLabel.trim(),
          message: trimmedMsg,
          order: existing?.order ?? memoryNotes.length,
        });
        showNotice('ok', 'Memory note updated.');
      } else {
        await addMemoryNote({
          title: trimmedTitle,
          dateLabel: noteDateLabel.trim(),
          message: trimmedMsg,
          order: memoryNotes.length,
        });
        showNotice('ok', 'Memory added! Sample placeholders are now replaced.');
      }
      resetNoteForm();
      const updated = await fetchMemoryNotes();
      setMemoryNotes(updated);
      onMemoryNotesChanged(updated);
    } catch (err) {
      showNotice('err', formatFriendlyError(err, 'Could not save memory note.'));
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteMemoryNote = async (id: string) => {
    try {
      await deleteMemoryNote(id);
      const updated = memoryNotes.filter((m) => m.id !== id);
      setMemoryNotes(updated);
      onMemoryNotesChanged(updated);
      if (editingNoteId === id) resetNoteForm();
      showNotice('ok', 'Memory note deleted.');
    } catch (err) {
      showNotice('err', formatFriendlyError(err, 'Could not delete memory note.'));
    }
  };

  const handleDeleteRating = async (id: string) => {
    try {
      await deleteRating(id);
      setRatings((prev) => prev.filter((r) => r.id !== id));
      showNotice('ok', 'Review removed.');
    } catch (err) {
      showNotice('err', formatFriendlyError(err, 'Could not delete review.'));
    }
  };

  const handleResetDefaults = () => {
    setDraft({ ...DEFAULT_SITE_CONTENT });
    showNotice('ok', 'Loaded default pink & Benjamin birthday copy. Click Save Changes to publish.');
  };

  const addReminderCard = () => {
    if (draft.exp02Cards.length >= 10) return;
    setDraft((prev) => ({
      ...prev,
      exp02Cards: [...prev.exp02Cards, 'A new sweet reminder from Benjamin.'],
    }));
  };

  const updateReminderCard = (idx: number, val: string) => {
    setDraft((prev) => ({
      ...prev,
      exp02Cards: prev.exp02Cards.map((c, i) => (i === idx ? val : c)),
    }));
  };

  const removeReminderCard = (idx: number) => {
    if (draft.exp02Cards.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      exp02Cards: prev.exp02Cards.filter((_, i) => i !== idx),
    }));
  };

  const averageRating =
    ratings.length > 0
      ? (ratings.reduce((sum, r) => sum + r.stars, 0) / ratings.length).toFixed(1)
      : '—';

  if (!authReady) {
    return (
      <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
        <p className="text-sm text-[#6E3752]">Checking private access…</p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center p-6">
        <div className="royal-glass-elevated max-w-md w-full rounded-3xl p-8 sm:p-10 text-center">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#FFF0F6] to-[#FBD2E3] border border-[#D43D75]/30 flex items-center justify-center mx-auto mb-5">
            {user && !isAdmin ? (
              <ShieldAlert className="w-5 h-5 text-[#B8285C]" />
            ) : (
              <Lock className="w-5 h-5 text-[#D43D75]" />
            )}
          </div>

          <h1 className="font-serif font-semibold text-3xl sm:text-4xl text-[#351023] mb-2">
            Private Control Room
          </h1>
          <p className="text-sm text-[#54223B] leading-relaxed mb-6">
            {user && !isAdmin
              ? 'This account is not authorized to edit ASMAT’s birthday experience.'
              : 'Sign in with your admin email and password to manage the personal letter, “Remember when…” notes, voice note, music, and reviews.'}
          </p>

          {authError && (
            <p role="alert" className="text-xs text-[#B8285C] mb-5 leading-relaxed font-medium">
              {authError}
            </p>
          )}

          {user && !isAdmin ? (
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => void signOutAdmin()}
                className="rosegold-btn w-full py-3 rounded-full text-xs font-semibold tracking-wider"
              >
                Sign Out
              </button>
              <button
                type="button"
                onClick={onReturnPublic}
                className="pink-outline-btn w-full py-3 rounded-full text-xs font-medium"
              >
                Return to Birthday Experience
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4 text-left">
              <form onSubmit={(e) => void handleEmailPasswordLogin(e)} className="space-y-4">
                <div>
                  <label
                    htmlFor="admin-login-email"
                    className="block text-xs font-medium text-[#351023] mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="admin-login-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="pink-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-login-password"
                    className="block text-xs font-medium text-[#351023] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="admin-login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="pink-input w-full rounded-xl pl-3.5 pr-11 py-2.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#6E3752] hover:text-[#D43D75] transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="rosegold-btn w-full py-3.5 rounded-full text-xs font-semibold tracking-[0.08em] disabled:opacity-60"
                >
                  {authLoading ? 'Signing In…' : 'Sign In'}
                </button>
              </form>

              <div className="flex items-center gap-3 py-1">
                <div className="h-px flex-1 bg-[#D43D75]/20" />
                <span className="text-[11px] uppercase tracking-[0.12em] text-[#8E536E]">or</span>
                <div className="h-px flex-1 bg-[#D43D75]/20" />
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void handleGoogleLogin()}
                  className="pink-outline-btn w-full py-3 rounded-full text-xs font-semibold disabled:opacity-60"
                >
                  Sign In with Google
                </button>
                <button
                  type="button"
                  onClick={onReturnPublic}
                  className="w-full py-2.5 rounded-full text-xs font-medium text-[#6E3752] hover:text-[#D43D75] transition-colors"
                >
                  Back to Public Site
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string; icon: typeof Heart }[] = [
    { id: 'overview', label: 'Overview', icon: Heart },
    { id: 'letter', label: 'Personal Letter', icon: Mail },
    { id: 'copy', label: 'Messages', icon: Save },
    { id: 'memories', label: 'Remember When…', icon: BookHeart },
    { id: 'voicenote', label: 'Voice Note', icon: Mic },
    { id: 'music', label: 'Music', icon: Music },
    { id: 'reviews', label: `Reviews (${ratings.length})`, icon: Star },
  ];

  return (
    <div className="relative z-10 min-h-screen w-full bg-[#FBE9F0]/95 flex flex-col">
      <header className="w-full border-b border-[#D43D75]/20 bg-[#FFF9FB]/92 px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="font-serif font-semibold text-2xl text-[#351023] whitespace-nowrap">
            Benjamin’s Control Room
          </h1>
          <span className="text-xs text-[#6E3752] truncate hidden sm:inline">
            {user.email}
          </span>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleCopyLink}
            className="pink-outline-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenPreview}
            className="pink-outline-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSaveContent()}
            disabled={saving}
            className="rosegold-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving…' : 'Save Changes'}</span>
          </button>
          <button
            type="button"
            onClick={() => void signOutAdmin()}
            aria-label="Sign out"
            className="pink-outline-btn p-2 rounded-full"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {notice && (
        <div
          role="status"
          className={`sticky top-0 z-30 px-5 sm:px-8 py-2.5 text-xs flex items-center gap-2 border-b font-medium shadow-sm ${
            notice.type === 'ok'
              ? 'bg-[#EAF8F0] border-[#82C9A2] text-[#1E5C3A]'
              : 'bg-[#FDE8EE] border-[#E87A9E] text-[#9E2756]'
          }`}
        >
          {notice.type === 'ok' ? (
            <Check className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-7 flex flex-col lg:flex-row gap-7">
        <nav className="lg:w-60 shrink-0 flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 text-left ${
                  active
                    ? 'bg-gradient-to-r from-[#E6558B] to-[#C42D66] text-white shadow-sm'
                    : 'text-[#6E3752] hover:text-[#351023] hover:bg-white/70'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
          <div className="hidden lg:block pt-5 mt-5 border-t border-[#D43D75]/15">
            <button
              type="button"
              onClick={onReturnPublic}
              className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#6E3752] hover:text-[#D43D75] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Live Site</span>
            </button>
          </div>
        </nav>

        <div className="flex-1 min-w-0">
          {dataLoading ? (
            <div className="royal-glass rounded-2xl p-10 text-center text-sm text-[#6E3752]">
              Loading saved content…
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="royal-glass-elevated rounded-2xl p-6">
                      <p className="text-xs text-[#6E3752] mb-1">Total Visits</p>
                      <p className="font-serif font-semibold text-4xl text-[#D43D75] tabular-nums">
                        {visitCount === null ? '—' : visitCount}
                      </p>
                    </div>
                    <div className="royal-glass-elevated rounded-2xl p-6">
                      <p className="text-xs text-[#6E3752] mb-1">Remember When Notes</p>
                      <p className="font-serif font-semibold text-4xl text-[#351023] tabular-nums">
                        {memoryNotes.length}
                      </p>
                      <p className="text-[11px] text-[#6E3752] mt-1">
                        {memoryNotes.length === 0 ? 'Showing sample notes' : 'Live on Experience 05'}
                      </p>
                    </div>
                    <div className="royal-glass-elevated rounded-2xl p-6">
                      <p className="text-xs text-[#6E3752] mb-1">Average Rating</p>
                      <p className="font-serif font-semibold text-4xl text-[#D43D75] tabular-nums">
                        {averageRating}
                      </p>
                      <p className="text-[11px] text-[#6E3752] mt-1 tabular-nums">
                        {ratings.length} live review{ratings.length === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>

                  <div className="royal-glass-elevated rounded-2xl p-6 sm:p-7 space-y-5">
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      <div>
                        <h2 className="font-serif font-semibold text-2xl text-[#351023]">
                          Checklist Before Sharing
                        </h2>
                        <p className="text-xs text-[#6E3752] mt-1">
                          Unlock secret is set to <strong className="text-[#D43D75]">Benjamin</strong> (case-insensitive).
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void loadAdminData()}
                        className="pink-outline-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Refresh</span>
                      </button>
                    </div>

                    <div className="divide-y divide-[#D43D75]/15 text-sm">
                      <div className="py-3 flex items-center justify-between gap-4">
                        <span className="text-[#351023]">Personal Love Letter</span>
                        <span className="text-xs font-semibold text-[#D43D75]">
                          {draft.exp04IsPlaceholder || !draft.exp04LetterBody.trim()
                            ? 'Placeholder active'
                            : 'Custom letter saved'}
                        </span>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4">
                        <span className="text-[#351023]">“Remember When…” Memories</span>
                        <span className="text-xs font-semibold text-[#D43D75] tabular-nums">
                          {memoryNotes.length === 0
                            ? '3 sample notes'
                            : `${memoryNotes.length} custom note${memoryNotes.length === 1 ? '' : 's'}`}
                        </span>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4">
                        <span className="text-[#351023]">Final Voice Note</span>
                        <span className="text-xs font-semibold text-[#D43D75]">
                          {voiceNoteMeta ? 'Published & live' : 'Not recorded yet'}
                        </span>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4">
                        <span className="text-[#351023]">Background Music</span>
                        <span className="text-xs font-semibold text-[#D43D75]">
                          {!draft.musicEnabled
                            ? 'Disabled'
                            : draft.musicUrl
                            ? 'Custom HTTPS audio'
                            : draft.musicTitle || 'Blush Rose Nocturne'}
                        </span>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4">
                        <span className="text-[#351023]">Live Reviews Feed</span>
                        <span className="text-xs font-semibold text-[#D43D75] tabular-nums">
                          {ratingsError
                            ? 'Check permissions'
                            : `Connected · ${ratings.length} saved`}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        type="button"
                        onClick={onOpenPreview}
                        className="rosegold-btn px-5 py-2.5 rounded-full text-xs font-semibold"
                      >
                        Preview Full Experience
                      </button>
                      <button
                        type="button"
                        onClick={handleResetDefaults}
                        className="pink-outline-btn inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset Copy to Pink Defaults</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'letter' && (
                <div className="royal-glass-elevated rounded-2xl p-6 sm:p-8 space-y-5">
                  <div>
                    <h2 className="font-serif font-semibold text-3xl text-[#351023]">
                      Experience 04 · Personal Letter
                    </h2>
                    <p className="text-xs text-[#6E3752] mt-1">
                      Unfolds behind the pink wax seal. Leave blank to keep the temporary placeholder.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field
                      label="Section Title"
                      value={draft.exp04Title}
                      onChange={(v) => setDraft({ ...draft, exp04Title: v })}
                      maxLength={100}
                    />
                    <Field
                      label="Salutation"
                      value={draft.exp04Salutation}
                      onChange={(v) => setDraft({ ...draft, exp04Salutation: v })}
                      maxLength={120}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#351023] mb-2">
                      Your Heartfelt Letter
                    </label>
                    <textarea
                      rows={10}
                      maxLength={6000}
                      value={draft.exp04LetterBody}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          exp04LetterBody: e.target.value,
                          exp04IsPlaceholder: e.target.value.trim().length === 0,
                        })
                      }
                      placeholder="Write the exact words you want Asmat to read behind the wax seal…"
                      className="pink-input w-full rounded-xl px-4 py-3 text-sm leading-relaxed resize-y"
                    />
                    <div className="flex justify-between text-[11px] text-[#6E3752] mt-1.5">
                      <span>Line breaks are preserved on the stationery.</span>
                      <span className="tabular-nums">{draft.exp04LetterBody.length} / 6000</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field
                      label="Closing Line"
                      value={draft.exp04Closing}
                      onChange={(v) => setDraft({ ...draft, exp04Closing: v })}
                      maxLength={120}
                    />
                    <Field
                      label="Signed By"
                      value={draft.exp04SenderName}
                      onChange={(v) => setDraft({ ...draft, exp04SenderName: v })}
                      maxLength={100}
                    />
                  </div>

                  <label className="flex items-center gap-2.5 text-xs text-[#54223B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.exp04IsPlaceholder}
                      onChange={(e) => setDraft({ ...draft, exp04IsPlaceholder: e.target.checked })}
                      className="accent-[#D43D75]"
                    />
                    <span>Show temporary placeholder text instead of my draft</span>
                  </label>

                  <p className="text-xs font-medium text-[#6E3752]">
                    {draft.exp04IsPlaceholder || !draft.exp04LetterBody.trim()
                      ? 'Status: Temporary placeholder text will be shown until you type a letter and save.'
                      : 'Status: Ready — your personal letter will appear behind the pink wax seal.'}
                  </p>

                  {letterNotice && (
                    <div
                      role="status"
                      className={`rounded-xl px-4 py-2.5 text-xs font-medium flex items-center gap-2 border ${
                        letterNotice.type === 'ok'
                          ? 'bg-[#EAF8F0] border-[#82C9A2] text-[#1E5C3A]'
                          : 'bg-[#FDE8EE] border-[#E87A9E] text-[#9E2756]'
                      }`}
                    >
                      {letterNotice.type === 'ok' ? (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{letterNotice.text}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => void handleSaveContent(undefined, true)}
                      disabled={saving}
                      className="rosegold-btn inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-semibold disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{saving ? 'Saving…' : 'Save Personal Letter'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowLetterPreview((prev) => !prev)}
                      className="pink-outline-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-medium"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{showLetterPreview ? 'Hide Preview' : 'Preview Letter'}</span>
                    </button>
                  </div>

                  {showLetterPreview && (
                    <article className="letter-paper rounded-2xl p-6 sm:p-8 mt-4">
                      <p className="font-serif italic font-semibold text-xl sm:text-2xl text-[#A82558] mb-4">
                        {draft.exp04Salutation}
                      </p>
                      <div className="font-serif italic text-base sm:text-lg text-[#351023] leading-[1.85] whitespace-pre-wrap">
                        {draft.exp04IsPlaceholder || !draft.exp04LetterBody.trim()
                          ? DEFAULT_LETTER_PLACEHOLDER
                          : draft.exp04LetterBody.trim()}
                      </div>
                      <div className="mt-6 pt-4 border-t border-[#E6B2C6]/75 flex flex-col items-end text-right">
                        <p className="font-serif italic text-base text-[#6E3752]">
                          {draft.exp04Closing}
                        </p>
                        <p className="font-serif font-semibold text-2xl rose-gold-text">
                          {draft.exp04SenderName}
                        </p>
                      </div>
                    </article>
                  )}
                </div>
              )}

              {activeTab === 'copy' && (
                <div className="space-y-6">
                  <SectionCard title="Opening & Title Branding">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Field label="Site Title / Brand" value={draft.brandTitle} onChange={(v) => setDraft({ ...draft, brandTitle: v })} maxLength={80} />
                      <Field label="Recipient Name" value={draft.recipientName} onChange={(v) => setDraft({ ...draft, recipientName: v })} maxLength={60} />
                    </div>
                    <Field label="Opening Line 1" value={draft.openingLine1} onChange={(v) => setDraft({ ...draft, openingLine1: v })} maxLength={200} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Field label="Unlock Question" value={draft.openingLine2} onChange={(v) => setDraft({ ...draft, openingLine2: v })} maxLength={200} />
                      <Field label="Unlock Button Label" value={draft.openingButtonText} onChange={(v) => setDraft({ ...draft, openingButtonText: v })} maxLength={60} />
                    </div>
                  </SectionCard>

                  <SectionCard title="Birthday Introduction">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Field label="Intro Headline" value={draft.introHeadline} onChange={(v) => setDraft({ ...draft, introHeadline: v })} maxLength={120} />
                      <Field label="Intro Subheadline" value={draft.introSubheadline} onChange={(v) => setDraft({ ...draft, introSubheadline: v })} maxLength={80} />
                    </div>
                    <TextAreaField label="Intro Message" value={draft.introMessage} onChange={(v) => setDraft({ ...draft, introMessage: v })} maxLength={1000} rows={3} />
                  </SectionCard>

                  <SectionCard title="Experience 01 · A Pink World Made For You">
                    <Field label="Title" value={draft.exp01Title} onChange={(v) => setDraft({ ...draft, exp01Title: v })} maxLength={100} />
                    <TextAreaField label="Message" value={draft.exp01Message} onChange={(v) => setDraft({ ...draft, exp01Message: v })} maxLength={1000} rows={3} />
                  </SectionCard>

                  <SectionCard title="Experience 02 · Reminder Cards">
                    <Field label="Title" value={draft.exp02Title} onChange={(v) => setDraft({ ...draft, exp02Title: v })} maxLength={100} />
                    <div className="space-y-2.5">
                      {draft.exp02Cards.map((card, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={320}
                            value={card}
                            onChange={(e) => updateReminderCard(idx, e.target.value)}
                            className="pink-input flex-1 rounded-xl px-3.5 py-2.5 text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => removeReminderCard(idx)}
                            disabled={draft.exp02Cards.length <= 1}
                            aria-label="Remove reminder"
                            className="pink-outline-btn p-2.5 rounded-xl disabled:opacity-30"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                      {draft.exp02Cards.length < 10 && (
                        <button
                          type="button"
                          onClick={addReminderCard}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D43D75] hover:underline pt-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add reminder card</span>
                        </button>
                      )}
                    </div>
                  </SectionCard>

                  <SectionCard title="Experience 03 · Gift Reveal Message">
                    <Field label="Title" value={draft.exp03Title} onChange={(v) => setDraft({ ...draft, exp03Title: v })} maxLength={100} />
                    <TextAreaField label="Reveal Message" value={draft.exp03Message} onChange={(v) => setDraft({ ...draft, exp03Message: v })} maxLength={1000} rows={3} />
                  </SectionCard>

                  <SectionCard title="Experience 05 · Remember When Heading">
                    <Field label="Section Title" value={draft.exp05Title} onChange={(v) => setDraft({ ...draft, exp05Title: v })} maxLength={100} />
                    <Field label="Subtitle" value={draft.exp05Subtitle} onChange={(v) => setDraft({ ...draft, exp05Subtitle: v })} maxLength={300} />
                  </SectionCard>

                  <SectionCard title="Experience 06 · Make a Wish">
                    <Field label="Title" value={draft.exp06Title} onChange={(v) => setDraft({ ...draft, exp06Title: v })} maxLength={100} />
                    <Field label="Prompt" value={draft.exp06Prompt} onChange={(v) => setDraft({ ...draft, exp06Prompt: v })} maxLength={300} />
                    <TextAreaField label="After-Wish Reveal" value={draft.exp06RevealMessage} onChange={(v) => setDraft({ ...draft, exp06RevealMessage: v })} maxLength={600} rows={2} />
                  </SectionCard>

                  <SectionCard title="Experience 07 · Grand Finale">
                    <Field label="Headline" value={draft.exp07Headline} onChange={(v) => setDraft({ ...draft, exp07Headline: v })} maxLength={150} />
                    <TextAreaField label="Message" value={draft.exp07Message} onChange={(v) => setDraft({ ...draft, exp07Message: v })} maxLength={1000} rows={3} />
                    <Field label="Closing Line" value={draft.exp07Closing} onChange={(v) => setDraft({ ...draft, exp07Closing: v })} maxLength={150} />
                  </SectionCard>

                  <SectionCard title="Final Rating Screen">
                    <Field label="Headline" value={draft.ratingHeadline} onChange={(v) => setDraft({ ...draft, ratingHeadline: v })} maxLength={150} />
                    <Field label="Subheadline" value={draft.ratingSubheadline} onChange={(v) => setDraft({ ...draft, ratingSubheadline: v })} maxLength={300} />
                    <TextAreaField label="Thank You Message" value={draft.ratingThankYou} onChange={(v) => setDraft({ ...draft, ratingThankYou: v })} maxLength={600} rows={2} />
                  </SectionCard>

                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => void handleSaveContent()}
                      disabled={saving}
                      className="rosegold-btn inline-flex items-center gap-2 px-7 py-3 rounded-full text-xs font-semibold disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{saving ? 'Saving…' : 'Save All Messages'}</span>
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'memories' && (
                <div className="space-y-6">
                  <div className="royal-glass-elevated rounded-2xl p-6 sm:p-8 space-y-5">
                    <div>
                      <h2 className="font-serif font-semibold text-3xl text-[#351023]">
                        Experience 05 · “Remember When…” Notes
                      </h2>
                      <p className="text-xs text-[#6E3752] mt-1">
                        Write your favorite moments, jokes, and stories together. As soon as you add one real memory note, it replaces the sample placeholders automatically.
                      </p>
                    </div>

                    <form onSubmit={handleSaveMemoryNote} className="space-y-4">
                      <Field
                        label="Prompt / Title"
                        value={noteTitle}
                        onChange={setNoteTitle}
                        maxLength={120}
                        placeholder="Remember when we stayed up laughing until midnight?"
                      />
                      <Field
                        label="Date or Little Tag (optional)"
                        value={noteDateLabel}
                        onChange={setNoteDateLabel}
                        maxLength={80}
                        placeholder="Our favorite night · Summer 2026"
                      />
                      <TextAreaField
                        label="The Memory Story"
                        value={noteMessage}
                        onChange={setNoteMessage}
                        maxLength={800}
                        rows={4}
                        placeholder="Write every sweet little detail that will make her blush and smile…"
                      />

                      <div className="flex flex-wrap gap-3">
                        <button
                          type="submit"
                          disabled={savingNote}
                          className="rosegold-btn px-6 py-2.5 rounded-full text-xs font-semibold disabled:opacity-60"
                        >
                          {savingNote
                            ? 'Saving…'
                            : editingNoteId
                            ? 'Update Memory Note'
                            : 'Add Memory Note'}
                        </button>
                        {editingNoteId && (
                          <button
                            type="button"
                            onClick={resetNoteForm}
                            className="pink-outline-btn px-4 py-2.5 rounded-full text-xs font-medium"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </form>
                  </div>

                  {memoryNotes.length === 0 ? (
                    <div className="royal-glass rounded-2xl p-8 text-center text-sm text-[#6E3752]">
                      No custom “Remember when…” notes yet. Experience 05 currently displays 3 sample cards until you add your first memory above.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {memoryNotes.map((note, idx) => (
                        <div
                          key={note.id}
                          className="royal-glass-elevated rounded-2xl p-6 flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#D43D75]">
                              <span>Memory {idx + 1}</span>
                              {note.dateLabel && (
                                <span className="text-[#6E3752] font-medium truncate">
                                  {note.dateLabel}
                                </span>
                              )}
                            </div>
                            <h3 className="font-serif italic font-semibold text-2xl text-[#351023] leading-snug">
                              {note.title}
                            </h3>
                            <p className="text-xs text-[#54223B] leading-relaxed whitespace-pre-wrap line-clamp-4">
                              {note.message}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 pt-2 border-t border-[#D43D75]/15">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNoteId(note.id);
                                setNoteTitle(note.title);
                                setNoteDateLabel(note.dateLabel);
                                setNoteMessage(note.message);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="pink-outline-btn flex-1 py-2 rounded-lg text-xs font-medium"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteMemoryNote(note.id)}
                              className="pink-outline-btn p-2 rounded-lg text-[#B8285C]"
                              aria-label="Delete memory note"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'voicenote' && (
                <VoiceNoteTab
                  onNotice={showNotice}
                  onMetaChanged={(m) => setVoiceNoteMeta(m)}
                />
              )}

              {activeTab === 'music' && (
                <div className="space-y-6">
                  <SectionCard title="Background Soundtrack">
                    <label className="flex items-center gap-2.5 text-sm text-[#351023] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.musicEnabled}
                        onChange={(e) => setDraft({ ...draft, musicEnabled: e.target.checked })}
                        className="accent-[#D43D75] w-4 h-4"
                      />
                      <span>Enable background music toggle for ASMAT</span>
                    </label>
                    <p className="text-xs text-[#6E3752] leading-relaxed">
                      Leave the audio URL blank to play the built-in romantic music-box melody (<strong>Blush Rose Nocturne</strong>), or paste any direct HTTPS MP3 link.
                    </p>
                    <Field
                      label="Direct Audio HTTPS URL (optional)"
                      value={draft.musicUrl}
                      onChange={(v) => setDraft({ ...draft, musicUrl: v })}
                      maxLength={1000}
                      placeholder="https://example.com/song.mp3"
                    />
                    <Field
                      label="Track Title"
                      value={draft.musicTitle}
                      onChange={(v) => setDraft({ ...draft, musicTitle: v })}
                      maxLength={120}
                    />
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => void handleSaveContent()}
                        disabled={saving}
                        className="rosegold-btn px-6 py-2.5 rounded-full text-xs font-semibold disabled:opacity-60"
                      >
                        {saving ? 'Saving…' : 'Save Music Settings'}
                      </button>
                    </div>
                  </SectionCard>
                </div>
              )}

              {activeTab === 'reviews' && (
                <div className="space-y-4">
                  <div className="royal-glass-elevated rounded-2xl p-6 flex items-center justify-between gap-4 flex-wrap">
                    <div>
                      <h2 className="font-serif font-semibold text-3xl text-[#351023]">
                        ASMAT’s Ratings & Feedback
                      </h2>
                      <p className="text-xs text-[#6E3752] mt-1">
                        Updates live the moment a review is submitted. Visible only to you.
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-serif font-semibold text-4xl text-[#D43D75] tabular-nums">
                        {averageRating}
                      </p>
                      <p className="text-[11px] text-[#6E3752] tabular-nums">
                        {ratings.length} total review{ratings.length === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>

                  {ratingsError && (
                    <div className="royal-glass rounded-2xl p-5 text-xs text-[#B8285C] font-medium">
                      {ratingsError}
                    </div>
                  )}

                  {ratings.length === 0 ? (
                    <div className="royal-glass rounded-2xl p-10 text-center text-sm text-[#6E3752]">
                      No ratings have been submitted yet. When ASMAT finishes the journey — or when you submit a test review in Preview mode — it appears right here automatically.
                    </div>
                  ) : (
                    ratings.map((r) => (
                      <div
                        key={r.id}
                        className="royal-glass-elevated rounded-2xl p-6 flex flex-col gap-3"
                      >
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-4 h-4 ${
                                  i < r.stars
                                    ? 'text-[#D43D75] fill-[#EC6495]'
                                    : 'text-[#D43D75]/25'
                                }`}
                              />
                            ))}
                            <span className="text-xs text-[#6E3752] ml-2 tabular-nums">
                              {r.createdAt ? r.createdAt.toLocaleString() : 'Just now'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleDeleteRating(r.id)}
                            aria-label="Delete review"
                            className="p-1.5 rounded-lg text-[#6E3752] hover:text-[#B8285C]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="font-serif italic text-xl text-[#351023] leading-relaxed">
                          {r.feedback ? `“${r.feedback}”` : 'No written note provided.'}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="royal-glass-elevated rounded-2xl p-6 space-y-4">
      <h3 className="font-serif font-semibold text-2xl text-[#351023]">{title}</h3>
      {children}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  maxLength,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  maxLength?: number;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-[#351023] mb-1.5">{label}</label>
      <input
        type="text"
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="pink-input w-full rounded-xl px-3.5 py-2.5 text-sm"
      />
    </div>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  maxLength,
  rows = 3,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  maxLength?: number;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-[#351023] mb-1.5">{label}</label>
      <textarea
        rows={rows}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="pink-input w-full rounded-xl px-3.5 py-2.5 text-sm leading-relaxed resize-y"
      />
    </div>
  );
}
