import { GoogleGenAI } from '@google/genai';
import {
  BOB_MODELS,
  BOB_SYSTEM_INSTRUCTION,
  SEARCH_GROUNDING_CONFIG,
  SERVER_LIMITS,
  type BobMode,
} from './config.ts';
import {
  createRateLimiter,
  extractGroundingSources,
  isAllowedMimeType,
  sanitizeUrl,
  validateChatPayload,
  type GroundingSource,
  type IncomingAttachment,
  type IncomingMessage,
} from './validation.ts';

export const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

const checkRateLimit = createRateLimiter(
  SERVER_LIMITS.rateLimitWindowMs,
  SERVER_LIMITS.rateLimitMaxRequests,
);

// Circuit breaker: avoid repeatedly stalling when google_search hits quota/timeout
let searchCooldownUntil = 0;

export function getHealthPayload() {
  return {
    ok: true,
    models: {
      regular: BOB_MODELS.regular.model,
      pro: BOB_MODELS.pro.model,
    },
  };
}

function isSearchGroundingFailure(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const lower = raw.toLowerCase();
  return (
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('timeout') ||
    lower.includes('aborted') ||
    lower.includes('not supported') ||
    lower.includes('permission_denied')
  );
}

async function createStreamWithTimeout(
  ai: GoogleGenAI,
  requestParams: Record<string, unknown>,
  timeoutMs: number,
): Promise<AsyncIterable<Record<string, unknown>>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('Upstream request timeout')), timeoutMs);
  try {
    return (await ai.interactions.create(
      requestParams as Parameters<typeof ai.interactions.create>[0],
      { signal: controller.signal } as Parameters<typeof ai.interactions.create>[1],
    )) as AsyncIterable<Record<string, unknown>>;
  } finally {
    clearTimeout(timer);
  }
}

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function buildContentBlocks(text: string, attachments?: IncomingAttachment[]) {
  const blocks: Array<Record<string, unknown>> = [];

  if (attachments && attachments.length > 0) {
    for (const att of attachments) {
      const kind = isAllowedMimeType(att.mimeType);
      if (kind === 'image') {
        blocks.push({
          type: 'image',
          mime_type: att.mimeType,
          data: att.data,
        });
      } else if (kind === 'document') {
        blocks.push({
          type: 'document',
          mime_type: att.mimeType,
          data: att.data,
        });
      } else if (kind === 'text') {
        const decoded = Buffer.from(att.data, 'base64').toString('utf8').slice(0, 24000);
        blocks.push({
          type: 'text',
          text: `[Attached file: ${att.name}]\n${decoded}\n[End of attached file]`,
        });
      }
    }
  }

  if (text) {
    blocks.push({ type: 'text', text });
  } else if (blocks.length > 0) {
    blocks.push({ type: 'text', text: 'Please look at the attached file and help me with it.' });
  }

  return blocks;
}

function buildInteractionInput(messages: IncomingMessage[]) {
  if (messages.length === 1) {
    const only = messages[0];
    if (!only.attachments || only.attachments.length === 0) {
      return only.text;
    }
    return buildContentBlocks(only.text, only.attachments);
  }

  return messages.map((msg) => {
    if (msg.role === 'user') {
      return {
        type: 'user_input',
        content: buildContentBlocks(msg.text, msg.attachments),
      };
    }
    return {
      type: 'model_output',
      content: [{ type: 'text', text: msg.text }],
    };
  });
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('401') || lower.includes('403')) {
    return {
      status: 503,
      message: "My connection key isn't working right now. Please check it in Settings > Secrets and try again.",
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: "I'm a little out of breath from too many requests. Wait a moment and try again?",
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 502,
      message: "I couldn't reach my brain model right now. Try again in a moment?",
    };
  }
  return {
    status: 500,
    message: 'Something broke on my side. Try again?',
  };
}

export type ChatPreflightResult =
  | {
      ok: true;
      ai: GoogleGenAI;
      mode: BobMode;
      messages: IncomingMessage[];
      useSearch: boolean;
    }
  | {
      ok: false;
      status: number;
      error: string;
      headers?: Record<string, string>;
    };

export function preflightChatRequest(body: unknown, clientIp: string): ChatPreflightResult {
  const rate = checkRateLimit(clientIp);
  if (!rate.allowed) {
    return {
      ok: false,
      status: 429,
      error: `Slow down a tiny bit—try again in ${rate.retryAfterSec}s.`,
      headers: { 'Retry-After': String(rate.retryAfterSec) },
    };
  }

  const validation = validateChatPayload(body);
  if (!validation.ok) {
    return { ok: false, status: 400, error: validation.error };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return {
      ok: false,
      status: 503,
      error: "I don't have my connection key yet. Add GEMINI_API_KEY in Settings > Secrets, then ask me again.",
    };
  }

  return {
    ok: true,
    ai,
    ...validation.value,
  };
}

export async function streamGeminiChat(options: {
  ai: GoogleGenAI;
  mode: BobMode;
  messages: IncomingMessage[];
  useSearch: boolean;
  isDisconnected: () => boolean;
  emitEvent: (payload: Record<string, unknown>) => void;
}): Promise<void> {
  const { ai, mode, messages, useSearch, isDisconnected, emitEvent } = options;
  const spec = BOB_MODELS[mode];
  const collectedSources = new Map<string, GroundingSource>();
  let emittedAnyText = false;

  const addSource = (rawUrl: string, rawTitle?: string) => {
    const safe = sanitizeUrl(rawUrl);
    if (!safe || collectedSources.has(safe)) return;
    let fallback = safe;
    try {
      fallback = new URL(safe).hostname.replace(/^www\./, '');
    } catch {
      // ignore
    }
    collectedSources.set(safe, {
      url: safe,
      title: rawTitle && rawTitle.trim() ? rawTitle.trim().slice(0, 90) : fallback,
    });
  };

  try {
    const attemptSearch =
      SEARCH_GROUNDING_CONFIG.enabled && useSearch && Date.now() >= searchCooldownUntil;
    emitEvent({ type: 'meta', mode, searching: attemptSearch });

    const baseParams: Record<string, unknown> = {
      model: spec.model,
      input: buildInteractionInput(messages),
      system_instruction: BOB_SYSTEM_INSTRUCTION,
      generation_config: {
        thinking_level: spec.thinkingLevel,
      },
      stream: true,
      store: false,
    };

    const consumeStream = async (stream: AsyncIterable<Record<string, unknown>>) => {
      for await (const event of stream) {
        if (isDisconnected()) {
          break;
        }

        const eventType = event.event_type;
        if (eventType === 'step.delta') {
          const delta = event.delta as Record<string, unknown> | undefined;
          if (delta && delta.type === 'text' && typeof delta.text === 'string' && delta.text.length > 0) {
            emittedAnyText = true;
            emitEvent({ type: 'delta', text: delta.text });
          }
          if (delta && Array.isArray(delta.annotations)) {
            for (const ann of delta.annotations) {
              if (ann && typeof ann === 'object') {
                const a = ann as Record<string, unknown>;
                if (a.type === 'url_citation' && typeof a.url === 'string') {
                  addSource(a.url, typeof a.title === 'string' ? a.title : undefined);
                }
              }
            }
          }
        } else if (eventType === 'interaction.completed') {
          const interaction = event.interaction as Record<string, unknown> | undefined;
          if (interaction) {
            const extracted = extractGroundingSources(interaction.steps);
            for (const src of extracted) {
              addSource(src.url, src.title);
            }
            if (!emittedAnyText && typeof interaction.output_text === 'string' && interaction.output_text) {
              emittedAnyText = true;
              emitEvent({ type: 'delta', text: interaction.output_text });
            }
          }
        }
      }
    };

    if (attemptSearch) {
      try {
        const searchStream = await createStreamWithTimeout(
          ai,
          { ...baseParams, tools: [{ type: 'google_search' }] },
          SEARCH_GROUNDING_CONFIG.timeoutMs,
        );
        await consumeStream(searchStream);
      } catch (searchErr) {
        if (isDisconnected()) return;
        if (!emittedAnyText && isSearchGroundingFailure(searchErr)) {
          searchCooldownUntil = Date.now() + SEARCH_GROUNDING_CONFIG.cooldownAfterFailureMs;
          emitEvent({ type: 'meta', mode, searching: false });
          const plainStream = await createStreamWithTimeout(ai, baseParams, 25000);
          await consumeStream(plainStream);
        } else {
          throw searchErr;
        }
      }
    } else {
      const plainStream = await createStreamWithTimeout(ai, baseParams, 25000);
      await consumeStream(plainStream);
    }

    if (!isDisconnected()) {
      if (collectedSources.size > 0) {
        emitEvent({
          type: 'sources',
          sources: Array.from(collectedSources.values()).slice(0, 6),
        });
      }
      emitEvent({ type: 'done' });
    }
  } catch (err) {
    if (!isDisconnected()) {
      const mapped = mapGeminiError(err);
      console.error('[Bob /api/chat error]', mapped.status, err instanceof Error ? err.message : err);
      emitEvent({ type: 'error', message: mapped.message });
    }
  }
}
