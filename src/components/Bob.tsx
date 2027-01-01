import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { BobMode, BobMood } from '../types';
import { computeEyeTargetOffset } from '../utils/bobLogic';

interface BobProps {
  mood: BobMood;
  mode: BobMode;
  /** Rendered diameter of the outer square stage (sphere fills ~68% so orbits/sparks fit) */
  size?: number;
  /** Plays first-load reveal: black screen -> eyes open -> body fades in */
  intro?: boolean;
  /** Increment to trigger a tiny rhythmic bounce while reply text streams */
  talkPulse?: number;
  /** Increment to trigger small paper pages flying into Bob when a file is attached */
  ingestBurst?: number;
  /** Optional callback invoked when Bob lands from a Pro spin jump or happy hop */
  onLand?: () => void;
  /** Optional className on root wrapper */
  className?: string;
  /** Renders Bob wearing a festive Santa hat */
  christmasTheme?: boolean;
  /** Renders Bob relaxing on a beach deckchair */
  summerTheme?: boolean;
  /** Renders Bob wearing bunny ears for Easter */
  easterTheme?: boolean;
  /** Renders Bob trying to get out of a carved pumpkin */
  halloweenTheme?: boolean;
}

const SPHERE_RADIUS = 68;
const SPHERE_CENTER = 100;
const SPHERE_DIAMETER = SPHERE_RADIUS * 2; // 136
// Requested proportions: width ~9.5%, height ~22%, set ~15% left/right of centre
const EYE_W = SPHERE_DIAMETER * 0.095; // ~12.92
const EYE_H = SPHERE_DIAMETER * 0.22; // ~29.92
const EYE_OFFSET_X = SPHERE_DIAMETER * 0.15; // ~20.4
const LEFT_EYE_X = SPHERE_CENTER - EYE_OFFSET_X; // 79.6
const RIGHT_EYE_X = SPHERE_CENTER + EYE_OFFSET_X; // 120.4
const EYE_CENTER_Y = 95;

const SPARK_SPECS = [
  { angle: -155, dist: 92, size: 5, delay: 0 },
  { angle: -120, dist: 102, size: 4, delay: 20 },
  { angle: -85, dist: 96, size: 6, delay: 10 },
  { angle: -48, dist: 100, size: 4, delay: 30 },
  { angle: -15, dist: 94, size: 5, delay: 15 },
  { angle: 18, dist: 92, size: 4, delay: 25 },
  { angle: 52, dist: 88, size: 5, delay: 5 },
  { angle: 132, dist: 90, size: 5, delay: 20 },
  { angle: 165, dist: 94, size: 4, delay: 10 },
];

const FLY_PAGE_SPECS = [
  { x: '-115px', y: '88px', rot: '-26deg', delay: '0ms' },
  { x: '95px', y: '96px', rot: '22deg', delay: '65ms' },
  { x: '-36px', y: '124px', rot: '-12deg', delay: '120ms' },
];

export function Bob({
  mood,
  mode,
  size = 240,
  intro = false,
  talkPulse = 0,
  ingestBurst = 0,
  onLand,
  className = '',
  christmasTheme = false,
  summerTheme = false,
  easterTheme = false,
  halloweenTheme = false,
}: BobProps) {
  const uid = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prevModeRef = useRef<BobMode>(mode);
  const onLandRef = useRef(onLand);
  onLandRef.current = onLand;

  const isPro = mode === 'pro';

  // Eye reveal intro state (eyes open first, then sphere fades in)
  const [eyesOpenIntro, setEyesOpenIntro] = useState(!intro);
  const [bodyVisibleIntro, setBodyVisibleIntro] = useState(!intro);

  // Periodic natural blink in idle/listening states
  const [isBlinking, setIsBlinking] = useState(false);

  // Cursor-following eye target
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });

  // One-shot animation triggers
  const [proBurstKey, setProBurstKey] = useState(0);
  const [showProAnim, setShowProAnim] = useState(false);
  const [happyHopKey, setHappyHopKey] = useState(0);
  const [talkAnimKey, setTalkAnimKey] = useState(0);
  const [ingestKey, setIngestKey] = useState(0);
  const [showIngest, setShowIngest] = useState(false);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // Intro reveal sequence: black -> eyes open -> body fades in
  useEffect(() => {
    if (!intro) {
      setEyesOpenIntro(true);
      setBodyVisibleIntro(true);
      return;
    }
    const eyesTimer = window.setTimeout(() => setEyesOpenIntro(true), reducedMotion ? 40 : 260);
    const bodyTimer = window.setTimeout(() => setBodyVisibleIntro(true), reducedMotion ? 80 : 680);
    return () => {
      window.clearTimeout(eyesTimer);
      window.clearTimeout(bodyTimer);
    };
  }, [intro, reducedMotion]);

  // Natural blinking every 3 to 6 seconds when idle or listening
  useEffect(() => {
    if (mood !== 'idle' && mood !== 'listening') {
      setIsBlinking(false);
      return;
    }
    let blinkTimeout: number | undefined;
    let closeTimeout: number | undefined;

    const scheduleBlink = () => {
      const delay = 3000 + Math.random() * 3000;
      blinkTimeout = window.setTimeout(() => {
        setIsBlinking(true);
        closeTimeout = window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 145);
      }, delay);
    };

    scheduleBlink();
    return () => {
      if (blinkTimeout) window.clearTimeout(blinkTimeout);
      if (closeTimeout) window.clearTimeout(closeTimeout);
    };
  }, [mood]);

  // Pointer eye tracking (subtle and calm)
  useEffect(() => {
    if (mood === 'listening') {
      setEyeOffset({ x: 0, y: 6.8 });
      return;
    }
    if (mood === 'thinking') {
      setEyeOffset({ x: 1.5, y: -9.5 });
      return;
    }
    if (mood === 'sleepy' || mood === 'happy' || mood === 'unsure') {
      setEyeOffset({ x: 0, y: 0 });
      return;
    }

    const handlePointerMove = (e: PointerEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setEyeOffset(computeEyeTargetOffset(rect, { x: e.clientX, y: e.clientY }, false, 8.8, 7.2));
    };

    const handlePointerLeave = () => {
      setEyeOffset({ x: 0, y: 0 });
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [mood]);

  // Trigger Pro transformation jump + spin + glasses drop + sparks
  useEffect(() => {
    if (prevModeRef.current !== mode) {
      prevModeRef.current = mode;
      if (mode === 'pro') {
        setProBurstKey((k) => k + 1);
        setShowProAnim(true);
        const landTimer = window.setTimeout(() => onLandRef.current?.(), reducedMotion ? 120 : 540);
        const doneTimer = window.setTimeout(() => setShowProAnim(false), reducedMotion ? 200 : 980);
        return () => {
          window.clearTimeout(landTimer);
          window.clearTimeout(doneTimer);
        };
      }
      setShowProAnim(false);
    }
  }, [mode, reducedMotion]);

  // Happy hop when mood enters happy
  useEffect(() => {
    if (mood === 'happy' && !reducedMotion) {
      setHappyHopKey((k) => k + 1);
      const timer = window.setTimeout(() => onLandRef.current?.(), 430);
      return () => window.clearTimeout(timer);
    }
  }, [mood, reducedMotion]);

  // Talking pulse bounce synced to incoming stream tokens
  useEffect(() => {
    if (talkPulse > 0 && mood === 'talking' && !reducedMotion) {
      setTalkAnimKey(talkPulse);
    }
  }, [talkPulse, mood, reducedMotion]);

  // File ingest flying pages into Bob
  useEffect(() => {
    if (ingestBurst > 0) {
      setIngestKey(ingestBurst);
      setShowIngest(true);
      const timer = window.setTimeout(() => setShowIngest(false), 760);
      return () => window.clearTimeout(timer);
    }
  }, [ingestBurst]);

  // Determine active wrapper motion class
  let motionClass = '';
  let motionKey = 'static';
  if (showProAnim && !reducedMotion) {
    motionClass = 'bob-animate-pro';
    motionKey = `pro-${proBurstKey}`;
  } else if (mood === 'happy' && happyHopKey > 0 && !reducedMotion) {
    motionClass = 'bob-animate-hop';
    motionKey = `happy-${happyHopKey}`;
  } else if (mood === 'unsure' && !reducedMotion) {
    motionClass = 'bob-animate-unsure';
    motionKey = 'unsure';
  } else if (mood === 'talking' && talkAnimKey > 0 && !reducedMotion) {
    motionClass = 'bob-animate-talk';
    motionKey = `talk-${talkAnimKey}`;
  } else if (mood === 'idle' && bodyVisibleIntro && !reducedMotion) {
    motionClass = 'bob-animate-breathe';
    motionKey = 'idle';
  }

  const leanTransform =
    mood === 'listening' && !showProAnim && !reducedMotion
      ? 'translateY(5px) scale(1.03, 0.98)'
      : mood === 'sleepy'
        ? 'translateY(4px) scale(1.02, 0.96)'
        : 'translateY(0px) scale(1, 1)';

  // Eye shape calculations
  const eyeColor = isPro ? '#FFE094' : '#FFF7EB';
  const showClosedBlink = isBlinking || !eyesOpenIntro;
  const eyeScaleY = showClosedBlink
    ? 0.08
    : mood === 'sleepy'
      ? 0.09
      : mood === 'unsure'
        ? 0.44
        : mood === 'listening'
          ? 1.07
          : mood === 'thinking'
            ? 0.92
            : 1;

  const eyeScaleX = mood === 'unsure' ? 1.06 : mood === 'sleepy' ? 1.12 : 1;

  const sphereGradientId = `bob-sphere-${uid}`;
  const rimGradientId = `bob-rim-${uid}`;
  const haloGradientId = `bob-halo-${uid}`;
  const highlightBlurId = `bob-hl-${uid}`;
  const eyeGlowId = `bob-eglow-${uid}`;
  const sphereClipId = `bob-clip-${uid}`;
  const lensGradId = `bob-lens-${uid}`;
  const hatGradId = `bob-hat-${uid}`;
  const hatTrimGradId = `bob-hat-trim-${uid}`;

  // Glasses spring positioning inside viewBox
  const glassesOffsetX = eyeOffset.x * 0.45;
  const glassesOffsetY = eyeOffset.y * 0.45;

  return (
    <div
      ref={containerRef}
      data-testid="bob-character"
      data-mood={mood}
      data-mode={mode}
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center select-none pointer-events-none ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Ambient soft glow halo behind Bob */}
      <div
        className="absolute inset-0 rounded-full transition-opacity duration-700"
        style={{
          opacity: bodyVisibleIntro ? 1 : 0,
          background: isPro
            ? 'radial-gradient(circle, rgba(255,209,107,0.22) 0%, rgba(255,209,107,0.06) 44%, rgba(0,0,0,0) 70%)'
            : 'radial-gradient(circle, rgba(247,107,69,0.34) 0%, rgba(199,43,31,0.12) 45%, rgba(0,0,0,0) 72%)',
          transform: 'scale(1.38)',
        }}
      />

      {/* Flying paper pages when file is added */}
      {showIngest && !reducedMotion && (
        <div key={`ingest-${ingestKey}`} className="absolute inset-0 z-20 pointer-events-none">
          {FLY_PAGE_SPECS.map((spec, idx) => (
            <svg
              key={idx}
              viewBox="0 0 24 30"
              className="bob-fly-page absolute left-1/2 top-1/2 w-6 h-8 -ml-3 -mt-4"
              style={
                {
                  '--fly-x': spec.x,
                  '--fly-y': spec.y,
                  '--fly-rot': spec.rot,
                  animation: `bob-file-fly 640ms cubic-bezier(0.22, 0.9, 0.32, 1) ${spec.delay} forwards`,
                } as CSSProperties
              }
            >
              <rect
                x="1"
                y="1"
                width="22"
                height="28"
                rx="3"
                fill="#F5F2EC"
                stroke={isPro ? '#FFD16B' : '#E0472E'}
                strokeWidth="1.2"
              />
              <line x1="6" y1="9" x2="18" y2="9" stroke="#8C8C92" strokeWidth="1.6" strokeLinecap="round" />
              <line x1="6" y1="14" x2="16" y2="14" stroke="#8C8C92" strokeWidth="1.6" strokeLinecap="round" />
              <line x1="6" y1="19" x2="14" y2="19" stroke="#8C8C92" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          ))}
        </div>
      )}

      {/* Gold spark burst when switching into Pro */}
      {showProAnim && !reducedMotion && (
        <div key={`sparks-${proBurstKey}`} className="absolute inset-0 z-20 pointer-events-none">
          {SPARK_SPECS.map((spark, i) => (
            <span
              key={i}
              className="bob-spark-particle absolute left-1/2 top-1/2 rounded-full bg-[#FFD16B]"
              style={
                {
                  width: spark.size,
                  height: spark.size,
                  boxShadow: '0 0 10px rgba(255,209,107,0.9)',
                  '--spark-angle': `${spark.angle}deg`,
                  '--spark-dist': `${spark.dist * (size / 240)}px`,
                  animation: `bob-spark 560ms cubic-bezier(0.16, 1, 0.3, 1) ${280 + spark.delay}ms forwards`,
                  opacity: 0,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Thinking ring & orbiting dots */}
      {mood === 'thinking' && (
        <div className="absolute inset-0 pointer-events-none">
          <svg
            viewBox="0 0 200 200"
            className="w-full h-full bob-animate-arc"
            style={{ opacity: 0.78 }}
          >
            <circle
              cx="100"
              cy="100"
              r="84"
              fill="none"
              stroke={isPro ? '#FFD16B' : '#FF9ECC'}
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeDasharray="68 460"
            />
          </svg>
          <svg
            viewBox="0 0 200 200"
            className="absolute inset-0 w-full h-full bob-animate-orbit"
          >
            <circle cx="100" cy="14" r="3.6" fill={isPro ? '#FFE094' : '#FFF7EB'} opacity="0.95" />
            <circle cx="174" cy="143" r="2.7" fill={isPro ? '#FFD16B' : '#FFBD8C'} opacity="0.72" />
            <circle cx="26" cy="143" r="2.1" fill={isPro ? '#FFD16B' : '#FF9ECC'} opacity="0.52" />
          </svg>
        </div>
      )}

      {/* Bob leaning / breathing / jumping container */}
      <div
        className="w-full h-full transition-transform duration-300 ease-out"
        style={{ transform: leanTransform }}
      >
        <div key={motionKey} className={`w-full h-full ${motionClass}`}>
          <svg
            viewBox="0 0 200 200"
            className="w-full h-full overflow-visible"
          >
            <defs>
              {/* Main sphere gradient */}
              {isPro ? (
                <radialGradient id={sphereGradientId} cx="32%" cy="27%" r="74%" fx="30%" fy="25%">
                  <stop offset="0%" stopColor="#575761" />
                  <stop offset="36%" stopColor="#212129" />
                  <stop offset="86%" stopColor="#0D0D13" />
                  <stop offset="100%" stopColor="#08080D" />
                </radialGradient>
              ) : (
                <radialGradient id={sphereGradientId} cx="32%" cy="26%" r="74%" fx="29%" fy="23%">
                  <stop offset="0%" stopColor="#FFBD8C" />
                  <stop offset="28%" stopColor="#F76B45" />
                  <stop offset="68%" stopColor="#C72B1F" />
                  <stop offset="100%" stopColor="#5C0A17" />
                </radialGradient>
              )}

              {/* Rim light gradient strongest along bottom */}
              <linearGradient id={rimGradientId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={isPro ? '#FFD16B' : '#FF9ECC'} stopOpacity={isPro ? '0.28' : '0.06'} />
                <stop offset="56%" stopColor={isPro ? '#FFD16B' : '#FF9ECC'} stopOpacity={isPro ? '0.32' : '0.16'} />
                <stop offset="100%" stopColor={isPro ? '#FFD16B' : '#FF9ECC'} stopOpacity={isPro ? '0.92' : '0.78'} />
              </linearGradient>

              {/* Soft outer SVG halo */}
              <radialGradient id={haloGradientId} cx="50%" cy="50%" r="50%">
                <stop offset="62%" stopColor={isPro ? '#FFD16B' : '#E0472E'} stopOpacity={isPro ? '0.22' : '0.34'} />
                <stop offset="100%" stopColor={isPro ? '#FFD16B' : '#E0472E'} stopOpacity="0" />
              </radialGradient>

              {/* Upper-left specular blur */}
              <filter id={highlightBlurId} x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="5.2" />
              </filter>

              {/* Soft eye glow */}
              <filter id={eyeGlowId} x="-80%" y="-80%" width="260%" height="260%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              {/* Subtle tint for Pro lenses (darker sun-tint in summer) */}
              <linearGradient id={lensGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={summerTheme ? '#181822' : '#FFE094'} stopOpacity={summerTheme ? '0.82' : '0.16'} />
                <stop offset="50%" stopColor={summerTheme ? '#0B0B10' : '#FFD16B'} stopOpacity={summerTheme ? '0.78' : '0.02'} />
                <stop offset="100%" stopColor={summerTheme ? '#1E1A12' : '#FFD16B'} stopOpacity={summerTheme ? '0.86' : '0.08'} />
              </linearGradient>

              <clipPath id={sphereClipId}>
                <circle cx={SPHERE_CENTER} cy={SPHERE_CENTER} r={SPHERE_RADIUS} />
              </clipPath>

              {/* Christmas Santa hat gradients */}
              <linearGradient id={hatGradId} x1="15%" y1="10%" x2="85%" y2="95%">
                <stop offset="0%" stopColor="#FF5B45" />
                <stop offset="52%" stopColor="#D42C22" />
                <stop offset="100%" stopColor="#7C1119" />
              </linearGradient>
              <linearGradient id={hatTrimGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="65%" stopColor="#EEF5FF" />
                <stop offset="100%" stopColor="#C8D9EE" />
              </linearGradient>
            </defs>

            {/* Beach deckchair behind/under Bob (Summer) */}
            {summerTheme && (
              <g
                style={{
                  opacity: bodyVisibleIntro ? 1 : 0,
                  transition: 'opacity 620ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                {/* Wooden backrest frame & legs */}
                <line x1="48" y1="36" x2="36" y2="178" stroke="#B67A44" strokeWidth="6.5" strokeLinecap="round" />
                <line x1="152" y1="36" x2="164" y2="178" stroke="#B67A44" strokeWidth="6.5" strokeLinecap="round" />
                <line x1="38" y1="138" x2="160" y2="180" stroke="#966131" strokeWidth="5.5" strokeLinecap="round" />
                <line x1="162" y1="138" x2="40" y2="180" stroke="#966131" strokeWidth="5.5" strokeLinecap="round" />

                {/* Striped canvas sling behind Bob */}
                <path
                  d="M 50 44 L 150 44 L 156 146 Q 100 162 44 146 Z"
                  fill="#2AB7CA"
                />
                <path d="M 67 44 L 83 44 L 85 152 L 66 150 Z" fill="#FFF7EB" opacity="0.92" />
                <path d="M 100 44 L 116 44 L 116 154 L 100 154 Z" fill="#FFF7EB" opacity="0.92" />
                <path d="M 133 44 L 146 44 L 151 147 L 134 150 Z" fill="#FFF7EB" opacity="0.92" />

                {/* Wooden armrests */}
                <rect x="26" y="128" width="38" height="7" rx="3.5" fill="#C9894E" />
                <rect x="136" y="128" width="38" height="7" rx="3.5" fill="#C9894E" />
              </g>
            )}

              {/* Halloween pumpkin back rim & propped lid (behind Bob) */}
              {halloweenTheme && (
                <g
                  style={{
                    opacity: bodyVisibleIntro ? 1 : 0,
                    transition: 'opacity 620ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  {/* Propped-open pumpkin lid off to the right */}
                  <g transform="translate(148, 92) rotate(28)">
                    <path d="M-20 8 Q0 -6 20 8 Q0 14 -20 8 Z" fill="#C2410C" />
                    <path d="M-4 -2 C-3 -12 3 -14 6 -16 L9 -11 C5 -9 3 -5 3 1 Z" fill="#4D7C0F" />
                  </g>
                  {/* Dark hollow interior behind Bob */}
                  <ellipse cx="100" cy="124" rx="54" ry="15" fill="#230C04" />
                </g>
              )}

              {/* Easter bunny ears */}
            {easterTheme && (
              <g
                style={{
                  opacity: bodyVisibleIntro ? 1 : 0,
                  transition: 'opacity 620ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                {/* Left bunny ear */}
                <g transform="translate(76, 22) rotate(-14)">
                  <ellipse cx="0" cy="-14" rx="10.5" ry="26" fill="#FFFDF9" />
                  <ellipse cx="0.5" cy="-13" rx="5.5" ry="18" fill="#F9B8D0" />
                </g>

                {/* Right bunny ear (slight playful droop at the tip) */}
                <g transform="translate(124, 22) rotate(14)">
                  <ellipse cx="0" cy="-14" rx="10.5" ry="26" fill="#FFFDF9" />
                  <ellipse cx="-0.5" cy="-13" rx="5.5" ry="18" fill="#F9B8D0" />
                </g>
              </g>
            )}

            {/* Sphere body + rim + highlight (fades in after eyes during intro) */}
            <g
              style={{
                opacity: bodyVisibleIntro ? 1 : 0,
                transition: 'opacity 620ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              <circle cx={SPHERE_CENTER} cy={SPHERE_CENTER} r="88" fill={`url(#${haloGradientId})`} />

              <circle
                cx={SPHERE_CENTER}
                cy={SPHERE_CENTER}
                r={SPHERE_RADIUS}
                fill={`url(#${sphereGradientId})`}
              />

              {/* Bottom-weighted rim light clipped neatly inside sphere */}
              <g clipPath={`url(#${sphereClipId})`}>
                <circle
                  cx={SPHERE_CENTER}
                  cy={SPHERE_CENTER - 2.6}
                  r={SPHERE_RADIUS + 1.2}
                  fill="none"
                  stroke={`url(#${rimGradientId})`}
                  strokeWidth={isPro ? 4.2 : 5.5}
                />
                <circle
                  cx={SPHERE_CENTER}
                  cy={SPHERE_CENTER}
                  r={SPHERE_RADIUS - 0.8}
                  fill="none"
                  stroke={isPro ? '#FFD16B' : '#FF9ECC'}
                  strokeOpacity={isPro ? 0.42 : 0.24}
                  strokeWidth={isPro ? 1.5 : 1.1}
                />
              </g>

              {/* Small blurred white highlight at upper left */}
              <ellipse
                cx="73"
                cy="62"
                rx="13"
                ry="8.5"
                transform="rotate(-28 73 62)"
                fill="#FFFFFF"
                opacity={isPro ? 0.28 : 0.46}
                filter={`url(#${highlightBlurId})`}
              />
            </g>

            {/* Eyes group — moves gently toward pointer / input / up when thinking */}
            <g
              filter={`url(#${eyeGlowId})`}
              style={{
                transform: `translate(${eyeOffset.x}px, ${eyeOffset.y}px)`,
                transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {mood === 'happy' ? (
                <>
                  <path
                    d={`M ${LEFT_EYE_X - 9.5} ${EYE_CENTER_Y + 6} Q ${LEFT_EYE_X} ${EYE_CENTER_Y - 8.5} ${LEFT_EYE_X + 9.5} ${EYE_CENTER_Y + 6}`}
                    fill="none"
                    stroke={eyeColor}
                    strokeWidth="5.8"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M ${RIGHT_EYE_X - 9.5} ${EYE_CENTER_Y + 6} Q ${RIGHT_EYE_X} ${EYE_CENTER_Y - 8.5} ${RIGHT_EYE_X + 9.5} ${EYE_CENTER_Y + 6}`}
                    fill="none"
                    stroke={eyeColor}
                    strokeWidth="5.8"
                    strokeLinecap="round"
                  />
                </>
              ) : (
                <>
                  {/* Left eye capsule */}
                  <g
                    style={{
                      transformOrigin: `${LEFT_EYE_X}px ${EYE_CENTER_Y}px`,
                      transform: `scale(${eyeScaleX}, ${isPro && !showClosedBlink && mood !== 'sleepy' && mood !== 'unsure' ? eyeScaleY * 0.88 : eyeScaleY})`,
                      transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    <rect
                      x={LEFT_EYE_X - EYE_W / 2}
                      y={EYE_CENTER_Y - EYE_H / 2}
                      width={EYE_W}
                      height={EYE_H}
                      rx={EYE_W / 2}
                      ry={EYE_W / 2}
                      fill={eyeColor}
                    />
                  </g>

                  {/* Right eye capsule */}
                  <g
                    style={{
                      transformOrigin: `${RIGHT_EYE_X}px ${EYE_CENTER_Y}px`,
                      transform: `scale(${eyeScaleX}, ${isPro && !showClosedBlink && mood !== 'sleepy' && mood !== 'unsure' ? eyeScaleY * 0.88 : eyeScaleY})`,
                      transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    <rect
                      x={RIGHT_EYE_X - EYE_W / 2}
                      y={EYE_CENTER_Y - EYE_H / 2}
                      width={EYE_W}
                      height={EYE_H}
                      rx={EYE_W / 2}
                      ry={EYE_W / 2}
                      fill={eyeColor}
                    />
                  </g>
                </>
              )}
            </g>

            {/* Summer sunglasses for regular Bob */}
            {summerTheme && !isPro && (
              <g
                style={{
                  transform: `translate(${glassesOffsetX}px, ${glassesOffsetY}px)`,
                  opacity: bodyVisibleIntro ? 1 : 0,
                  transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease',
                }}
              >
                {/* Left dark lens */}
                <rect
                  x={LEFT_EYE_X - 22}
                  y={EYE_CENTER_Y - 14.5}
                  width="38"
                  height="28"
                  rx="11"
                  fill="#12141C"
                  fillOpacity="0.88"
                  stroke="#2A2B36"
                  strokeWidth="2.4"
                />
                {/* Right dark lens */}
                <rect
                  x={RIGHT_EYE_X - 16}
                  y={EYE_CENTER_Y - 14.5}
                  width="38"
                  height="28"
                  rx="11"
                  fill="#12141C"
                  fillOpacity="0.88"
                  stroke="#2A2B36"
                  strokeWidth="2.4"
                />
                {/* Bridge & brow bar */}
                <path
                  d={`M ${LEFT_EYE_X + 16} ${EYE_CENTER_Y - 4} Q 100 ${EYE_CENTER_Y - 7} ${RIGHT_EYE_X - 16} ${EYE_CENTER_Y - 4}`}
                  fill="none"
                  stroke="#2A2B36"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                {/* Temple arms */}
                <line
                  x1={LEFT_EYE_X - 22}
                  y1={EYE_CENTER_Y - 6}
                  x2={LEFT_EYE_X - 33}
                  y2={EYE_CENTER_Y - 9}
                  stroke="#2A2B36"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <line
                  x1={RIGHT_EYE_X + 22}
                  y1={EYE_CENTER_Y - 6}
                  x2={RIGHT_EYE_X + 33}
                  y2={EYE_CENTER_Y - 9}
                  stroke="#2A2B36"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                {/* Crisp sunlight reflection glint */}
                <path
                  d={`M ${LEFT_EYE_X - 14} ${EYE_CENTER_Y - 8} L ${LEFT_EYE_X - 4} ${EYE_CENTER_Y - 8} L ${LEFT_EYE_X - 11} ${EYE_CENTER_Y + 4} L ${LEFT_EYE_X - 18} ${EYE_CENTER_Y + 4} Z`}
                  fill="#FFF7EB"
                  opacity="0.22"
                />
                <path
                  d={`M ${RIGHT_EYE_X - 8} ${EYE_CENTER_Y - 8} L ${RIGHT_EYE_X + 2} ${EYE_CENTER_Y - 8} L ${RIGHT_EYE_X - 5} ${EYE_CENTER_Y + 4} L ${RIGHT_EYE_X - 12} ${EYE_CENTER_Y + 4} Z`}
                  fill="#FFF7EB"
                  opacity="0.22"
                />
              </g>
            )}

            {/* Round gold glasses for Bob Pro */}
            {isPro && (
              <g
                key={`glasses-${proBurstKey}`}
                className={showProAnim && !reducedMotion ? 'bob-animate-glasses-drop' : ''}
                style={{
                  transform: `translate(${glassesOffsetX}px, ${glassesOffsetY}px)`,
                  opacity: bodyVisibleIntro ? 1 : 0,
                  transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease',
                }}
              >
                {/* Left lens */}
                <circle
                  cx={LEFT_EYE_X - 2.5}
                  cy={EYE_CENTER_Y}
                  r="20.5"
                  fill={`url(#${lensGradId})`}
                  stroke="#FFD16B"
                  strokeWidth="2.8"
                />
                {/* Right lens */}
                <circle
                  cx={RIGHT_EYE_X + 2.5}
                  cy={EYE_CENTER_Y}
                  r="20.5"
                  fill={`url(#${lensGradId})`}
                  stroke="#FFD16B"
                  strokeWidth="2.8"
                />
                {/* Center bridge */}
                <path
                  d={`M ${LEFT_EYE_X + 18} ${EYE_CENTER_Y - 1} Q 100 ${EYE_CENTER_Y - 6} ${RIGHT_EYE_X - 18} ${EYE_CENTER_Y - 1}`}
                  fill="none"
                  stroke="#FFD16B"
                  strokeWidth="2.7"
                  strokeLinecap="round"
                />
                {/* Subtle arm temples */}
                <line
                  x1={LEFT_EYE_X - 23}
                  y1={EYE_CENTER_Y - 3}
                  x2={LEFT_EYE_X - 33}
                  y2={EYE_CENTER_Y - 6.5}
                  stroke="#FFD16B"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  opacity="0.72"
                />
                <line
                  x1={RIGHT_EYE_X + 23}
                  y1={EYE_CENTER_Y - 3}
                  x2={RIGHT_EYE_X + 33}
                  y2={EYE_CENTER_Y - 6.5}
                  stroke="#FFD16B"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  opacity="0.72"
                />
                {/* Tiny specular glint on lenses */}
                <path
                  d={`M ${LEFT_EYE_X - 13.5} ${EYE_CENTER_Y - 9.5} Q ${LEFT_EYE_X - 9.5} ${EYE_CENTER_Y - 13.5} ${LEFT_EYE_X - 5.5} ${EYE_CENTER_Y - 12.5}`}
                  fill="none"
                  stroke="#FFF7EB"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  opacity="0.52"
                />
                <path
                  d={`M ${RIGHT_EYE_X - 8.5} ${EYE_CENTER_Y - 9.5} Q ${RIGHT_EYE_X - 4.5} ${EYE_CENTER_Y - 13.5} ${RIGHT_EYE_X - 0.5} ${EYE_CENTER_Y - 12.5}`}
                  fill="none"
                  stroke="#FFF7EB"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  opacity="0.52"
                />
              </g>
            )}

            {/* Festive Santa hat (Dec 20 - Jan 1) */}
            {christmasTheme && (
              <g
                style={{
                  opacity: bodyVisibleIntro ? 1 : 0,
                  transition: 'opacity 620ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                {/* Soft contact shadow on Bob's forehead */}
                <path
                  d="M 58 47 Q 100 32 142 44"
                  fill="none"
                  stroke="#000000"
                  strokeOpacity="0.28"
                  strokeWidth="6"
                  strokeLinecap="round"
                />

                {/* Red felt cone + drooping tail */}
                <path
                  d="M 60 43 C 64 10 86 -10 112 -8 C 132 -6 144 6 149 20 C 141 21 135 20 131 15 C 127 25 133 34 139 40 Q 100 28 60 43 Z"
                  fill={`url(#${hatGradId})`}
                />

                {/* Subtle highlight along left side of hat */}
                <path
                  d="M 70 32 C 74 12 88 -1 106 -3"
                  fill="none"
                  stroke="#FF9C8A"
                  strokeOpacity="0.45"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />

                {/* Fluffy white fur brim */}
                <path
                  d="M 55 44 C 55 37 64 34 76 34 C 88 30 112 29 124 33 C 136 33 144 36 144 43 C 144 49 136 51 124 49 C 108 45 92 45 76 49 C 64 51 55 50 55 44 Z"
                  fill={`url(#${hatTrimGradId})`}
                />

                {/* Fluffy white pom-pom at the tip */}
                <circle cx="149" cy="21" r="8.5" fill={`url(#${hatTrimGradId})`} />
              </g>
            )}

            {/* Halloween pumpkin front shell + Bob's hands gripping the rim to climb out */}
            {halloweenTheme && (
              <g
                style={{
                  opacity: bodyVisibleIntro ? 1 : 0,
                  transition: 'opacity 620ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                {/* Main pumpkin body covering Bob's lower half */}
                <path
                  d="M 46 122 C 26 132 22 174 44 192 C 62 200 138 200 156 192 C 178 174 174 132 154 122 Q 100 136 46 122 Z"
                  fill="#EA580C"
                />
                {/* Pumpkin ribs */}
                <path
                  d="M 64 127 C 52 146 52 178 66 195"
                  fill="none"
                  stroke="#9A3412"
                  strokeOpacity="0.45"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d="M 100 132 L 100 197"
                  fill="none"
                  stroke="#9A3412"
                  strokeOpacity="0.38"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d="M 136 127 C 148 146 148 178 134 195"
                  fill="none"
                  stroke="#9A3412"
                  strokeOpacity="0.45"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                {/* Warm carved mouth glow on the pumpkin front */}
                <path
                  d="M 72 162 Q 100 176 128 162 L 122 175 L 112 170 L 104 178 L 96 178 L 88 170 L 78 175 Z"
                  fill="#FBBF24"
                  opacity="0.9"
                />
                {/* Top rim highlight */}
                <path
                  d="M 46 122 Q 100 136 154 122"
                  fill="none"
                  stroke="#FB923C"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                {/* Bob's little hands gripping the pumpkin rim to pull himself out */}
                <ellipse
                  cx="62"
                  cy="124"
                  rx="8.5"
                  ry="6"
                  transform="rotate(-10 62 124)"
                  fill={isPro ? '#2B2B35' : '#E0472E'}
                  stroke={isPro ? '#FFD16B' : '#FF9ECC'}
                  strokeOpacity="0.4"
                  strokeWidth="1.2"
                />
                <ellipse
                  cx="138"
                  cy="124"
                  rx="8.5"
                  ry="6"
                  transform="rotate(10 138 124)"
                  fill={isPro ? '#2B2B35' : '#E0472E'}
                  stroke={isPro ? '#FFD16B' : '#FF9ECC'}
                  strokeOpacity="0.4"
                  strokeWidth="1.2"
                />
              </g>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
}
