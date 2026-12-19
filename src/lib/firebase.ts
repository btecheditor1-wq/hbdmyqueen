import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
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
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  DEFAULT_SITE_CONTENT,
  type MemoryPhoto,
  type RatingSubmission,
  type SiteContent,
} from '../types/birthday';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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

export const BOOTSTRAPPED_ADMIN_EMAIL = 'btecheditor1@gmail.com';

let connectionTested = false;
export async function testConnection(): Promise<boolean> {
  if (connectionTested) return true;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied simply proves the server is reachable and rules are active.
    return true;
  }
}

export async function signInAdminWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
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

function sanitizeSiteContentForWrite(input: SiteContent, uid: string) {
  const cards = (input.exp02Cards || [])
    .map((c) => c.trim().slice(0, 320))
    .filter((c) => c.length > 0)
    .slice(0, 10);
  const safeCards = cards.length > 0 ? cards : DEFAULT_SITE_CONTENT.exp02Cards;

  const cleanMusicUrl = input.musicUrl.trim();
  const safeMusicUrl =
    cleanMusicUrl.length > 0 && cleanMusicUrl.startsWith('https://')
      ? cleanMusicUrl.slice(0, 1000)
      : '';

  const trimmedLetter = input.exp04LetterBody.trim().slice(0, 6000);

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
    cloudinaryCloudName: clampString(input.cloudinaryCloudName, '', 120),
    cloudinaryUploadPreset: clampString(input.cloudinaryUploadPreset, '', 120),
    isPublished: Boolean(input.isPublished),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };
}

export async function fetchSiteContent(): Promise<SiteContent> {
  const path = 'siteContent/main';
  try {
    const snap = await getDoc(doc(db, 'siteContent', 'main'));
    if (!snap.exists()) {
      return { ...DEFAULT_SITE_CONTENT };
    }
    const data = snap.data() as Partial<SiteContent>;
    return {
      ...DEFAULT_SITE_CONTENT,
      ...data,
      exp02Cards:
        Array.isArray(data.exp02Cards) && data.exp02Cards.length > 0
          ? data.exp02Cards.filter((item): item is string => typeof item === 'string')
          : DEFAULT_SITE_CONTENT.exp02Cards,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSiteContent(content: SiteContent): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('You must be signed in as admin to save changes.');
  const path = 'siteContent/main';
  try {
    const payload = sanitizeSiteContentForWrite(content, user.uid);
    await setDoc(doc(db, 'siteContent', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchMemories(): Promise<MemoryPhoto[]> {
  const path = 'memories';
  try {
    const q = query(collection(db, path), orderBy('order', 'asc'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        imageUrl: String(data.imageUrl || ''),
        caption: String(data.caption || ''),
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

export async function addMemoryPhoto(input: {
  imageUrl: string;
  caption: string;
  dateLabel: string;
  order: number;
}): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('You must be signed in as admin to add photos.');
  const cleanUrl = input.imageUrl.trim();
  if (!cleanUrl.startsWith('https://') && !cleanUrl.startsWith('/src/assets/')) {
    throw new Error('Image URL must start with https://');
  }
  const path = 'memories';
  try {
    const docRef = await addDoc(collection(db, path), {
      imageUrl: cleanUrl.slice(0, 2000),
      caption: input.caption.trim().slice(0, 280),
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

export async function updateMemoryPhoto(
  id: string,
  input: {
    imageUrl: string;
    caption: string;
    dateLabel: string;
    order: number;
  }
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('You must be signed in as admin to edit photos.');
  const cleanUrl = input.imageUrl.trim();
  if (!cleanUrl.startsWith('https://') && !cleanUrl.startsWith('/src/assets/')) {
    throw new Error('Image URL must start with https://');
  }
  const path = `memories/${id}`;
  try {
    await updateDoc(doc(db, 'memories', id), {
      imageUrl: cleanUrl.slice(0, 2000),
      caption: input.caption.trim().slice(0, 280),
      dateLabel: input.dateLabel.trim().slice(0, 80),
      order: Math.min(500, Math.max(0, Math.round(input.order))),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMemoryPhoto(id: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('You must be signed in as admin to delete photos.');
  const path = `memories/${id}`;
  try {
    await deleteDoc(doc(db, 'memories', id));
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
    if (typeof window !== 'undefined' && window.sessionStorage.getItem(sessionKey)) {
      return;
    }
    const width = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const device = width < 768 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop';
    await addDoc(collection(db, 'visitEvents'), {
      device,
      isPreview,
      visitedAt: serverTimestamp(),
    });
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(sessionKey, '1');
    }
  } catch (error) {
    // Non-blocking analytics ping; log gracefully without interrupting ASMAT's experience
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
