import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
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
  where,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { AgencyProfile, ChannelPost, TelegramSettings } from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/documents.readonly',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/contacts.readonly',
];

const provider = new GoogleAuthProvider();
for (const scope of WORKSPACE_SCOPES) {
  provider.addScope(scope);
}

// In-memory cache ONLY for Google OAuth access token (never localStorage/sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
} as const;

export type OperationTypeValue = (typeof OperationType)[keyof typeof OperationType];

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationTypeValue;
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
  operationType: OperationTypeValue,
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
        auth.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firestore connection check: client is offline.');
    }
  }
}

void testFirestoreConnection();

export function initAuth(
  onUpdate: (state: { authReady: boolean; user: User | null; accessToken: string | null }) => void
) {
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      cachedAccessToken = null;
    } else if (!cachedAccessToken && !isSigningIn) {
      // User session restored by Firebase; Workspace token requires re-consent when needed
      cachedAccessToken = null;
    }
    onUpdate({
      authReady: true,
      user,
      accessToken: cachedAccessToken,
    });
  });
}

export async function googleSignIn(): Promise<{ user: User; accessToken: string }> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Google access token was not granted.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getAccessToken(): string | null {
  return cachedAccessToken;
}

export async function logoutGoogle(): Promise<void> {
  cachedAccessToken = null;
  await signOut(auth);
}

export async function loadTelegramSettings(uid: string): Promise<TelegramSettings | null> {
  const path = `users/${uid}/settings/telegram`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'settings', 'telegram'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      userId: String(d.userId || uid),
      botToken: String(d.botToken || ''),
      channelId: String(d.channelId || ''),
      botUsername: String(d.botUsername || ''),
      channelTitle: String(d.channelTitle || ''),
      lastTestedAt: String(d.lastTestedAt || ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveTelegramSettings(uid: string, settings: Omit<TelegramSettings, 'userId'>): Promise<void> {
  const path = `users/${uid}/settings/telegram`;
  try {
    const ref = doc(db, 'users', uid, 'settings', 'telegram');
    const payload = {
      userId: uid,
      botToken: settings.botToken.slice(0, 200),
      channelId: settings.channelId.slice(0, 120),
      botUsername: settings.botUsername.slice(0, 100),
      channelTitle: settings.channelTitle.slice(0, 160),
      lastTestedAt: settings.lastTestedAt.slice(0, 64),
      updatedAt: serverTimestamp(),
    };
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        botToken: payload.botToken,
        channelId: payload.channelId,
        botUsername: payload.botUsername,
        channelTitle: payload.channelTitle,
        lastTestedAt: payload.lastTestedAt,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadAgencyProfile(uid: string): Promise<AgencyProfile | null> {
  const path = `users/${uid}/settings/agency`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'settings', 'agency'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      userId: String(d.userId || uid),
      agencyName: String(d.agencyName || 'Sindbad Travel'),
      description: String(d.description || ''),
      services: Array.isArray(d.services) ? d.services.map(String).slice(0, 15) : [],
      targetAudience: String(d.targetAudience || ''),
      tone: String(d.tone || ''),
      whatsapp: String(d.whatsapp || ''),
      telegramHandle: String(d.telegramHandle || ''),
      instagramHandle: String(d.instagramHandle || ''),
      tiktokHandle: String(d.tiktokHandle || ''),
      bookingUrl: String(d.bookingUrl || ''),
      appendFooter: Boolean(d.appendFooter),
      defaultLanguage: (['en', 'tr', 'ar', 'ru'].includes(String(d.defaultLanguage))
        ? d.defaultLanguage
        : 'ru') as AgencyProfile['defaultLanguage'],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveAgencyProfile(uid: string, profile: Omit<AgencyProfile, 'userId'>): Promise<void> {
  const path = `users/${uid}/settings/agency`;
  try {
    const ref = doc(db, 'users', uid, 'settings', 'agency');
    const cleanServices = profile.services
      .map((s) => s.trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, 15);
    const payload = {
      userId: uid,
      agencyName: (profile.agencyName.trim() || 'Sindbad Travel').slice(0, 120),
      description: profile.description.slice(0, 2000),
      services: cleanServices,
      targetAudience: profile.targetAudience.slice(0, 600),
      tone: profile.tone.slice(0, 120),
      whatsapp: profile.whatsapp.slice(0, 120),
      telegramHandle: profile.telegramHandle.slice(0, 120),
      instagramHandle: profile.instagramHandle.slice(0, 120),
      tiktokHandle: profile.tiktokHandle.slice(0, 120),
      bookingUrl: profile.bookingUrl.slice(0, 300),
      appendFooter: Boolean(profile.appendFooter),
      defaultLanguage: profile.defaultLanguage,
      updatedAt: serverTimestamp(),
    };
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        agencyName: payload.agencyName,
        description: payload.description,
        services: payload.services,
        targetAudience: payload.targetAudience,
        tone: payload.tone,
        whatsapp: payload.whatsapp,
        telegramHandle: payload.telegramHandle,
        instagramHandle: payload.instagramHandle,
        tiktokHandle: payload.tiktokHandle,
        bookingUrl: payload.bookingUrl,
        appendFooter: payload.appendFooter,
        defaultLanguage: payload.defaultLanguage,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listUserPosts(uid: string): Promise<ChannelPost[]> {
  const path = `users/${uid}/posts`;
  try {
    const q = query(
      collection(db, 'users', uid, 'posts'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const createdTs = d.createdAt as Timestamp | undefined;
      return {
        id: docSnap.id,
        userId: String(d.userId || uid),
        caption: String(d.caption || ''),
        mediaSource: (d.mediaSource || 'none') as ChannelPost['mediaSource'],
        mediaType: (d.mediaType || 'none') as ChannelPost['mediaType'],
        mediaName: String(d.mediaName || ''),
        mediaUrl: String(d.mediaUrl || ''),
        driveFileId: String(d.driveFileId || ''),
        status: (d.status || 'draft') as ChannelPost['status'],
        scheduledFor: String(d.scheduledFor || ''),
        sentAt: String(d.sentAt || ''),
        telegramMessageId: String(d.telegramMessageId || ''),
        errorMessage: String(d.errorMessage || ''),
        campaignTag: String(d.campaignTag || ''),
        createdAtIso: createdTs?.toDate ? createdTs.toDate().toISOString() : new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createChannelPost(
  uid: string,
  postId: string,
  post: Omit<ChannelPost, 'id' | 'userId' | 'createdAtIso'>
): Promise<void> {
  const path = `users/${uid}/posts/${postId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'posts', postId), {
      userId: uid,
      caption: post.caption.slice(0, 4096),
      mediaSource: post.mediaSource,
      mediaType: post.mediaType,
      mediaName: post.mediaName.slice(0, 260),
      mediaUrl: post.mediaUrl.slice(0, 1500),
      driveFileId: post.driveFileId.slice(0, 200),
      status: post.status,
      scheduledFor: post.scheduledFor.slice(0, 64),
      sentAt: post.sentAt.slice(0, 64),
      telegramMessageId: post.telegramMessageId.slice(0, 64),
      errorMessage: post.errorMessage.slice(0, 500),
      campaignTag: post.campaignTag.slice(0, 80),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePostDeliveryStatus(
  uid: string,
  postId: string,
  patch: {
    status: 'sent' | 'failed';
    sentAt: string;
    telegramMessageId: string;
    errorMessage: string;
  }
): Promise<void> {
  const path = `users/${uid}/posts/${postId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'posts', postId), {
      status: patch.status,
      sentAt: patch.sentAt.slice(0, 64),
      telegramMessageId: patch.telegramMessageId.slice(0, 64),
      errorMessage: patch.errorMessage.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateChannelPostDraftOrSchedule(
  uid: string,
  postId: string,
  patch: {
    caption: string;
    mediaSource: ChannelPost['mediaSource'];
    mediaType: ChannelPost['mediaType'];
    mediaName: string;
    mediaUrl: string;
    driveFileId: string;
    scheduledFor: string;
    status: 'draft' | 'scheduled';
    campaignTag: string;
    errorMessage: string;
  }
): Promise<void> {
  const path = `users/${uid}/posts/${postId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'posts', postId), {
      caption: patch.caption.slice(0, 4096),
      mediaSource: patch.mediaSource,
      mediaType: patch.mediaType,
      mediaName: patch.mediaName.slice(0, 260),
      mediaUrl: patch.mediaUrl.slice(0, 1500),
      driveFileId: patch.driveFileId.slice(0, 200),
      scheduledFor: patch.scheduledFor.slice(0, 64),
      status: patch.status,
      campaignTag: patch.campaignTag.slice(0, 80),
      errorMessage: patch.errorMessage.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteChannelPost(uid: string, postId: string): Promise<void> {
  const path = `users/${uid}/posts/${postId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
