import { useEffect, useRef, useState, type FormEvent } from 'react';
import { KeyRound, X } from 'lucide-react';
import type { SiteLanguage } from '../types';
import { getTranslations } from '../utils/i18n';

const PRO_UNLOCK_CODE = 'HACKDUOLINGODNS';

interface ProUnlockModalProps {
  open: boolean;
  language?: SiteLanguage;
  accountLabel: string | null;
  onClose: () => void;
  onUnlocked: () => void;
}

export function ProUnlockModal({
  open,
  language = 'en',
  accountLabel,
  onClose,
  onUnlocked,
}: ProUnlockModalProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const t = getTranslations(language).proModal;

  useEffect(() => {
    if (!open) {
      setCode('');
      setError(null);
      return;
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 20);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (code.trim().toUpperCase() === PRO_UNLOCK_CODE) {
      setError(null);
      setCode('');
      onUnlocked();
      return;
    }
    setError(t.invalidCode);
    inputRef.current?.focus();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pro-unlock-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[380px] rounded-3xl bg-[#131318] p-6 text-[#F5F2EC] shadow-2xl"
        style={{ boxShadow: '0 0 0 1px rgba(255,209,107,0.28), 0 24px 60px rgba(0,0,0,0.65)' }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#FFD16B]/14 text-[#FFD16B]">
              <KeyRound className="w-4 h-4" />
            </span>
            <div>
              <h2 id="pro-unlock-title" className="font-bob-display text-lg leading-tight text-[#FFD16B]">
                {t.title}
              </h2>
              <p className="text-xs text-[#8C8C92] mt-0.5">
                {accountLabel ? t.monthlyUnlockFor(accountLabel) : t.enterAccessCodeHint}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeAria}
            className="p-1.5 rounded-full text-[#8C8C92] hover:text-[#F5F2EC] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <div>
            <label htmlFor="pro-unlock-input" className="sr-only">
              {t.inputLabel}
            </label>
            <input
              ref={inputRef}
              id="pro-unlock-input"
              type="text"
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                if (error) setError(null);
              }}
              placeholder={t.placeholder}
              autoCapitalize="characters"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              className="w-full rounded-2xl bg-[#1B1B22] px-4 py-3 text-sm text-[#F5F2EC] placeholder:text-[#8C8C92]/70 outline-none transition-shadow"
              style={{
                boxShadow: error
                  ? '0 0 0 1.5px #E0472E'
                  : '0 0 0 1px rgba(245,242,236,0.14)',
              }}
            />
            {error && (
              <p role="alert" className="mt-2 text-xs text-[#E0472E]">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-xs font-medium text-[#8C8C92] hover:text-[#F5F2EC] hover:bg-white/8 transition-colors cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full text-xs font-semibold bg-[#FFD16B] text-[#111115] hover:bg-[#ffda87] transition-colors cursor-pointer"
            >
              {t.unlock}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
