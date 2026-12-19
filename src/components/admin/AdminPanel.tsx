import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Check,
  ExternalLink,
  Eye,
  Heart,
  ImagePlus,
  Link2,
  Lock,
  LogOut,
  Mail,
  Music,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldAlert,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { resolveCloudinaryConfig, uploadToCloudinary } from '../../lib/cloudinary';
import {
  addMemoryPhoto,
  auth,
  checkIsAdminUser,
  deleteMemoryPhoto,
  deleteRating,
  fetchMemories,
  fetchRatings,
  fetchSiteContent,
  fetchVisitCount,
  saveSiteContent,
  signInAdminWithGoogle,
  signOutAdmin,
  updateMemoryPhoto,
} from '../../lib/firebase';
import {
  DEFAULT_SITE_CONTENT,
  type MemoryPhoto,
  type RatingSubmission,
  type SiteContent,
} from '../../types/birthday';

type AdminTab = 'overview' | 'copy' | 'letter' | 'gallery' | 'media' | 'reviews';

interface AdminPanelProps {
  onContentSaved: (content: SiteContent) => void;
  onMemoriesChanged: (memories: MemoryPhoto[]) => void;
  onOpenPreview: () => void;
  onReturnPublic: () => void;
}

export function AdminPanel({
  onContentSaved,
  onMemoriesChanged,
  onOpenPreview,
  onReturnPublic,
}: AdminPanelProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [draft, setDraft] = useState<SiteContent>({ ...DEFAULT_SITE_CONTENT });
  const [memories, setMemories] = useState<MemoryPhoto[]>([]);
  const [ratings, setRatings] = useState<RatingSubmission[]>([]);
  const [visitCount, setVisitCount] = useState<number | null>(null);

  const [dataLoading, setDataLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newPhotoCaption, setNewPhotoCaption] = useState('');
  const [newPhotoDate, setNewPhotoDate] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [editingMemoryId, setEditingMemoryId] = useState<string | null>(null);

  useEffect(() => {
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

  const loadAdminData = async () => {
    setDataLoading(true);
    setNotice(null);
    try {
      const [contentRes, memRes, ratingRes, countRes] = await Promise.all([
        fetchSiteContent(),
        fetchMemories(),
        fetchRatings(),
        fetchVisitCount(),
      ]);
      setDraft(contentRes);
      setMemories(memRes);
      setRatings(ratingRes);
      setVisitCount(countRes);
      onContentSaved(contentRes);
      onMemoriesChanged(memRes);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to load dashboard data.',
      });
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    if (authReady && user && isAdmin) {
      void loadAdminData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid, isAdmin]);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 5500);
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const signedIn = await signInAdminWithGoogle();
      const allowed = await checkIsAdminUser(signedIn);
      setIsAdmin(allowed);
      if (!allowed) {
        setAuthError(
          `Signed in as ${signedIn.email || 'unknown user'}, which does not have admin access to this private control room.`
        );
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in cancelled or failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveContent = async (nextContent?: SiteContent) => {
    const payload = nextContent ?? draft;
    setSaving(true);
    try {
      await saveSiteContent(payload);
      setDraft(payload);
      onContentSaved(payload);
      showNotice('ok', 'Saved! The live birthday experience is now updated.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}/`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2400);
  };

  const cloudinaryConfig = resolveCloudinaryConfig({
    cloudName: draft.cloudinaryCloudName,
    uploadPreset: draft.cloudinaryUploadPreset,
  });

  const handlePhotoFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!cloudinaryConfig) {
      showNotice(
        'err',
        'Cloudinary is not configured yet. Add your Cloud Name and Unsigned Upload Preset in Music & Uploads, or paste an HTTPS image URL directly.'
      );
      return;
    }
    setUploadingPhoto(true);
    try {
      const secureUrl = await uploadToCloudinary(file, 'image', cloudinaryConfig);
      setNewPhotoUrl(secureUrl);
      showNotice('ok', 'Photo uploaded to Cloudinary. Add a caption and click Add to Gallery.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleAudioFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!cloudinaryConfig) {
      showNotice(
        'err',
        'Cloudinary is not configured yet. Add your Cloud Name and Unsigned Upload Preset first, or paste a direct HTTPS MP3 link.'
      );
      return;
    }
    setUploadingAudio(true);
    try {
      const secureUrl = await uploadToCloudinary(file, 'video', cloudinaryConfig);
      setDraft((prev) => ({
        ...prev,
        musicUrl: secureUrl,
        musicTitle: file.name.replace(/\.[^.]+$/, '').slice(0, 80),
        musicEnabled: true,
      }));
      showNotice('ok', 'Audio uploaded to Cloudinary. Click Save Changes to publish.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Audio upload failed.');
    } finally {
      setUploadingAudio(false);
    }
  };

  const handleAddOrUpdatePhoto = async (e: FormEvent) => {
    e.preventDefault();
    const url = newPhotoUrl.trim();
    if (!url.startsWith('https://')) {
      showNotice('err', 'Please provide a valid https:// image URL or upload via Cloudinary.');
      return;
    }
    try {
      if (editingMemoryId) {
        const existing = memories.find((m) => m.id === editingMemoryId);
        await updateMemoryPhoto(editingMemoryId, {
          imageUrl: url,
          caption: newPhotoCaption,
          dateLabel: newPhotoDate,
          order: existing?.order ?? memories.length,
        });
        showNotice('ok', 'Memory photo updated.');
      } else {
        await addMemoryPhoto({
          imageUrl: url,
          caption: newPhotoCaption,
          dateLabel: newPhotoDate,
          order: memories.length,
        });
        showNotice('ok', 'Memory added. Placeholders on the public gallery are now replaced.');
      }
      setNewPhotoUrl('');
      setNewPhotoCaption('');
      setNewPhotoDate('');
      setEditingMemoryId(null);
      const updated = await fetchMemories();
      setMemories(updated);
      onMemoriesChanged(updated);
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not save photo.');
    }
  };

  const handleDeleteMemory = async (id: string) => {
    try {
      await deleteMemoryPhoto(id);
      const updated = memories.filter((m) => m.id !== id);
      setMemories(updated);
      onMemoriesChanged(updated);
      showNotice('ok', 'Photo deleted from gallery.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not delete photo.');
    }
  };

  const handleDeleteRating = async (id: string) => {
    try {
      await deleteRating(id);
      setRatings((prev) => prev.filter((r) => r.id !== id));
      showNotice('ok', 'Review removed.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not delete review.');
    }
  };

  const handleResetDefaults = () => {
    setDraft({
      ...DEFAULT_SITE_CONTENT,
      cloudinaryCloudName: draft.cloudinaryCloudName,
      cloudinaryUploadPreset: draft.cloudinaryUploadPreset,
    });
    showNotice('ok', 'Loaded default pink & Benjamin birthday messages. Click Save Changes to apply.');
  };

  const addReminderCard = () => {
    if (draft.exp02Cards.length >= 10) return;
    setDraft((prev) => ({
      ...prev,
      exp02Cards: [...prev.exp02Cards, 'A new gentle reminder from Benjamin.'],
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
        <p className="text-sm text-[#703E56]">Checking private access...</p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center p-6">
        <div className="royal-glass-elevated max-w-md w-full rounded-3xl p-8 sm:p-10 text-center">
          <div className="w-12 h-12 rounded-full bg-[#FBE2EC] border border-[#D44D7E]/30 flex items-center justify-center mx-auto mb-5">
            {user && !isAdmin ? (
              <ShieldAlert className="w-5 h-5 text-[#BE3869]" />
            ) : (
              <Lock className="w-5 h-5 text-[#D44D7E]" />
            )}
          </div>

          <h1 className="font-serif font-semibold text-3xl sm:text-4xl text-[#3B1528] mb-2">
            Private Control Room
          </h1>
          <p className="text-sm text-[#5E2E46] leading-relaxed mb-7">
            {user && !isAdmin
              ? 'This account is not authorized to edit ASMAT’s birthday experience.'
              : 'Sign in with your authorized Google account to manage the personal letter, memories, messages, music, and reviews.'}
          </p>

          {authError && (
            <p role="alert" className="text-xs text-[#BE3869] mb-5 leading-relaxed font-medium">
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
            <div className="flex flex-col gap-3">
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void handleGoogleLogin()}
                className="rosegold-btn w-full py-3.5 rounded-full text-xs font-semibold tracking-[0.08em] disabled:opacity-60"
              >
                {authLoading ? 'Signing In…' : 'Sign In with Google'}
              </button>
              <button
                type="button"
                onClick={onReturnPublic}
                className="pink-outline-btn w-full py-3 rounded-full text-xs font-medium"
              >
                Back to Public Site
              </button>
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
    { id: 'gallery', label: 'Memory Gallery', icon: ImagePlus },
    { id: 'media', label: 'Music & Uploads', icon: Music },
    { id: 'reviews', label: 'Reviews', icon: Star },
  ];

  return (
    <div className="relative z-10 min-h-screen w-full bg-[#FBEBF0]/95 flex flex-col">
      <header className="w-full border-b border-[#D44D7E]/20 bg-[#FFF7FA]/90 px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="font-serif font-semibold text-2xl text-[#3B1528] whitespace-nowrap">
            Benjamin’s Control Room
          </h1>
          <span className="text-xs text-[#703E56] truncate hidden sm:inline">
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
          className={`px-5 sm:px-8 py-2.5 text-xs flex items-center gap-2 border-b font-medium ${
            notice.type === 'ok'
              ? 'bg-[#EAF8F0] border-[#82C9A2] text-[#1E5C3A]'
              : 'bg-[#FDE8EE] border-[#E87A9E] text-[#9E2756]'
          }`}
        >
          {notice.type === 'ok' ? <Check className="w-3.5 h-3.5 shrink-0" /> : <ShieldAlert className="w-3.5 h-3.5 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-7 flex flex-col lg:flex-row gap-7">
        <nav className="lg:w-56 shrink-0 flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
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
                    ? 'bg-[#D44D7E] text-white shadow-sm'
                    : 'text-[#703E56] hover:text-[#3B1528] hover:bg-white/65'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
          <div className="hidden lg:block pt-5 mt-5 border-t border-[#D44D7E]/15">
            <button
              type="button"
              onClick={onReturnPublic}
              className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#703E56] hover:text-[#D44D7E] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Live Site</span>
            </button>
          </div>
        </nav>

        <div className="flex-1 min-w-0">
          {dataLoading ? (
            <div className="royal-glass rounded-2xl p-10 text-center text-sm text-[#703E56]">
              Loading saved content...
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="royal-glass-elevated rounded-2xl p-5">
                      <p className="text-xs text-[#703E56] mb-1">Total Visits</p>
                      <p className="font-serif font-semibold text-4xl text-[#D44D7E] tabular-nums">
                        {visitCount === null ? '—' : visitCount}
                      </p>
                    </div>
                    <div className="royal-glass-elevated rounded-2xl p-5">
                      <p className="text-xs text-[#703E56] mb-1">Memory Photos</p>
                      <p className="font-serif font-semibold text-4xl text-[#3B1528] tabular-nums">
                        {memories.length}
                      </p>
                      <p className="text-[11px] text-[#703E56] mt-1">
                        {memories.length === 0 ? 'Showing placeholders' : 'Live in gallery'}
                      </p>
                    </div>
                    <div className="royal-glass-elevated rounded-2xl p-5">
                      <p className="text-xs text-[#703E56] mb-1">Average Rating</p>
                      <p className="font-serif font-semibold text-4xl text-[#D44D7E] tabular-nums">
                        {averageRating}
                      </p>
                      <p className="text-[11px] text-[#703E56] mt-1 tabular-nums">
                        {ratings.length} submitted review{ratings.length === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>

                  <div className="royal-glass-elevated rounded-2xl p-6 space-y-5">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h2 className="font-serif font-semibold text-2xl text-[#3B1528]">Checklist Before Sharing</h2>
                        <p className="text-xs text-[#703E56] mt-1">
                          Unlock secret is set to <strong className="text-[#D44D7E]">Benjamin</strong> (case-insensitive).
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

                    <div className="divide-y divide-[#D44D7E]/15 text-sm">
                      <div className="py-3 flex items-center justify-between gap-4">
                        <span className="text-[#3B1528]">Personal Love Letter</span>
                        <span className="text-xs font-semibold text-[#D44D7E]">
                          {draft.exp04IsPlaceholder || !draft.exp04LetterBody.trim()
                            ? 'Placeholder active'
                            : 'Custom letter saved'}
                        </span>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4">
                        <span className="text-[#3B1528]">Photo Gallery</span>
                        <span className="text-xs font-semibold text-[#D44D7E] tabular-nums">
                          {memories.length === 0 ? '4 placeholders' : `${memories.length} custom photos`}
                        </span>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4">
                        <span className="text-[#3B1528]">Background Music</span>
                        <span className="text-xs font-semibold text-[#D44D7E]">
                          {!draft.musicEnabled
                            ? 'Disabled'
                            : draft.musicUrl
                            ? 'Custom track'
                            : 'Blush Rose Nocturne'}
                        </span>
                      </div>
                      <div className="py-3 flex items-center justify-between gap-4">
                        <span className="text-[#3B1528]">Cloudinary Uploads</span>
                        <span className="text-xs font-semibold text-[#D44D7E]">
                          {cloudinaryConfig ? 'Configured' : 'Not configured (HTTPS URL ready)'}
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
                    <h2 className="font-serif font-semibold text-3xl text-[#3B1528]">Experience 04 · Personal Letter</h2>
                    <p className="text-xs text-[#703E56] mt-1">
                      Reveals behind the pink wax seal. Leave blank to keep the temporary placeholder.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Section Title" value={draft.exp04Title} onChange={(v) => setDraft({ ...draft, exp04Title: v })} maxLength={100} />
                    <Field label="Salutation" value={draft.exp04Salutation} onChange={(v) => setDraft({ ...draft, exp04Salutation: v })} maxLength={120} />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#3B1528] mb-2">Your Heartfelt Letter</label>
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
                      placeholder="Write the exact words you want Asmat to read behind the wax seal..."
                      className="pink-input w-full rounded-xl px-4 py-3 text-sm leading-relaxed resize-y"
                    />
                    <div className="flex justify-between text-[11px] text-[#703E56] mt-1.5">
                      <span>Line breaks are preserved on the stationery.</span>
                      <span className="tabular-nums">{draft.exp04LetterBody.length} / 6000</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Closing Line" value={draft.exp04Closing} onChange={(v) => setDraft({ ...draft, exp04Closing: v })} maxLength={120} />
                    <Field label="Signed By" value={draft.exp04SenderName} onChange={(v) => setDraft({ ...draft, exp04SenderName: v })} maxLength={100} />
                  </div>

                  <label className="flex items-center gap-2.5 text-xs text-[#5E2E46] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.exp04IsPlaceholder}
                      onChange={(e) => setDraft({ ...draft, exp04IsPlaceholder: e.target.checked })}
                      className="accent-[#D44D7E]"
                    />
                    <span>Show temporary placeholder text instead of my draft</span>
                  </label>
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
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D44D7E] hover:underline pt-1"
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
                </div>
              )}

              {activeTab === 'gallery' && (
                <div className="space-y-6">
                  <div className="royal-glass-elevated rounded-2xl p-6 space-y-4">
                    <h2 className="font-serif font-semibold text-3xl text-[#3B1528]">Experience 05 · Memory Gallery</h2>
                    <p className="text-xs text-[#703E56]">
                      Upload photos via Cloudinary (if configured) or paste any direct HTTPS image URL. Real photos automatically replace the placeholder frames.
                    </p>

                    <form onSubmit={handleAddOrUpdatePhoto} className="space-y-4 pt-2">
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="pink-outline-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-[#D44D7E]" />
                          <span>{uploadingPhoto ? 'Uploading…' : 'Upload Photo File'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            disabled={uploadingPhoto}
                            onChange={(e) => void handlePhotoFileUpload(e)}
                          />
                        </label>
                        {!cloudinaryConfig && (
                          <span className="text-[11px] text-[#703E56]">
                            Configure Cloudinary in Music & Uploads for file uploads, or paste an HTTPS URL below.
                          </span>
                        )}
                      </div>

                      <Field
                        label="Image HTTPS URL"
                        value={newPhotoUrl}
                        onChange={setNewPhotoUrl}
                        maxLength={2000}
                        placeholder="https://res.cloudinary.com/..."
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Field
                          label="Caption (optional)"
                          value={newPhotoCaption}
                          onChange={setNewPhotoCaption}
                          maxLength={280}
                          placeholder="A moment Benjamin will always treasure."
                        />
                        <Field
                          label="Date or Label (optional)"
                          value={newPhotoDate}
                          onChange={setNewPhotoDate}
                          maxLength={80}
                          placeholder="Summer 2026"
                        />
                      </div>

                      <div className="flex gap-3">
                        <button
                          type="submit"
                          className="rosegold-btn px-5 py-2.5 rounded-full text-xs font-semibold"
                        >
                          {editingMemoryId ? 'Update Photo' : 'Add to Gallery'}
                        </button>
                        {editingMemoryId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMemoryId(null);
                              setNewPhotoUrl('');
                              setNewPhotoCaption('');
                              setNewPhotoDate('');
                            }}
                            className="pink-outline-btn px-4 py-2.5 rounded-full text-xs font-medium"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </form>
                  </div>

                  {memories.length === 0 ? (
                    <div className="royal-glass rounded-2xl p-8 text-center text-sm text-[#703E56]">
                      No custom photos uploaded yet. The gallery currently displays the 4 curated placeholder frames.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {memories.map((m) => (
                        <div key={m.id} className="royal-glass-elevated rounded-2xl overflow-hidden flex flex-col">
                          <img
                            src={m.imageUrl}
                            alt={m.caption || 'Uploaded memory'}
                            referrerPolicy="no-referrer"
                            className="w-full aspect-[4/3] object-cover bg-[#F7DCE6]"
                          />
                          <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                            <div>
                              {m.dateLabel && (
                                <p className="text-[11px] font-semibold text-[#D44D7E] mb-1">{m.dateLabel}</p>
                              )}
                              <p className="text-xs text-[#3B1528] line-clamp-2">
                                {m.caption || 'No caption'}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingMemoryId(m.id);
                                  setNewPhotoUrl(m.imageUrl);
                                  setNewPhotoCaption(m.caption);
                                  setNewPhotoDate(m.dateLabel);
                                }}
                                className="pink-outline-btn flex-1 py-1.5 rounded-lg text-xs font-medium"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteMemory(m.id)}
                                className="pink-outline-btn p-1.5 rounded-lg text-[#BE3869]"
                                aria-label="Delete photo"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'media' && (
                <div className="space-y-6">
                  <SectionCard title="Background Music">
                    <label className="flex items-center gap-2.5 text-sm text-[#3B1528] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.musicEnabled}
                        onChange={(e) => setDraft({ ...draft, musicEnabled: e.target.checked })}
                        className="accent-[#D44D7E] w-4 h-4"
                      />
                      <span>Enable background music toggle for ASMAT</span>
                    </label>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <label className="pink-outline-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold cursor-pointer">
                        <Upload className="w-3.5 h-3.5 text-[#D44D7E]" />
                        <span>{uploadingAudio ? 'Uploading Audio…' : 'Upload Audio (MP3/M4A)'}</span>
                        <input
                          type="file"
                          accept="audio/*"
                          className="sr-only"
                          disabled={uploadingAudio}
                          onChange={(e) => void handleAudioFileUpload(e)}
                        />
                      </label>
                      <span className="text-xs text-[#703E56]">
                        Leave URL empty to play the built-in romantic music-box soundtrack.
                      </span>
                    </div>

                    <Field
                      label="Custom Audio HTTPS URL (optional)"
                      value={draft.musicUrl}
                      onChange={(v) => setDraft({ ...draft, musicUrl: v })}
                      maxLength={1000}
                      placeholder="https://res.cloudinary.com/.../song.mp3"
                    />
                    <Field
                      label="Track Title"
                      value={draft.musicTitle}
                      onChange={(v) => setDraft({ ...draft, musicTitle: v })}
                      maxLength={120}
                    />
                  </SectionCard>

                  <SectionCard title="Cloudinary Upload Configuration (Optional)">
                    <p className="text-xs text-[#703E56] leading-relaxed">
                      To upload photos and audio files directly from your device, create a free unsigned upload preset in Cloudinary and enter your public Cloud Name and Preset below (or set <code className="text-[#D44D7E] font-medium">VITE_CLOUDINARY_CLOUD_NAME</code> and <code className="text-[#D44D7E] font-medium">VITE_CLOUDINARY_UPLOAD_PRESET</code>). Never enter secret API keys here.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Field
                        label="Cloudinary Cloud Name"
                        value={draft.cloudinaryCloudName}
                        onChange={(v) => setDraft({ ...draft, cloudinaryCloudName: v })}
                        maxLength={120}
                        placeholder="e.g. your-cloud-name"
                      />
                      <Field
                        label="Unsigned Upload Preset"
                        value={draft.cloudinaryUploadPreset}
                        onChange={(v) => setDraft({ ...draft, cloudinaryUploadPreset: v })}
                        maxLength={120}
                        placeholder="e.g. birthday_unsigned"
                      />
                    </div>
                  </SectionCard>
                </div>
              )}

              {activeTab === 'reviews' && (
                <div className="space-y-4">
                  <div className="royal-glass-elevated rounded-2xl p-6 flex items-center justify-between gap-4">
                    <div>
                      <h2 className="font-serif font-semibold text-3xl text-[#3B1528]">ASMAT’s Ratings & Feedback</h2>
                      <p className="text-xs text-[#703E56] mt-1">
                        Private submissions visible only to you.
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-serif font-semibold text-3xl text-[#D44D7E] tabular-nums">{averageRating}</p>
                      <p className="text-[11px] text-[#703E56] tabular-nums">
                        {ratings.length} total
                      </p>
                    </div>
                  </div>

                  {ratings.length === 0 ? (
                    <div className="royal-glass rounded-2xl p-10 text-center text-sm text-[#703E56]">
                      No ratings have been submitted yet. Once ASMAT finishes the journey and sends her review, it will appear here.
                    </div>
                  ) : (
                    ratings.map((r) => (
                      <div key={r.id} className="royal-glass-elevated rounded-2xl p-6 flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-1.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-4 h-4 ${
                                  i < r.stars ? 'text-[#D44D7E] fill-[#E86F96]' : 'text-[#D44D7E]/25'
                                }`}
                              />
                            ))}
                            <span className="text-xs text-[#703E56] ml-2 tabular-nums">
                              {r.createdAt ? r.createdAt.toLocaleString() : 'Just now'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleDeleteRating(r.id)}
                            aria-label="Delete review"
                            className="p-1.5 rounded-lg text-[#703E56] hover:text-[#BE3869]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="font-serif italic text-xl text-[#3B1528] leading-relaxed">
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
      <h3 className="font-serif font-semibold text-2xl text-[#3B1528]">{title}</h3>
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
  onChange: (v: string) => void;
  maxLength: number;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-[#3B1528] mb-1.5">{label}</label>
      <input
        type="text"
        maxLength={maxLength}
        value={value}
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
  rows,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  maxLength: number;
  rows: number;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-[#3B1528] mb-1.5">{label}</label>
      <textarea
        rows={rows}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pink-input w-full rounded-xl px-3.5 py-2.5 text-sm leading-relaxed resize-y"
      />
    </div>
  );
}
