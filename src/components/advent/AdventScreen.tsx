import React, { useState, useEffect, useMemo, useRef } from 'react';
import { AppConfig, AdventConfig } from '../../types/config';
import {
  ADVENT_DAYS,
  AdventDayContent,
  SHUFFLED_DOOR_ORDER,
  SEQUENTIAL_DOOR_ORDER,
} from '../../constants/adventContent';
import { AdventDoorModal } from './AdventDoorModal';
import { ChristmasDoor25 } from './ChristmasDoor25';
import { ChristmasExtravaganza } from './ChristmasExtravaganza';
import {
  Snowflake,
  Lock,
  Check,
  Sparkles,
  Settings,
  Eye,
  Star,
} from 'lucide-react';
import {
  playAdventDoorOpenChime,
  playAdventKnockSound,
} from '../../utils/soundEffects';
import winterVillageBg from '../../assets/images/advent_winter_village_1796121802101.jpg';

interface AdventScreenProps {
  config: AppConfig;
  onUpdateConfig?: (updatedConfig: AppConfig) => void;
  onOpenSettings?: () => void;
}

interface SnowflakeParticle {
  id: number;
  leftPercent: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  driftPx: number;
  opacity: number;
  isStarFlake: boolean;
}

interface TwinkleStar {
  id: number;
  leftPercent: number;
  topPercent: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  color: string;
}

interface DoorThemeStyle {
  bg: string;
  ribbon: string;
  border: string;
  numberColor: string;
  accentBg: string;
}

const FESTIVE_DOOR_THEMES: DoorThemeStyle[] = [
  // Holly Berry Red & Gold Ribbon
  {
    bg: 'from-rose-600/88 via-red-700/90 to-red-900/92',
    ribbon: 'bg-amber-300/45',
    border: 'border-amber-200/40',
    numberColor: 'text-amber-50',
    accentBg: 'bg-amber-300/20 text-amber-100',
  },
  // Pine Tree Emerald & Gold
  {
    bg: 'from-emerald-600/88 via-emerald-700/90 to-teal-900/92',
    ribbon: 'bg-yellow-300/40',
    border: 'border-emerald-200/40',
    numberColor: 'text-emerald-50',
    accentBg: 'bg-emerald-300/20 text-emerald-50',
  },
  // Winter Frost Sky & Silver
  {
    bg: 'from-sky-500/88 via-blue-600/90 to-indigo-900/92',
    ribbon: 'bg-sky-100/40',
    border: 'border-sky-200/45',
    numberColor: 'text-white',
    accentBg: 'bg-sky-200/20 text-sky-50',
  },
  // Sugarplum Violet & Gold
  {
    bg: 'from-purple-600/88 via-violet-700/90 to-indigo-950/92',
    ribbon: 'bg-amber-300/40',
    border: 'border-fuchsia-200/40',
    numberColor: 'text-fuchsia-50',
    accentBg: 'bg-fuchsia-300/20 text-fuchsia-100',
  },
  // Warm Gingerbread Amber & Cream
  {
    bg: 'from-amber-500/90 via-orange-600/90 to-amber-900/92',
    ribbon: 'bg-rose-200/45',
    border: 'border-amber-100/50',
    numberColor: 'text-amber-50',
    accentBg: 'bg-amber-100/20 text-amber-50',
  },
  // Cranberry Pink & Frost
  {
    bg: 'from-pink-600/88 via-rose-700/90 to-purple-900/92',
    ribbon: 'bg-amber-200/40',
    border: 'border-pink-200/45',
    numberColor: 'text-pink-50',
    accentBg: 'bg-pink-200/20 text-pink-50',
  },
];

const FAIRY_LIGHT_BULBS = [
  { color: '#FB7185', glow: 'rgba(251, 113, 133, 0.85)' }, // Festive Red/Rose
  { color: '#FCD34D', glow: 'rgba(252, 211, 77, 0.85)' },  // Warm Gold
  { color: '#34D399', glow: 'rgba(52, 211, 153, 0.85)' },  // Holly Emerald
  { color: '#38BDF8', glow: 'rgba(56, 189, 248, 0.85)' },  // Ice Blue
  { color: '#F472B6', glow: 'rgba(244, 114, 182, 0.85)' }, // Berry Pink
  { color: '#FBBF24', glow: 'rgba(251, 191, 36, 0.85)' },  // Candle Amber
];

const CONFETTI_COLORS = ['#FCD34D', '#FB7185', '#34D399', '#38BDF8', '#F472B6', '#FFFFFF'];

function getDefaultAdventConfig(): AdventConfig {
  return {
    enabled: true,
    doorOrder: 'shuffled',
    enableAnimations: true,
    enableSoundEffects: true,
    parentPreviewMode: false,
    openedYear: new Date().getFullYear(),
    openedDoors: [],
  };
}

/**
 * Pure date-lock evaluator using local device calendar date.
 * Door N (1..24) opens strictly on or after December N (month === 11, 0-indexed).
 */
function canOpenDoorOnDate(dayNumber: number, now: Date, parentPreviewMode: boolean): boolean {
  if (parentPreviewMode) return true;
  const month = now.getMonth(); // 0 = Jan, 11 = Dec
  const dateOfMonth = now.getDate();
  return month === 11 && dateOfMonth >= dayNumber;
}

/**
 * Friendly sleeps countdown until December `dayNumber`
 */
function getSleepsUntilDoor(dayNumber: number, now: Date): number {
  const year = now.getFullYear();
  const target = new Date(year, 11, dayNumber, 0, 0, 0, 0);
  const startOfToday = new Date(year, now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const diffMs = target.getTime() - startOfToday.getTime();
  return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export const AdventScreen: React.FC<AdventScreenProps> = ({
  config,
  onUpdateConfig,
  onOpenSettings,
}) => {
  const adventConfig: AdventConfig = useMemo(
    () => ({ ...getDefaultAdventConfig(), ...(config.advent || {}) }),
    [config.advent]
  );

  // Track current local date and automatically refresh across midnight turnover
  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const interval = setInterval(() => {
      const current = new Date();
      setNow((prev) =>
        prev.getDate() !== current.getDate() ||
        prev.getMonth() !== current.getMonth() ||
        prev.getFullYear() !== current.getFullYear()
          ? current
          : prev
      );
    }, 15_000);
    return () => clearInterval(interval);
  }, []);

  const currentYear = now.getFullYear();
  const isDecember = now.getMonth() === 11;
  const currentDayOfMonth = now.getDate();

  // If saved openedYear is from a previous year, treat this year's opened doors as fresh
  const openedDoorsSet = useMemo(() => {
    if (adventConfig.openedYear !== currentYear) {
      return new Set<number>();
    }
    return new Set<number>(adventConfig.openedDoors || []);
  }, [adventConfig.openedDoors, adventConfig.openedYear, currentYear]);

  const [activeDayNumber, setActiveDayNumber] = useState<number | null>(null);
  const [shakingDoor, setShakingDoor] = useState<number | null>(null);
  const [burstDoor, setBurstDoor] = useState<number | null>(null);
  const [confettiBurstKey, setConfettiBurstKey] = useState<number>(0);
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const [extraFlurryActive, setExtraFlurryActive] = useState<boolean>(false);
  const [bgImageFailed, setBgImageFailed] = useState<boolean>(false);
  const [showingDoorsGridOnChristmas, setShowingDoorsGridOnChristmas] = useState<boolean>(false);
  const [isDoor25Opening, setIsDoor25Opening] = useState<boolean>(false);
  const [isExtravaganzaOpen, setIsExtravaganzaOpen] = useState<boolean>(false);
  const door25OpenTimerRef = useRef<number | null>(null);

  // Clean up pending Door 25 open transition timer on unmount
  useEffect(() => {
    return () => {
      if (door25OpenTimerRef.current !== null) {
        window.clearTimeout(door25OpenTimerRef.current);
      }
    };
  }, []);

  // Door 25 appears strictly on December 25th once all 24 doors (1..24) are opened
  const all24Opened = useMemo(() => {
    if (openedDoorsSet.size < 24) return false;
    for (let day = 1; day <= 24; day++) {
      if (!openedDoorsSet.has(day)) return false;
    }
    return true;
  }, [openedDoorsSet]);

  const isChristmasDay = isDecember && currentDayOfMonth === 25;
  const isDoor25Available = isChristmasDay && all24Opened;

  // Visual-only transition when opening Door 25 (zero audio)
  const handleOpenDoor25 = () => {
    if (isDoor25Opening) return;
    setIsDoor25Opening(true);
    if (adventConfig.enableAnimations) {
      setConfettiBurstKey((k) => k + 1);
    }
    door25OpenTimerRef.current = window.setTimeout(() => {
      setIsDoor25Opening(false);
      setIsExtravaganzaOpen(true);
      door25OpenTimerRef.current = null;
    }, 420);
  };

  // Deterministic ambient snowflakes (mix of crisp flakes & soft snow dots)
  const snowflakes = useMemo<SnowflakeParticle[]>(() => {
    const count = extraFlurryActive ? 60 : 34;
    return Array.from({ length: count }, (_, idx) => {
      const seed = (idx + 1) * 37;
      return {
        id: idx,
        leftPercent: (seed * 19) % 100,
        sizePx: idx % 5 === 0 ? 11 : idx % 3 === 0 ? 6 : 4,
        durationSec: extraFlurryActive ? 5 + (seed % 5) : 9 + (seed % 10),
        delaySec: -((seed * 7) % 14),
        driftPx: ((seed % 5) - 2) * 28,
        opacity: idx % 4 === 0 ? 0.92 : 0.68,
        isStarFlake: idx % 5 === 0,
      };
    });
  }, [extraFlurryActive]);

  const twinkleStars = useMemo<TwinkleStar[]>(() => {
    const colors = ['#FEF08A', '#BAE6FD', '#FBCFE8', '#A7F3D0', '#FFFFFF'];
    return Array.from({ length: 30 }, (_, idx) => {
      const seed = (idx + 3) * 29;
      return {
        id: idx,
        leftPercent: ((seed * 13) % 98) + 1,
        topPercent: ((seed * 7) % 44) + 2,
        sizePx: idx % 4 === 0 ? 3.5 : 2.5,
        durationSec: 2.2 + (seed % 4) * 0.65,
        delaySec: -((seed * 3) % 6),
        color: colors[idx % colors.length],
      };
    });
  }, []);

  const confettiPieces = useMemo(() => {
    if (confettiBurstKey === 0) return [];
    return Array.from({ length: 28 }, (_, idx) => {
      const angle = (idx / 28) * Math.PI * 2;
      const dist = 120 + ((idx * 47) % 240);
      return {
        id: `${confettiBurstKey}-${idx}`,
        x: Math.round(Math.cos(angle) * dist),
        y: Math.round(Math.sin(angle) * dist + 70),
        rot: ((idx * 83) % 360) - 180,
        color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
        size: 7 + (idx % 5) * 2,
        isStar: idx % 3 === 0,
      };
    });
  }, [confettiBurstKey]);

  const dayLookup = useMemo(() => {
    const map = new Map<number, AdventDayContent>();
    for (const entry of ADVENT_DAYS) {
      map.set(entry.day, entry);
    }
    return map;
  }, []);

  const doorOrder =
    adventConfig.doorOrder === 'sequential'
      ? SEQUENTIAL_DOOR_ORDER
      : SHUFFLED_DOOR_ORDER;

  const triggerSnowFlurry = () => {
    if (!adventConfig.enableAnimations) return;
    setExtraFlurryActive(true);
    setConfettiBurstKey((k) => k + 1);
    setTimeout(() => setExtraFlurryActive(false), 6000);
  };

  const handleDoorTap = (dayNum: number) => {
    const unlocked = canOpenDoorOnDate(dayNum, now, adventConfig.parentPreviewMode);

    if (!unlocked) {
      if (adventConfig.enableSoundEffects) {
        playAdventKnockSound();
      }
      setShakingDoor(dayNum);
      setTimeout(() => setShakingDoor((prev) => (prev === dayNum ? null : prev)), 460);

      const sleeps = getSleepsUntilDoor(dayNum, now);
      setLockedNotice(
        `No peeking! Door ${dayNum} unlocks on December ${dayNum} — ${sleeps} ${
          sleeps === 1 ? 'sleep' : 'sleeps'
        } to go.`
      );
      return;
    }

    setLockedNotice(null);

    const alreadyOpened = openedDoorsSet.has(dayNum);
    if (!alreadyOpened) {
      if (adventConfig.enableSoundEffects) {
        playAdventDoorOpenChime();
      }
      setBurstDoor(dayNum);
      triggerSnowFlurry();

      const nextOpenedDoors = Array.from(new Set([...Array.from(openedDoorsSet), dayNum])).sort(
        (a, b) => a - b
      );
      if (onUpdateConfig) {
        onUpdateConfig({
          ...config,
          advent: {
            ...adventConfig,
            openedYear: currentYear,
            openedDoors: nextOpenedDoors,
          },
        });
      }

      setTimeout(() => {
        setBurstDoor((prev) => (prev === dayNum ? null : prev));
        setActiveDayNumber(dayNum);
      }, 300);
    } else {
      setActiveDayNumber(dayNum);
    }
  };

  useEffect(() => {
    if (!lockedNotice) return;
    const t = setTimeout(() => setLockedNotice(null), 4200);
    return () => clearTimeout(t);
  }, [lockedNotice]);

  const openedDaysSorted = useMemo(() => {
    const merged = new Set<number>(openedDoorsSet);
    if (activeDayNumber !== null) merged.add(activeDayNumber);
    return Array.from(merged).sort((a, b) => a - b);
  }, [openedDoorsSet, activeDayNumber]);

  const activeDayContent =
    activeDayNumber !== null ? dayLookup.get(activeDayNumber) || null : null;

  const sleepsUntilChristmas = useMemo(() => {
    const christmas = new Date(currentYear, 11, 25, 0, 0, 0, 0);
    const todayStart = new Date(currentYear, now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const diff = christmas.getTime() - todayStart.getTime();
    if (diff < 0) return 0;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }, [now, currentYear]);

  const formattedDate = now.toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#07142B] text-white select-none flex flex-col">
      {/* Layer 1: Vivid Starlit Winter Village & Northern Lights Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-[#071530] via-[#0E2750] to-[#132E52]"
      >
        {!bgImageFailed && (
          <img
            src={winterVillageBg}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setBgImageFailed(true)}
            className="w-full h-full object-cover object-bottom opacity-95 saturate-125"
          />
        )}
        {/* Lighter atmospheric scrim so the emerald aurora and warm golden village lights shine vividly */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#071226]/72 via-[#0A1A36]/38 to-[#071226]/65" />
      </div>

      {/* Layer 2: Live Winter Atmosphere (Vibrant Aurora, Colourful Stars, Sleigh, Snowfall & Confetti) */}
      {adventConfig.enableAnimations && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {/* Vibrant Northern Lights Aurora Veil */}
          <div
            className="advent-aurora absolute -top-24 -left-16 right-0 h-80 blur-3xl"
            style={{
              background:
                'radial-gradient(55% 75% at 24% 32%, rgba(16, 185, 129, 0.42) 0%, rgba(56, 189, 248, 0.24) 48%, transparent 78%), radial-gradient(50% 65% at 76% 28%, rgba(232, 121, 249, 0.28) 0%, rgba(45, 212, 191, 0.30) 52%, transparent 80%)',
            }}
          />

          {/* Colourful Twinkling Starfield */}
          {twinkleStars.map((star) => (
            <span
              key={star.id}
              className="advent-star absolute rounded-full"
              style={
                {
                  left: `${star.leftPercent}%`,
                  top: `${star.topPercent}%`,
                  width: `${star.sizePx}px`,
                  height: `${star.sizePx}px`,
                  backgroundColor: star.color,
                  boxShadow: `0 0 8px ${star.color}`,
                  '--star-duration': `${star.durationSec}s`,
                  '--star-delay': `${star.delaySec}s`,
                } as React.CSSProperties
              }
            />
          ))}

          {/* Santa Sleigh & Glowing Red-Nosed Rudolph Gliding Across the Aurora */}
          <div className="advent-sleigh absolute top-16 left-0 text-amber-100">
            <svg
              width="136"
              height="30"
              viewBox="0 0 124 26"
              fill="currentColor"
              className="drop-shadow-[0_0_12px_rgba(253,224,71,0.7)]"
            >
              <path d="M8 18 C12 18 16 14 20 14 L32 14 C35 14 37 16 37 19 L12 19 C9 19 6 17 5 14 C6 15 7 18 8 18 Z" fill="#F43F5E" />
              <path d="M12 21 L39 21 C41 21 43 19.5 44 18" stroke="#FCD34D" strokeWidth="1.8" fill="none" strokeLinecap="round" />
              <circle cx="24" cy="11" r="3.2" fill="#FDE68A" />
              <path d="M36 16 L108 14" stroke="#FCD34D" strokeWidth="1" fill="none" opacity="0.8" />
              <g transform="translate(56, 8)">
                <ellipse cx="7" cy="8" rx="5.5" ry="2.6" />
                <circle cx="13" cy="5.2" r="1.9" />
                <path d="M13 3.2 L14.8 0.8 M13 3.2 L11.8 1.2 M4 10 L2.5 14 M10 10 L11.5 14" stroke="currentColor" strokeWidth="1.2" fill="none" />
              </g>
              <g transform="translate(80, 7)">
                <ellipse cx="7" cy="8" rx="5.5" ry="2.6" />
                <circle cx="13" cy="5.2" r="1.9" />
                <path d="M13 3.2 L14.8 0.8 M13 3.2 L11.8 1.2 M4 10 L2.5 14 M10 10 L11.5 14" stroke="currentColor" strokeWidth="1.2" fill="none" />
              </g>
              <g transform="translate(103, 6)">
                <ellipse cx="7" cy="8" rx="5.5" ry="2.6" />
                <circle cx="13" cy="5.2" r="1.9" />
                <circle cx="15.5" cy="5.4" r="1.8" fill="#FB7185" />
                <path d="M13 3.2 L14.8 0.8 M13 3.2 L11.8 1.2 M4 10 L2.5 14 M10 10 L11.5 14" stroke="currentColor" strokeWidth="1.2" fill="none" />
              </g>
            </svg>
          </div>

          {/* Multi-Depth Falling Snowflakes */}
          {snowflakes.map((flake) =>
            flake.isStarFlake ? (
              <span
                key={flake.id}
                className="advent-snowflake absolute top-0 text-sky-100 leading-none select-none"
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
                className="advent-snowflake absolute top-0 rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.85)]"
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

          {/* Celebratory Festive Confetti Burst on Door Open / Snow Flurry */}
          {confettiPieces.length > 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              {confettiPieces.map((piece) => (
                <span
                  key={piece.id}
                  className="advent-confetti absolute"
                  style={
                    {
                      width: piece.isStar ? 'auto' : `${piece.size}px`,
                      height: piece.isStar ? 'auto' : `${piece.size * 0.6}px`,
                      borderRadius: piece.isStar ? undefined : '3px',
                      backgroundColor: piece.isStar ? 'transparent' : piece.color,
                      color: piece.color,
                      fontSize: piece.isStar ? '16px' : undefined,
                      '--confetti-x': `${piece.x}px`,
                      '--confetti-y': `${piece.y}px`,
                      '--confetti-rot': `${piece.rot}deg`,
                    } as React.CSSProperties
                  }
                >
                  {piece.isStar ? '✦' : ''}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Festive Twinkling Fairy Light Garland Across Top Edge */}
      <div aria-hidden="true" className="relative z-20 w-full h-6 overflow-hidden pointer-events-none shrink-0">
        <svg viewBox="0 0 1200 26" preserveAspectRatio="none" className="w-full h-full">
          <path
            d="M0 4 Q 150 22 300 6 T 600 6 T 900 6 T 1200 6"
            fill="none"
            stroke="rgba(148, 163, 184, 0.4)"
            strokeWidth="1.5"
          />
        </svg>
        <div className="absolute inset-0 flex items-start justify-around px-4 pt-1">
          {Array.from({ length: 18 }, (_, i) => {
            const bulb = FAIRY_LIGHT_BULBS[i % FAIRY_LIGHT_BULBS.length];
            const dipPx = i % 3 === 1 ? 8 : i % 3 === 2 ? 5 : 2;
            return (
              <span
                key={i}
                className="advent-bulb inline-block w-2.5 h-3.5 rounded-full"
                style={
                  {
                    marginTop: `${dipPx}px`,
                    backgroundColor: bulb.color,
                    boxShadow: `0 0 10px 2px ${bulb.glow}`,
                    '--bulb-duration': `${1.8 + (i % 4) * 0.45}s`,
                    '--bulb-delay': `${(i % 6) * 0.25}s`,
                  } as React.CSSProperties
                }
              />
            );
          })}
        </div>
      </div>

      {/* Layer 3: Cheerful Header Strip */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-4 px-5 md:px-8 pt-1 pb-3">
        <div className="min-w-0 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-500 via-red-600 to-amber-500 border border-amber-200/60 flex items-center justify-center text-2xl shadow-[0_0_20px_rgba(244,63,94,0.45)] shrink-0 select-none">
            🎄
          </div>
          <div className="min-w-0">
            <h1 className="font-party-rounded text-2xl md:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-white to-emerald-200 tracking-tight drop-shadow-sm">
              Winter Village Advent Calendar
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs md:text-sm text-sky-100/90 font-medium mt-0.5 tabular-nums">
              <span>{formattedDate}</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-300 font-semibold">
                {openedDoorsSet.size} of 24 doors opened
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-300 font-semibold">
                {sleepsUntilChristmas === 0
                  ? 'Merry Christmas!'
                  : sleepsUntilChristmas === 1
                  ? '1 sleep until Christmas'
                  : `${sleepsUntilChristmas} sleeps until Christmas`}
              </span>
              {adventConfig.parentPreviewMode && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-pink-300 font-semibold">
                    <Eye className="w-3.5 h-3.5" />
                    <span>Parent Preview Active</span>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {isDoor25Available && showingDoorsGridOnChristmas && (
            <button
              type="button"
              onClick={() => setShowingDoorsGridOnChristmas(false)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-rose-500 to-red-600 hover:brightness-110 border border-yellow-200/70 text-xs md:text-sm font-bold text-white shadow-lg transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4 text-yellow-100 shrink-0" />
              <span>Back to Door 25</span>
            </button>
          )}

          {adventConfig.enableAnimations && (
            <button
              type="button"
              onClick={triggerSnowFlurry}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500/85 to-indigo-600/85 hover:from-sky-400 hover:to-indigo-500 border border-sky-200/45 text-xs md:text-sm font-bold text-white shadow-md transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Snowflake className="w-4 h-4 text-sky-100" />
              <span>Magic Snow!</span>
            </button>
          )}

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/12 hover:bg-white/22 border border-white/20 text-xs md:text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Open Advent Calendar Settings"
            >
              <Settings className="w-4 h-4 text-amber-300" />
              <span className="hidden sm:inline">Calendar Settings</span>
            </button>
          )}
        </div>
      </header>

      {/* Friendly Inline Feedback Banner when a locked future door is tapped */}
      {lockedNotice && (
        <div
          role="status"
          className="relative z-30 mx-5 md:mx-8 mb-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-900/95 via-purple-900/95 to-indigo-900/95 border border-amber-300/60 text-amber-50 text-xs md:text-sm font-semibold flex items-center justify-between gap-3 shadow-xl"
        >
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-amber-300 shrink-0" />
            <span>{lockedNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setLockedNotice(null)}
            className="text-xs text-amber-200 hover:text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            Got it
          </button>
        </div>
      )}

      {/* Layer 4: Magical Christmas Day Door 25 Centerpiece OR Colourful 24-Door Grid */}
      {isDoor25Available && !showingDoorsGridOnChristmas ? (
        <ChristmasDoor25
          onOpen={handleOpenDoor25}
          onViewDoorsGrid={() => setShowingDoorsGridOnChristmas(true)}
          isOpening={isDoor25Opening}
          enableAnimations={adventConfig.enableAnimations}
        />
      ) : (
      <div className="relative z-20 flex-1 min-h-0 px-5 md:px-8 pb-4 overflow-y-auto lg:overflow-hidden agenda-scroll">
        <div className="h-full grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 lg:grid-rows-4 gap-3 md:gap-3.5">
          {doorOrder.map((dayNum, gridIndex) => {
            const content = dayLookup.get(dayNum);
            const isUnlocked = canOpenDoorOnDate(
              dayNum,
              now,
              adventConfig.parentPreviewMode
            );
            const isOpened = openedDoorsSet.has(dayNum);
            const isTodayDoor = isDecember && currentDayOfMonth === dayNum;
            const isChristmasEve = dayNum === 24;
            const isShaking = shakingDoor === dayNum;
            const isBursting = burstDoor === dayNum;
            const theme = FESTIVE_DOOR_THEMES[(dayNum - 1 + gridIndex) % FESTIVE_DOOR_THEMES.length];

            return (
              <button
                key={dayNum}
                type="button"
                onClick={() => handleDoorTap(dayNum)}
                aria-label={`December ${dayNum} door${
                  isOpened
                    ? ' (opened, tap to revisit)'
                    : isUnlocked
                    ? ' (ready to open)'
                    : ' (locked until December ' + dayNum + ')'
                }`}
                className={`group relative min-h-[96px] lg:min-h-0 rounded-2xl border-2 transition-all duration-200 flex flex-col items-center justify-center p-2.5 text-center overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  isShaking ? 'animate-advent-shake' : ''
                } ${isBursting ? 'animate-advent-burst' : ''} ${
                  !isOpened && isUnlocked && isTodayDoor ? 'animate-advent-today' : ''
                } ${
                  isOpened
                    ? 'bg-gradient-to-b from-amber-500/30 via-emerald-900/75 to-indigo-950/90 border-amber-300/70 hover:border-amber-200 shadow-[inset_0_2px_20px_rgba(251,191,36,0.28)]'
                    : isUnlocked
                    ? isTodayDoor
                      ? 'bg-gradient-to-br from-amber-400 via-rose-500 to-red-600 border-yellow-200 shadow-[0_0_30px_rgba(251,191,36,0.65)] hover:brightness-110'
                      : `bg-gradient-to-br ${theme.bg} border-amber-200/80 shadow-[0_6px_20px_rgba(0,0,0,0.4)] hover:-translate-y-0.5 hover:brightness-110`
                    : isChristmasEve
                    ? 'bg-gradient-to-br from-red-700/85 via-amber-600/80 to-rose-900/88 border-amber-300/75 hover:brightness-105'
                    : `bg-gradient-to-br ${theme.bg} ${theme.border} opacity-90 hover:opacity-100`
                }`}
              >
                {/* Gift-Wrap Crossed Ribbon Bands on Closed Doors */}
                {!isOpened && (
                  <>
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-2.5 ${
                        isTodayDoor ? 'bg-yellow-200/45' : theme.ribbon
                      }`}
                    />
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-2.5 ${
                        isTodayDoor ? 'bg-yellow-200/45' : theme.ribbon
                      }`}
                    />
                    {/* Soft frosted shimmer overlay on locked future doors so they stay bright yet clearly locked */}
                    {!isUnlocked && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-slate-950/28 backdrop-blur-[0.5px]"
                      />
                    )}
                  </>
                )}

                {/* Subtle Inner Storybook Border */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-1.5 rounded-xl border ${
                    isOpened
                      ? 'border-amber-200/35'
                      : isTodayDoor
                      ? 'border-yellow-100/70'
                      : 'border-white/25'
                  }`}
                />

                {/* Top Corner Status Icon */}
                <div className="absolute top-2.5 right-2.5 z-10">
                  {isOpened ? (
                    <span className="w-5 h-5 rounded-full bg-emerald-400/90 text-slate-950 flex items-center justify-center shadow-sm">
                      <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
                    </span>
                  ) : isUnlocked ? (
                    <Sparkles className="w-4 h-4 text-yellow-200 drop-shadow" aria-hidden="true" />
                  ) : isChristmasEve ? (
                    <Star className="w-4 h-4 text-amber-200 fill-amber-300" aria-hidden="true" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-white/75 drop-shadow" aria-hidden="true" />
                  )}
                </div>

                {/* Top-Left Mini Festive Motif Peek on Christmas Eve or Today */}
                {!isOpened && isChristmasEve && (
                  <span aria-hidden="true" className="absolute top-2 left-2.5 z-10 text-sm leading-none">
                    🎅
                  </span>
                )}
                {!isOpened && isTodayDoor && !isChristmasEve && (
                  <span aria-hidden="true" className="absolute top-2 left-2.5 z-10 text-sm leading-none">
                    🎁
                  </span>
                )}

                {/* Door Centerpiece */}
                {isOpened ? (
                  <div className="relative z-10 flex flex-col items-center">
                    <span className="text-3xl md:text-4xl leading-none select-none mb-1 group-hover:scale-115 transition-transform drop-shadow-md">
                      {content?.motif || '🎄'}
                    </span>
                    <span className="font-party-rounded text-lg md:text-xl font-extrabold text-amber-200 tabular-nums leading-none">
                      Day {dayNum}
                    </span>
                    <span className="text-[11px] text-white/95 font-semibold mt-1 truncate max-w-[130px] px-1">
                      {content?.themeTitle || 'Opened'}
                    </span>
                  </div>
                ) : (
                  <div className="relative z-10 flex flex-col items-center">
                    <span
                      className={`font-party-rounded text-4xl md:text-5xl xl:text-[3.5rem] font-extrabold tabular-nums leading-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] ${
                        isTodayDoor ? 'text-white' : theme.numberColor
                      }`}
                    >
                      {dayNum}
                    </span>
                    <span
                      className={`text-[11px] font-bold mt-1.5 whitespace-nowrap px-2 py-0.5 rounded-md ${
                        isTodayDoor
                          ? 'bg-slate-950/35 text-yellow-100'
                          : isUnlocked
                          ? 'bg-slate-950/30 text-amber-100'
                          : 'text-white/85 drop-shadow-sm'
                      }`}
                    >
                      {isUnlocked
                        ? isTodayDoor
                          ? 'Tap to Open!'
                          : 'Open Me!'
                        : isChristmasEve
                        ? 'Christmas Eve'
                        : `Dec ${dayNum}`}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
      )}

      {/* Daily Surprise Reveal Modal */}
      {activeDayContent && (
        <AdventDoorModal
          dayContent={activeDayContent}
          openedDaysSorted={openedDaysSorted}
          enableSoundEffects={adventConfig.enableSoundEffects}
          onSelectDay={(day) => setActiveDayNumber(day)}
          onTriggerSnowFlurry={triggerSnowFlurry}
          onClose={() => setActiveDayNumber(null)}
        />
      )}

      {/* Full-Screen Christmas Day Extravaganza Takeover (Visual Only) */}
      {isExtravaganzaOpen && (
        <ChristmasExtravaganza
          enableAnimations={adventConfig.enableAnimations}
          onClose={() => setIsExtravaganzaOpen(false)}
        />
      )}
    </div>
  );
};
