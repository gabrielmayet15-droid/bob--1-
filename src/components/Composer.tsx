import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type KeyboardEvent } from 'react';
import { ArrowUp, FileText, Paperclip, Square, X } from 'lucide-react';
import type { BobMode, ChatAttachment, SiteLanguage } from '../types';
import { createId, formatFileSize } from '../utils/bobLogic';
import { getTranslations } from '../utils/i18n';

const MAX_FILES = 10;
const MAX_BYTES_PER_FILE = 5 * 1024 * 1024 * 1024; // 5 GB
const MAX_TOTAL_BYTES = 5 * 1024 * 1024 * 1024; // 5 GB total per message
const INLINE_MAX_BYTES = 3 * 1024 * 1024; // 3 MB inline threshold (~4 MB base64)
const DEFAULT_CHUNK_BYTES = 8 * 1024 * 1024; // 8 MB chunks

const TEXT_EXTENSIONS = new Set(['txt', 'md', 'csv', 'json', 'html', 'css', 'js', 'ts', 'tsx', 'jsx', 'xml', 'py']);

function inferMimeType(file: File): string {
  if (file.type) {
    if (file.type.startsWith('text/')) return file.type;
    if (file.type === 'application/pdf' || file.type.startsWith('image/')) return file.type;
    if (file.type === 'application/json' || file.type === 'application/xml') return file.type;
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (TEXT_EXTENSIONS.has(ext)) {
    if (ext === 'md') return 'text/markdown';
    if (ext === 'csv') return 'text/csv';
    if (ext === 'json') return 'application/json';
    if (ext === 'html') return 'text/html';
    if (ext === 'css') return 'text/css';
    if (ext === 'js' || ext === 'jsx' || ext === 'ts' || ext === 'tsx') return 'text/javascript';
    if (ext === 'xml') return 'application/xml';
    return 'text/plain';
  }
  if (ext === 'pdf') return 'application/pdf';
  if (ext === 'png') return 'image/png';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'gif') return 'image/gif';
  return 'application/octet-stream';
}

class UploadEndpointUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UploadEndpointUnavailableError';
  }
}

async function compressImageUnderLimit(file: File, maxBytes: number): Promise<{ data: string; mimeType: string; size: number } | null> {
  if (typeof document === 'undefined' || !file.type.startsWith('image/')) return null;
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = objectUrl;
    });

    const maxDim = 2048;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of [0.85, 0.7, 0.55]) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', quality),
      );
      if (blob && blob.size <= maxBytes) {
        const buf = await blob.arrayBuffer();
        return {
          data: arrayBufferToBase64(buf),
          mimeType: 'image/jpeg',
          size: blob.size,
        };
      }
    }
    return null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function uploadLargeFileInChunks(
  file: File,
  mimeType: string,
  onProgress: (percent: number) => void,
): Promise<string> {
  const initRes = await fetch('/api/uploads/init', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: file.name,
      mimeType,
      size: file.size,
    }),
  });
  if (!initRes.ok) {
    const errBody = (await initRes.json().catch(() => ({}))) as { error?: string };
    const msg = errBody.error || `Could not start file upload (HTTP ${initRes.status}).`;
    if (initRes.status === 404 || initRes.status === 405) {
      throw new UploadEndpointUnavailableError(msg);
    }
    throw new Error(msg);
  }
  const { uploadId, chunkSize } = (await initRes.json()) as {
    uploadId: string;
    chunkSize?: number;
  };
  const step = chunkSize && chunkSize > 0 ? chunkSize : DEFAULT_CHUNK_BYTES;

  let offset = 0;
  while (offset < file.size) {
    const end = Math.min(offset + step, file.size);
    const slice = file.slice(offset, end);
    const chunkRes = await fetch(`/api/uploads/${encodeURIComponent(uploadId)}/chunk?offset=${offset}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: slice,
    });
    if (!chunkRes.ok) {
      const errBody = (await chunkRes.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Chunk upload failed.');
    }
    offset = end;
    onProgress(Math.min(99, Math.round((offset / file.size) * 100)));
  }

  const completeRes = await fetch(`/api/uploads/${encodeURIComponent(uploadId)}/complete`, {
    method: 'POST',
  });
  if (!completeRes.ok) {
    const errBody = (await completeRes.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || 'Could not finalize upload.');
  }
  onProgress(100);
  return uploadId;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)));
  }
  return btoa(parts.join(''));
}

async function readFileAsBase64(file: File): Promise<string> {
  if (typeof file.arrayBuffer === 'function') {
    try {
      const buffer = await file.arrayBuffer();
      return arrayBufferToBase64(buffer);
    } catch {
      // Fall back to FileReader below
    }
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error('Could not read file.'));
    reader.onload = () => {
      const result = String(reader.result ?? '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.readAsDataURL(file);
  });
}

interface ComposerProps {
  mode: BobMode;
  language?: SiteLanguage;
  value: string;
  attachments: ChatAttachment[];
  isStreaming: boolean;
  isLanding?: boolean;
  autoFocus?: boolean;
  winterTheme?: boolean;
  summerTheme?: boolean;
  onChange: (val: string) => void;
  onAddAttachments: (files: ChatAttachment[]) => void;
  onRemoveAttachment: (id: string) => void;
  onFileError: (msg: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  onFocusChange?: (focused: boolean) => void;
}

export function Composer({
  mode,
  language = 'en',
  value,
  attachments,
  isStreaming,
  isLanding = false,
  autoFocus = false,
  winterTheme = false,
  summerTheme = false,
  onChange,
  onAddAttachments,
  onRemoveAttachment,
  onFileError,
  onSubmit,
  onStop,
  onFocusChange,
}: ComposerProps) {
  const isPro = mode === 'pro';
  const t = getTranslations(language).composer;
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [focused, setFocused] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<
    Array<{ id: string; name: string; size: number; progress: number }>
  >([]);

  useEffect(() => {
    if (autoFocus && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [autoFocus]);

  // Auto-resize textarea height gently up to 160px
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  const handleFiles = async (fileList: FileList | File[] | null) => {
    const filesArray = fileList ? Array.from(fileList) : [];
    if (filesArray.length === 0) return;
    const remaining = MAX_FILES - attachments.length - uploadingFiles.length;
    if (remaining <= 0) {
      onFileError(t.maxFilesError(MAX_FILES));
      return;
    }

    const picked = filesArray.slice(0, remaining);
    let runningTotalBytes =
      attachments.reduce((sum, a) => sum + a.size, 0) +
      uploadingFiles.reduce((sum, u) => sum + u.size, 0);

    for (const file of picked) {
      const mimeType = inferMimeType(file);
      if (file.size > MAX_BYTES_PER_FILE || runningTotalBytes + file.size > MAX_TOTAL_BYTES) {
        onFileError(t.fileTooLargeError(file.name));
        continue;
      }
      runningTotalBytes += file.size;

      if (file.size <= INLINE_MAX_BYTES) {
        try {
          const data = await readFileAsBase64(file);
          onAddAttachments([
            {
              id: createId('att'),
              name: file.name,
              mimeType,
              size: file.size,
              data,
              previewUrl: mimeType.startsWith('image/')
                ? `data:${mimeType};base64,${data}`
                : undefined,
            },
          ]);
        } catch (err) {
          const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
          onFileError(`${t.fileReadError(file.name)}${detail}`);
        }
      } else {
        const tempId = createId('att');
        setUploadingFiles((prev) => [
          ...prev,
          { id: tempId, name: file.name, size: file.size, progress: 0 },
        ]);
        try {
          const uploadId = await uploadLargeFileInChunks(file, mimeType, (progress) => {
            setUploadingFiles((prev) =>
              prev.map((u) => (u.id === tempId ? { ...u, progress } : u)),
            );
          });
          onAddAttachments([
            {
              id: tempId,
              name: file.name,
              mimeType,
              size: file.size,
              uploadId,
              previewUrl: mimeType.startsWith('image/') ? URL.createObjectURL(file) : undefined,
            },
          ]);
        } catch (err) {
          if (err instanceof UploadEndpointUnavailableError && mimeType.startsWith('image/')) {
            const compressed = await compressImageUnderLimit(file, INLINE_MAX_BYTES);
            if (compressed) {
              onAddAttachments([
                {
                  id: tempId,
                  name: file.name,
                  mimeType: compressed.mimeType,
                  size: compressed.size,
                  data: compressed.data,
                  previewUrl: `data:${compressed.mimeType};base64,${compressed.data}`,
                },
              ]);
              continue;
            }
          }
          const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
          onFileError(`${t.fileReadError(file.name)}${detail}`);
        } finally {
          setUploadingFiles((prev) => prev.filter((u) => u.id !== tempId));
        }
      }
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    void handleFiles(picked);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
    void handleFiles(dropped);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && uploadingFiles.length === 0 && (value.trim() || attachments.length > 0)) {
        onSubmit();
      }
    }
  };

  const canSend =
    !isStreaming && uploadingFiles.length === 0 && (value.trim().length > 0 || attachments.length > 0);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`relative w-full rounded-[28px] bg-[#16161B] transition-[box-shadow,background-color] duration-200 ${
        isLanding ? 'px-3.5 py-3' : 'px-3 py-2.5'
      }`}
      style={{
        boxShadow: dragging
          ? `0 0 0 2px ${isPro ? '#FFD16B' : '#E0472E'}`
          : focused
            ? isPro
              ? '0 0 0 1.5px rgba(255,209,107,0.75), 0 0 28px rgba(255,209,107,0.12), 0 14px 40px rgba(0,0,0,0.48)'
              : '0 0 0 1.5px rgba(224,71,46,0.78), 0 0 28px rgba(224,71,46,0.14), 0 14px 40px rgba(0,0,0,0.48)'
            : isPro
              ? '0 0 0 1px rgba(255,209,107,0.22), 0 14px 40px rgba(0,0,0,0.48)'
              : '0 0 0 1px rgba(245,242,236,0.12), 0 14px 40px rgba(0,0,0,0.48)',
      }}
    >
      {/* Winter snowdrift resting on top of the chat input bar */}
      {winterTheme && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute -top-[9px] left-[22px] right-[22px] h-[15px] z-10 overflow-visible"
        >
          <svg
            viewBox="0 0 600 18"
            preserveAspectRatio="none"
            className="w-full h-full drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]"
          >
            <defs>
              <linearGradient id="bob-composer-snow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="68%" stopColor="#EDF5FF" />
                <stop offset="100%" stopColor="#CFE2FA" />
              </linearGradient>
            </defs>
            <path
              d="M2,11 C22,5 48,11 78,8 C108,5 128,2 158,6 C188,10 214,3 248,5 C282,7 306,11 338,7 C370,3 398,2 430,7 C462,12 490,4 522,7 C550,9 576,5 598,11 C594,13 582,13 564,13 C544,13 534,16 516,13 C498,10 478,14 456,12 C434,10 412,15 390,12 C368,9 348,14 326,12 C304,10 282,15 260,12 C238,9 216,14 194,12 C172,10 150,15 128,12 C106,9 84,14 62,12 C40,10 18,14 2,11 Z"
              fill="url(#bob-composer-snow)"
            />
          </svg>
        </div>
      )}

      {/* Summer beach sand resting on top of the chat input bar */}
      {summerTheme && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute -top-[8px] left-[22px] right-[22px] h-[14px] z-10 overflow-visible"
        >
          <svg
            viewBox="0 0 600 18"
            preserveAspectRatio="none"
            className="w-full h-full drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]"
          >
            <defs>
              <linearGradient id="bob-composer-sand" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FCE1A6" />
                <stop offset="65%" stopColor="#E6B86A" />
                <stop offset="100%" stopColor="#C48F3E" />
              </linearGradient>
            </defs>
            <path
              d="M2,11 C28,6 54,10 86,7 C118,4 148,2 182,6 C216,10 246,4 282,5 C318,6 346,10 382,6 C418,2 448,4 484,7 C520,10 556,6 598,11 C590,13 568,14 542,13 C512,12 486,15 456,12 C426,9 396,14 366,12 C336,10 306,15 276,12 C246,9 216,14 186,12 C156,10 126,15 96,12 C66,9 36,14 2,11 Z"
              fill="url(#bob-composer-sand)"
            />
            <circle cx="142" cy="7" r="1.4" fill="#FFF3D1" opacity="0.7" />
            <circle cx="315" cy="8" r="1.2" fill="#A67229" opacity="0.45" />
            <circle cx="472" cy="8" r="1.5" fill="#FFF3D1" opacity="0.7" />
          </svg>
        </div>
      )}

      {/* Attached file chips */}
      {(attachments.length > 0 || uploadingFiles.length > 0) && (
        <div className="flex flex-wrap gap-2 px-2 pb-2.5">
          {uploadingFiles.map((up) => (
            <div
              key={up.id}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#24242C] px-2.5 py-1.5 text-xs text-[#F5F2EC] max-w-full opacity-85"
            >
              <FileText className="w-4 h-4 text-[#8C8C92] shrink-0 animate-pulse" />
              <span className="truncate max-w-[160px]">{up.name}</span>
              <span className="text-[#8C8C92] shrink-0 tabular-nums">
                {formatFileSize(up.size)} · {up.progress}%
              </span>
            </div>
          ))}
          {attachments.map((att) => (
            <div
              key={att.id}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#24242C] px-2.5 py-1.5 text-xs text-[#F5F2EC] max-w-full"
            >
              {att.previewUrl ? (
                <img
                  src={att.previewUrl}
                  alt={att.name}
                  className="w-6 h-6 rounded-md object-cover shrink-0"
                />
              ) : (
                <FileText className="w-4 h-4 text-[#8C8C92] shrink-0" />
              )}
              <span className="truncate max-w-[160px]">{att.name}</span>
              <span className="text-[#8C8C92] shrink-0 tabular-nums">
                {formatFileSize(att.size)}
              </span>
              <button
                type="button"
                aria-label={t.removeAttachmentAria(att.name)}
                onClick={() => onRemoveAttachment(att.id)}
                className="p-0.5 rounded-full text-[#8C8C92] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-end gap-2">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileChange}
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label={t.attachAria}
          title={t.attachAria}
          className="shrink-0 w-10 h-10 rounded-full inline-flex items-center justify-center text-[#8C8C92] hover:text-[#F5F2EC] hover:bg-white/8 transition-colors cursor-pointer"
        >
          <Paperclip className="w-4.5 h-4.5" />
        </button>

        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            setFocused(true);
            onFocusChange?.(true);
          }}
          onBlur={() => {
            setFocused(false);
            onFocusChange?.(false);
          }}
          placeholder={isPro ? t.placeholderPro : t.placeholderRegular}
          aria-label={t.messageAria}
          maxLength={8000}
          className={`composer-textarea flex-1 min-w-0 resize-none bg-transparent text-[#F5F2EC] placeholder:text-[#8C8C92] outline-none focus:outline-none focus-visible:outline-none py-2 leading-snug max-h-[160px] ${
            isLanding ? 'text-[16px]' : 'text-[15.5px]'
          }`}
        />

        {isStreaming ? (
          <button
            type="button"
            onClick={onStop}
            aria-label={t.stopAria}
            className="shrink-0 h-10 px-3.5 rounded-full inline-flex items-center gap-1.5 bg-[#33333B] text-[#F5F2EC] hover:bg-[#42424C] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Square className="w-3 h-3 fill-current" />
            <span>{t.stop}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onSubmit}
            disabled={!canSend}
            aria-label={t.sendAria}
            className={`shrink-0 w-10 h-10 rounded-full inline-flex items-center justify-center transition-all duration-150 ${
              canSend
                ? isPro
                  ? 'bg-[#FFD16B] text-[#111115] hover:bg-[#FFDC8C] cursor-pointer'
                  : 'bg-[#E0472E] text-white hover:bg-[#EE563C] cursor-pointer'
                : 'bg-[#2A2A32] text-[#666670] cursor-not-allowed'
            }`}
          >
            <ArrowUp className="w-4.5 h-4.5 stroke-[2.4]" />
          </button>
        )}
      </div>
    </div>
  );
}
