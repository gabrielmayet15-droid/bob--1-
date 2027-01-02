import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_TEXT_MIME_TYPES,
  SERVER_LIMITS,
  type BobMode,
} from './config.ts';
import { getCompletedUpload, normalizeMimeType } from './uploads.ts';

export interface IncomingAttachment {
  name: string;
  mimeType: string;
  data?: string; // base64 string without data: prefix (for small inline files)
  uploadId?: string; // chunked upload session ID (for large files up to 5 GB)
  size?: number;
}

export interface IncomingMessage {
  role: 'user' | 'assistant';
  text: string;
  attachments?: IncomingAttachment[];
}

export interface ValidatedChatRequest {
  mode: BobMode;
  messages: IncomingMessage[];
  useSearch: boolean;
}

export interface GroundingSource {
  title: string;
  url: string;
}

export function sanitizeUrl(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function estimateBase64Bytes(base64: string): number {
  const cleaned = base64.replace(/\s+/g, '');
  if (!cleaned) return 0;
  const padding = cleaned.endsWith('==') ? 2 : cleaned.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((cleaned.length * 3) / 4) - padding);
}

const BASE64_PATTERN = /^[A-Za-z0-9+/=\s]+$/;

export type AttachmentKind = 'image' | 'document' | 'audio' | 'video' | 'text' | 'binary';

export function classifyMimeType(mimeType: string): AttachmentKind {
  const normalized = normalizeMimeType(mimeType);
  if (ALLOWED_IMAGE_MIME_TYPES.has(normalized)) return 'image';
  if (ALLOWED_DOCUMENT_MIME_TYPES.has(normalized)) return 'document';
  if (normalized.startsWith('audio/')) return 'audio';
  if (normalized.startsWith('video/')) return 'video';
  if (
    ALLOWED_TEXT_MIME_TYPES.has(normalized) ||
    normalized.startsWith('text/') ||
    normalized === 'application/x-ndjson' ||
    normalized === 'application/yaml' ||
    normalized === 'application/x-yaml'
  ) {
    return 'text';
  }
  return 'binary';
}

export function isAllowedMimeType(mimeType: string): 'image' | 'document' | 'text' | null {
  const kind = classifyMimeType(mimeType);
  if (kind === 'image' || kind === 'document' || kind === 'text') return kind;
  return null;
}

export function validateAttachment(raw: unknown): { ok: true; value: IncomingAttachment } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'That attachment looks unreadable. Try uploading it again.' };
  }
  const obj = raw as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 140) : 'file';
  const mimeType = normalizeMimeType(obj.mimeType);
  const uploadId = typeof obj.uploadId === 'string' ? obj.uploadId.trim() : '';
  const data = typeof obj.data === 'string' ? obj.data.trim() : '';

  if (uploadId) {
    const session = getCompletedUpload(uploadId);
    if (!session) {
      return {
        ok: false,
        error: `Upload for "${name}" expired or was not completed. Please attach it again.`,
      };
    }
    if (session.expectedSize > SERVER_LIMITS.maxAttachmentBytes) {
      return { ok: false, error: `"${name}" is too big for me. Keep files under 5 GB.` };
    }
    return {
      ok: true,
      value: {
        name: session.name || name || 'file',
        mimeType: session.mimeType || mimeType,
        uploadId,
        size: session.expectedSize,
      },
    };
  }

  if (!data || !BASE64_PATTERN.test(data)) {
    return { ok: false, error: `Could not read "${name}". Try attaching it again.` };
  }
  const bytes = estimateBase64Bytes(data);
  if (bytes > SERVER_LIMITS.maxAttachmentBytes) {
    return { ok: false, error: `"${name}" is too big for me. Keep files under 5 GB.` };
  }

  return {
    ok: true,
    value: {
      name: name || 'file',
      mimeType,
      data: data.replace(/\s+/g, ''),
      size: bytes,
    },
  };
}

export function validateChatPayload(body: unknown): { ok: true; value: ValidatedChatRequest } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'I got an empty request. Try sending that again.' };
  }
  const obj = body as Record<string, unknown>;
  const mode: BobMode = obj.mode === 'pro' ? 'pro' : 'regular';

  if (!Array.isArray(obj.messages) || obj.messages.length === 0) {
    return { ok: false, error: 'Say something first and I will answer.' };
  }

  const trimmedHistory = obj.messages.slice(-SERVER_LIMITS.maxHistoryMessages);
  const messages: IncomingMessage[] = [];
  let totalChars = 0;

  for (let i = 0; i < trimmedHistory.length; i++) {
    const rawMsg = trimmedHistory[i];
    if (!rawMsg || typeof rawMsg !== 'object') {
      return { ok: false, error: 'One of those messages looks garbled. Try a fresh chat.' };
    }
    const msg = rawMsg as Record<string, unknown>;
    const role = msg.role === 'assistant' ? 'assistant' : msg.role === 'user' ? 'user' : null;
    if (!role) {
      return { ok: false, error: 'I lost track of who said what. Try sending again.' };
    }
    const text = typeof msg.text === 'string' ? msg.text.trim() : '';
    if (text.length > SERVER_LIMITS.maxMessageChars) {
      return {
        ok: false,
        error: `That message is a bit long (max ${SERVER_LIMITS.maxMessageChars.toLocaleString()} characters). Mind trimming it down?`,
      };
    }

    let attachments: IncomingAttachment[] | undefined;
    // Only validate/forward attachments on the latest user turn to keep payloads small and fast
    const isLatestTurn = i === trimmedHistory.length - 1;
    if (isLatestTurn && role === 'user' && Array.isArray(msg.attachments) && msg.attachments.length > 0) {
      if (msg.attachments.length > SERVER_LIMITS.maxAttachments) {
        return {
          ok: false,
          error: `Easy there—up to ${SERVER_LIMITS.maxAttachments} files per message.`,
        };
      }
      const validated: IncomingAttachment[] = [];
      let totalAttachmentBytes = 0;
      for (const rawAtt of msg.attachments) {
        const res = validateAttachment(rawAtt);
        if (!res.ok) return res;
        const attBytes = res.value.size ?? (res.value.data ? estimateBase64Bytes(res.value.data) : 0);
        totalAttachmentBytes += attBytes;
        if (totalAttachmentBytes > SERVER_LIMITS.maxTotalAttachmentBytes) {
          return {
            ok: false,
            error: 'Those files together are too large. Keep the total under 5 GB.',
          };
        }
        validated.push(res.value);
      }
      attachments = validated;
    }

    if (!text && (!attachments || attachments.length === 0)) {
      continue;
    }

    totalChars += text.length;
    if (totalChars > SERVER_LIMITS.maxHistoryTotalChars) {
      // Keep more recent messages by dropping earliest text if we overflow history budget
      if (messages.length > 0 && i === trimmedHistory.length - 1) {
        messages.shift();
      } else {
        continue;
      }
    }

    messages.push({ role, text, attachments });
  }

  const last = messages[messages.length - 1];
  if (!last || last.role !== 'user') {
    return { ok: false, error: 'Write me a message first so I know what to answer.' };
  }

  return {
    ok: true,
    value: {
      mode,
      messages,
      useSearch: shouldUseSearchGrounding(last.text),
    },
  };
}

const CURRENT_INFO_REGEX =
  /\b(weather|rain|raining|forecast|temperature|snow|humidity|wind|météo|meteo|temps|pluie|tempo|pioggia|clima|lluvia|tiempo|news|actualités|notizie|noticias|headline|headlines|today|tonight|tomorrow|yesterday|this week|this month|this year|latest|current|currently|right now|live score|score of|who won|who is|stock|price of|exchange rate|release date|released|election|president|prime minister|ceo of|standings|update on|breaking|2025|2026|2027|2028|search|look up|website|internet|online|chercher|cerca|buscar)\b|https?:\/\/|www\.|天気|気温|ニュース|検索|天气|气温|新闻|搜索/i;

export function shouldUseSearchGrounding(text: string): boolean {
  if (!text) return false;
  return CURRENT_INFO_REGEX.test(text);
}

export function extractGroundingSources(steps: unknown): GroundingSource[] {
  if (!Array.isArray(steps)) return [];
  const seen = new Set<string>();
  const sources: GroundingSource[] = [];

  for (const step of steps) {
    if (!step || typeof step !== 'object') continue;
    const s = step as Record<string, unknown>;
    if (s.type !== 'model_output' || !Array.isArray(s.content)) continue;

    for (const block of s.content) {
      if (!block || typeof block !== 'object') continue;
      const b = block as Record<string, unknown>;
      if (b.type !== 'text' || !Array.isArray(b.annotations)) continue;

      for (const ann of b.annotations) {
        if (!ann || typeof ann !== 'object') continue;
        const a = ann as Record<string, unknown>;
        if (a.type === 'url_citation' && typeof a.url === 'string') {
          const safeUrl = sanitizeUrl(a.url);
          if (!safeUrl || seen.has(safeUrl)) continue;
          seen.add(safeUrl);
          let fallbackTitle = safeUrl;
          try {
            fallbackTitle = new URL(safeUrl).hostname.replace(/^www\./, '');
          } catch {
            // ignore
          }
          const title =
            typeof a.title === 'string' && a.title.trim()
              ? a.title.trim().slice(0, 90)
              : fallbackTitle;
          sources.push({ title, url: safeUrl });
        }
      }
    }
  }

  return sources.slice(0, 6);
}

export function createRateLimiter(windowMs: number, maxRequests: number) {
  const hits = new Map<string, number[]>();

  return function check(key: string, now = Date.now()): { allowed: boolean; retryAfterSec: number } {
    const cutoff = now - windowMs;
    const prev = hits.get(key) ?? [];
    const recent = prev.filter((ts) => ts > cutoff);

    if (recent.length >= maxRequests) {
      const oldest = recent[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      hits.set(key, recent);
      return { allowed: false, retryAfterSec };
    }

    recent.push(now);
    hits.set(key, recent);

    // Opportunistic cleanup so memory never grows unbounded
    if (hits.size > 500) {
      for (const [k, timestamps] of hits) {
        const filtered = timestamps.filter((ts) => ts > cutoff);
        if (filtered.length === 0) hits.delete(k);
        else hits.set(k, filtered);
      }
    }

    return { allowed: true, retryAfterSec: 0 };
  };
}
