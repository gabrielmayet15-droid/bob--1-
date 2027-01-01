import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  getHealthPayload,
  preflightChatRequest,
  SECURITY_HEADERS,
  streamGeminiChat,
} from './server/chat.ts';
import {
  completeUpload,
  deleteUpload,
  initUpload,
  writeUploadChunk,
} from './server/uploads.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function writeSseEvent(res: express.Response, payload: Record<string, unknown>) {
  if (res.writableEnded || res.destroyed) return;
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
      res.setHeader(key, value);
    }
    next();
  });

  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req, res) => {
    res.json(getHealthPayload());
  });

  app.post('/api/uploads/init', async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = await initUpload({
      name: body.name,
      mimeType: body.mimeType,
      size: body.size,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({
      uploadId: result.uploadId,
      chunkSize: result.chunkSize,
      name: result.name,
      mimeType: result.mimeType,
      size: result.size,
    });
  });

  app.put('/api/uploads/:uploadId/chunk', async (req, res) => {
    const uploadId = req.params.uploadId;
    const offset = Number(req.query.offset ?? '0');
    const result = await writeUploadChunk(uploadId, offset, req);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ receivedBytes: result.receivedBytes });
  });

  app.post('/api/uploads/:uploadId/complete', async (req, res) => {
    const result = await completeUpload(req.params.uploadId);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  app.delete('/api/uploads/:uploadId', async (req, res) => {
    await deleteUpload(req.params.uploadId);
    res.status(204).end();
  });

  app.post('/api/chat', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const preflight = preflightChatRequest(req.body, clientIp);
    if (!preflight.ok) {
      if (preflight.headers) {
        for (const [key, value] of Object.entries(preflight.headers)) {
          res.setHeader(key, value);
        }
      }
      res.status(preflight.status).json({ error: preflight.error });
      return;
    }

    // Configure SSE streaming response
    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let clientDisconnected = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
      }
    });

    const keepAliveTimer = setInterval(() => {
      if (!res.writableEnded && !res.destroyed) {
        res.write(': keepalive\n\n');
      }
    }, 15000);

    try {
      await streamGeminiChat({
        ai: preflight.ai,
        mode: preflight.mode,
        messages: preflight.messages,
        useSearch: preflight.useSearch,
        isDisconnected: () => clientDisconnected,
        emitEvent: (payload) => writeSseEvent(res, payload),
      });
    } finally {
      clearInterval(keepAliveTimer);
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  if (isProd) {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bob server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Bob server:', err);
  process.exit(1);
});
