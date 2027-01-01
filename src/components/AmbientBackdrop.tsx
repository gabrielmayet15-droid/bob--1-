import { useMemo, type CSSProperties } from 'react';
import type { BobMode } from '../types';

interface AmbientBackdropProps {
  mode: BobMode;
  bobCentered?: boolean;
  winterTheme?: boolean;
  christmasTheme?: boolean;
  easterTheme?: boolean;
  summerTheme?: boolean;
  halloweenTheme?: boolean;
  showSnowfall?: boolean;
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

interface SnowSpec {
  left: string;
  size: number;
  opacity: number;
  sway: string;
  duration: string;
  delay: string;
  blur: number;
}

export function AmbientBackdrop({
  mode,
  bobCentered = true,
  winterTheme = false,
  christmasTheme = false,
  easterTheme = false,
  summerTheme = false,
  halloweenTheme = false,
  showSnowfall = false,
}: AmbientBackdropProps) {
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

  const snowflakes = useMemo<SnowSpec[]>(() => {
    const count = 38;
    return Array.from({ length: count }, (_, i) => {
      // Deterministic pseudo-random distribution across the viewport
      const seed1 = ((i * 37 + 13) % 97) / 97;
      const seed2 = ((i * 53 + 29) % 89) / 89;
      const seed3 = ((i * 71 + 7) % 83) / 83;
      const size = Number((2 + seed2 * 3.5).toFixed(1));
      const opacity = Number((0.28 + seed3 * 0.48).toFixed(2));
      const swayPx = Math.round((seed1 - 0.5) * 76);
      const durationSec = Number((9.5 + (1 - seed2) * 8.5).toFixed(1));
      const delaySec = Number((-seed3 * durationSec).toFixed(1));
      return {
        left: `${Number((2 + seed1 * 96).toFixed(1))}%`,
        size,
        opacity,
        sway: `${swayPx}px`,
        duration: `${durationSec}s`,
        delay: `${delaySec}s`,
        blur: size >= 4.5 ? 0.6 : 0,
      };
    });
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden bg-black"
    >
      {/* Subtle winter moonlit frost aura */}
      {winterTheme && (
        <div
          className="absolute inset-0 transition-opacity duration-1000 ease-out"
          style={{
            background:
              'radial-gradient(ellipse 85% 48% at 50% 0%, rgba(178, 216, 255, 0.11) 0%, rgba(132, 184, 248, 0.04) 45%, rgba(0, 0, 0, 0) 80%)',
          }}
        />
      )}

      {/* Subtle Christmas pine & candlelight corner glow (Dec 20 - Dec 31) */}
      {christmasTheme && (
        <div
          className="absolute inset-0 transition-opacity duration-1000 ease-out"
          style={{
            background:
              'radial-gradient(circle 420px at 8% 100%, rgba(35, 117, 81, 0.14) 0%, rgba(0, 0, 0, 0) 70%), radial-gradient(circle 420px at 92% 100%, rgba(224, 71, 46, 0.12) 0%, rgba(0, 0, 0, 0) 70%)',
          }}
        />
      )}

      {/* Subtle spring pastel Easter aura (April) */}
      {easterTheme && (
        <div
          className="absolute inset-0 transition-opacity duration-1000 ease-out"
          style={{
            background:
              'radial-gradient(circle 480px at 14% 88%, rgba(167, 243, 208, 0.09) 0%, rgba(0, 0, 0, 0) 70%), radial-gradient(circle 480px at 86% 20%, rgba(244, 182, 226, 0.10) 0%, rgba(0, 0, 0, 0) 70%), radial-gradient(circle 420px at 84% 90%, rgba(253, 224, 138, 0.08) 0%, rgba(0, 0, 0, 0) 70%)',
          }}
        />
      )}

      {/* Warm sunlit summer beach aura (Jun 21 - Sep 22) */}
      {summerTheme && (
        <div
          className="absolute inset-0 transition-opacity duration-1000 ease-out"
          style={{
            background:
              'radial-gradient(circle 520px at 82% 8%, rgba(255, 209, 107, 0.14) 0%, rgba(255, 168, 76, 0.04) 45%, rgba(0, 0, 0, 0) 74%), radial-gradient(ellipse 90% 35% at 50% 100%, rgba(56, 189, 184, 0.11) 0%, rgba(230, 184, 106, 0.06) 45%, rgba(0, 0, 0, 0) 80%)',
          }}
        />
      )}

      {/* Spooky Halloween twilight & jack-o'-lantern glow (Oct 20 - Nov 10) */}
      {halloweenTheme && (
        <div
          className="absolute inset-0 transition-opacity duration-1000 ease-out"
          style={{
            background:
              'radial-gradient(ellipse 80% 42% at 50% 0%, rgba(139, 92, 246, 0.13) 0%, rgba(88, 28, 135, 0.04) 50%, rgba(0, 0, 0, 0) 80%), radial-gradient(circle 420px at 12% 95%, rgba(249, 115, 22, 0.14) 0%, rgba(0, 0, 0, 0) 70%), radial-gradient(circle 420px at 88% 95%, rgba(249, 115, 22, 0.14) 0%, rgba(0, 0, 0, 0) 70%)',
          }}
        />
      )}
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

      {/* Gentle winter snowfall (hidden during conversations and video playback) */}
      {winterTheme &&
        showSnowfall &&
        snowflakes.map((flake, i) => {
          const isFestiveGold = christmasTheme && i % 7 === 0;
          return (
            <span
              key={`snow-${i}`}
              className="snow-particle absolute top-0 rounded-full"
              style={
                {
                  left: flake.left,
                  width: flake.size,
                  height: flake.size,
                  backgroundColor: isFestiveGold ? '#FFE5A3' : '#EDF6FF',
                  boxShadow: isFestiveGold
                    ? '0 0 7px rgba(255, 209, 107, 0.65)'
                    : flake.size >= 4
                      ? '0 0 6px rgba(215, 236, 255, 0.55)'
                      : undefined,
                  filter: flake.blur > 0 ? `blur(${flake.blur}px)` : undefined,
                  '--snow-opacity': flake.opacity,
                  '--snow-sway': flake.sway,
                  animation: `snow-fall ${flake.duration} linear ${flake.delay} infinite`,
                } as CSSProperties
              }
            />
          );
        })}
    </div>
  );
}
