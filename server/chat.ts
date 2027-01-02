import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import {
  BOB_MODELS,
  BOB_SYSTEM_INSTRUCTION,
  GEMINI_FILE_API_CHUNK_BYTES,
  SEARCH_GROUNDING_CONFIG,
  SERVER_LIMITS,
  type BobMode,
} from './config.ts';
import { getCompletedUpload } from './uploads.ts';
import { fetchInternetContext, fetchSecureWebsite } from './webSearch.ts';
import {
  classifyMimeType,
  createRateLimiter,
  extractGroundingSources,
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

function formatBytesReadable(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

async function waitForFileActive(ai: GoogleGenAI, fileName: string, timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs;
  let current = await ai.files.get({ name: fileName });
  while (current.state === 'PROCESSING' && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 1500));
    current = await ai.files.get({ name: fileName });
  }
  return current;
}

async function splitFileIntoParts(
  filePath: string,
  totalBytes: number,
  maxPartBytes: number,
): Promise<string[]> {
  const partPaths: string[] = [];
  const fh = await fs.promises.open(filePath, 'r');
  const bufSize = 8 * 1024 * 1024;
  const buf = Buffer.allocUnsafe(bufSize);

  try {
    let offset = 0;
    let partIndex = 0;
    while (offset < totalBytes) {
      const partPath = path.join(
        os.tmpdir(),
        `bob-part-${Date.now()}-${partIndex}-${Math.random().toString(36).slice(2, 8)}.bin`,
      );
      const out = fs.createWriteStream(partPath);
      let writtenInPart = 0;

      while (offset < totalBytes && writtenInPart < maxPartBytes) {
        const toRead = Math.min(bufSize, maxPartBytes - writtenInPart, totalBytes - offset);
        const { bytesRead } = await fh.read(buf, 0, toRead, offset);
        if (bytesRead === 0) break;
        const slice = buf.subarray(0, bytesRead);
        if (!out.write(slice)) {
          await new Promise<void>((resolve) => out.once('drain', resolve));
        }
        offset += bytesRead;
        writtenInPart += bytesRead;
      }

      await new Promise<void>((resolve, reject) => {
        out.end(() => resolve());
        out.on('error', reject);
      });
      partPaths.push(partPath);
      partIndex += 1;
    }
  } finally {
    await fh.close();
  }

  return partPaths;
}

async function buildUploadedAttachmentBlocks(
  ai: GoogleGenAI,
  att: IncomingAttachment,
  tempFilesToDelete: string[],
): Promise<Array<Record<string, unknown>>> {
  const session = att.uploadId ? getCompletedUpload(att.uploadId) : null;
  if (!session) {
    return [
      {
        type: 'text',
        text: `[Attached file: ${att.name} (${att.mimeType}) — upload session unavailable]`,
      },
    ];
  }

  const kind = classifyMimeType(att.mimeType);
  const size = session.expectedSize;

  if (kind === 'binary') {
    const fh = await fs.promises.open(session.filePath, 'r');
    const sampleBuf = Buffer.alloc(Math.min(4096, size));
    try {
      if (sampleBuf.length > 0) {
        await fh.read(sampleBuf, 0, sampleBuf.length, 0);
      }
    } finally {
      await fh.close();
    }
    const printable = sampleBuf
      .toString('utf8')
      .replace(/[^\x20-\x7E\n\r\t]/g, '.')
      .slice(0, 1200);
    return [
      {
        type: 'text',
        text: `[Attached binary file: ${att.name}, MIME: ${att.mimeType}, Size: ${formatBytesReadable(size)} (${size} bytes)]\n[First bytes preview]\n${printable}\n[End of preview]`,
      },
    ];
  }

  // Small text files can be inlined directly without a Files API roundtrip
  if (kind === 'text' && size <= 100 * 1024) {
    const textContent = await fs.promises.readFile(session.filePath, 'utf8');
    return [
      {
        type: 'text',
        text: `[Attached file: ${att.name}]\n${textContent}\n[End of attached file]`,
      },
    ];
  }

  // For files <= ~1.9 GB, upload directly to Gemini Files API; for >1.9 GB (up to 5 GB), split into <=1.9 GB parts.
  const uploadMime = kind === 'text' ? 'text/plain' : att.mimeType;
  const contentType = kind === 'text' ? 'document' : kind;

  const partPaths =
    size <= GEMINI_FILE_API_CHUNK_BYTES
      ? [session.filePath]
      : await splitFileIntoParts(session.filePath, size, GEMINI_FILE_API_CHUNK_BYTES);

  if (partPaths.length > 1) {
    tempFilesToDelete.push(...partPaths);
  }

  const blocks: Array<Record<string, unknown>> = [];
  if (partPaths.length > 1) {
    blocks.push({
      type: 'text',
      text: `[Attached large file: ${att.name}, total size ${formatBytesReadable(size)}, split into ${partPaths.length} parts for processing]`,
    });
  }

  for (let i = 0; i < partPaths.length; i++) {
    const displayName =
      partPaths.length > 1 ? `${att.name} (part ${i + 1}/${partPaths.length})` : att.name;
    let uploaded = await ai.files.upload({
      file: partPaths[i],
      config: {
        mimeType: uploadMime,
        displayName,
      },
    });
    if (uploaded.name && uploaded.state === 'PROCESSING') {
      uploaded = await waitForFileActive(ai, uploaded.name);
    }
    if (uploaded.uri) {
      blocks.push({
        type: contentType,
        uri: uploaded.uri,
        mime_type: uploaded.mimeType ?? uploadMime,
      });
    }
  }

  return blocks;
}

async function buildContentBlocks(
  ai: GoogleGenAI,
  text: string,
  attachments: IncomingAttachment[] | undefined,
  tempFilesToDelete: string[],
) {
  const blocks: Array<Record<string, unknown>> = [];

  if (attachments && attachments.length > 0) {
    for (const att of attachments) {
      if (att.uploadId) {
        const uploadedBlocks = await buildUploadedAttachmentBlocks(ai, att, tempFilesToDelete);
        blocks.push(...uploadedBlocks);
        continue;
      }

      if (!att.data) continue;
      const kind = classifyMimeType(att.mimeType);
      if (kind === 'image' || kind === 'document' || kind === 'audio' || kind === 'video') {
        blocks.push({
          type: kind,
          mime_type: att.mimeType,
          data: att.data,
        });
      } else if (kind === 'text') {
        const decoded = Buffer.from(att.data, 'base64').toString('utf8').slice(0, 24000);
        blocks.push({
          type: 'text',
          text: `[Attached file: ${att.name}]\n${decoded}\n[End of attached file]`,
        });
      } else {
        const rawBuf = Buffer.from(att.data, 'base64');
        const preview = rawBuf
          .subarray(0, 4096)
          .toString('utf8')
          .replace(/[^\x20-\x7E\n\r\t]/g, '.')
          .slice(0, 1200);
        blocks.push({
          type: 'text',
          text: `[Attached binary file: ${att.name}, MIME: ${att.mimeType}, Size: ${formatBytesReadable(rawBuf.length)}]\n${preview}`,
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

async function buildInteractionInput(
  ai: GoogleGenAI,
  messages: IncomingMessage[],
  tempFilesToDelete: string[],
) {
  if (messages.length === 1) {
    const only = messages[0];
    if (!only.attachments || only.attachments.length === 0) {
      return only.text;
    }
    return buildContentBlocks(ai, only.text, only.attachments, tempFilesToDelete);
  }

  const result: Array<Record<string, unknown>> = [];
  for (const msg of messages) {
    if (msg.role === 'user') {
      result.push({
        type: 'user_input',
        content: await buildContentBlocks(ai, msg.text, msg.attachments, tempFilesToDelete),
      });
    } else {
      result.push({
        type: 'model_output',
        content: [{ type: 'text', text: msg.text }],
      });
    }
  }
  return result;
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
  if (lower.includes('timeout') || lower.includes('aborted')) {
    return {
      status: 504,
      message: 'That took too long to process and timed out. Try a smaller input or try again.',
    };
  }
  if (
    lower.includes('invalid_argument') ||
    lower.includes('unsupported') ||
    lower.includes('400') ||
    lower.includes('payload') ||
    lower.includes('too large')
  ) {
    return {
      status: 400,
      message: 'The model could not process that input format or size. Try a different file or smaller chunk.',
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

const WEB_SEARCH_TOOLS = [
  {
    type: 'function',
    name: 'search_web',
    description:
      'Search secure HTTPS websites on the internet for live information (weather, news, facts, prices, etc.). If previous results were irrelevant (e.g. a song instead of weather), call this again with a clearer query and exclude_domains to search other websites.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'The search query' },
        exclude_domains: {
          type: 'array',
          items: { type: 'string' },
          description: 'Domains to exclude because they did not have an appropriate answer',
        },
      },
      required: ['query'],
    },
  },
  {
    type: 'function',
    name: 'fetch_website',
    description: 'Fetch and read the text content of a specific secure (https://) website URL.',
    parameters: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'The https:// URL to read' },
      },
      required: ['url'],
    },
  },
] as const;

function toStepArray(input: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(input)) {
    return input.slice() as Array<Record<string, unknown>>;
  }
  return [
    {
      type: 'user_input',
      content: [{ type: 'text', text: String(input ?? '') }],
    },
  ];
}

function withWebContext(messages: IncomingMessage[], contextText: string): IncomingMessage[] {
  if (!contextText) return messages;
  const copy = messages.slice();
  const lastIdx = copy.length - 1;
  const last = copy[lastIdx];
  if (last && last.role === 'user') {
    copy[lastIdx] = {
      ...last,
      text: `${last.text}\n\n${contextText}`,
    };
  }
  return copy;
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

  const tempFilesToDelete: string[] = [];
  try {
    const attemptGoogleSearch =
      SEARCH_GROUNDING_CONFIG.enabled && useSearch && Date.now() >= searchCooldownUntil;
    emitEvent({ type: 'meta', mode, searching: useSearch });

    const runWithWebFallback = async () => {
      const lastUserText = messages[messages.length - 1]?.text ?? '';
      let fallbackMessages = messages;
      if (useSearch && lastUserText) {
        const webResult = await fetchInternetContext(lastUserText);
        for (const src of webResult.sources) {
          addSource(src.url, src.title);
        }
        if (webResult.contextText) {
          fallbackMessages = withWebContext(messages, webResult.contextText);
        }
      }

      const initialInput = await buildInteractionInput(ai, fallbackMessages, tempFilesToDelete);
      let currentSteps = toStepArray(initialInput);

      const executeToolCall = async (call: {
        id: string;
        name: string;
        arguments: Record<string, unknown>;
      }): Promise<Record<string, unknown>> => {
        if (call.name === 'search_web') {
          const query = typeof call.arguments.query === 'string' ? call.arguments.query : lastUserText;
          const excludeDomains = Array.isArray(call.arguments.exclude_domains)
            ? call.arguments.exclude_domains.filter((d): d is string => typeof d === 'string')
            : [];
          const res = await fetchInternetContext(query, { excludeDomains });
          for (const src of res.sources) {
            addSource(src.url, src.title);
          }
          return {
            type: 'function_result',
            call_id: call.id,
            name: call.name,
            result: res.contextText || 'No relevant results found. Try a different query or exclude_domains.',
          };
        }
        if (call.name === 'fetch_website') {
          const rawUrl = typeof call.arguments.url === 'string' ? call.arguments.url : '';
          const page = await fetchSecureWebsite(rawUrl);
          if (page) {
            addSource(page.url, page.title);
            return {
              type: 'function_result',
              call_id: call.id,
              name: call.name,
              result: `Website: ${page.url}\nTitle: ${page.title}\nContent:\n${page.excerpt}`,
            };
          }
          return {
            type: 'function_result',
            call_id: call.id,
            name: call.name,
            is_error: true,
            result: 'Could not fetch that website (must be a reachable https:// URL). Try searching another website.',
          };
        }
        return {
          type: 'function_result',
          call_id: call.id,
          name: call.name,
          is_error: true,
          result: `Unknown tool: ${call.name}`,
        };
      };

      const maxToolRounds = useSearch ? 3 : 0;
      for (let round = 0; round <= maxToolRounds; round++) {
        if (isDisconnected()) break;
        const pendingCalls: Array<{ id: string; name: string; arguments: Record<string, unknown> }> = [];
        let completedSteps: Array<Record<string, unknown>> = [];

        const streamParams: Record<string, unknown> = {
          model: spec.model,
          input: currentSteps,
          system_instruction: BOB_SYSTEM_INSTRUCTION,
          generation_config: {
            thinking_level: spec.thinkingLevel,
          },
          stream: true,
          store: false,
          ...(useSearch && round < maxToolRounds ? { tools: WEB_SEARCH_TOOLS } : {}),
        };

        let stream: AsyncIterable<Record<string, unknown>>;
        try {
          stream = await createStreamWithTimeout(ai, streamParams, 25000);
        } catch (toolErr) {
          // If function tools are rejected by the upstream model, retry without tools
          if (useSearch && round === 0 && !emittedAnyText) {
            emitEvent({ type: 'meta', mode, searching: false });
            const plain = await createStreamWithTimeout(
              ai,
              {
                model: spec.model,
                input: initialInput,
                system_instruction: BOB_SYSTEM_INSTRUCTION,
                generation_config: { thinking_level: spec.thinkingLevel },
                stream: true,
                store: false,
              },
              25000,
            );
            await consumeStream(plain);
            return;
          }
          throw toolErr;
        }

        for await (const event of stream) {
          if (isDisconnected()) break;
          const eventType = event.event_type;
          if (eventType === 'step.delta') {
            const delta = event.delta as Record<string, unknown> | undefined;
            if (delta && delta.type === 'text' && typeof delta.text === 'string' && delta.text.length > 0) {
              emittedAnyText = true;
              emitEvent({ type: 'delta', text: delta.text });
            }
          } else if (eventType === 'interaction.completed') {
            const interaction = event.interaction as Record<string, unknown> | undefined;
            if (interaction) {
              if (Array.isArray(interaction.steps)) {
                completedSteps = interaction.steps as Array<Record<string, unknown>>;
                for (const step of completedSteps) {
                  if (step && step.type === 'function_call' && typeof step.id === 'string' && typeof step.name === 'string') {
                    pendingCalls.push({
                      id: step.id,
                      name: step.name,
                      arguments:
                        step.arguments && typeof step.arguments === 'object'
                          ? (step.arguments as Record<string, unknown>)
                          : {},
                    });
                  }
                }
              }
              if (
                pendingCalls.length === 0 &&
                !emittedAnyText &&
                typeof interaction.output_text === 'string' &&
                interaction.output_text
              ) {
                emittedAnyText = true;
                emitEvent({ type: 'delta', text: interaction.output_text });
              }
            }
          }
        }

        if (pendingCalls.length === 0 || round === maxToolRounds) {
          break;
        }

        emitEvent({ type: 'meta', mode, searching: true });
        const toolResults = await Promise.all(pendingCalls.map((call) => executeToolCall(call)));
        currentSteps = [...currentSteps, ...completedSteps, ...toolResults];
      }
    };

    const interactionInput = await buildInteractionInput(ai, messages, tempFilesToDelete);
    const baseParams: Record<string, unknown> = {
      model: spec.model,
      input: interactionInput,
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

    if (attemptGoogleSearch) {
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
          await runWithWebFallback();
        } else {
          throw searchErr;
        }
      }
    } else if (useSearch) {
      await runWithWebFallback();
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
  } finally {
    for (const tempPath of tempFilesToDelete) {
      fs.promises.unlink(tempPath).catch(() => {});
    }
  }
}
