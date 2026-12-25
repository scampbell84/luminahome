import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, Image as ImageIcon, X } from 'lucide-react';
import morningTreeImg from '../../assets/images/christmas_morning_tree_1798156830762.jpg';
import santaSleighImg from '../../assets/images/christmas_santa_sleigh_1798156831977.jpg';
import northPoleImg from '../../assets/images/christmas_north_pole_1798156832854.jpg';
import winterFriendsImg from '../../assets/images/christmas_winter_friends_1798156832620.jpg';

interface ChristmasExtravaganzaProps {
  enableAnimations: boolean;
  onClose: () => void;
}

interface FestiveSlide {
  id: string;
  src: string;
  title: string;
  alt: string;
  fallbackGradient: string;
}

interface FireworkSpark {
  angleRad: number;
  distancePx: number;
  rotDeg: number;
  color: string;
  sizePx: number;
  glyph: 'star' | 'flake' | 'dot';
}

interface FireworkBurst {
  id: number;
  xPercent: number;
  yPercent: number;
  ringColor: string;
  sparks: FireworkSpark[];
}

const FESTIVE_SLIDES: FestiveSlide[] = [
  {
    id: 'morning-tree',
    src: morningTreeImg,
    title: 'Christmas Morning Tree',
    alt: 'Cozy glowing Christmas morning living room with a sparkling decorated tree and piles of wrapped presents',
    fallbackGradient: 'from-rose-950 via-amber-950 to-slate-950',
  },
  {
    id: 'santa-sleigh',
    src: santaSleighImg,
    title: "Santa's Midnight Sleigh",
    alt: 'Santa Claus flying his crimson and gold sleigh with reindeer under glowing northern lights',
    fallbackGradient: 'from-indigo-950 via-emerald-950 to-slate-950',
  },
  {
    id: 'north-pole',
    src: northPoleImg,
    title: 'North Pole Wonderland',
    alt: 'Magical snow-covered North Pole Christmas village glowing with fairy lights and festive train',
    fallbackGradient: 'from-sky-950 via-indigo-950 to-slate-950',
  },
  {
    id: 'winter-friends',
    src: winterFriendsImg,
    title: 'Winter Wonderland Celebration',
    alt: 'Smiling snowmen and friendly reindeer celebrating around a glowing snowy Christmas tree under the aurora',
    fallbackGradient: 'from-teal-950 via-purple-950 to-slate-950',
  },
];

const EXTRAVAGANZA_BULBS = [
  { color: '#FB7185', glow: 'rgba(251, 113, 133, 0.92)' },
  { color: '#FDE047', glow: 'rgba(253, 224, 71, 0.92)' },
  { color: '#34D399', glow: 'rgba(52, 211, 153, 0.92)' },
  { color: '#38BDF8', glow: 'rgba(56, 189, 248, 0.92)' },
  { color: '#F472B6', glow: 'rgba(244, 114, 182, 0.92)' },
  { color: '#FBBF24', glow: 'rgba(251, 191, 36, 0.92)' },
];

const FIREWORK_PALETTES = [
  ['#FDE047', '#FB7185', '#FFFFFF', '#FBBF24'],
  ['#34D399', '#38BDF8', '#FEF08A', '#FFFFFF'],
  ['#F472B6', '#C084FC', '#FDE047', '#FFFFFF'],
  ['#FB7185', '#34D399', '#FDE047', '#38BDF8'],
];

const MAX_ACTIVE_BURSTS = 12;

export const ChristmasExtravaganza: React.FC<ChristmasExtravaganzaProps> = ({
  enableAnimations,
  onClose,
}) => {
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [failedSlides, setFailedSlides] = useState<Record<string, boolean>>({});
  const [bursts, setBursts] = useState<FireworkBurst[]>([]);
  const burstIdRef = useRef<number>(1);
  const cleanupTimersRef = useRef<number[]>([]);

  // Escape key exits full-screen takeover cleanly
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Clean up all pending firework cleanup timers on unmount
  useEffect(() => {
    return () => {
      cleanupTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      cleanupTimersRef.current = [];
    };
  }, []);

  // Automatically crossfade through the 4 festive Christmas scenes every 10 seconds
  useEffect(() => {
    const slideInterval = window.setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % FESTIVE_SLIDES.length);
    }, 10_000);
    return () => window.clearInterval(slideInterval);
  }, []);

  // Purely visual firework burst generator (zero sound)
  const spawnFireworkBurst = useCallback(
    (xPercent: number, yPercent: number) => {
      if (!enableAnimations) return;
      const id = burstIdRef.current++;
      const palette = FIREWORK_PALETTES[id % FIREWORK_PALETTES.length];
      const sparkCount = 22;

      const sparks: FireworkSpark[] = Array.from({ length: sparkCount }, (_, idx) => {
        const angleRad = (idx / sparkCount) * Math.PI * 2 + ((id % 5) * 0.08);
        const distancePx = 78 + ((idx * 37 + id * 19) % 135);
        const glyph: FireworkSpark['glyph'] =
          idx % 4 === 0 ? 'star' : idx % 5 === 0 ? 'flake' : 'dot';
        return {
          angleRad,
          distancePx,
          rotDeg: ((idx * 67) % 360) - 180,
          color: palette[idx % palette.length],
          sizePx: glyph === 'dot' ? 6 + (idx % 4) * 2 : 14 + (idx % 3) * 3,
          glyph,
        };
      });

      const nextBurst: FireworkBurst = {
        id,
        xPercent,
        yPercent,
        ringColor: palette[0],
        sparks,
      };

      setBursts((prev) => [...prev.slice(-(MAX_ACTIVE_BURSTS - 1)), nextBurst]);

      const timerId = window.setTimeout(() => {
        setBursts((prev) => prev.filter((item) => item.id !== id));
      }, 1250);
      cleanupTimersRef.current.push(timerId);
    },
    [enableAnimations]
  );

  const triggerTripleFireworks = useCallback(() => {
    spawnFireworkBurst(22, 28);
    const t1 = window.setTimeout(() => spawnFireworkBurst(78, 26), 190);
    const t2 = window.setTimeout(() => spawnFireworkBurst(50, 20), 380);
    cleanupTimersRef.current.push(t1, t2);
  }, [spawnFireworkBurst]);

  // Opening celebratory firework flourish + gentle ambient bursts every 3.4s
  useEffect(() => {
    if (!enableAnimations) return;

    const introTimer = window.setTimeout(() => {
      triggerTripleFireworks();
    }, 260);
    cleanupTimersRef.current.push(introTimer);

    let tick = 0;
    const ambientInterval = window.setInterval(() => {
      tick += 1;
      const x = 14 + ((tick * 29) % 72);
      const y = 16 + ((tick * 17) % 36);
      spawnFireworkBurst(x, y);
    }, 3400);

    return () => {
      window.clearInterval(ambientInterval);
    };
  }, [enableAnimations, spawnFireworkBurst, triggerTripleFireworks]);

  // Tap/click anywhere on the celebration canvas to launch a firework right where tapped
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const xPercent = ((e.clientX - rect.left) / rect.width) * 100;
    const yPercent = ((e.clientY - rect.top) / rect.height) * 100;
    spawnFireworkBurst(xPercent, yPercent);
  };

  // Deterministic falling snowflakes for smooth Raspberry Pi framerate
  const snowflakes = useMemo(() => {
    return Array.from({ length: 48 }, (_, idx) => {
      const seed = (idx + 5) * 41;
      return {
        id: idx,
        leftPercent: (seed * 17) % 100,
        sizePx: idx % 4 === 0 ? 14 : idx % 3 === 0 ? 7 : 4.5,
        durationSec: 7 + (seed % 9),
        delaySec: -((seed * 5) % 14),
        driftPx: ((seed % 5) - 2) * 34,
        opacity: idx % 3 === 0 ? 0.92 : 0.7,
        isFlakeGlyph: idx % 4 === 0,
      };
    });
  }, []);

  const currentSlide = FESTIVE_SLIDES[activeSlideIndex];

  const overlay = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Merry Christmas Logan and Lewis Celebration"
      onPointerDown={handleCanvasPointerDown}
      className="animate-advent-extravaganza fixed inset-0 z-[95] overflow-hidden bg-[#061124] text-white select-none flex flex-col justify-between cursor-pointer"
    >
      {/* Layer 1: Rotating Full-Bleed Christmas Artwork Slideshow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {FESTIVE_SLIDES.map((slide, index) => {
          const isActive = index === activeSlideIndex;
          const isFailed = failedSlides[slide.id];
          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                isActive ? 'opacity-100' : 'opacity-0'
              } bg-gradient-to-br ${slide.fallbackGradient}`}
            >
              {!isFailed && (
                <img
                  src={slide.src}
                  alt={slide.alt}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedSlides((prev) => ({ ...prev, [slide.id]: true }))
                  }
                  className={`w-full h-full object-cover ${
                    enableAnimations && isActive ? 'advent-ken-burns' : 'scale-[1.07]'
                  }`}
                />
              )}
            </div>
          );
        })}

        {/* Measured Contrast Scrim: keeps artwork vivid while ensuring AAA/AA legibility for hero text */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(68% 58% at 50% 48%, rgba(5, 13, 30, 0.56) 0%, rgba(5, 13, 30, 0.28) 60%, rgba(5, 13, 30, 0.62) 100%)',
          }}
        />
      </div>

      {/* Layer 2: Live Aurora, Santa's Sleigh, Snowflakes & Hanging Corner Ornaments */}
      {enableAnimations && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {/* Shimmering Northern Lights Ribbon */}
          <div
            className="advent-aurora absolute -top-24 -left-16 right-0 h-80 blur-3xl"
            style={{
              background:
                'radial-gradient(55% 75% at 25% 32%, rgba(16, 185, 129, 0.35) 0%, rgba(56, 189, 248, 0.22) 50%, transparent 78%), radial-gradient(50% 65% at 75% 28%, rgba(244, 114, 182, 0.28) 0%, rgba(251, 191, 36, 0.22) 52%, transparent 80%)',
            }}
          />

          {/* Santa's Sleigh Gliding Across the Starry Sky */}
          <div className="advent-sleigh absolute top-20 left-0 text-amber-100">
            <svg
              width="156"
              height="34"
              viewBox="0 0 124 26"
              fill="currentColor"
              className="drop-shadow-[0_0_14px_rgba(253,224,71,0.85)]"
            >
              <path
                d="M8 18 C12 18 16 14 20 14 L32 14 C35 14 37 16 37 19 L12 19 C9 19 6 17 5 14 C6 15 7 18 8 18 Z"
                fill="#F43F5E"
              />
              <path
                d="M12 21 L39 21 C41 21 43 19.5 44 18"
                stroke="#FDE047"
                strokeWidth="1.9"
                fill="none"
                strokeLinecap="round"
              />
              <circle cx="24" cy="11" r="3.3" fill="#FDE68A" />
              <path d="M36 16 L108 14" stroke="#FDE047" strokeWidth="1" fill="none" opacity="0.85" />
              <g transform="translate(56, 8)">
                <ellipse cx="7" cy="8" rx="5.5" ry="2.6" />
                <circle cx="13" cy="5.2" r="1.9" />
                <path
                  d="M13 3.2 L14.8 0.8 M13 3.2 L11.8 1.2 M4 10 L2.5 14 M10 10 L11.5 14"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  fill="none"
                />
              </g>
              <g transform="translate(80, 7)">
                <ellipse cx="7" cy="8" rx="5.5" ry="2.6" />
                <circle cx="13" cy="5.2" r="1.9" />
                <path
                  d="M13 3.2 L14.8 0.8 M13 3.2 L11.8 1.2 M4 10 L2.5 14 M10 10 L11.5 14"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  fill="none"
                />
              </g>
              <g transform="translate(103, 6)">
                <ellipse cx="7" cy="8" rx="5.5" ry="2.6" />
                <circle cx="13" cy="5.2" r="1.9" />
                <circle cx="15.5" cy="5.4" r="1.9" fill="#FB7185" />
                <path
                  d="M13 3.2 L14.8 0.8 M13 3.2 L11.8 1.2 M4 10 L2.5 14 M10 10 L11.5 14"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  fill="none"
                />
              </g>
            </svg>
          </div>

          {/* Swinging Decorative Corner Baubles */}
          <div
            className="advent-ornament-sway hidden sm:flex flex-col items-center absolute top-4 left-10"
            style={{ '--ornament-duration': '3.6s', '--ornament-delay': '0s' } as React.CSSProperties}
          >
            <span className="w-0.5 h-12 bg-amber-200/70" />
            <span className="w-9 h-9 rounded-full bg-gradient-to-br from-rose-400 via-red-600 to-rose-900 border border-amber-200/70 shadow-[0_0_22px_rgba(244,63,94,0.65)]" />
          </div>
          <div
            className="advent-ornament-sway hidden md:flex flex-col items-center absolute top-4 left-24"
            style={{ '--ornament-duration': '4.2s', '--ornament-delay': '0.5s' } as React.CSSProperties}
          >
            <span className="w-0.5 h-20 bg-amber-200/70" />
            <span className="w-7 h-7 rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-700 border border-yellow-100/80 shadow-[0_0_20px_rgba(251,191,36,0.7)]" />
          </div>
          <div
            className="advent-ornament-sway hidden sm:flex flex-col items-center absolute top-4 right-10"
            style={{ '--ornament-duration': '3.9s', '--ornament-delay': '0.3s' } as React.CSSProperties}
          >
            <span className="w-0.5 h-14 bg-amber-200/70" />
            <span className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-300 via-emerald-600 to-teal-900 border border-emerald-100/75 shadow-[0_0_22px_rgba(52,211,153,0.65)]" />
          </div>
          <div
            className="advent-ornament-sway hidden md:flex flex-col items-center absolute top-4 right-24"
            style={{ '--ornament-duration': '4.5s', '--ornament-delay': '0.9s' } as React.CSSProperties}
          >
            <span className="w-0.5 h-20 bg-amber-200/70" />
            <span className="w-7 h-7 rounded-full bg-gradient-to-br from-sky-200 via-sky-500 to-indigo-800 border border-sky-100/75 shadow-[0_0_20px_rgba(56,189,248,0.7)]" />
          </div>

          {/* Falling Snowflakes */}
          {snowflakes.map((flake) =>
            flake.isFlakeGlyph ? (
              <span
                key={flake.id}
                className="advent-snowflake absolute top-0 text-white leading-none drop-shadow-[0_0_6px_rgba(255,255,255,0.8)]"
                style={
                  {
                    left: `${flake.leftPercent}%`,
                    fontSize: `${flake.sizePx}px`,
                    '--flake-duration': `${flake.durationSec}s`,
                    '--flake-delay': `${flake.delaySec}s`,
                    '--flake-drift': `${flake.driftPx}px`,
                    '--flake-opacity': flake.opacity,
                  } as React.CSSProperties
                }
              >
                ❄
              </span>
            ) : (
              <span
                key={flake.id}
                className="advent-snowflake absolute top-0 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]"
                style={
                  {
                    left: `${flake.leftPercent}%`,
                    width: `${flake.sizePx}px`,
                    height: `${flake.sizePx}px`,
                    '--flake-duration': `${flake.durationSec}s`,
                    '--flake-delay': `${flake.delaySec}s`,
                    '--flake-drift': `${flake.driftPx}px`,
                    '--flake-opacity': flake.opacity,
                  } as React.CSSProperties
                }
              />
            )
          )}
        </div>
      )}

      {/* Layer 3: Interactive Tap-Anywhere Fireworks & Sparkle Bursts */}
      {enableAnimations && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {bursts.map((burst) => (
            <div
              key={burst.id}
              className="absolute"
              style={{ left: `${burst.xPercent}%`, top: `${burst.yPercent}%` }}
            >
              {/* Expanding Luminous Ring */}
              <span
                className="advent-firework-ring absolute w-24 h-24 rounded-full border-2"
                style={{
                  borderColor: burst.ringColor,
                  boxShadow: `0 0 24px ${burst.ringColor}`,
                }}
              />
              {/* Radial Sparks & Stars */}
              {burst.sparks.map((spark, sIdx) => {
                const dx = Math.round(Math.cos(spark.angleRad) * spark.distancePx);
                const dy = Math.round(Math.sin(spark.angleRad) * spark.distancePx + 22);
                return (
                  <span
                    key={sIdx}
                    className="advent-firework-spark absolute -translate-x-1/2 -translate-y-1/2 leading-none"
                    style={
                      {
                        width: spark.glyph === 'dot' ? `${spark.sizePx}px` : 'auto',
                        height: spark.glyph === 'dot' ? `${spark.sizePx}px` : 'auto',
                        borderRadius: spark.glyph === 'dot' ? '9999px' : undefined,
                        backgroundColor: spark.glyph === 'dot' ? spark.color : 'transparent',
                        color: spark.color,
                        fontSize: spark.glyph === 'dot' ? undefined : `${spark.sizePx}px`,
                        boxShadow:
                          spark.glyph === 'dot' ? `0 0 10px 2px ${spark.color}` : undefined,
                        textShadow:
                          spark.glyph !== 'dot' ? `0 0 12px ${spark.color}` : undefined,
                        '--fw-x': `${dx}px`,
                        '--fw-y': `${dy}px`,
                        '--fw-rot': `${spark.rotDeg}deg`,
                      } as React.CSSProperties
                    }
                  >
                    {spark.glyph === 'star' ? '✦' : spark.glyph === 'flake' ? '❄' : ''}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* Top Twinkling Christmas Fairy-Light Garland */}
      <div aria-hidden="true" className="relative z-30 w-full h-9 overflow-hidden pointer-events-none shrink-0">
        <svg viewBox="0 0 1200 32" preserveAspectRatio="none" className="w-full h-full">
          <path
            d="M0 5 Q 120 26 240 8 T 480 8 T 720 8 T 960 8 T 1200 8"
            fill="none"
            stroke="rgba(226, 232, 240, 0.45)"
            strokeWidth="1.8"
          />
        </svg>
        <div className="absolute inset-0 flex items-start justify-around px-3 pt-1">
          {Array.from({ length: 22 }, (_, i) => {
            const bulb = EXTRAVAGANZA_BULBS[i % EXTRAVAGANZA_BULBS.length];
            const dipPx = i % 3 === 1 ? 10 : i % 3 === 2 ? 6 : 2;
            return (
              <span
                key={i}
                className={`inline-block w-3 h-4 rounded-full ${
                  enableAnimations ? 'advent-bulb' : ''
                }`}
                style={
                  {
                    marginTop: `${dipPx}px`,
                    backgroundColor: bulb.color,
                    boxShadow: `0 0 14px 3px ${bulb.glow}`,
                    '--bulb-duration': `${1.5 + (i % 5) * 0.35}s`,
                    '--bulb-delay': `${(i % 6) * 0.22}s`,
                  } as React.CSSProperties
                }
              />
            );
          })}
        </div>
      </div>

      {/* Layer 4: Radiant Centerpiece Hero Message */}
      <main className="relative z-30 flex-1 flex flex-col items-center justify-center px-6 text-center pointer-events-none">
        <div
          className={`max-w-4xl mx-auto px-6 sm:px-10 py-7 sm:py-9 rounded-3xl bg-slate-950/48 backdrop-blur-md border border-amber-200/45 shadow-[0_24px_80px_rgba(0,0,0,0.65),0_0_55px_rgba(251,191,36,0.28)] ${
            enableAnimations ? 'advent-hero-float' : ''
          }`}
        >
          {/* Decorative Star & Holly Crest */}
          <div className="flex items-center justify-center gap-3 text-2xl sm:text-3xl mb-3" aria-hidden="true">
            <span>🎄</span>
            <span className="text-amber-300 drop-shadow-[0_0_12px_rgba(253,224,71,0.9)]">★</span>
            <span>🎅</span>
            <span className="text-amber-300 drop-shadow-[0_0_12px_rgba(253,224,71,0.9)]">★</span>
            <span>🎁</span>
          </div>

          <h1
            className="font-party-rounded text-4xl sm:text-6xl md:text-7xl lg:text-[5rem] font-extrabold leading-[1.08] tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white via-amber-100 to-amber-300 drop-shadow-[0_6px_22px_rgba(0,0,0,0.75)]"
            style={{ textWrap: 'balance' }}
          >
            Merry Christmas Logan and Lewis!
          </h1>

          {/* Clean Unboxed Metadata Line */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 text-sm sm:text-base font-semibold text-sky-100/95">
            <span>December 25th</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-200">{currentSlide.title}</span>
            {enableAnimations && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-200">Tap anywhere for fireworks</span>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Layer 5: Unobtrusive Action Controls + Bottom Fairy-Light Border */}
      <footer className="relative z-30 flex flex-col items-center shrink-0">
        <div className="mb-3 flex flex-wrap items-center justify-center gap-3 px-4">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActiveSlideIndex((prev) => (prev + 1) % FESTIVE_SLIDES.length);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-950/70 hover:bg-slate-900/90 border border-white/30 text-sm font-semibold text-white shadow-xl backdrop-blur-md transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <ImageIcon className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
            <span>Next Scene</span>
          </button>

          {enableAnimations && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerTripleFireworks();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-rose-500 to-pink-500 hover:brightness-110 border border-amber-100/60 text-sm font-bold text-white shadow-xl transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
            >
              <Sparkles className="w-4 h-4 text-yellow-100 shrink-0" aria-hidden="true" />
              <span>Fireworks!</span>
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-950/75 hover:bg-slate-900/95 border border-white/30 text-sm font-semibold text-white shadow-xl backdrop-blur-md transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <X className="w-4 h-4 text-rose-300 shrink-0" aria-hidden="true" />
            <span>Exit</span>
          </button>
        </div>

        {/* Bottom Twinkling Fairy-Light Border */}
        <div aria-hidden="true" className="w-full h-7 overflow-hidden pointer-events-none">
          <div className="flex items-end justify-around px-3 pb-1.5 h-full">
            {Array.from({ length: 22 }, (_, i) => {
              const bulb = EXTRAVAGANZA_BULBS[(i + 3) % EXTRAVAGANZA_BULBS.length];
              return (
                <span
                  key={i}
                  className={`inline-block w-2.5 h-3.5 rounded-full ${
                    enableAnimations ? 'advent-bulb' : ''
                  }`}
                  style={
                    {
                      backgroundColor: bulb.color,
                      boxShadow: `0 0 12px 2px ${bulb.glow}`,
                      '--bulb-duration': `${1.7 + (i % 4) * 0.4}s`,
                      '--bulb-delay': `${(i % 5) * 0.25}s`,
                    } as React.CSSProperties
                  }
                />
              );
            })}
          </div>
        </div>
      </footer>
    </div>
  );

  if (typeof document === 'undefined') {
    return overlay;
  }

  return createPortal(overlay, document.body);
};
