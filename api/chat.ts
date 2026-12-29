import {
  preflightChatRequest,
  SECURITY_HEADERS,
  streamGeminiChat,
} from '../server/chat.ts';

export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: 'I got an empty request. Try sending that again.' },
      { status: 400, headers: SECURITY_HEADERS },
    );
  }

  const forwardedFor = request.headers.get('x-forwarded-for');
  const clientIp =
    forwardedFor?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'unknown';

  const preflight = preflightChatRequest(body, clientIp);
  if (!preflight.ok) {
    return Response.json(
      { error: preflight.error },
      {
        status: preflight.status,
        headers: {
          ...SECURITY_HEADERS,
          ...preflight.headers,
        },
      },
    );
  }

  const encoder = new TextEncoder();
  let disconnected = request.signal.aborted;
  const onAbort = () => {
    disconnected = true;
  };
  request.signal.addEventListener('abort', onAbort);

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;

      const safeEnqueue = (chunk: string) => {
        if (closed || disconnected) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          closed = true;
          disconnected = true;
        }
      };

      const keepAliveTimer = setInterval(() => {
        safeEnqueue(': keepalive\n\n');
      }, 15000);

      try {
        await streamGeminiChat({
          ai: preflight.ai,
          mode: preflight.mode,
          messages: preflight.messages,
          useSearch: preflight.useSearch,
          isDisconnected: () => disconnected || closed,
          emitEvent: (payload) => {
            safeEnqueue(`data: ${JSON.stringify(payload)}\n\n`);
          },
        });
      } finally {
        clearInterval(keepAliveTimer);
        request.signal.removeEventListener('abort', onAbort);
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            // already closed
          }
        }
      }
    },
    cancel() {
      disconnected = true;
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      ...SECURITY_HEADERS,
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
