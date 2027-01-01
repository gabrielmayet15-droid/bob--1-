import type { CSSProperties } from 'react';

interface PumpkinSpec {
  id: string;
  positionClass: string;
  size: number;
  rot: string;
  delay: string;
  carved: boolean;
  grin: 'classic' | 'spooky' | 'happy';
}

const PUMPKINS: readonly PumpkinSpec[] = [
  {
    id: 'p-1',
    positionClass: 'top-[12%] left-[4%]',
    size: 38,
    rot: '-10deg',
    delay: '0s',
    carved: true,
    grin: 'classic',
  },
  {
    id: 'p-2',
    positionClass: 'top-[16%] right-[5%]',
    size: 42,
    rot: '12deg',
    delay: '-1.3s',
    carved: true,
    grin: 'spooky',
  },
  {
    id: 'p-3',
    positionClass: 'top-[38%] left-[2.5%] hidden sm:block',
    size: 34,
    rot: '8deg',
    delay: '-2.5s',
    carved: false,
    grin: 'happy',
  },
  {
    id: 'p-4',
    positionClass: 'top-[44%] right-[3%] hidden sm:block',
    size: 36,
    rot: '-9deg',
    delay: '-0.9s',
    carved: true,
    grin: 'happy',
  },
  {
    id: 'p-5',
    positionClass: 'top-[68%] left-[4%] hidden md:block',
    size: 40,
    rot: '-12deg',
    delay: '-3.1s',
    carved: true,
    grin: 'spooky',
  },
  {
    id: 'p-6',
    positionClass: 'top-[71%] right-[4.5%] hidden md:block',
    size: 35,
    rot: '14deg',
    delay: '-1.8s',
    carved: false,
    grin: 'classic',
  },
  {
    id: 'p-7',
    positionClass: 'bottom-2 left-[3%]',
    size: 48,
    rot: '-6deg',
    delay: '-0.4s',
    carved: true,
    grin: 'classic',
  },
  {
    id: 'p-8',
    positionClass: 'bottom-3 left-[11%] hidden sm:block',
    size: 34,
    rot: '10deg',
    delay: '-2.2s',
    carved: true,
    grin: 'happy',
  },
  {
    id: 'p-9',
    positionClass: 'bottom-2 right-[3%]',
    size: 48,
    rot: '7deg',
    delay: '-1.1s',
    carved: true,
    grin: 'spooky',
  },
  {
    id: 'p-10',
    positionClass: 'bottom-3 right-[11%] hidden sm:block',
    size: 34,
    rot: '-11deg',
    delay: '-2.9s',
    carved: false,
    grin: 'classic',
  },
];

function PumpkinSvg({ spec }: { spec: PumpkinSpec }) {
  const height = Math.round(spec.size * 0.92);
  return (
    <svg
      width={spec.size}
      height={height}
      viewBox="0 0 48 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={
        spec.carved
          ? 'drop-shadow-[0_4px_12px_rgba(249,115,22,0.4)]'
          : 'drop-shadow-[0_4px_10px_rgba(0,0,0,0.6)]'
      }
    >
      {/* Green curly stem */}
      <path
        d="M22 10 C22 5 26 3 28 2 L30 5 C27 6 26 8 26 11 Z"
        fill="#4D7C0F"
      />
      {/* Pumpkin body */}
      <ellipse cx="14" cy="26" rx="10" ry="14" fill="#C2410C" />
      <ellipse cx="34" cy="26" rx="10" ry="14" fill="#C2410C" />
      <ellipse cx="24" cy="26" rx="13" ry="15" fill="#EA580C" />
      <ellipse cx="24" cy="26" rx="7" ry="15" fill="#F97316" />

      {/* Carved glowing jack-o'-lantern face */}
      {spec.carved && (
        <g fill="#FDE047">
          {spec.grin === 'classic' && (
            <>
              <polygon points="14,22 18,17 20,23" />
              <polygon points="28,23 30,17 34,22" />
              <polygon points="22,27 24,24 26,27" />
              <path d="M14 31 Q24 38 34 31 L31 35 L27 33 L24 36 L21 33 L17 35 Z" />
            </>
          )}
          {spec.grin === 'spooky' && (
            <>
              <path d="M13 21 L20 18 L18 24 Z" />
              <path d="M35 21 L28 18 L30 24 Z" />
              <path d="M14 32 L18 29 L21 33 L24 29 L27 33 L30 29 L34 32 L31 36 L17 36 Z" />
            </>
          )}
          {spec.grin === 'happy' && (
            <>
              <path d="M14 22 Q17 17 20 22 Z" />
              <path d="M28 22 Q31 17 34 22 Z" />
              <path d="M15 30 Q24 38 33 30 Q24 34 15 30 Z" />
            </>
          )}
        </g>
      )}
    </svg>
  );
}

export function HalloweenDecor() {
  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none select-none z-10 overflow-hidden">
      {PUMPKINS.map((pumpkin) => (
        <div
          key={pumpkin.id}
          className={`halloween-pumpkin absolute opacity-90 ${pumpkin.positionClass}`}
          style={
            {
              '--pumpkin-rot': pumpkin.rot,
              animation: `halloween-pumpkin-bob 5.2s ease-in-out ${pumpkin.delay} infinite`,
            } as CSSProperties
          }
        >
          <PumpkinSvg spec={pumpkin} />
        </div>
      ))}
    </div>
  );
}
