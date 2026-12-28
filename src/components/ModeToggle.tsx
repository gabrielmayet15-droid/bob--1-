import type { BobMode } from '../types';

interface ModeToggleProps {
  mode: BobMode;
  onChange: (mode: BobMode) => void;
  showCaption?: boolean;
  compact?: boolean;
}

export function ModeToggle({
  mode,
  onChange,
  showCaption = true,
  compact = false,
}: ModeToggleProps) {
  const isPro = mode === 'pro';

  return (
    <div className={`inline-flex flex-col items-center ${compact ? 'gap-1' : 'gap-2'}`}>
      <div
        role="group"
        aria-label="Bob mode"
        className={`relative inline-grid grid-cols-2 rounded-full bg-[#18181D] p-1 ${
          compact ? 'text-[11px]' : 'text-xs'
        }`}
        style={{
          boxShadow: isPro
            ? '0 0 0 1px rgba(255,209,107,0.32)'
            : '0 0 0 1px rgba(245,242,236,0.1)',
        }}
      >
        {/* Sliding active indicator */}
        <span
          aria-hidden="true"
          className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            transform: isPro ? 'translateX(100%)' : 'translateX(0%)',
            backgroundColor: isPro ? '#FFD16B' : '#E0472E',
          }}
        />
        <button
          type="button"
          onClick={() => onChange('regular')}
          aria-pressed={!isPro}
          className={`relative z-10 whitespace-nowrap shrink-0 rounded-full font-semibold tracking-[0.08em] transition-colors cursor-pointer ${
            compact ? 'px-3 py-1.5 min-h-[32px]' : 'px-4 py-2 min-h-[36px]'
          } ${!isPro ? 'text-white' : 'text-[#8C8C92] hover:text-[#F5F2EC]'}`}
        >
          REGULAR
        </button>
        <button
          type="button"
          onClick={() => onChange('pro')}
          aria-pressed={isPro}
          className={`relative z-10 whitespace-nowrap shrink-0 rounded-full font-semibold tracking-[0.08em] transition-colors cursor-pointer ${
            compact ? 'px-3 py-1.5 min-h-[32px]' : 'px-4 py-2 min-h-[36px]'
          } ${isPro ? 'text-[#111115]' : 'text-[#8C8C92] hover:text-[#F5F2EC]'}`}
        >
          PRO
        </button>
      </div>

      {showCaption && (
        <p className="text-xs text-[#8C8C92] text-center">
          Exactly like Bob. But with glasses.
        </p>
      )}
    </div>
  );
}
