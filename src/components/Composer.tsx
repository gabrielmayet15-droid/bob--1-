import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type KeyboardEvent } from 'react';
import { ArrowUp, FileText, Paperclip, Square, X } from 'lucide-react';
import type { BobMode, ChatAttachment, SiteLanguage } from '../types';
import { createId, formatFileSize } from '../utils/bobLogic';
import { getTranslations } from '../utils/i18n';

const ACCEPTED_FILE_TYPES =
  'image/png,image/jpeg,image/webp,image/gif,application/pdf,.txt,.md,.csv,.json,.html,.css,.js,.ts,.xml';

const MAX_FILES = 3;
const MAX_BYTES_PER_FILE = 6 * 1024 * 1024;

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
  return '';
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file.'));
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

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const remaining = MAX_FILES - attachments.length;
    if (remaining <= 0) {
      onFileError(t.maxFilesError(MAX_FILES));
      return;
    }

    const picked = Array.from(fileList).slice(0, remaining);
    const loaded: ChatAttachment[] = [];

    for (const file of picked) {
      const mimeType = inferMimeType(file);
      if (!mimeType) {
        onFileError(t.unsupportedFileError(file.name));
        continue;
      }
      if (file.size > MAX_BYTES_PER_FILE) {
        onFileError(t.fileTooLargeError(file.name));
        continue;
      }
      try {
        const data = await readFileAsBase64(file);
        loaded.push({
          id: createId('att'),
          name: file.name,
          mimeType,
          size: file.size,
          data,
          previewUrl: mimeType.startsWith('image/') ? `data:${mimeType};base64,${data}` : undefined,
        });
      } catch {
        onFileError(t.fileReadError(file.name));
      }
    }

    if (loaded.length > 0) {
      onAddAttachments(loaded);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    void handleFiles(e.target.files);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    void handleFiles(e.dataTransfer.files);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && (value.trim() || attachments.length > 0)) {
        onSubmit();
      }
    }
  };

  const canSend = !isStreaming && (value.trim().length > 0 || attachments.length > 0);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`w-full rounded-[28px] bg-[#16161B] transition-[box-shadow,background-color] duration-200 ${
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
      {/* Attached file chips */}
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 px-2 pb-2.5">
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
          accept={ACCEPTED_FILE_TYPES}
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
