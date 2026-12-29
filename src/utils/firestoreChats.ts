import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { BobMode, ChatMessage, ChatSession, GroundingSource } from '../types';
import { sanitizeExternalUrl } from './bobLogic';

// Verbatim constraints synced with firebase-blueprint.json
const MAX_DISPLAY_NAME = 80;
const MAX_TITLE = 100;
const MAX_MESSAGE_TEXT = 16000;
const MAX_ATTACHMENTS = 3;
const MAX_SOURCES = 6;
const MAX_MESSAGE_COUNT = 5000;
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

function safeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned && ID_PATTERN.test(cleaned) ? cleaned : `id_${Date.now()}`;
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

export interface StoredUserPreferences {
  displayName: string;
  preferredMode: BobMode;
  soundEnabled: boolean;
  proUnlockedAt: number | null;
}

export async function ensureUserProfile(
  uid: string,
  displayName: string,
  fallbackMode: BobMode,
  fallbackSound: boolean,
): Promise<StoredUserPreferences> {
  const safeUid = safeDocId(uid);
  const path = `users/${safeUid}`;
  try {
    const ref = doc(db, 'users', safeUid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        displayName:
          typeof data.displayName === 'string'
            ? data.displayName.slice(0, MAX_DISPLAY_NAME)
            : displayName.slice(0, MAX_DISPLAY_NAME),
        preferredMode: data.preferredMode === 'pro' ? 'pro' : 'regular',
        soundEnabled: data.soundEnabled === true,
        proUnlockedAt:
          data.proUnlockedAt instanceof Timestamp
            ? data.proUnlockedAt.toMillis()
            : typeof data.proUnlockedAt === 'number' && Number.isFinite(data.proUnlockedAt)
              ? data.proUnlockedAt
              : null,
      };
    }
    const cleanName = (displayName || 'Bob friend').trim().slice(0, MAX_DISPLAY_NAME) || 'Bob friend';
    await setDoc(ref, {
      userId: safeUid,
      displayName: cleanName,
      preferredMode: fallbackMode,
      soundEnabled: fallbackSound,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      displayName: cleanName,
      preferredMode: fallbackMode,
      soundEnabled: fallbackSound,
      proUnlockedAt: null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserPreferences(
  uid: string,
  displayName: string,
  preferredMode: BobMode,
  soundEnabled: boolean,
  proUnlockedAt?: number | null,
): Promise<void> {
  const safeUid = safeDocId(uid);
  const path = `users/${safeUid}`;
  const cleanName = (displayName || 'Bob friend').trim().slice(0, MAX_DISPLAY_NAME) || 'Bob friend';
  const ref = doc(db, 'users', safeUid);
  const basePayload = {
    displayName: cleanName,
    preferredMode,
    soundEnabled,
    updatedAt: serverTimestamp(),
  };
  try {
    if (typeof proUnlockedAt === 'number' && Number.isFinite(proUnlockedAt)) {
      try {
        await updateDoc(ref, { ...basePayload, proUnlockedAt });
        return;
      } catch {
        // Fallback if deployed Firestore rules do not yet include proUnlockedAt
      }
    }
    await updateDoc(ref, basePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadUserChatThreads(uid: string): Promise<ChatSession[]> {
  const safeUid = safeDocId(uid);
  const path = 'chats';
  try {
    const q = query(collection(db, path), where('ownerId', '==', safeUid), limit(40));
    const snap = await getDocs(q);
    const threads: ChatSession[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: typeof data.title === 'string' && data.title.trim() ? data.title : 'New chat',
        createdAt: toMillis(data.createdAt),
        updatedAt: toMillis(data.updatedAt),
        messages: [],
      };
    });
    return threads.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadChatMessages(uid: string, chatId: string): Promise<ChatMessage[]> {
  const safeUid = safeDocId(uid);
  const safeChatId = safeDocId(chatId);
  const path = `chats/${safeChatId}/messages`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', safeUid), limit(200));
    const snap = await getDocs(q);
    const msgs: ChatMessage[] = snap.docs.map((d) => {
      const data = d.data();
      const sourceUrls = Array.isArray(data.sourceUrls) ? data.sourceUrls : [];
      const sourceTitles = Array.isArray(data.sourceTitles) ? data.sourceTitles : [];
      const sources: GroundingSource[] = [];
      for (let i = 0; i < Math.min(sourceUrls.length, sourceTitles.length, MAX_SOURCES); i++) {
        const safeUrl = typeof sourceUrls[i] === 'string' ? sanitizeExternalUrl(sourceUrls[i]) : null;
        if (safeUrl) {
          sources.push({
            url: safeUrl,
            title: typeof sourceTitles[i] === 'string' ? sourceTitles[i] : safeUrl,
          });
        }
      }
      const attachmentNames = Array.isArray(data.attachmentNames) ? data.attachmentNames : [];
      return {
        id: d.id,
        role: data.role === 'assistant' ? 'assistant' : 'user',
        text: typeof data.text === 'string' ? data.text : '',
        createdAt: toMillis(data.createdAt),
        mode: data.mode === 'pro' ? 'pro' : 'regular',
        error: data.error === true,
        stopped: data.stopped === true,
        sources: sources.length > 0 ? sources : undefined,
        attachments:
          attachmentNames.length > 0
            ? attachmentNames.slice(0, MAX_ATTACHMENTS).map((name, idx) => ({
                id: `${d.id}_att_${idx}`,
                name: String(name),
                mimeType: 'application/octet-stream',
                size: 0,
              }))
            : undefined,
      };
    });
    return msgs.sort((a, b) => a.createdAt - b.createdAt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function serializeMessageDoc(uid: string, chatId: string, msg: ChatMessage, defaultMode: BobMode) {
  const safeMsgId = safeDocId(msg.id);
  const safeUrls: string[] = [];
  const safeTitles: string[] = [];
  if (msg.sources) {
    for (const s of msg.sources.slice(0, MAX_SOURCES)) {
      const safeUrl = sanitizeExternalUrl(s.url);
      if (!safeUrl) continue;
      safeUrls.push(safeUrl);
      safeTitles.push((s.title || safeUrl).slice(0, 120));
    }
  }
  const attachmentNames = (msg.attachments ?? [])
    .slice(0, MAX_ATTACHMENTS)
    .map((a) => (a.name || 'file').slice(0, 140));

  return {
    messageId: safeMsgId,
    chatId,
    ownerId: uid,
    role: msg.role,
    text: (msg.text || '').slice(0, MAX_MESSAGE_TEXT),
    mode: msg.mode === 'pro' ? 'pro' : defaultMode,
    error: msg.error === true,
    stopped: msg.stopped === true,
    attachmentNames,
    sourceUrls: safeUrls,
    sourceTitles: safeTitles,
    createdAt: serverTimestamp(),
  };
}

export async function persistTurnToFirestore(
  uid: string,
  chatId: string,
  title: string,
  isNewChat: boolean,
  userMsg: ChatMessage,
  assistantMsg: ChatMessage,
  totalMessageCount: number,
  activeMode: BobMode,
): Promise<void> {
  const safeUid = safeDocId(uid);
  const safeChatId = safeDocId(chatId);
  const chatPath = `chats/${safeChatId}`;
  const cleanTitle = (title || 'New chat').trim().slice(0, MAX_TITLE) || 'New chat';
  const clampedCount = Math.max(0, Math.min(MAX_MESSAGE_COUNT, Math.floor(totalMessageCount)));

  try {
    const batch = writeBatch(db);
    const chatRef = doc(db, 'chats', safeChatId);

    if (isNewChat) {
      batch.set(chatRef, {
        chatId: safeChatId,
        ownerId: safeUid,
        title: cleanTitle,
        messageCount: clampedCount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(chatRef, {
        title: cleanTitle,
        messageCount: clampedCount,
        updatedAt: serverTimestamp(),
      });
    }

    const userPayload = serializeMessageDoc(safeUid, safeChatId, userMsg, activeMode);
    batch.set(doc(db, 'chats', safeChatId, 'messages', userPayload.messageId), userPayload);

    const assistantPayload = serializeMessageDoc(safeUid, safeChatId, assistantMsg, activeMode);
    batch.set(doc(db, 'chats', safeChatId, 'messages', assistantPayload.messageId), assistantPayload);

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, chatPath);
  }
}

export async function persistSingleMessageUpdate(
  uid: string,
  chatId: string,
  msg: ChatMessage,
  activeMode: BobMode,
): Promise<void> {
  const safeUid = safeDocId(uid);
  const safeChatId = safeDocId(chatId);
  const safeMsgId = safeDocId(msg.id);
  const path = `chats/${safeChatId}/messages/${safeMsgId}`;
  const payload = serializeMessageDoc(safeUid, safeChatId, msg, activeMode);

  try {
    await updateDoc(doc(db, 'chats', safeChatId, 'messages', safeMsgId), {
      text: payload.text,
      error: payload.error,
      stopped: payload.stopped,
      sourceUrls: payload.sourceUrls,
      sourceTitles: payload.sourceTitles,
      mode: payload.mode,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function importLocalSessionToFirestore(
  uid: string,
  session: ChatSession,
): Promise<void> {
  const safeUid = safeDocId(uid);
  const safeChatId = safeDocId(session.id);
  const chatPath = `chats/${safeChatId}`;
  const cleanTitle = (session.title || 'Imported chat').trim().slice(0, MAX_TITLE) || 'Imported chat';
  const msgs = session.messages.slice(-50);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'chats', safeChatId), {
      chatId: safeChatId,
      ownerId: safeUid,
      title: cleanTitle,
      messageCount: Math.min(MAX_MESSAGE_COUNT, msgs.length),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    for (const m of msgs) {
      const payload = serializeMessageDoc(safeUid, safeChatId, m, m.mode ?? 'regular');
      batch.set(doc(db, 'chats', safeChatId, 'messages', payload.messageId), payload);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, chatPath);
  }
}

export async function renameChatInFirestore(chatId: string, title: string): Promise<void> {
  const safeChatId = safeDocId(chatId);
  const path = `chats/${safeChatId}`;
  const cleanTitle = title.trim().slice(0, MAX_TITLE);
  if (!cleanTitle) return;
  try {
    await updateDoc(doc(db, 'chats', safeChatId), {
      title: cleanTitle,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteChatFromFirestore(uid: string, chatId: string): Promise<void> {
  const safeUid = safeDocId(uid);
  const safeChatId = safeDocId(chatId);
  const path = `chats/${safeChatId}`;
  try {
    const q = query(
      collection(db, 'chats', safeChatId, 'messages'),
      where('ownerId', '==', safeUid),
      limit(200),
    );
    const snap = await getDocs(q);
    if (snap.docs.length > 0) {
      const batch = writeBatch(db);
      for (const d of snap.docs) {
        batch.delete(d.ref);
      }
      batch.delete(doc(db, 'chats', safeChatId));
      await batch.commit();
    } else {
      await deleteDoc(doc(db, 'chats', safeChatId));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
