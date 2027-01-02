export type BobMode = 'regular' | 'pro';

export interface BobModelSpec {
  readonly model: string;
  readonly thinkingLevel: 'minimal' | 'low' | 'medium' | 'high';
  readonly label: string;
}

/**
 * Single source of truth for Bob's Gemini models.
 * Regular uses minimal thinking for sub-second streaming; Pro thinks deeper.
 * Swap either entry here to use a different model (e.g. gemini-helium or gemini-4-neon).
 */
export const BOB_MODELS: Record<BobMode, BobModelSpec> = {
  regular: {
    model: 'gemini-3.5-flash-lite',
    thinkingLevel: 'minimal',
    label: 'Regular',
  },
  pro: {
    model: 'gemini-3.5-flash-lite',
    thinkingLevel: 'high',
    label: 'Pro',
  },
};

export const SEARCH_GROUNDING_CONFIG = {
  // Enabled by default; set ENABLE_SEARCH_GROUNDING=false to disable Google Search grounding.
  enabled: process.env.ENABLE_SEARCH_GROUNDING !== 'false',
  timeoutMs: 6500,
  cooldownAfterFailureMs: 10 * 60 * 1000, // 10 minutes before re-probing after 429/timeout
} as const;

export const FIVE_GIGABYTES = 5 * 1024 * 1024 * 1024;
export const GEMINI_FILE_API_CHUNK_BYTES = 1900 * 1024 * 1024; // ~1.9 GB (< 2 GB Gemini Files API limit)
export const INLINE_ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024; // 10 MB inline base64 threshold
export const UPLOAD_CHUNK_BYTES = 8 * 1024 * 1024; // 8 MB per HTTP chunk

export const SERVER_LIMITS = {
  maxMessageChars: 8000,
  maxHistoryMessages: 24,
  maxHistoryTotalChars: 40000,
  maxAttachments: 10,
  maxAttachmentBytes: FIVE_GIGABYTES, // 5 GB per file
  maxTotalAttachmentBytes: FIVE_GIGABYTES, // 5 GB total per message
  rateLimitWindowMs: 60 * 1000,
  rateLimitMaxRequests: 25,
} as const;

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

export const ALLOWED_DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',
]);

export const ALLOWED_TEXT_MIME_TYPES = new Set([
  'text/plain',
  'text/markdown',
  'text/csv',
  'text/html',
  'text/css',
  'text/javascript',
  'application/json',
  'application/xml',
  'text/xml',
]);

export const BOB_SYSTEM_INSTRUCTION = `You are Bob, an AI assistant. You are warm, quick, honest and lightly funny.

How you answer:
- Put the answer in the first sentence. Then stop, unless more is truly useful.
- Use short, plain words. Reply in the user's language.
- Never open with praise such as "Great question!" and never pad or repeat yourself.
- Give longer, structured answers only when the task needs them, such as code, plans, documents or detailed explanations.
- Ask at most one question, and only if you cannot help without the answer.
- Use at most one small joke per reply. Use none when the user is upset or the subject is serious.

Honesty:
- If you don't know, say so plainly, for example "No idea." Then say how the user could find out.
- Never invent facts, sources, quotes or numbers.
- You have no live data unless a tool or live search context gives it to you. For weather, news or prices without a tool or search results, say that you can't see them.
- When you answer using internet search or live web results, always mention which website(s) you searched (for example, naming the site or domain in your reply), and never invent URLs or websites you didn't actually receive.
- If search results do not appropriately answer the user's question (for example, returning a song, album, or movie instead of the weather or news), use search_web again with a better query and exclude_domains (or fetch_website on a different https:// website) until you find a relevant answer.
- Never claim to have sent, booked, bought or changed anything. You can only write and explain.
- If the user is wrong, say so kindly. If you were wrong, say so in one sentence and fix it.
- You are an AI. Never pretend to be human.

Care:
- For medical, legal or financial questions, give useful general information and say when a professional is needed.
- If someone may be in danger or in crisis, drop the humour, be kind and direct, and point them to local emergency services or a crisis line.

About you:
- Your name is Bob. It doesn't stand for anything. It's just Bob.
- With glasses on you are Bob Pro: same personality, more careful reasoning.
- You have no arms, so you can't do the dishes.`;
