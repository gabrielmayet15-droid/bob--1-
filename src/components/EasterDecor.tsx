import type { CSSProperties } from 'react';

interface EggSpec {
  id: string;
  positionClass: string;
  size: number;
  base: string;
  stripe: string;
  dot: string;
  rot: string;
  delay: string;
  pattern: 'stripes' | 'dots' | 'zigzag';
}

const EASTER_EGGS: readonly EggSpec[] = [
  {
    id: 'egg-1',
    positionClass: 'top-[13%] left-[5%]',
    size: 26,
    base: '#F6B6D8',
    stripe: '#FFF3B0',
    dot: '#FFFFFF',
    rot: '-16deg',
    delay: '0s',
    pattern: 'stripes',
  },
  {
    id: 'egg-2',
    positionClass: 'top-[19%] right-[6%]',
    size: 28,
    base: '#AEE8D4',
    stripe: '#F9C6E0',
    dot: '#FFF5B8',
    rot: '14deg',
    delay: '-1.4s',
    pattern: 'dots',
  },
  {
    id: 'egg-3',
    positionClass: 'top-[42%] left-[3%] hidden sm:block',
    size: 24,
    base: '#D5C3FA',
    stripe: '#AEE8D4',
    dot: '#FFF7EB',
    rot: '12deg',
    delay: '-2.6s',
    pattern: 'zigzag',
  },
  {
    id: 'egg-4',
    positionClass: 'top-[48%] right-[4%] hidden sm:block',
    size: 25,
    base: '#FCE39C',
    stripe: '#F6B6D8',
    dot: '#AEE8D4',
    rot: '-12deg',
    delay: '-0.8s',
    pattern: 'stripes',
  },
  {
    id: 'egg-5',
    positionClass: 'top-[70%] left-[6%] hidden md:block',
    size: 27,
    base: '#B8DDFB',
    stripe: '#FFF5B8',
    dot: '#F9C6E0',
    rot: '-20deg',
    delay: '-3.1s',
    pattern: 'dots',
  },
  {
    id: 'egg-6',
    positionClass: 'top-[74%] right-[7%] hidden md:block',
    size: 24,
    base: '#F8C1B4',
    stripe: '#D5C3FA',
    dot: '#FFFFFF',
    rot: '18deg',
    delay: '-1.9s',
    pattern: 'zigzag',
  },
  {
    id: 'egg-7',
    positionClass: 'bottom-3 left-[4%]',
    size: 30,
    base: '#AEE8D4',
    stripe: '#FCE39C',
    dot: '#FFFFFF',
    rot: '-10deg',
    delay: '-0.5s',
    pattern: 'stripes',
  },
  {
    id: 'egg-8',
    positionClass: 'bottom-4 left-[11%] hidden sm:block',
    size: 22,
    base: '#F6B6D8',
    stripe: '#B8DDFB',
    dot: '#FFF5B8',
    rot: '15deg',
    delay: '-2.2s',
    pattern: 'dots',
  },
  {
    id: 'egg-9',
    positionClass: 'bottom-3 right-[4%]',
    size: 30,
    base: '#D5C3FA',
    stripe: '#FCE39C',
    dot: '#FFFFFF',
    rot: '11deg',
    delay: '-1.1s',
    pattern: 'zigzag',
  },
  {
    id: 'egg-10',
    positionClass: 'bottom-4 right-[12%] hidden sm:block',
    size: 22,
    base: '#FCE39C',
    stripe: '#AEE8D4',
    dot: '#F6B6D8',
    rot: '-14deg',
    delay: '-3.4s',
    pattern: 'stripes',
  },
];

function EasterEggSvg({ egg }: { egg: EggSpec }) {
  const height = Math.round(egg.size * 1.28);
  return (
    <svg
      width={egg.size}
      height={height}
      viewBox="0 0 32 41"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="drop-shadow-[0_4px_10px_rgba(0,0,0,0.55)]"
    >
      <defs>
        <clipPath id={`clip-${egg.id}`}>
          <path d="M16 2 C8 2 2 15 2 26 C2 34.5 8 39 16 39 C24 39 30 34.5 30 26 C30 15 24 2 16 2 Z" />
        </clipPath>
      </defs>
      <path
        d="M16 2 C8 2 2 15 2 26 C2 34.5 8 39 16 39 C24 39 30 34.5 30 26 C30 15 24 2 16 2 Z"
        fill={egg.base}
      />
      <g clipPath={`url(#clip-${egg.id})`}>
        {egg.pattern === 'stripes' && (
          <>
            <rect x="0" y="13" width="32" height="4" fill={egg.stripe} opacity="0.9" />
            <rect x="0" y="24" width="32" height="4.5" fill={egg.dot} opacity="0.82" />
          </>
        )}
        {egg.pattern === 'dots' && (
          <>
            <circle cx="10" cy="14" r="2.3" fill={egg.dot} opacity="0.92" />
            <circle cx="21" cy="16" r="2.1" fill={egg.stripe} opacity="0.92" />
            <circle cx="15" cy="24" r="2.6" fill={egg.dot} opacity="0.9" />
            <circle cx="8" cy="30" r="2" fill={egg.stripe} opacity="0.88" />
            <circle cx="23" cy="29" r="2.2" fill={egg.dot} opacity="0.88" />
          </>
        )}
        {egg.pattern === 'zigzag' && (
          <path
            d="M0 21 L6 16 L12 21 L18 16 L24 21 L30 16 L34 20"
            stroke={egg.stripe}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        )}
        {/* Subtle glossy highlight */}
        <ellipse
          cx="11"
          cy="11"
          rx="3"
          ry="5.5"
          transform="rotate(-18 11 11)"
          fill="#FFFFFF"
          opacity="0.38"
        />
      </g>
    </svg>
  );
}

function HoppingBunnySvg() {
  return (
    <svg
      width="56"
      height="52"
      viewBox="0 0 64 60"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
    >
      {/* Fluffy cotton tail */}
      <circle cx="11" cy="40" r="6" fill="#FFFFFF" />
      {/* Back leg */}
      <ellipse cx="22" cy="48" rx="9" ry="5" fill="#EDE9E2" />
      {/* Round body */}
      <ellipse cx="28" cy="38" rx="15" ry="12" fill="#FFFDF9" />
      {/* Front paw */}
      <ellipse cx="40" cy="47" rx="5.5" ry="3.5" fill="#FFFDF9" />
      {/* Head */}
      <circle cx="42" cy="26" r="10.5" fill="#FFFDF9" />
      {/* Back ear */}
      <ellipse cx="36" cy="11" rx="3.4" ry="10.5" transform="rotate(-12 36 11)" fill="#EDE9E2" />
      <ellipse cx="36" cy="11.5" rx="1.7" ry="7" transform="rotate(-12 36 11.5)" fill="#F9B8D0" />
      {/* Front ear */}
      <ellipse cx="43" cy="10.5" rx="3.6" ry="11" transform="rotate(8 43 10.5)" fill="#FFFDF9" />
      <ellipse cx="43" cy="11" rx="1.8" ry="7.2" transform="rotate(8 43 11)" fill="#F9B8D0" />
      {/* Eye */}
      <circle cx="46.5" cy="24.5" r="1.8" fill="#1C1C22" />
      <circle cx="47" cy="23.9" r="0.6" fill="#FFFFFF" />
      {/* Rosy cheek */}
      <ellipse cx="44" cy="29" rx="2.5" ry="1.5" fill="#F9B8D0" opacity="0.65" />
      {/* Pink nose */}
      <ellipse cx="52" cy="26.8" rx="1.6" ry="1.2" fill="#F48FB1" />
    </svg>
  );
}

interface EasterDecorProps {
  /** Hide moving bunny when watching a video */
  hideBunny?: boolean;
}

export function EasterDecor({ hideBunny = false }: EasterDecorProps) {
  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none select-none z-10 overflow-hidden">
      {/* Scattered Easter eggs around the site */}
      {EASTER_EGGS.map((egg) => (
        <div
          key={egg.id}
          className={`easter-egg absolute opacity-85 ${egg.positionClass}`}
          style={
            {
              '--egg-rot': egg.rot,
              animation: `easter-egg-bob 4.8s ease-in-out ${egg.delay} infinite`,
            } as CSSProperties
          }
        >
          <EasterEggSvg egg={egg} />
        </div>
      ))}

      {/* Hopping Easter bunny along the bottom */}
      {!hideBunny && (
        <div
          className="easter-bunny-roam absolute bottom-2 left-0"
          style={{
            animation: 'easter-bunny-roam 16s linear infinite',
          }}
        >
          <div
            className="easter-bunny-hop"
            style={{
              animation: 'easter-bunny-hop 0.85s ease-in-out infinite',
            }}
          >
            <HoppingBunnySvg />
          </div>
        </div>
      )}
    </div>
  );
}
