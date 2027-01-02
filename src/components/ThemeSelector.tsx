import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Palette } from 'lucide-react';
import type { BobMode, ThemePreference } from '../types';

interface ThemeOption {
  id: ThemePreference;
  label: string;
  swatch: string;
}

const THEME_OPTIONS: readonly ThemeOption[] = [
  { id: 'auto', label: 'Auto (Seasonal)', swatch: '#8C8C92' },
  { id: 'default', label: 'Default', swatch: '#E0472E' },
  { id: 'winter', label: 'Winter', swatch: '#7DD3FC' },
  { id: 'christmas', label: 'Christmas', swatch: '#34D399' },
  { id: 'easter', label: 'Easter', swatch: '#F9A8D4' },
  { id: 'summer', label: 'Summer', swatch: '#FBBF24' },
  { id: 'halloween', label: 'Halloween', swatch: '#FB923C' },
];

interface ThemeSelectorProps {
  theme: ThemePreference;
  mode: BobMode;
  onChange: (theme: ThemePreference) => void;
}

export function ThemeSelector({ theme, mode, onChange }: ThemeSelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isPro = mode === 'pro';
  const current = THEME_OPTIONS.find((opt) => opt.id === theme) ?? THEME_OPTIONS[0];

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
        aria-label={`Theme: ${current.label}`}
        title={`Theme: ${current.label}`}
        className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-full text-xs sm:text-sm text-[#8C8C92] hover:text-[#F5F2EC] hover:bg-white/8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Palette className="w-4 h-4 shrink-0" />
        <span className="hidden sm:inline font-medium tracking-wide">{current.label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Choose theme"
          className="absolute right-0 mt-2 w-48 rounded-2xl bg-[#131318] p-1.5 shadow-2xl z-50"
          style={{
            boxShadow: isPro
              ? '0 0 0 1px rgba(255,209,107,0.28), 0 18px 40px rgba(0,0,0,0.65)'
              : '0 0 0 1px rgba(245,242,236,0.12), 0 18px 40px rgba(0,0,0,0.65)',
          }}
        >
          {THEME_OPTIONS.map((opt) => {
            const active = opt.id === theme;
            return (
              <button
                key={opt.id}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  onChange(opt.id);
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
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: opt.swatch }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{opt.label}</span>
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
