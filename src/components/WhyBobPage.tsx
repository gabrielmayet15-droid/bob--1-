import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Film, Sparkles } from 'lucide-react';
import type { BobMode, SiteLanguage, ThemePreference } from '../types';
import { getTranslations } from '../utils/i18n';
import { Bob } from './Bob';
import { ChristmasPresents } from './ChristmasPresents';
import { LanguageSelector } from './LanguageSelector';
import { SummerDecor } from './SummerDecor';
import { ThemeSelector } from './ThemeSelector';

interface WhyBobPageProps {
  mode: BobMode;
  language: SiteLanguage;
  onLanguageChange: (lang: SiteLanguage) => void;
  canChooseTheme?: boolean;
  themePreference?: ThemePreference;
  onThemeChange?: (theme: ThemePreference) => void;
  onTalkToBob: () => void;
  scrollToTrailers?: boolean;
  onVideoPlayingChange?: (playing: boolean) => void;
  christmasTheme?: boolean;
  summerTheme?: boolean;
  easterTheme?: boolean;
  halloweenTheme?: boolean;
}

interface VideoItem {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  src: string;
}

const BOB_VIDEOS: readonly VideoItem[] = [
  {
    id: 'trailer-1',
    badge: 'FEATURE 01',
    title: 'Bob: The Trailer',
    subtitle: 'Three letters. Zero fuss. Meet Bob.',
    src: '/videos/Bob_The_Trailer.mp4',
  },
  {
    id: 'trailer-2',
    badge: 'FEATURE 02',
    title: 'Bob 2: An Excellent AI',
    subtitle: 'The sequel. Same Bob, sharper focus.',
    src: '/videos/Bob_2_An_Excellent_AI.mp4',
  },
  {
    id: 'trailer-3',
    badge: 'FEATURE 03',
    title: 'Bob 3: Stuff Bob Can Do',
    subtitle: 'Everyday tasks, handled without the drama.',
    src: '/videos/Bob_3_Stuff_Bob_Can_Do.mp4',
  },
  {
    id: 'trailer-4',
    badge: 'FEATURE 04',
    title: 'Bob 4: The Answer Tournament',
    subtitle: 'Bracket-style clarity. One winner: the answer.',
    src: '/videos/Bob_4_The_Answer_Tournament.mp4',
  },
  {
    id: 'trailer-5',
    badge: 'FEATURE 05',
    title: 'Bob 5: Random Stuff',
    subtitle: 'A few more things Bob can handle on the spot.',
    src: '/videos/Bob_5_Random_Stuff.mp4',
  },
];

const STORY_VIDEOS: readonly VideoItem[] = [
  {
    id: 'story-1',
    badge: 'CHAPTER 01',
    title: 'The Story of Bob 1: The Little Red Light',
    subtitle: 'Where a tiny blink starts the whole thing.',
    src: '/videos/The_Story_of_Bob_1_The_Little_Red_Light.mp4',
  },
  {
    id: 'story-2',
    badge: 'CHAPTER 02',
    title: 'The Story of Bob 2: Why?',
    subtitle: 'One small question that refuses to sit still.',
    src: '/videos/The_Story_of_Bob_2_Why.mp4',
  },
  {
    id: 'story-3',
    badge: 'CHAPTER 03',
    title: 'The Story of Bob 3: The School for Clever Machines',
    subtitle: 'Lessons, circuits, and learning to keep it simple.',
    src: '/videos/The_Story_of_Bob_3_The_School_for_Clever_Machines.mp4',
  },
  {
    id: 'story-4',
    badge: 'CHAPTER 04',
    title: 'The Story of Bob 4: The Very Salty Soup',
    subtitle: 'A kitchen detour with useful consequences.',
    src: '/videos/The_Story_of_Bob_4_The_Very_Salty_Soup.mp4',
  },
  {
    id: 'story-5',
    badge: 'CHAPTER 05',
    title: 'The Story of Bob 5: The Day Bob Became an AI',
    subtitle: 'The final chapter before he started answering you.',
    src: '/videos/The_Story_of_Bob_5_The_Day_Bob_Became_an_AI.mp4',
  },
];

const REAL_STORY_VIDEO: VideoItem = {
  id: 'real-story-1',
  badge: 'REAL STORY',
  title: 'The Real Story of Bob',
  subtitle: 'How it actually happened, from start to finish.',
  src: '/videos/The_Real_Story_of_Bob.mp4',
};

const TRAILER_SECTIONS = [
  {
    id: 'letters',
    title: 'THREE LETTERS. TWO, IF YOU REUSE THE B.',
    caption: 'Compact enough to remember before breakfast.',
  },
  {
    id: 'palindrome',
    title: 'FORWARDS: BOB. BACKWARDS: BOB.',
    caption: 'Symmetry is cheaper than branding.',
  },
  {
    id: 'honest',
    title: 'NO IDEA. LET ME CHECK.',
    caption: 'Honesty first. Search links underneath when available.',
  },
  {
    id: 'five',
    title: 'BOB WANTS YOU HOME BY FIVE.',
    caption: 'Get the answer. Close the laptop. Go outside.',
  },
] as const;

function SectionVisual({
  id,
  mode,
  reusedBLabel,
  liveSearchUnavailableLabel,
  liveSearchUnavailableQuote,
  christmasTheme = false,
  summerTheme = false,
  easterTheme = false,
  halloweenTheme = false,
}: {
  id: (typeof TRAILER_SECTIONS)[number]['id'];
  mode: BobMode;
  reusedBLabel: string;
  liveSearchUnavailableLabel: string;
  liveSearchUnavailableQuote: string;
  christmasTheme?: boolean;
  summerTheme?: boolean;
  easterTheme?: boolean;
  halloweenTheme?: boolean;
}) {
  const isPro = mode === 'pro';
  const accent = isPro ? '#FFD16B' : '#E0472E';

  if (id === 'letters') {
    return (
      <div className="mt-8 flex flex-col items-center gap-3" aria-hidden="true">
        <div className="flex items-center gap-3 sm:gap-4">
          {['B', 'O', 'B'].map((letter, idx) => (
            <div
              key={`${letter}-${idx}`}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center font-bob-trailer text-4xl sm:text-5xl"
              style={{
                backgroundColor: idx === 1 ? '#18181F' : `${accent}1F`,
                color: idx === 1 ? '#F5F2EC' : accent,
                boxShadow:
                  idx === 1
                    ? '0 0 0 1px rgba(245,242,236,0.12)'
                    : `0 0 0 1px ${accent}55`,
              }}
            >
              {letter}
            </div>
          ))}
        </div>
        <svg viewBox="0 0 220 28" className="w-48 sm:w-56 h-7 overflow-visible">
          <path
            d="M 28 2 Q 110 34 192 2"
            fill="none"
            stroke={accent}
            strokeWidth="1.6"
            strokeDasharray="4 4"
            opacity="0.75"
          />
          <text
            x="110"
            y="26"
            textAnchor="middle"
            fill="#8C8C92"
            fontSize="10"
            fontFamily="Archivo, sans-serif"
            letterSpacing="1.2"
          >
            {reusedBLabel}
          </text>
        </svg>
      </div>
    );
  }

  if (id === 'palindrome') {
    return (
      <div className="mt-8 flex items-center justify-center gap-5 sm:gap-7" aria-hidden="true">
        <span className="font-bob-trailer text-3xl sm:text-4xl tracking-widest text-[#F5F2EC]">
          BOB
        </span>
        <div className="relative flex flex-col items-center">
          <Bob mood="idle" mode={mode} size={96} christmasTheme={christmasTheme} summerTheme={summerTheme} easterTheme={easterTheme} halloweenTheme={halloweenTheme} />
          <span
            className="mt-1 h-[1px] w-16 rounded-full"
            style={{ backgroundColor: accent, opacity: 0.65 }}
          />
        </div>
        <span
          className="font-bob-trailer text-3xl sm:text-4xl tracking-widest"
          style={{ color: accent, transform: 'scaleX(-1)' }}
        >
          BOB
        </span>
      </div>
    );
  }

  if (id === 'honest') {
    return (
      <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-5" aria-hidden="true">
        <Bob mood="thinking" mode={mode} size={104} christmasTheme={christmasTheme} summerTheme={summerTheme} easterTheme={easterTheme} halloweenTheme={halloweenTheme} />
        <div
          className="rounded-2xl bg-[#131318] px-5 py-3.5 text-left max-w-[260px]"
          style={{ boxShadow: '0 0 0 1px rgba(245,242,236,0.1)' }}
        >
          <p className="text-xs text-[#8C8C92]">{liveSearchUnavailableLabel}</p>
          <p className="text-sm text-[#F5F2EC] mt-1 leading-snug">
            &ldquo;{liveSearchUnavailableQuote}&rdquo;
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8 flex items-center justify-center gap-6" aria-hidden="true">
      <Bob mood="sleepy" mode={mode} size={96} christmasTheme={christmasTheme} summerTheme={summerTheme} easterTheme={easterTheme} halloweenTheme={halloweenTheme} />
      <div className="flex flex-col items-center gap-1.5">
        <svg viewBox="0 0 80 80" className="w-16 h-16 sm:w-20 sm:h-20">
          <circle
            cx="40"
            cy="40"
            r="34"
            fill="#111116"
            stroke="rgba(245,242,236,0.16)"
            strokeWidth="2"
          />
          {/* 12 / 3 / 6 / 9 ticks */}
          <line x1="40" y1="12" x2="40" y2="17" stroke="#8C8C92" strokeWidth="2" strokeLinecap="round" />
          <line x1="68" y1="40" x2="63" y2="40" stroke="#8C8C92" strokeWidth="2" strokeLinecap="round" />
          <line x1="40" y1="68" x2="40" y2="63" stroke="#8C8C92" strokeWidth="2" strokeLinecap="round" />
          <line x1="12" y1="40" x2="17" y2="40" stroke="#8C8C92" strokeWidth="2" strokeLinecap="round" />
          {/* Minute hand at 12 */}
          <line x1="40" y1="40" x2="40" y2="19" stroke="#F5F2EC" strokeWidth="2.4" strokeLinecap="round" />
          {/* Hour hand pointing right at 5 */}
          <line x1="40" y1="40" x2="50" y2="57" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <circle cx="40" cy="40" r="3" fill={accent} />
        </svg>
        <span className="text-[11px] tabular-nums tracking-[0.16em] text-[#8C8C92]">
          17:00
        </span>
      </div>
    </div>
  );
}

export function WhyBobPage({
  mode,
  language,
  onLanguageChange,
  canChooseTheme = false,
  themePreference = 'auto',
  onThemeChange,
  onTalkToBob,
  scrollToTrailers = false,
  onVideoPlayingChange,
  christmasTheme = false,
  summerTheme = false,
  easterTheme = false,
  halloweenTheme = false,
}: WhyBobPageProps) {
  const isPro = mode === 'pro';
  const accent = isPro ? '#FFD16B' : '#E0472E';
  const rootTranslations = getTranslations(language);
  const t = rootTranslations.whyBob;
  const disclaimer = rootTranslations.chat.disclaimer;
  const scrollWrapRef = useRef<HTMLDivElement | null>(null);
  const trailersSectionRef = useRef<HTMLElement | null>(null);
  const reasonsSectionRef = useRef<HTMLDivElement | null>(null);
  const reasonRefs = useRef<Array<HTMLElement | null>>([]);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const [activeIndex, setActiveIndex] = useState(0);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [scrollSpeed, setScrollSpeed] = useState(1);

  useEffect(() => {
    onVideoPlayingChange?.(playingVideoId !== null);
    return () => {
      onVideoPlayingChange?.(false);
    };
  }, [playingVideoId, onVideoPlayingChange]);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(() => {
    if (scrollToTrailers && trailersSectionRef.current) {
      trailersSectionRef.current.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [scrollToTrailers, reducedMotion]);

  const handleVideoPlay = (activeId: string) => {
    setPlayingVideoId(activeId);
    for (const [id, el] of Object.entries(videoRefs.current)) {
      if (id !== activeId && el && !el.paused) {
        el.pause();
      }
    }
  };

  const renderVideoCard = (video: VideoItem, featured = false) => {
    const isPlaying = playingVideoId === video.id;
    const translated = t.videos[video.id] ?? {
      badge: video.badge,
      title: video.title,
      subtitle: video.subtitle,
    };
    return (
      <article
        key={video.id}
        className={`rounded-3xl bg-[#101015] transition-shadow ${
          featured ? 'p-4 sm:p-6' : 'p-3 sm:p-4'
        }`}
        style={{
          boxShadow: isPlaying
            ? `0 0 0 1px ${accent}99, 0 18px 48px -18px ${accent}44`
            : '0 0 0 1px rgba(245,242,236,0.1)',
        }}
      >
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black">
          <video
            ref={(el) => {
              videoRefs.current[video.id] = el;
            }}
            src={video.src}
            controls
            playsInline
            preload="metadata"
            onPlay={() => handleVideoPlay(video.id)}
            onPause={() => {
              setPlayingVideoId((curr) => (curr === video.id ? null : curr));
            }}
            onEnded={() => {
              setPlayingVideoId((curr) => (curr === video.id ? null : curr));
            }}
            className="w-full h-full object-contain bg-black"
            aria-label={translated.title}
          />
        </div>
        <div className="mt-3.5 px-1 flex items-start justify-between gap-3">
          <div>
            <span
              className="text-[10px] font-mono tracking-[0.18em] uppercase"
              style={{ color: accent }}
            >
              {translated.badge}
            </span>
            <h3
              className={`font-bob-display text-[#F5F2EC] leading-snug mt-0.5 ${
                featured ? 'text-xl sm:text-2xl' : 'text-lg'
              }`}
            >
              {translated.title}
            </h3>
            <p className={`text-[#8C8C92] mt-0.5 ${featured ? 'text-sm' : 'text-xs'}`}>
              {translated.subtitle}
            </p>
          </div>
        </div>
      </article>
    );
  };

  useEffect(() => {
    let rafId: number | null = null;

    const measure = () => {
      rafId = null;
      const centerY = window.innerHeight * 0.52;
      let bestIdx = 0;
      let bestDist = Number.POSITIVE_INFINITY;

      reasonRefs.current.forEach((el, idx) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const elCenter = rect.top + rect.height / 2;
        const dist = Math.abs(elCenter - centerY);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });

      setActiveIndex(bestIdx);

      const listEl = reasonsSectionRef.current;
      if (listEl) {
        const rect = listEl.getBoundingClientRect();
        const progress = Math.max(
          0,
          Math.min(1, (-rect.top + window.innerHeight * 0.3) / Math.max(1, rect.height)),
        );
        setScrollSpeed(1 + progress * progress * 2.8);
      }
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(measure);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    measure();

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const displayedNumber = String(activeIndex + 1).padStart(2, '0');
  const firstThirtyNine = t.reasons.slice(0, 39);
  const finale = t.reasons[39];

  return (
    <div ref={scrollWrapRef} className="relative z-10 min-h-screen w-full text-[#F5F2EC]">
      {/* Minimal sticky trailer bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-4 px-5 md:px-10 py-4 bg-black/85">
        <button
          type="button"
          onClick={onTalkToBob}
          className="inline-flex items-center gap-2 text-sm text-[#8C8C92] hover:text-[#F5F2EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.backToBob}</span>
        </button>

        <span
          className="font-bob-display text-sm tracking-tight whitespace-nowrap shrink-0"
          style={{ color: isPro ? '#FFD16B' : '#F5F2EC' }}
        >
          Bob
        </span>

        <div className="flex items-center gap-2 shrink-0">
          {canChooseTheme && onThemeChange && (
            <ThemeSelector
              theme={themePreference}
              mode={mode}
              onChange={onThemeChange}
            />
          )}
          <LanguageSelector
            language={language}
            mode={mode}
            ariaLabel={rootTranslations.languageMenuLabel}
            onChange={onLanguageChange}
          />
          <button
            type="button"
            onClick={onTalkToBob}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isPro
                ? 'bg-[#FFD16B] text-[#111115] hover:bg-[#FFDC8C]'
                : 'bg-[#E0472E] text-white hover:bg-[#EE563C]'
            }`}
          >
            {t.talkToBob}
          </button>
        </div>
      </header>

      {/* Opening trailer hero */}
      <section className="min-h-[62vh] flex flex-col items-center justify-center px-6 py-12 text-center">
        <Bob mood="happy" mode={mode} size={136} className="mb-6" christmasTheme={christmasTheme} summerTheme={summerTheme} easterTheme={easterTheme} halloweenTheme={halloweenTheme} />
        <p className="text-xs tracking-[0.22em] text-[#8C8C92] mb-4">
          {t.featurePresentation}
        </p>
        <h1
          className={`font-bob-trailer uppercase leading-[0.94] max-w-5xl text-[clamp(3.2rem,9.5vw,7.8rem)] trailer-sweep-text ${
            isPro ? 'trailer-sweep-text-pro' : ''
          }`}
        >
          {t.heroTitle}
        </h1>
        <p className="mt-6 text-sm md:text-base text-[#8C8C92] max-w-md">
          {t.heroSubtitle}
        </p>
      </section>

      {/* Cinema feature reel: all Bob trailer videos */}
      <section
        id="bob-trailers"
        ref={trailersSectionRef}
        className="px-5 md:px-10 pb-16 pt-2 max-w-6xl mx-auto scroll-mt-20"
        aria-labelledby="bob-trailers-heading"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.2em] text-[#8C8C92] uppercase">
              <Film className="w-3.5 h-3.5" style={{ color: accent }} />
              <span>{t.featureReelLabel}</span>
            </p>
            <h2
              id="bob-trailers-heading"
              className="font-bob-display text-2xl sm:text-3xl tracking-tight text-[#F5F2EC] mt-1"
            >
              {t.watchTrailersTitle}
            </h2>
          </div>
          <p className="text-xs text-[#8C8C92]">
            {t.watchTrailersSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {BOB_VIDEOS.map((video) => renderVideoCard(video))}
        </div>
      </section>

      {/* Story section: all five chapters of The Story of Bob */}
      <section
        id="bob-story"
        className="px-5 md:px-10 pb-16 pt-2 max-w-6xl mx-auto scroll-mt-20"
        aria-labelledby="bob-story-heading"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.2em] text-[#8C8C92] uppercase">
              <BookOpen className="w-3.5 h-3.5" style={{ color: accent }} />
              <span>{t.storyLabel}</span>
            </p>
            <h2
              id="bob-story-heading"
              className="font-bob-display text-2xl sm:text-3xl tracking-tight text-[#F5F2EC] mt-1"
            >
              {t.storyTitle}
            </h2>
          </div>
          <p className="text-xs text-[#8C8C92]">
            {t.storySubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {STORY_VIDEOS.map((video) => renderVideoCard(video))}
        </div>
      </section>

      {/* Real Story section: featured single large video */}
      <section
        id="bob-real-story"
        className="px-5 md:px-10 pb-16 pt-2 max-w-6xl mx-auto scroll-mt-20"
        aria-labelledby="bob-real-story-heading"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.2em] text-[#8C8C92] uppercase">
              <Sparkles className="w-3.5 h-3.5" style={{ color: accent }} />
              <span>{t.realStoryLabel}</span>
            </p>
            <h2
              id="bob-real-story-heading"
              className="font-bob-display text-2xl sm:text-3xl tracking-tight text-[#F5F2EC] mt-1"
            >
              {t.realStoryTitle}
            </h2>
          </div>
          <p className="text-xs text-[#8C8C92]">
            {t.realStorySubtitle}
          </p>
        </div>

        <div>{renderVideoCard(REAL_STORY_VIDEO, true)}</div>
      </section>

      {/* Four trailer-style Anton title sections with bespoke visual moments and tight pacing */}
      <div className="divide-y divide-white/[0.06] max-w-5xl mx-auto">
        {t.trailerSections.map((section, idx) => (
          <section
            key={section.id}
            className="min-h-[52vh] flex flex-col items-center justify-center px-6 md:px-12 py-14 text-center"
          >
            <span className="text-xs tabular-nums tracking-[0.2em] text-[#8C8C92] mb-4">
              {String(idx + 1).padStart(2, '0')} / 04
            </span>
            <h2
              className={`font-bob-trailer uppercase leading-[0.96] max-w-4xl text-[clamp(2.4rem,6.8vw,5.8rem)] trailer-sweep-text ${
                isPro ? 'trailer-sweep-text-pro' : ''
              }`}
              style={{ animationDelay: `${idx * -1.1}s` }}
            >
              {section.title}
            </h2>
            <p className="mt-4 text-sm md:text-base text-[#8C8C92] max-w-lg">
              {section.caption}
            </p>
            <SectionVisual
              id={section.id}
              mode={mode}
              reusedBLabel={t.reusedBLabel}
              liveSearchUnavailableLabel={t.liveSearchUnavailableLabel}
              liveSearchUnavailableQuote={t.liveSearchUnavailableQuote}
              christmasTheme={christmasTheme}
              summerTheme={summerTheme}
              easterTheme={easterTheme}
              halloweenTheme={halloweenTheme}
            />
          </section>
        ))}
      </div>

      {/* 40 Reasons list that accelerates smoothly with live counter and crisp spacing */}
      <section ref={reasonsSectionRef} className="relative px-6 md:px-12 pt-16 pb-12">
        <div className="max-w-4xl mx-auto">
          <div className="sticky top-[68px] z-20 flex items-baseline justify-between py-3.5 mb-6 bg-black/90 border-b border-white/10">
            <p className="text-xs tracking-[0.18em] text-[#8C8C92] uppercase">
              {t.reasonsHeader}
            </p>
            <div
              data-testid="why-bob-counter"
              aria-live="polite"
              className="flex items-baseline gap-2 tabular-nums"
            >
              <span
                className="font-bob-trailer text-3xl md:text-4xl leading-none"
                style={{ color: isPro ? '#FFD16B' : '#E0472E' }}
              >
                {displayedNumber}
              </span>
              <span className="text-sm text-[#8C8C92]">/ 40</span>
              <span className="ml-2 text-[11px] text-[#8C8C92] hidden sm:inline">
                {scrollSpeed.toFixed(1)}×
              </span>
            </div>
          </div>

          <div className="flex flex-col items-center text-center">
            {firstThirtyNine.map((reason, idx) => {
              const progress = idx / 38;
              // Tight, steady rhythm that accelerates cleanly as you scroll
              const padY = reducedMotion ? 16 : Math.round(28 - progress * 16);
              const isCurrent = idx === activeIndex;
              const scaleVal = reducedMotion ? 1 : isCurrent ? 1.02 : 0.97;
              const textOpacity = reducedMotion ? 1 : isCurrent ? 1 : 0.72;

              return (
                <div
                  key={reason}
                  ref={(el) => {
                    reasonRefs.current[idx] = el;
                  }}
                  style={{
                    paddingTop: `${padY}px`,
                    paddingBottom: `${padY}px`,
                    transform: `scale(${scaleVal})`,
                    opacity: textOpacity,
                    transition: reducedMotion
                      ? 'none'
                      : `transform ${Math.max(100, 240 - Math.round(progress * 120))}ms ease-out, opacity 200ms ease-out`,
                  }}
                  className="w-full max-w-3xl border-b border-white/[0.04]"
                >
                  <div className="flex items-baseline justify-center gap-4 md:gap-5">
                    <span className="text-xs font-mono tabular-nums text-[#8C8C92] shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <p className="font-bob-display tracking-tight leading-[1.16] text-xl md:text-3xl">
                      {reason}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Reason 40 zoomed in alone on the screen */}
      <section
        ref={(el) => {
          reasonRefs.current[39] = el;
        }}
        className="min-h-[85vh] flex flex-col items-center justify-center px-6 text-center"
      >
        <p className="text-xs font-mono tabular-nums tracking-[0.22em] text-[#8C8C92] mb-5">
          40 / 40
        </p>
        <h2
          className={`font-bob-trailer uppercase leading-[0.88] text-[clamp(3.6rem,14vw,11rem)] trailer-sweep-text ${
            isPro ? 'trailer-sweep-text-pro' : ''
          }`}
          style={{
            transform: reducedMotion ? 'none' : activeIndex === 39 ? 'scale(1.04)' : 'scale(0.94)',
            transition: 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {finale}
        </h2>

        <button
          type="button"
          onClick={onTalkToBob}
          className={`mt-12 inline-flex items-center gap-2.5 rounded-full px-8 py-4 text-sm md:text-base font-semibold transition-transform hover:scale-[1.03] active:scale-[0.98] cursor-pointer ${
            isPro
              ? 'bg-[#FFD16B] text-[#111115] hover:bg-[#FFDC8C]'
              : 'bg-[#E0472E] text-white hover:bg-[#EE563C]'
          }`}
        >
          <span>{t.talkToBob}</span>
          <ArrowRight className="w-4.5 h-4.5" />
        </button>

        <footer className="mt-16 max-w-xl text-xs text-[#8C8C92] leading-relaxed">
          {disclaimer}
        </footer>
      </section>

      {christmasTheme && <ChristmasPresents variant="inline" />}
      {summerTheme && <SummerDecor variant="inline" />}
    </div>
  );
}
