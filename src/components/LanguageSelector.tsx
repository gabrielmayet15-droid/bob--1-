import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import type { BobMode, SiteLanguage } from '../types';
import { LANGUAGE_OPTIONS } from '../utils/i18n';

interface LanguageSelectorProps {
  language: SiteLanguage;
  mode: BobMode;
  ariaLabel: string;
  onChange: (lang: SiteLanguage) => void;
}

export function LanguageSelector({
  language,
  mode,
  ariaLabel,
  onChange,
}: LanguageSelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isPro = mode === 'pro';
  const current = LANGUAGE_OPTIONS.find((opt) => opt.code === language) ?? LANGUAGE_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${ariaLabel}: ${current.nativeLabel}`}
        title={current.nativeLabel}
        className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-full text-xs sm:text-sm text-[#8C8C92] hover:text-[#F5F2EC] hover:bg-white/8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Globe className="w-4 h-4 shrink-0" />
        <span className="font-medium tracking-wide">{current.shortLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={ariaLabel}
          className="absolute right-0 mt-2 w-44 rounded-2xl bg-[#131318] p-1.5 shadow-2xl z-50"
          style={{
            boxShadow: isPro
              ? '0 0 0 1px rgba(255,209,107,0.28), 0 18px 40px rgba(0,0,0,0.65)'
              : '0 0 0 1px rgba(245,242,236,0.12), 0 18px 40px rgba(0,0,0,0.65)',
          }}
        >
          {LANGUAGE_OPTIONS.map((opt) => {
            const active = opt.code === language;
            return (
              <button
                key={opt.code}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  onChange(opt.code);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                  active
                    ? isPro
                      ? 'bg-[#FFD16B]/16 text-[#FFD16B] font-semibold'
                      : 'bg-[#E0472E]/18 text-[#F5F2EC] font-semibold'
                    : 'text-[#F5F2EC]/85 hover:bg-white/8 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="w-5 text-[10px] font-mono uppercase tracking-wider text-[#8C8C92]">
                    {opt.shortLabel}
                  </span>
                  <span className="truncate">{opt.nativeLabel}</span>
                </span>
                {active && (
                  <Check
                    className="w-3.5 h-3.5 shrink-0"
                    style={{ color: isPro ? '#FFD16B' : '#E0472E' }}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
