interface SummerDecorProps {
  variant?: 'fixed' | 'inline';
  className?: string;
}

function LeftBeachCluster({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 112"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Gentle sandy dune */}
      <path
        d="M0 90 Q65 76 140 86 Q205 94 260 88 L260 112 L0 112 Z"
        fill="#E5B96B"
      />
      <path
        d="M0 98 Q85 88 175 96 Q220 100 260 95 L260 112 L0 112 Z"
        fill="#D19F4C"
        opacity="0.55"
      />

      {/* Beach umbrella */}
      <line x1="68" y1="22" x2="62" y2="96" stroke="#C9894E" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M18 38 C28 12 96 10 116 34 Z" fill="#E0472E" />
      <path d="M44 36 C50 15 80 14 90 35 Z" fill="#FFF7EB" />

      {/* Deckchair 1 with person lounging */}
      <g transform="translate(20, 52)">
        {/* Chair frame */}
        <line x1="6" y1="12" x2="34" y2="42" stroke="#A66D38" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="48" y1="32" x2="12" y2="44" stroke="#8C592B" strokeWidth="3" strokeLinecap="round" />
        {/* Striped canvas */}
        <path d="M6 12 L20 34 L50 32" stroke="#FF7F66" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
        {/* Person relaxing: legs, torso, head, sunhat */}
        <path d="M16 26 L26 32 L46 31" stroke="#F4C7A1" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="15" cy="18" r="5" fill="#F4C7A1" />
        {/* Sunhat */}
        <ellipse cx="14" cy="14" rx="9" ry="2.2" fill="#FFD16B" transform="rotate(-18 14 14)" />
        <path d="M9 14 C10 9 17 8 19 13 Z" fill="#E5B24C" />
      </g>

      {/* Kid building a sandcastle */}
      <g transform="translate(132, 56)">
        {/* Sandcastle */}
        <path d="M32 36 L34 22 L46 22 L48 36 Z" fill="#F3CA7E" />
        <rect x="33" y="19" width="3.5" height="3.5" fill="#F3CA7E" />
        <rect x="38.2" y="19" width="3.5" height="3.5" fill="#F3CA7E" />
        <rect x="43.5" y="19" width="3.5" height="3.5" fill="#F3CA7E" />
        <line x1="40" y1="19" x2="40" y2="11" stroke="#8C592B" strokeWidth="1.3" />
        <polygon points="40,11 47,13.5 40,16" fill="#E0472E" />

        {/* Kid crouching */}
        <circle cx="14" cy="16" r="4.8" fill="#F0B98D" />
        <path d="M10 14 C11 10 18 10 19 14 Z" fill="#4A3525" />
        <path d="M9 21 C12 20 18 22 19 30 L10 31 Z" fill="#38BDF8" />
        <path d="M16 24 L26 28" stroke="#F0B98D" strokeWidth="3.2" strokeLinecap="round" />
        {/* Red bucket */}
        <polygon points="24,29 30,29 29,36 25,36" fill="#E0472E" />
      </g>
    </svg>
  );
}

function RightBeachCluster({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 112"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Gentle sandy dune */}
      <path
        d="M0 88 Q75 94 140 84 Q205 76 260 88 L260 112 L0 112 Z"
        fill="#E5B96B"
      />
      <path
        d="M0 95 Q85 100 175 92 Q220 88 260 96 L260 112 L0 112 Z"
        fill="#D19F4C"
        opacity="0.55"
      />

      {/* Kids playing with a beach ball */}
      <g transform="translate(26, 48)">
        {/* Kid 1 */}
        <circle cx="14" cy="14" r="4.6" fill="#D99B72" />
        <path d="M10 12 C11 8 18 8 19 12 Z" fill="#231F20" />
        <rect x="10" y="19" width="8" height="13" rx="3" fill="#FFD16B" />
        <line x1="12" y1="32" x2="10" y2="43" stroke="#D99B72" strokeWidth="3" strokeLinecap="round" />
        <line x1="16" y1="32" x2="19" y2="43" stroke="#D99B72" strokeWidth="3" strokeLinecap="round" />
        <line x1="17" y1="22" x2="25" y2="16" stroke="#D99B72" strokeWidth="2.8" strokeLinecap="round" />

        {/* Bouncing beach ball */}
        <g className="summer-ball-bounce" style={{ animation: 'summer-ball-bounce 2.2s ease-in-out infinite' }}>
          <circle cx="38" cy="14" r="7.5" fill="#FFF7EB" />
          <path d="M38 6.5 A7.5 7.5 0 0 1 45.5 14 L38 14 Z" fill="#E0472E" />
          <path d="M38 21.5 A7.5 7.5 0 0 1 30.5 14 L38 14 Z" fill="#2AB7CA" />
          <path d="M38 6.5 A7.5 7.5 0 0 0 30.5 14 L38 14 Z" fill="#FFD16B" />
        </g>

        {/* Kid 2 */}
        <circle cx="68" cy="16" r="4.6" fill="#F4C7A1" />
        <path d="M64 14 C65 10 72 10 73 14 Z" fill="#8C5230" />
        <rect x="64" y="21" width="8" height="12" rx="3" fill="#F472B6" />
        <line x1="66" y1="33" x2="64" y2="43" stroke="#F4C7A1" strokeWidth="3" strokeLinecap="round" />
        <line x1="70" y1="33" x2="73" y2="43" stroke="#F4C7A1" strokeWidth="3" strokeLinecap="round" />
        <line x1="64" y1="24" x2="56" y2="18" stroke="#F4C7A1" strokeWidth="2.8" strokeLinecap="round" />
      </g>

      {/* Deckchair 2 with person lounging */}
      <g transform="translate(152, 52)">
        {/* Chair frame */}
        <line x1="56" y1="12" x2="28" y2="42" stroke="#A66D38" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="14" y1="32" x2="50" y2="44" stroke="#8C592B" strokeWidth="3" strokeLinecap="round" />
        {/* Striped canvas */}
        <path d="M56 12 L42 34 L12 32" stroke="#2AB7CA" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
        {/* Person relaxing */}
        <path d="M46 26 L36 32 L16 31" stroke="#D99B72" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="47" cy="18" r="5" fill="#D99B72" />
        {/* Sunglasses */}
        <rect x="42" y="16" width="6" height="2.4" rx="1" fill="#141418" />
      </g>
    </svg>
  );
}

export function SummerDecor({ variant = 'fixed', className = '' }: SummerDecorProps) {
  const wrapperClass =
    variant === 'fixed'
      ? `fixed bottom-0 inset-x-0 pointer-events-none select-none z-10 flex items-end justify-between px-1 sm:px-4 lg:px-8 ${className}`
      : `w-full pointer-events-none select-none flex items-end justify-between px-1 sm:px-6 pt-4 ${className}`;

  return (
    <div aria-hidden="true" className={wrapperClass}>
      <LeftBeachCluster className="w-36 sm:w-52 md:w-64 h-auto drop-shadow-[0_6px_16px_rgba(0,0,0,0.65)]" />
      <RightBeachCluster className="w-36 sm:w-52 md:w-64 h-auto drop-shadow-[0_6px_16px_rgba(0,0,0,0.65)]" />
    </div>
  );
}
