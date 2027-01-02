import type { BobMode, ChatSession, SiteLanguage, ThemePreference } from '../types';
import { safeParseSessions, stripHeavyAttachmentsForStorage } from './bobLogic';

const SESSIONS_KEY = 'bob.chats.v1';
const MODE_KEY = 'bob.mode.v1';
const SOUND_KEY = 'bob.sound.v1';
const ACTIVE_CHAT_KEY = 'bob.activeChat.v1';
const LANGUAGE_KEY = 'bob.language.v1';
const SUPPORTED_LANGUAGES = new Set<SiteLanguage>(['en', 'fr', 'it', 'es', 'zh', 'ja']);
const THEME_PREFERENCE_KEY = 'bob.themePreference.v1';
const SUPPORTED_THEMES = new Set<ThemePreference>([
  'auto',
  'default',
  'winter',
  'christmas',
  'easter',
  'summer',
  'halloween',
]);
const PRO_UNLOCKED_PREFIX = 'bob.proUnlockedAt.v1.';
export const PRO_UNLOCK_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function proUnlockedKey(uid?: string | null): string {
  return `${PRO_UNLOCKED_PREFIX}${uid && uid.trim() ? uid.trim() : 'guest'}`;
}

export function isProUnlockValid(unlockedAt: number | null | undefined, now = Date.now()): boolean {
  if (typeof unlockedAt !== 'number' || !Number.isFinite(unlockedAt) || unlockedAt <= 0) {
    return false;
  }
  return now - unlockedAt < PRO_UNLOCK_TTL_MS;
}

export function loadProUnlockedAt(uid?: string | null): number | null {
  try {
    const raw = window.localStorage.getItem(proUnlockedKey(uid));
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function saveProUnlockedAt(uid: string | null | undefined, unlockedAt: number | null): void {
  try {
    if (typeof unlockedAt === 'number' && Number.isFinite(unlockedAt) && unlockedAt > 0) {
      window.localStorage.setItem(proUnlockedKey(uid), String(unlockedAt));
    } else {
      window.localStorage.removeItem(proUnlockedKey(uid));
    }
  } catch {
    // ignore
  }
}

export function isProUnlocked(uid?: string | null): boolean {
  return isProUnlockValid(loadProUnlockedAt(uid));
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
    if (!isProUnlocked(null)) return 'regular';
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

export function loadLanguage(): SiteLanguage {
  try {
    const raw = window.localStorage.getItem(LANGUAGE_KEY) as SiteLanguage | null;
    if (raw && SUPPORTED_LANGUAGES.has(raw)) {
      return raw;
    }
    return 'en';
  } catch {
    return 'en';
  }
}

export function saveLanguage(lang: SiteLanguage): void {
  try {
    window.localStorage.setItem(LANGUAGE_KEY, lang);
  } catch {
    // ignore
  }
}

export function loadThemePreference(): ThemePreference {
  try {
    const raw = window.localStorage.getItem(THEME_PREFERENCE_KEY) as ThemePreference | null;
    if (raw && SUPPORTED_THEMES.has(raw)) {
      return raw;
    }
    return 'auto';
  } catch {
    return 'auto';
  }
}

export function saveThemePreference(theme: ThemePreference): void {
  try {
    window.localStorage.setItem(THEME_PREFERENCE_KEY, theme);
  } catch {
    // ignore
  }
}
