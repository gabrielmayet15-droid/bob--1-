import type { BobMode, ChatSession } from '../types';
import { safeParseSessions, stripHeavyAttachmentsForStorage } from './bobLogic';

const SESSIONS_KEY = 'bob.chats.v1';
const MODE_KEY = 'bob.mode.v1';
const SOUND_KEY = 'bob.sound.v1';
const ACTIVE_CHAT_KEY = 'bob.activeChat.v1';
const PRO_UNLOCKED_PREFIX = 'bob.proUnlocked.v1.';

function proUnlockedKey(uid?: string | null): string {
  return `${PRO_UNLOCKED_PREFIX}${uid && uid.trim() ? uid.trim() : 'guest'}`;
}

export function loadProUnlocked(uid?: string | null): boolean {
  try {
    return window.localStorage.getItem(proUnlockedKey(uid)) === 'true';
  } catch {
    return false;
  }
}

export function saveProUnlocked(uid: string | null | undefined, unlocked: boolean): void {
  try {
    if (unlocked) {
      window.localStorage.setItem(proUnlockedKey(uid), 'true');
    } else {
      window.localStorage.removeItem(proUnlockedKey(uid));
    }
  } catch {
    // ignore
  }
}

export function loadSessions(): ChatSession[] {
  try {
    return safeParseSessions(window.localStorage.getItem(SESSIONS_KEY));
  } catch {
    return [];
  }
}

export function saveSessions(sessions: ChatSession[]): void {
  try {
    const compact = stripHeavyAttachmentsForStorage(sessions);
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(compact));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadMode(): BobMode {
  try {
    if (!loadProUnlocked(null)) return 'regular';
    return window.localStorage.getItem(MODE_KEY) === 'pro' ? 'pro' : 'regular';
  } catch {
    return 'regular';
  }
}

export function saveMode(mode: BobMode): void {
  try {
    window.localStorage.setItem(MODE_KEY, mode);
  } catch {
    // ignore
  }
}

export function loadSoundEnabled(): boolean {
  try {
    return window.localStorage.getItem(SOUND_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(SOUND_KEY, String(enabled));
  } catch {
    // ignore
  }
}

export function loadActiveChatId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_CHAT_KEY);
  } catch {
    return null;
  }
}

export function saveActiveChatId(id: string | null): void {
  try {
    if (id) {
      window.localStorage.setItem(ACTIVE_CHAT_KEY, id);
    } else {
      window.localStorage.removeItem(ACTIVE_CHAT_KEY);
    }
  } catch {
    // ignore
  }
}
