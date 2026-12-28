import { useMemo, type CSSProperties } from 'react';
import type { BobMode } from '../types';

interface AmbientBackdropProps {
  mode: BobMode;
  bobCentered?: boolean;
}

interface DustSpec {
  left: string;
  top: string;
  size: number;
  opacity: number;
  dx: string;
  dy: string;
  duration: string;
  delay: string;
}

export function AmbientBackdrop({ mode, bobCentered = true }: AmbientBackdropProps) {
  const isPro = mode === 'pro';

  const dust = useMemo<DustSpec[]>(
    () => [
      { left: '16%', top: '24%', size: 2, opacity: 0.22, dx: '22px', dy: '-38px', duration: '18s', delay: '-2s' },
      { left: '29%', top: '62%', size: 1.5, opacity: 0.18, dx: '-18px', dy: '-44px', duration: '24s', delay: '-9s' },
      { left: '43%', top: '18%', size: 2, opacity: 0.2, dx: '14px', dy: '32px', duration: '21s', delay: '-5s' },
      { left: '58%', top: '71%', size: 2.5, opacity: 0.15, dx: '-26px', dy: '-30px', duration: '26s', delay: '-14s' },
      { left: '72%', top: '31%', size: 1.5, opacity: 0.22, dx: '19px', dy: '-36px', duration: '19s', delay: '-7s' },
      { left: '84%', top: '54%', size: 2, opacity: 0.16, dx: '-20px', dy: '26px', duration: '23s', delay: '-12s' },
      { left: '36%', top: '44%', size: 1.5, opacity: 0.14, dx: '28px', dy: '-22px', duration: '27s', delay: '-3s' },
      { left: '66%', top: '49%', size: 2, opacity: 0.18, dx: '-16px', dy: '-40px', duration: '22s', delay: '-16s' },
      { left: '22%', top: '78%', size: 1.5, opacity: 0.13, dx: '24px', dy: '-28px', duration: '25s', delay: '-11s' },
      { left: '77%', top: '79%', size: 2, opacity: 0.16, dx: '-12px', dy: '-34px', duration: '20s', delay: '-6s' },
    ],
    [],
  );

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden bg-black"
    >
      {/* Very faint warm radial glow behind Bob */}
      <div
        className="absolute inset-0 transition-all duration-1000 ease-out"
        style={{
          background: isPro
            ? bobCentered
              ? 'radial-gradient(circle 420px at 50% 34%, rgba(255, 209, 107, 0.11) 0%, rgba(255, 209, 107, 0.03) 48%, rgba(0, 0, 0, 0) 78%)'
              : 'radial-gradient(circle 360px at 50% 10%, rgba(255, 209, 107, 0.09) 0%, rgba(255, 209, 107, 0.02) 48%, rgba(0, 0, 0, 0) 78%)'
            : bobCentered
              ? 'radial-gradient(circle 440px at 50% 34%, rgba(224, 71, 46, 0.14) 0%, rgba(199, 43, 31, 0.04) 48%, rgba(0, 0, 0, 0) 78%)'
              : 'radial-gradient(circle 360px at 50% 10%, rgba(224, 71, 46, 0.10) 0%, rgba(199, 43, 31, 0.03) 48%, rgba(0, 0, 0, 0) 78%)',
        }}
      />

      {/* Slow drifting cinematic dust particles */}
      {dust.map((d, i) => (
        <span
          key={i}
          className="dust-particle absolute rounded-full"
          style={
            {
              left: d.left,
              top: d.top,
              width: d.size,
              height: d.size,
              backgroundColor: isPro ? '#FFE094' : '#FFBD8C',
              '--dust-opacity': d.opacity,
              '--dust-dx': d.dx,
              '--dust-dy': d.dy,
              animation: `dust-drift ${d.duration} ease-in-out ${d.delay} infinite`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
