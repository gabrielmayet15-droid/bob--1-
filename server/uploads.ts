import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Readable } from 'node:stream';
import { FIVE_GIGABYTES, UPLOAD_CHUNK_BYTES } from './config.ts';

export interface UploadSession {
  id: string;
  name: string;
  mimeType: string;
  expectedSize: number;
  receivedBytes: number;
  filePath: string;
  completed: boolean;
  createdAt: number;
  updatedAt: number;
}

const UPLOAD_ROOT = path.join(os.tmpdir(), 'bob-ai-uploads');
const UPLOAD_TTL_MS = 60 * 60 * 1000; // 1 hour
const uploads = new Map<string, UploadSession>();

function ensureUploadDir(): void {
  if (!fs.existsSync(UPLOAD_ROOT)) {
    fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
  }
}

export function sanitizeFileName(raw: unknown): string {
  if (typeof raw !== 'string') return 'file';
  const base = path.basename(raw.trim()).slice(0, 140);
  return base || 'file';
}

export function normalizeMimeType(raw: unknown): string {
  if (typeof raw !== 'string') return 'application/octet-stream';
  const trimmed = raw.trim().toLowerCase().split(';')[0]?.trim() ?? '';
  if (!trimmed || !/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i.test(trimmed)) {
    return 'application/octet-stream';
  }
  return trimmed;
}

export function cleanupStaleUploads(now = Date.now()): void {
  for (const [id, session] of uploads) {
    if (now - session.updatedAt > UPLOAD_TTL_MS) {
      uploads.delete(id);
      fs.promises.unlink(session.filePath).catch(() => {});
    }
  }
}

export async function initUpload(params: {
  name: unknown;
  mimeType: unknown;
  size: unknown;
}): Promise<
  | { ok: true; uploadId: string; chunkSize: number; name: string; mimeType: string; size: number }
  | { ok: false; status: number; error: string }
> {
  cleanupStaleUploads();
  const size = typeof params.size === 'number' ? params.size : Number(params.size);
  if (!Number.isFinite(size) || !Number.isInteger(size) || size < 0) {
    return { ok: false, status: 400, error: 'Invalid file size.' };
  }
  if (size > FIVE_GIGABYTES) {
    return { ok: false, status: 413, error: 'File exceeds the 5 GB limit.' };
  }

  ensureUploadDir();
  const id = crypto.randomUUID();
  const name = sanitizeFileName(params.name);
  const mimeType = normalizeMimeType(params.mimeType);
  const filePath = path.join(UPLOAD_ROOT, `${id}.bin`);

  await fs.promises.writeFile(filePath, Buffer.alloc(0));

  const now = Date.now();
  uploads.set(id, {
    id,
    name,
    mimeType,
    expectedSize: size,
    receivedBytes: 0,
    filePath,
    completed: false,
    createdAt: now,
    updatedAt: now,
  });

  return {
    ok: true,
    uploadId: id,
    chunkSize: UPLOAD_CHUNK_BYTES,
    name,
    mimeType,
    size,
  };
}

export async function writeUploadChunk(
  uploadId: string,
  offset: number,
  stream: Readable,
): Promise<{ ok: true; receivedBytes: number } | { ok: false; status: number; error: string }> {
  const session = uploads.get(uploadId);
  if (!session) {
    return { ok: false, status: 404, error: 'Upload session not found or expired.' };
  }
  if (session.completed) {
    return { ok: false, status: 400, error: 'Upload is already completed.' };
  }
  if (!Number.isFinite(offset) || !Number.isInteger(offset) || offset < 0 || offset > session.expectedSize) {
    return { ok: false, status: 400, error: 'Invalid chunk offset.' };
  }

  const fh = await fs.promises.open(session.filePath, 'r+');
  let writePos = offset;

  try {
    for await (const rawChunk of stream) {
      const buf = Buffer.isBuffer(rawChunk) ? rawChunk : Buffer.from(rawChunk);
      if (writePos + buf.length > session.expectedSize || writePos + buf.length > FIVE_GIGABYTES) {
        return { ok: false, status: 413, error: 'Uploaded data exceeds expected file size (max 5 GB).' };
      }
      await fh.write(buf, 0, buf.length, writePos);
      writePos += buf.length;
    }

    session.receivedBytes = Math.max(session.receivedBytes, writePos);
    session.updatedAt = Date.now();
    return { ok: true, receivedBytes: session.receivedBytes };
  } finally {
    await fh.close();
  }
}

export async function completeUpload(
  uploadId: string,
): Promise<
  | { ok: true; uploadId: string; name: string; mimeType: string; size: number }
  | { ok: false; status: number; error: string }
> {
  const session = uploads.get(uploadId);
  if (!session) {
    return { ok: false, status: 404, error: 'Upload session not found or expired.' };
  }

  const stat = await fs.promises.stat(session.filePath).catch(() => null);
  if (!stat) {
    uploads.delete(uploadId);
    return { ok: false, status: 404, error: 'Uploaded file is missing.' };
  }
  if (stat.size !== session.expectedSize) {
    return {
      ok: false,
      status: 400,
      error: `Upload incomplete: received ${stat.size} of ${session.expectedSize} bytes.`,
    };
  }

  session.completed = true;
  session.receivedBytes = stat.size;
  session.updatedAt = Date.now();

  return {
    ok: true,
    uploadId: session.id,
    name: session.name,
    mimeType: session.mimeType,
    size: stat.size,
  };
}

export function getCompletedUpload(uploadId: string): UploadSession | null {
  const session = uploads.get(uploadId);
  if (!session || !session.completed) return null;
  return session;
}

export async function deleteUpload(uploadId: string): Promise<void> {
  const session = uploads.get(uploadId);
  if (!session) return;
  uploads.delete(uploadId);
  await fs.promises.unlink(session.filePath).catch(() => {});
}
