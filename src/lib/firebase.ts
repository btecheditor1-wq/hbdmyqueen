import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  inMemoryPersistence,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  DEFAULT_SITE_CONTENT,
  type MemoryNote,
  type RatingSubmission,
  type SiteContent,
  type VoiceNoteData,
  type VoiceNoteMeta,
} from '../types/birthday';
import { base64ToBlob, blobToBase64 } from './voiceNoteUtils';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Cross-browser auth persistence fallback (Safari Private / Firefox strict tracking protection)
const authPersistenceReady: Promise<void> = (async () => {
  try {
    await setPersistence(auth, browserLocalPersistence);
  } catch {
    try {
      await setPersistence(auth, browserSessionPersistence);
    } catch {
      try {
        await setPersistence(auth, inMemoryPersistence);
      } catch {
        // Default SDK fallback
      }
    }
  }
})();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatFriendlyError(err: unknown, fallback = 'Something went wrong.'): string {
  if (!err) return fallback;

  const code = typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : '';
  if (code === 'auth/popup-blocked') {
    return 'Popup was blocked by your browser. Redirecting to Google Sign-In…';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in window was closed before completing login. Please try again.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This website domain is not yet authorized in Firebase Authentication → Authorized domains.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network issue reaching Google/Firebase. Please check your internet connection and retry.';
  }
  if (code === 'auth/cancelled-popup-request') {
    return 'Sign-in request was replaced. Please tap Sign In once.';
  }
  if (code === 'auth/web-storage-unsupported') {
    return 'This browser is blocking sign-in storage. Enable cookies/site data or open in Safari/Chrome.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Incorrect email or password. Make sure this account is added under Firebase Authentication → Users.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is disabled in Firebase Authentication → Sign-in method. Please enable it in your Firebase Console.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many failed sign-in attempts. Please wait a moment and try again.';
  }

  if (!(err instanceof Error)) return fallback;
  try {
    const parsed = JSON.parse(err.message) as Partial<FirestoreErrorInfo>;
    if (parsed?.error) {
      if (parsed.error.includes('Missing or insufficient permissions')) {
        return `Permission denied on ${parsed.path || 'database'}. Please sign out and sign back in with ${BOOTSTRAPPED_ADMIN_EMAIL}.`;
      }
      if (parsed.error.includes('requires an index')) {
        return `Database query index is still building for ${parsed.path || 'collection'}.`;
      }
      if (parsed.error.includes('offline')) {
        return 'You appear to be offline. Reconnect and try saving again.';
      }
      return parsed.error;
    }
  } catch {
    // Plain error message
  }

  if (err.message.includes('Missing or insufficient permissions')) {
    return `Permission denied. Please verify you are signed in with ${BOOTSTRAPPED_ADMIN_EMAIL}.`;
  }
  return err.message || fallback;
}

export const BOOTSTRAPPED_ADMIN_EMAIL = 'btecheditor1@gmail.com';

let connectionTested = false;
// Test against the publicly readable singleton doc (never a denied /test/* path!)
export async function testConnection(): Promise<boolean> {
  if (connectionTested) return true;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'siteContent', 'main'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('offline')) {
      console.warn('Firebase client is currently offline.');
      return false;
    }
    return true;
  }
}

export async function consumeRedirectSignIn(): Promise<User | null> {
  await authPersistenceReady;
  try {
    const result = await getRedirectResult(auth);
    return result?.user ?? null;
  } catch (err) {
    console.warn('Redirect sign-in check skipped:', err);
    return null;
  }
}

export async function signInAdminWithEmailPassword(
  email: string,
  password: string
): Promise<User> {
  await authPersistenceReady;
  const cleanEmail = email.trim();
  if (!cleanEmail || !password) {
    throw new Error('Please enter both your admin email and password.');
  }
  const result = await signInWithEmailAndPassword(auth, cleanEmail, password);
  return result.user;
}

// Cross-browser Google Sign-In fallback (popup first, redirect on Safari/mobile popup blockers)
export async function signInAdminWithGoogle(): Promise<{ user: User | null; redirecting: boolean }> {
  await authPersistenceReady;
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return { user: result.user, redirecting: false };
  } catch (err) {
    const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: unknown }).code) : '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, googleProvider);
      return { user: null, redirecting: true };
    }
    throw err;
  }
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

function isBootstrappedAdminIdentity(user: User | null): boolean {
  if (!user || !user.email) return false;
  if (user.email.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) return false;
  const isPasswordProvider = user.providerData.some((p) => p.providerId === 'password');
  return Boolean(user.emailVerified || isPasswordProvider);
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user) return false;
  if (isBootstrappedAdminIdentity(user)) {
    return true;
  }
  if (!user.emailVerified) return false;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

function clampString(val: unknown, fallback: string, maxLen: number): string {
  const str = typeof val === 'string' ? val.trim() : fallback;
  return str.slice(0, maxLen);
}

function sanitizeSiteContentFields(input: SiteContent): SiteContent {
  const cards = (input.exp02Cards || [])
    .map((c) => (typeof c === 'string' ? c.trim().slice(0, 320) : ''))
    .filter((c) => c.length > 0)
    .slice(0, 10);
  const safeCards = cards.length > 0 ? cards : [...DEFAULT_SITE_CONTENT.exp02Cards];

  const cleanMusicUrl = (input.musicUrl || '').trim();
  const safeMusicUrl =
    cleanMusicUrl.length > 0 && cleanMusicUrl.startsWith('https://')
      ? cleanMusicUrl.slice(0, 1000)
      : '';

  const trimmedLetter = (input.exp04LetterBody || '').trim().slice(0, 6000);

  return {
    brandTitle: clampString(input.brandTitle, DEFAULT_SITE_CONTENT.brandTitle, 80) || DEFAULT_SITE_CONTENT.brandTitle,
    recipientName: clampString(input.recipientName, DEFAULT_SITE_CONTENT.recipientName, 60) || DEFAULT_SITE_CONTENT.recipientName,
    openingLine1: clampString(input.openingLine1, DEFAULT_SITE_CONTENT.openingLine1, 200) || DEFAULT_SITE_CONTENT.openingLine1,
    openingLine2: clampString(input.openingLine2, DEFAULT_SITE_CONTENT.openingLine2, 200) || DEFAULT_SITE_CONTENT.openingLine2,
    openingButtonText: clampString(input.openingButtonText, DEFAULT_SITE_CONTENT.openingButtonText, 60) || DEFAULT_SITE_CONTENT.openingButtonText,
    introHeadline: clampString(input.introHeadline, DEFAULT_SITE_CONTENT.introHeadline, 120) || DEFAULT_SITE_CONTENT.introHeadline,
    introSubheadline: clampString(input.introSubheadline, DEFAULT_SITE_CONTENT.introSubheadline, 80) || DEFAULT_SITE_CONTENT.introSubheadline,
    introMessage: clampString(input.introMessage, DEFAULT_SITE_CONTENT.introMessage, 1000) || DEFAULT_SITE_CONTENT.introMessage,
    exp01Title: clampString(input.exp01Title, DEFAULT_SITE_CONTENT.exp01Title, 100) || DEFAULT_SITE_CONTENT.exp01Title,
    exp01Message: clampString(input.exp01Message, DEFAULT_SITE_CONTENT.exp01Message, 1000) || DEFAULT_SITE_CONTENT.exp01Message,
    exp02Title: clampString(input.exp02Title, DEFAULT_SITE_CONTENT.exp02Title, 100) || DEFAULT_SITE_CONTENT.exp02Title,
    exp02Cards: safeCards,
    exp03Title: clampString(input.exp03Title, DEFAULT_SITE_CONTENT.exp03Title, 100) || DEFAULT_SITE_CONTENT.exp03Title,
    exp03Message: clampString(input.exp03Message, DEFAULT_SITE_CONTENT.exp03Message, 1000) || DEFAULT_SITE_CONTENT.exp03Message,
    exp04Title: clampString(input.exp04Title, DEFAULT_SITE_CONTENT.exp04Title, 100) || DEFAULT_SITE_CONTENT.exp04Title,
    exp04Salutation: clampString(input.exp04Salutation, DEFAULT_SITE_CONTENT.exp04Salutation, 120) || DEFAULT_SITE_CONTENT.exp04Salutation,
    exp04LetterBody: trimmedLetter,
    exp04Closing: clampString(input.exp04Closing, DEFAULT_SITE_CONTENT.exp04Closing, 120) || DEFAULT_SITE_CONTENT.exp04Closing,
    exp04SenderName: clampString(input.exp04SenderName, DEFAULT_SITE_CONTENT.exp04SenderName, 100) || DEFAULT_SITE_CONTENT.exp04SenderName,
    exp04IsPlaceholder: trimmedLetter.length === 0 ? true : Boolean(input.exp04IsPlaceholder),
    exp05Title: clampString(input.exp05Title, DEFAULT_SITE_CONTENT.exp05Title, 100) || DEFAULT_SITE_CONTENT.exp05Title,
    exp05Subtitle: clampString(input.exp05Subtitle, DEFAULT_SITE_CONTENT.exp05Subtitle, 300) || DEFAULT_SITE_CONTENT.exp05Subtitle,
    exp06Title: clampString(input.exp06Title, DEFAULT_SITE_CONTENT.exp06Title, 100) || DEFAULT_SITE_CONTENT.exp06Title,
    exp06Prompt: clampString(input.exp06Prompt, DEFAULT_SITE_CONTENT.exp06Prompt, 300) || DEFAULT_SITE_CONTENT.exp06Prompt,
    exp06RevealMessage: clampString(input.exp06RevealMessage, DEFAULT_SITE_CONTENT.exp06RevealMessage, 600) || DEFAULT_SITE_CONTENT.exp06RevealMessage,
    exp07Headline: clampString(input.exp07Headline, DEFAULT_SITE_CONTENT.exp07Headline, 150) || DEFAULT_SITE_CONTENT.exp07Headline,
    exp07Message: clampString(input.exp07Message, DEFAULT_SITE_CONTENT.exp07Message, 1000) || DEFAULT_SITE_CONTENT.exp07Message,
    exp07Closing: clampString(input.exp07Closing, DEFAULT_SITE_CONTENT.exp07Closing, 150) || DEFAULT_SITE_CONTENT.exp07Closing,
    ratingHeadline: clampString(input.ratingHeadline, DEFAULT_SITE_CONTENT.ratingHeadline, 150) || DEFAULT_SITE_CONTENT.ratingHeadline,
    ratingSubheadline: clampString(input.ratingSubheadline, DEFAULT_SITE_CONTENT.ratingSubheadline, 300) || DEFAULT_SITE_CONTENT.ratingSubheadline,
    ratingThankYou: clampString(input.ratingThankYou, DEFAULT_SITE_CONTENT.ratingThankYou, 600) || DEFAULT_SITE_CONTENT.ratingThankYou,
    musicEnabled: Boolean(input.musicEnabled),
    musicUrl: safeMusicUrl,
    musicTitle: clampString(input.musicTitle, DEFAULT_SITE_CONTENT.musicTitle, 120),
    isPublished: Boolean(input.isPublished),
  };
}

export async function fetchSiteContent(): Promise<SiteContent> {
  const path = 'siteContent/main';
  try {
    const snap = await getDoc(doc(db, 'siteContent', 'main'));
    if (!snap.exists()) {
      return { ...DEFAULT_SITE_CONTENT };
    }
    const data = snap.data() as Record<string, unknown>;
    const rawCards = data.exp02Cards;
    return {
      brandTitle: typeof data.brandTitle === 'string' && data.brandTitle ? data.brandTitle : DEFAULT_SITE_CONTENT.brandTitle,
      recipientName: typeof data.recipientName === 'string' && data.recipientName ? data.recipientName : DEFAULT_SITE_CONTENT.recipientName,
      openingLine1: typeof data.openingLine1 === 'string' && data.openingLine1 ? data.openingLine1 : DEFAULT_SITE_CONTENT.openingLine1,
      openingLine2: typeof data.openingLine2 === 'string' && data.openingLine2 ? data.openingLine2 : DEFAULT_SITE_CONTENT.openingLine2,
      openingButtonText: typeof data.openingButtonText === 'string' && data.openingButtonText ? data.openingButtonText : DEFAULT_SITE_CONTENT.openingButtonText,
      introHeadline: typeof data.introHeadline === 'string' && data.introHeadline ? data.introHeadline : DEFAULT_SITE_CONTENT.introHeadline,
      introSubheadline: typeof data.introSubheadline === 'string' && data.introSubheadline ? data.introSubheadline : DEFAULT_SITE_CONTENT.introSubheadline,
      introMessage: typeof data.introMessage === 'string' && data.introMessage ? data.introMessage : DEFAULT_SITE_CONTENT.introMessage,
      exp01Title: typeof data.exp01Title === 'string' && data.exp01Title ? data.exp01Title : DEFAULT_SITE_CONTENT.exp01Title,
      exp01Message: typeof data.exp01Message === 'string' && data.exp01Message ? data.exp01Message : DEFAULT_SITE_CONTENT.exp01Message,
      exp02Title: typeof data.exp02Title === 'string' && data.exp02Title ? data.exp02Title : DEFAULT_SITE_CONTENT.exp02Title,
      exp02Cards:
        Array.isArray(rawCards) && rawCards.length > 0
          ? rawCards.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          : [...DEFAULT_SITE_CONTENT.exp02Cards],
      exp03Title: typeof data.exp03Title === 'string' && data.exp03Title ? data.exp03Title : DEFAULT_SITE_CONTENT.exp03Title,
      exp03Message: typeof data.exp03Message === 'string' && data.exp03Message ? data.exp03Message : DEFAULT_SITE_CONTENT.exp03Message,
      exp04Title: typeof data.exp04Title === 'string' && data.exp04Title ? data.exp04Title : DEFAULT_SITE_CONTENT.exp04Title,
      exp04Salutation: typeof data.exp04Salutation === 'string' && data.exp04Salutation ? data.exp04Salutation : DEFAULT_SITE_CONTENT.exp04Salutation,
      exp04LetterBody: typeof data.exp04LetterBody === 'string' ? data.exp04LetterBody : DEFAULT_SITE_CONTENT.exp04LetterBody,
      exp04Closing: typeof data.exp04Closing === 'string' && data.exp04Closing ? data.exp04Closing : DEFAULT_SITE_CONTENT.exp04Closing,
      exp04SenderName: typeof data.exp04SenderName === 'string' && data.exp04SenderName ? data.exp04SenderName : DEFAULT_SITE_CONTENT.exp04SenderName,
      exp04IsPlaceholder: typeof data.exp04IsPlaceholder === 'boolean' ? data.exp04IsPlaceholder : DEFAULT_SITE_CONTENT.exp04IsPlaceholder,
      exp05Title: typeof data.exp05Title === 'string' && data.exp05Title ? data.exp05Title : DEFAULT_SITE_CONTENT.exp05Title,
      exp05Subtitle: typeof data.exp05Subtitle === 'string' && data.exp05Subtitle ? data.exp05Subtitle : DEFAULT_SITE_CONTENT.exp05Subtitle,
      exp06Title: typeof data.exp06Title === 'string' && data.exp06Title ? data.exp06Title : DEFAULT_SITE_CONTENT.exp06Title,
      exp06Prompt: typeof data.exp06Prompt === 'string' && data.exp06Prompt ? data.exp06Prompt : DEFAULT_SITE_CONTENT.exp06Prompt,
      exp06RevealMessage: typeof data.exp06RevealMessage === 'string' && data.exp06RevealMessage ? data.exp06RevealMessage : DEFAULT_SITE_CONTENT.exp06RevealMessage,
      exp07Headline: typeof data.exp07Headline === 'string' && data.exp07Headline ? data.exp07Headline : DEFAULT_SITE_CONTENT.exp07Headline,
      exp07Message: typeof data.exp07Message === 'string' && data.exp07Message ? data.exp07Message : DEFAULT_SITE_CONTENT.exp07Message,
      exp07Closing: typeof data.exp07Closing === 'string' && data.exp07Closing ? data.exp07Closing : DEFAULT_SITE_CONTENT.exp07Closing,
      ratingHeadline: typeof data.ratingHeadline === 'string' && data.ratingHeadline ? data.ratingHeadline : DEFAULT_SITE_CONTENT.ratingHeadline,
      ratingSubheadline: typeof data.ratingSubheadline === 'string' && data.ratingSubheadline ? data.ratingSubheadline : DEFAULT_SITE_CONTENT.ratingSubheadline,
      ratingThankYou: typeof data.ratingThankYou === 'string' && data.ratingThankYou ? data.ratingThankYou : DEFAULT_SITE_CONTENT.ratingThankYou,
      musicEnabled: typeof data.musicEnabled === 'boolean' ? data.musicEnabled : DEFAULT_SITE_CONTENT.musicEnabled,
      musicUrl: typeof data.musicUrl === 'string' ? data.musicUrl : '',
      musicTitle: typeof data.musicTitle === 'string' ? data.musicTitle : DEFAULT_SITE_CONTENT.musicTitle,
      isPublished: typeof data.isPublished === 'boolean' ? data.isPublished : true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSiteContent(content: SiteContent): Promise<SiteContent> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with your admin account to save changes.');
  if (!isBootstrappedAdminIdentity(user) && !user.emailVerified) {
    throw new Error('Your account email is not verified yet. Please sign in with your authorized admin account.');
  }
  const path = 'siteContent/main';
  const clean = sanitizeSiteContentFields(content);
  try {
    await setDoc(doc(db, 'siteContent', 'main'), {
      ...clean,
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
    });
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Explicit where('order', '>=', 0) guarantees compatibility with hardened Firestore list rules
export async function fetchMemoryNotes(): Promise<MemoryNote[]> {
  const path = 'memoryNotes';
  try {
    const q = query(
      collection(db, path),
      where('order', '>=', 0),
      orderBy('order', 'asc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        message: String(data.message || ''),
        dateLabel: String(data.dateLabel || ''),
        order: typeof data.order === 'number' ? data.order : 0,
        createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null,
        createdBy: typeof data.createdBy === 'string' ? data.createdBy : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addMemoryNote(input: {
  title: string;
  message: string;
  dateLabel: string;
  order: number;
}): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with your admin Google account first.');
  const title = input.title.trim().slice(0, 120);
  const message = input.message.trim().slice(0, 800);
  if (!title || !message) {
    throw new Error('Both a "Remember when..." title and the memory message are required.');
  }
  const path = 'memoryNotes';
  try {
    const docRef = await addDoc(collection(db, path), {
      title,
      message,
      dateLabel: input.dateLabel.trim().slice(0, 80),
      order: Math.min(500, Math.max(0, Math.round(input.order))),
      createdAt: serverTimestamp(),
      createdBy: user.uid,
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMemoryNote(
  id: string,
  input: {
    title: string;
    message: string;
    dateLabel: string;
    order: number;
  }
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with your admin Google account first.');
  const title = input.title.trim().slice(0, 120);
  const message = input.message.trim().slice(0, 800);
  if (!title || !message) {
    throw new Error('Both a "Remember when..." title and the memory message are required.');
  }
  const path = `memoryNotes/${id}`;
  try {
    await updateDoc(doc(db, 'memoryNotes', id), {
      title,
      message,
      dateLabel: input.dateLabel.trim().slice(0, 80),
      order: Math.min(500, Math.max(0, Math.round(input.order))),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMemoryNote(id: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with your admin Google account first.');
  const path = `memoryNotes/${id}`;
  try {
    await deleteDoc(doc(db, 'memoryNotes', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitRating(stars: number, feedback: string): Promise<string> {
  const clampedStars = Math.min(5, Math.max(1, Math.round(stars)));
  const path = 'ratings';
  try {
    const docRef = await addDoc(collection(db, path), {
      stars: clampedStars,
      feedback: feedback.trim().slice(0, 1500),
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchRatings(): Promise<RatingSubmission[]> {
  const path = 'ratings';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        stars: typeof data.stars === 'number' ? data.stars : 0,
        feedback: String(data.feedback || ''),
        createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeToRatings(
  onData: (items: RatingSubmission[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const path = 'ratings';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          stars: typeof data.stars === 'number' ? data.stars : 0,
          feedback: String(data.feedback || ''),
          createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null,
        };
      });
      onData(items);
    },
    (error) => {
      console.error('Ratings live listener error:', error);
      onError(error);
    }
  );
}

export async function deleteRating(id: string): Promise<void> {
  const path = `ratings/${id}`;
  try {
    await deleteDoc(doc(db, 'ratings', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordVisitEvent(isPreview: boolean): Promise<void> {
  const sessionKey = isPreview ? 'asmat_preview_visit_recorded' : 'asmat_visit_recorded';
  try {
    if (typeof window !== 'undefined') {
      try {
        if (window.sessionStorage.getItem(sessionKey)) return;
      } catch {
        // Safari private mode / sandboxed iframe storage block
      }
    }
    const width = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const device = width < 768 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop';
    await addDoc(collection(db, 'visitEvents'), {
      device,
      isPreview,
      visitedAt: serverTimestamp(),
    });
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(sessionKey, '1');
      } catch {
        // Ignore storage write restriction
      }
    }
  } catch (error) {
    console.warn('Visit analytics ping skipped:', error);
  }
}

export async function fetchVisitCount(): Promise<number> {
  const path = 'visitEvents';
  try {
    const snap = await getCountFromServer(collection(db, path));
    return snap.data().count;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Chunked Voice Note Storage (Firestore, zero Cloudinary, cross-browser) ---
const VOICE_CHUNK_SIZE = 220000;
const VOICE_MAX_CHUNKS = 25; // ~4.1 MB raw audio max (plenty for 3-6+ min compressed voice note)

export async function fetchVoiceNoteMeta(): Promise<VoiceNoteMeta | null> {
  const path = 'voiceNote/main';
  try {
    const snap = await getDoc(doc(db, 'voiceNote', 'main'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      title: typeof data.title === 'string' && data.title ? data.title : 'One Last Thing From Benjamin',
      note: typeof data.note === 'string' ? data.note : '',
      mimeType: typeof data.mimeType === 'string' && data.mimeType ? data.mimeType : 'audio/mp4',
      durationSec: typeof data.durationSec === 'number' ? data.durationSec : 0,
      chunkCount: typeof data.chunkCount === 'number' ? data.chunkCount : 0,
      updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchVoiceNoteFull(): Promise<VoiceNoteData | null> {
  const meta = await fetchVoiceNoteMeta();
  if (!meta || meta.chunkCount <= 0) return null;
  const path = 'voiceNote/main/chunks';
  try {
    const q = query(
      collection(db, 'voiceNote', 'main', 'chunks'),
      where('index', '>=', 0),
      orderBy('index', 'asc'),
      limit(VOICE_MAX_CHUNKS)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const joined = snap.docs
      .map((d) => ({
        index: typeof d.data().index === 'number' ? d.data().index : 0,
        data: String(d.data().data || ''),
      }))
      .sort((a, b) => a.index - b.index)
      .map((c) => c.data)
      .join('');
    if (!joined) return null;
    const blob = base64ToBlob(joined, meta.mimeType);
    const blobUrl = URL.createObjectURL(blob);
    return { ...meta, blobUrl };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveVoiceNote(input: {
  blob: Blob;
  mimeType: string;
  durationSec: number;
  title: string;
  note: string;
  onProgress?: (pct: number) => void;
}): Promise<VoiceNoteMeta> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with your admin account first.');
  if (!isBootstrappedAdminIdentity(user) && !user.emailVerified) {
    throw new Error('Your account email is not verified yet.');
  }

  const base64 = await blobToBase64(input.blob);
  if (!base64 || base64.length === 0) {
    throw new Error('Recorded audio is empty. Please try recording again.');
  }
  const chunkCount = Math.ceil(base64.length / VOICE_CHUNK_SIZE);
  if (chunkCount > VOICE_MAX_CHUNKS) {
    throw new Error(
      'This audio file is slightly too large (max ~4 MB). Try recording a shorter voice note or compressing the MP3/M4A.'
    );
  }

  const safeTitle = input.title.trim().slice(0, 120) || 'One Last Thing From Benjamin';
  const safeNote = input.note.trim().slice(0, 450);
  const safeMime = (input.mimeType || input.blob.type || 'audio/mp4').split(';')[0].trim().slice(0, 100);
  const safeDuration = Math.min(900, Math.max(0, Math.round(input.durationSec || 0)));

  try {
    // Delete any leftover old chunks beyond the new count
    const oldSnap = await getDocs(
      query(
        collection(db, 'voiceNote', 'main', 'chunks'),
        where('index', '>=', 0),
        limit(VOICE_MAX_CHUNKS)
      )
    );
    const oldToDelete = oldSnap.docs.filter((d) => {
      const idx = d.data().index;
      return typeof idx === 'number' && idx >= chunkCount;
    });

    // Write chunks sequentially/in small batches with progress updates
    for (let i = 0; i < chunkCount; i++) {
      const slice = base64.slice(i * VOICE_CHUNK_SIZE, (i + 1) * VOICE_CHUNK_SIZE);
      await setDoc(doc(db, 'voiceNote', 'main', 'chunks', String(i)), {
        index: i,
        data: slice,
      });
      input.onProgress?.(Math.round(((i + 1) / (chunkCount + 1)) * 100));
    }

    await Promise.all(oldToDelete.map((d) => deleteDoc(d.ref)));

    await setDoc(doc(db, 'voiceNote', 'main'), {
      title: safeTitle,
      note: safeNote,
      mimeType: safeMime,
      durationSec: safeDuration,
      chunkCount,
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
    });
    input.onProgress?.(100);

    return {
      title: safeTitle,
      note: safeNote,
      mimeType: safeMime,
      durationSec: safeDuration,
      chunkCount,
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'voiceNote/main');
  }
}

export async function updateVoiceNoteDetails(title: string, note: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with your admin Google account first.');
  const existing = await fetchVoiceNoteMeta();
  if (!existing) throw new Error('Record or upload a voice note first.');
  const path = 'voiceNote/main';
  try {
    await setDoc(doc(db, 'voiceNote', 'main'), {
      title: title.trim().slice(0, 120) || 'One Last Thing From Benjamin',
      note: note.trim().slice(0, 450),
      mimeType: existing.mimeType,
      durationSec: existing.durationSec,
      chunkCount: existing.chunkCount,
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteVoiceNote(): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with your admin Google account first.');
  const path = 'voiceNote/main';
  try {
    const oldSnap = await getDocs(
      query(
        collection(db, 'voiceNote', 'main', 'chunks'),
        where('index', '>=', 0),
        limit(VOICE_MAX_CHUNKS)
      )
    );
    await Promise.all(oldSnap.docs.map((d) => deleteDoc(d.ref)));
    await deleteDoc(doc(db, 'voiceNote', 'main'));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
