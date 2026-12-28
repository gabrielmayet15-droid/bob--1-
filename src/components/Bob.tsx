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

              {/* Subtle tint for Pro lenses */}
              <linearGradient id={lensGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFE094" stopOpacity="0.16" />
                <stop offset="50%" stopColor="#FFD16B" stopOpacity="0.02" />
                <stop offset="100%" stopColor="#FFD16B" stopOpacity="0.08" />
              </linearGradient>

              <clipPath id={sphereClipId}>
                <circle cx={SPHERE_CENTER} cy={SPHERE_CENTER} r={SPHERE_RADIUS} />
              </clipPath>
            </defs>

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
          </svg>
        </div>
      </div>
    </div>
  );
}
