interface ChristmasPresentsProps {
  /** 'fixed' anchors to bottom corners of the viewport; 'inline' sits at the bottom of a scrolling page */
  variant?: 'fixed' | 'inline';
  /** Extra classes (e.g. hiding on narrow screens when a sticky composer is active) */
  className?: string;
}

function LeftPresentsCluster({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 92"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Back-left tall pine green present */}
      <g transform="translate(8, 20)">
        <rect x="2" y="14" width="44" height="58" rx="4" fill="#1B5E40" />
        <rect x="20" y="14" width="8" height="58" fill="#FFD16B" />
        <rect x="0" y="8" width="48" height="10" rx="3" fill="#237551" />
        <rect x="20" y="8" width="8" height="10" fill="#FFE299" />
        {/* Bow */}
        <path d="M24 8 C16 -1 8 2 13 8 Z" fill="#FFD16B" />
        <path d="M24 8 C32 -1 40 2 35 8 Z" fill="#FFD16B" />
        <circle cx="24" cy="8" r="3" fill="#FFE299" />
        {/* Light snow dusting */}
        <path d="M2 10 Q14 6 24 9 Q36 6 46 10" stroke="#EDF6FF" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
      </g>

      {/* Center crimson red present */}
      <g transform="translate(46, 36)">
        <rect x="2" y="12" width="54" height="44" rx="4" fill="#C72B1F" />
        <rect x="25" y="12" width="8" height="44" fill="#F5F2EC" />
        <rect x="2" y="30" width="54" height="7" fill="#F5F2EC" />
        <rect x="0" y="6" width="58" height="10" rx="3" fill="#E0472E" />
        <rect x="25" y="6" width="8" height="10" fill="#FFFFFF" />
        {/* Bow */}
        <path d="M29 6 C20 -3 11 1 17 6 Z" fill="#F5F2EC" />
        <path d="M29 6 C38 -3 47 1 41 6 Z" fill="#F5F2EC" />
        <circle cx="29" cy="6" r="3.2" fill="#FFFFFF" />
        <path d="M3 8 Q18 4 29 7 Q42 4 55 8" stroke="#EDF6FF" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
      </g>

      {/* Front-right small gold present */}
      <g transform="translate(98, 52)">
        <rect x="2" y="10" width="38" height="30" rx="3.5" fill="#D99B26" />
        <rect x="18" y="10" width="6" height="30" fill="#C72B1F" />
        <rect x="0" y="5" width="42" height="8" rx="2.5" fill="#F0B43B" />
        <rect x="18" y="5" width="6" height="8" fill="#E0472E" />
        {/* Bow */}
        <path d="M21 5 C15 -2 8 1 13 5 Z" fill="#E0472E" />
        <path d="M21 5 C27 -2 34 1 29 5 Z" fill="#E0472E" />
        <circle cx="21" cy="5" r="2.5" fill="#FF6B52" />
      </g>
    </svg>
  );
}

function RightPresentsCluster({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 92"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Front-left small navy present */}
      <g transform="translate(40, 50)">
        <rect x="2" y="10" width="40" height="32" rx="3.5" fill="#25446E" />
        <rect x="19" y="10" width="6" height="32" fill="#DCEBFF" />
        <rect x="0" y="5" width="44" height="8" rx="2.5" fill="#31578A" />
        <rect x="19" y="5" width="6" height="8" fill="#FFFFFF" />
        {/* Bow */}
        <path d="M22 5 C15 -2 8 1 13 5 Z" fill="#DCEBFF" />
        <path d="M22 5 C29 -2 36 1 31 5 Z" fill="#DCEBFF" />
        <circle cx="22" cy="5" r="2.5" fill="#FFFFFF" />
      </g>

      {/* Center warm gold present */}
      <g transform="translate(78, 34)">
        <rect x="2" y="12" width="52" height="46" rx="4" fill="#C98A1E" />
        <rect x="24" y="12" width="8" height="46" fill="#C72B1F" />
        <rect x="2" y="31" width="52" height="7" fill="#C72B1F" />
        <rect x="0" y="6" width="56" height="10" rx="3" fill="#E8A935" />
        <rect x="24" y="6" width="8" height="10" fill="#E0472E" />
        {/* Bow */}
        <path d="M28 6 C19 -3 10 1 16 6 Z" fill="#E0472E" />
        <path d="M28 6 C37 -3 46 1 40 6 Z" fill="#E0472E" />
        <circle cx="28" cy="6" r="3" fill="#FF6B52" />
        <path d="M3 8 Q18 4 28 7 Q40 4 53 8" stroke="#EDF6FF" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
      </g>

      {/* Back-right tall crimson present */}
      <g transform="translate(124, 22)">
        <rect x="2" y="14" width="44" height="56" rx="4" fill="#A82118" />
        <rect x="20" y="14" width="8" height="56" fill="#FFD16B" />
        <rect x="0" y="8" width="48" height="10" rx="3" fill="#C72B1F" />
        <rect x="20" y="8" width="8" height="10" fill="#FFE299" />
        {/* Bow */}
        <path d="M24 8 C16 -1 8 2 13 8 Z" fill="#FFD16B" />
        <path d="M24 8 C32 -1 40 2 35 8 Z" fill="#FFD16B" />
        <circle cx="24" cy="8" r="3" fill="#FFE299" />
        <path d="M3 10 Q14 6 24 9 Q36 6 45 10" stroke="#EDF6FF" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
      </g>
    </svg>
  );
}

export function ChristmasPresents({ variant = 'fixed', className = '' }: ChristmasPresentsProps) {
  const wrapperClass =
    variant === 'fixed'
      ? `fixed bottom-0 inset-x-0 pointer-events-none select-none z-10 flex items-end justify-between px-2 sm:px-6 lg:px-10 ${className}`
      : `w-full pointer-events-none select-none flex items-end justify-between px-2 sm:px-8 pt-4 ${className}`;

  return (
    <div aria-hidden="true" className={wrapperClass}>
      <LeftPresentsCluster className="w-24 sm:w-36 md:w-44 h-auto drop-shadow-[0_6px_16px_rgba(0,0,0,0.7)]" />
      <RightPresentsCluster className="w-24 sm:w-36 md:w-44 h-auto drop-shadow-[0_6px_16px_rgba(0,0,0,0.7)]" />
    </div>
  );
}
