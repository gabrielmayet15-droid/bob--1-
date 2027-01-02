import type { ChatMessage, ChatSession, ThemePreference } from '../types';

export const SLEEPY_IDLE_MS = 2 * 60 * 1000; // 2 minutes

/**
 * Returns true between December 1 and January 20 (inclusive, local calendar).
 */
export function isWinterSeason(date: Date = new Date()): boolean {
  const month = date.getMonth(); // 0 = Jan, 11 = Dec
  const day = date.getDate();
  return (month === 11 && day >= 1) || (month === 0 && day <= 20);
}

/**
 * Returns true between December 20 and December 31 (inclusive, local calendar).
 */
export function isChristmasSeason(date: Date = new Date()): boolean {
  const month = date.getMonth(); // 0 = Jan, 11 = Dec
  const day = date.getDate();
  return month === 11 && day >= 20;
}

/**
 * Returns true throughout the month of April (local calendar).
 */
export function isEasterSeason(date: Date = new Date()): boolean {
  return date.getMonth() === 3; // 0 = Jan, 3 = Apr
}

/**
 * Returns true during summer: June 21 through September 22 (inclusive, local calendar).
 */
export function isSummerSeason(date: Date = new Date()): boolean {
  const month = date.getMonth(); // 5 = Jun, 6 = Jul, 7 = Aug, 8 = Sep
  const day = date.getDate();
  return (
    (month === 5 && day >= 21) ||
    month === 6 ||
    month === 7 ||
    (month === 8 && day <= 22)
  );
}

/**
 * Returns true between October 20 and November 10 (inclusive, local calendar).
 */
export function isHalloweenSeason(date: Date = new Date()): boolean {
  const month = date.getMonth(); // 9 = Oct, 10 = Nov
  const day = date.getDate();
  return (month === 9 && day >= 20) || (month === 10 && day <= 10);
}

export const THEME_ADMIN_EMAIL = 'devg.course.ai@gmail.com';

export function isThemeAdminEmail(email: string | null | undefined): boolean {
  return typeof email === 'string' && email.trim().toLowerCase() === THEME_ADMIN_EMAIL;
}

export interface ActiveThemes {
  isWinter: boolean;
  isChristmas: boolean;
  isEaster: boolean;
  isSummer: boolean;
  isHalloween: boolean;
}

export function resolveActiveThemes(
  preference: ThemePreference = 'auto',
  date: Date = new Date(),
): ActiveThemes {
  if (preference === 'auto') {
    return {
      isWinter: isWinterSeason(date),
      isChristmas: isChristmasSeason(date),
      isEaster: isEasterSeason(date),
      isSummer: isSummerSeason(date),
      isHalloween: isHalloweenSeason(date),
    };
  }
  return {
    isWinter: preference === 'winter' || preference === 'christmas',
    isChristmas: preference === 'christmas',
    isEaster: preference === 'easter',
    isSummer: preference === 'summer',
    isHalloween: preference === 'halloween',
  };
}

export interface Point {
  x: number;
  y: number;
}

export interface RectBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Computes clamped eye offset inside Bob's SVG viewBox (0..200) so he looks
 * gently toward the cursor or down toward the input box when listening.
 */
export function computeEyeTargetOffset(
  bobRect: RectBox,
  pointer: Point | null,
  isListening: boolean,
  maxX = 9.5,
  maxY = 7.5,
): Point {
  if (isListening) {
    return { x: 0, y: 6.8 };
  }
  if (!pointer || bobRect.width <= 0 || bobRect.height <= 0) {
    return { x: 0, y: 0 };
  }
  const cx = bobRect.left + bobRect.width / 2;
  const cy = bobRect.top + bobRect.height / 2;
  const dx = pointer.x - cx;
  const dy = pointer.y - cy;
  const normX = Math.max(-1, Math.min(1, dx / 360));
  const normY = Math.max(-1, Math.min(1, dy / 300));
  return {
    x: Number((normX * maxX).toFixed(2)),
    y: Number((normY * maxY).toFixed(2)),
  };
}

export function isSleepyAfterIdle(
  lastActivityMs: number,
  nowMs: number,
  thresholdMs = SLEEPY_IDLE_MS,
): boolean {
  return nowMs - lastActivityMs >= thresholdMs;
}

export function deriveChatTitle(text: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New chat';
  if (cleaned.length <= 42) return cleaned;
  const slice = cleaned.slice(0, 42);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > 18 ? slice.slice(0, lastSpace) : slice;
  return `${cut.trim()}…`;
}

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function createChatSession(now = Date.now()): ChatSession {
  return {
    id: createId('chat'),
    title: 'New chat',
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

export function sanitizeExternalUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function safeParseSessions(raw: string | null): ChatSession[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const sessions: ChatSession[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      if (typeof obj.id !== 'string' || !Array.isArray(obj.messages)) continue;
      const messages: ChatMessage[] = [];
      for (const rawMsg of obj.messages) {
        if (!rawMsg || typeof rawMsg !== 'object') continue;
        const m = rawMsg as Record<string, unknown>;
        if (m.role !== 'user' && m.role !== 'assistant') continue;
        if (typeof m.text !== 'string') continue;
        messages.push({
          id: typeof m.id === 'string' ? m.id : createId('msg'),
          role: m.role,
          text: m.text,
          createdAt: typeof m.createdAt === 'number' ? m.createdAt : Date.now(),
          mode: m.mode === 'pro' ? 'pro' : m.mode === 'regular' ? 'regular' : undefined,
          sources: Array.isArray(m.sources)
            ? m.sources
                .filter(
                  (s): s is { title: string; url: string } =>
                    Boolean(s && typeof s === 'object' && typeof (s as Record<string, unknown>).url === 'string'),
                )
                .map((s) => {
                  const safeUrl = sanitizeExternalUrl(s.url);
                  return safeUrl ? { url: safeUrl, title: typeof s.title === 'string' ? s.title : safeUrl } : null;
                })
                .filter((s): s is { title: string; url: string } => s !== null)
            : undefined,
          attachments: Array.isArray(m.attachments)
            ? m.attachments
                .filter((a) => Boolean(a && typeof a === 'object' && typeof (a as Record<string, unknown>).name === 'string'))
                .map((a) => {
                  const att = a as Record<string, unknown>;
                  return {
                    id: typeof att.id === 'string' ? att.id : createId('att'),
                    name: String(att.name),
                    mimeType: typeof att.mimeType === 'string' ? att.mimeType : 'application/octet-stream',
                    size: typeof att.size === 'number' ? att.size : 0,
                  };
                })
            : undefined,
          error: m.error === true,
          stopped: m.stopped === true,
        });
      }
      sessions.push({
        id: obj.id,
        title: typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : 'New chat',
        createdAt: typeof obj.createdAt === 'number' ? obj.createdAt : Date.now(),
        updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now(),
        messages,
      });
    }
    return sessions.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function stripHeavyAttachmentsForStorage(sessions: ChatSession[]): ChatSession[] {
  return sessions.slice(0, 40).map((session) => ({
    ...session,
    messages: session.messages.map((msg) => ({
      ...msg,
      attachments: msg.attachments?.map(({ id, name, mimeType, size }) => ({
        id,
        name,
        mimeType,
        size,
      })),
    })),
  }));
}

export const SUGGESTION_CHIPS = [
  'Will it rain today?',
  'Shorten this email',
  "Explain it like I'm ten",
  'Find my bug',
] as const;

export const WHY_BOB_REASONS: readonly string[] = [
  'He answers in the first sentence.',
  'No forty-seven paragraph warm-ups.',
  'He never calls your question "great" just to stall.',
  'He can spell his own name backwards.',
  'Three letters fit on a sticky note.',
  'Zero elbows. Zero wasted motion.',
  'He puts glasses on when things get serious.',
  'Same Bob. Better frames.',
  'He says "No idea" instead of guessing in a trench coat.',
  'He never invents a cousin who works at NASA.',
  'He respects your lunch break.',
  'He reads PDFs without complaining about the font.',
  'He spots the missing semicolon before your coffee cools.',
  'He writes emails that sound like a human sent them.',
  'He cuts emails that sounded like a committee sent them.',
  'He does not start with "Certainly!"',
  'He does not end with "Let me know if you need anything else!"',
  'He gets sleepy after two minutes, like a normal sphere.',
  'He wakes up the second you tap the desk.',
  'He never asks you to upgrade your vibe.',
  'He is a red ball with a strong opinion about brevity.',
  'He cannot do the dishes, and he is honest about it.',
  'He checks the web before claiming what happened today.',
  'He leaves the little source links so you can fact-check him.',
  'He thinks quietly instead of tapping his foot.',
  'He owns his mistakes in one sentence flat.',
  'He drops the jokes when the topic is serious.',
  'He saves your chats right where you left them.',
  'He never demands a password to say hello.',
  'He does not need a purple nebula behind him.',
  'He glows just enough to find the keyboard.',
  'He turns into a sleek black marble on demand.',
  'He brings zero corporate buzzwords to the table.',
  'He has never once said "synergy."',
  'He will explain quantum physics using snacks.',
  'He gives one good question instead of nine.',
  'He knows when a table beats a paragraph.',
  'He wants you to close the laptop at five.',
  'You already trust a guy named Bob.',
  "IT'S JUST BOB",
];
