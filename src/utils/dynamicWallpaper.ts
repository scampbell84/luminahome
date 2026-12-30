import {
  PresetShuffleMode,
  SolarPhase,
  WallpaperCategoryId,
  WallpaperPreset,
  WeatherData,
  WeatherMood,
} from '../types/config';
import { WALLPAPER_PRESETS, getPresetById, getPresetsByCategory } from '../constants/wallpapers';
import { createShuffledDeck } from './shuffleDeck';

const SHUFFLE_STORAGE_KEY = 'lumina_wallpaper_shuffle_state_v1';

interface StoredShuffleState {
  scopeKey: string;
  deckIds: string[];
  cursor: number;
  lastChangedAt: number;
}

export const SOLAR_PHASE_META: Record<
  SolarPhase,
  { label: string; shortLabel: string; windowHint: string }
> = {
  dawn: {
    label: 'Sunrise & Dawn',
    shortLabel: 'Sunrise',
    windowHint: '45m before – 65m after sunrise',
  },
  day: {
    label: 'Daytime',
    shortLabel: 'Day',
    windowHint: 'Full daylight hours',
  },
  golden: {
    label: 'Golden Hour & Sunset',
    shortLabel: 'Sunset',
    windowHint: '75m before – 15m after sunset',
  },
  dusk: {
    label: 'Twilight & Dusk',
    shortLabel: 'Twilight',
    windowHint: '15m – 60m after sunset',
  },
  night: {
    label: 'Night Sky',
    shortLabel: 'Night',
    windowHint: 'After twilight until dawn',
  },
};

export const WEATHER_MOOD_META: Record<WeatherMood, { label: string; shortLabel: string }> = {
  clear: { label: 'Clear Sky', shortLabel: 'Clear' },
  partly_cloudy: { label: 'Partly Cloudy', shortLabel: 'Partly Cloudy' },
  cloudy: { label: 'Overcast & Cloudy', shortLabel: 'Cloudy' },
  fog: { label: 'Fog & Mist', shortLabel: 'Fog' },
  rain: { label: 'Rain & Showers', shortLabel: 'Rain' },
  storm: { label: 'Thunderstorm', shortLabel: 'Storm' },
  snow: { label: 'Snow & Winter', shortLabel: 'Snow' },
};

// Curated matrix of 4K presets for every WeatherMood x SolarPhase combination
const WEATHER_SOLAR_MATRIX: Record<WeatherMood, Record<SolarPhase, string[]>> = {
  clear: {
    dawn: ['sunrise-meadow', 'rolling-dawn', 'mountain-lake'],
    day: ['clear-sunbeams', 'mountain-lake', 'lake-panorama', 'turquoise-swell'],
    golden: ['sunset-clouds', 'golden-horizon', 'namib-dunes', 'golden-shore'],
    dusk: ['twilight-peaks', 'open-valley', 'twilight-skyline'],
    night: ['galactic-peaks', 'desert-stars', 'aurora-night', 'atacama-sky'],
  },
  partly_cloudy: {
    dawn: ['sunrise-meadow', 'emerald-moraine', 'golden-shore'],
    day: ['fair-clouds', 'alpine-summit', 'autumn-haze', 'sunlit-redwoods'],
    golden: ['sunset-clouds', 'canyon-highway', 'ocean-sunset'],
    dusk: ['twilight-peaks', 'nordic-fjord', 'ocean-sunset'],
    night: ['moonlit-waters', 'aurora-night', 'atacama-sky'],
  },
  cloudy: {
    dawn: ['overcast-clouds', 'misty-cliffs', 'nordic-fjord'],
    day: ['overcast-clouds', 'nordic-fjord', 'misty-cliffs', 'deep-atlantic'],
    golden: ['ocean-sunset', 'overcast-clouds', 'misty-cliffs'],
    dusk: ['twilight-skyline', 'deep-atlantic', 'moonlit-waters'],
    night: ['moonlit-waters', 'dark-monolith', 'japanese-zen'],
  },
  fog: {
    dawn: ['morning-fog', 'misty-pines', 'deep-forest'],
    day: ['morning-fog', 'deep-forest', 'emerald-moraine'],
    golden: ['misty-pines', 'morning-fog', 'misty-cliffs'],
    dusk: ['misty-pines', 'misty-cliffs', 'deep-forest'],
    night: ['deep-forest', 'misty-pines', 'dark-monolith'],
  },
  rain: {
    dawn: ['rainy-landscape', 'rainy-glass', 'deep-forest'],
    day: ['rainy-landscape', 'rainy-glass', 'deep-forest'],
    golden: ['rainy-glass', 'rainy-landscape', 'misty-cliffs'],
    dusk: ['rainy-city', 'rainy-glass', 'lantern-dusk'],
    night: ['rainy-city', 'rainy-glass', 'lantern-dusk'],
  },
  storm: {
    dawn: ['thunderstorm-sky', 'rainy-landscape'],
    day: ['thunderstorm-sky', 'overcast-clouds', 'rainy-landscape'],
    golden: ['thunderstorm-sky', 'rainy-glass'],
    dusk: ['thunderstorm-sky', 'rainy-city'],
    night: ['thunderstorm-sky', 'rainy-city', 'rainy-glass'],
  },
  snow: {
    dawn: ['snowfall-winter', 'winter-peaks', 'himalayan-snow'],
    day: ['winter-peaks', 'snowfall-winter', 'himalayan-snow', 'winter-spruce'],
    golden: ['winter-peaks', 'winter-spruce', 'snowfall-winter'],
    dusk: ['winter-spruce', 'snowfall-winter'],
    night: ['winter-spruce', 'snowfall-winter', 'aurora-night'],
  },
};

export function classifyWeatherMood(weatherCode?: number): WeatherMood {
  if (typeof weatherCode !== 'number' || Number.isNaN(weatherCode)) return 'partly_cloudy';
  if (weatherCode === 0) return 'clear';
  if (weatherCode === 1 || weatherCode === 2) return 'partly_cloudy';
  if (weatherCode === 3) return 'cloudy';
  if (weatherCode === 45 || weatherCode === 48) return 'fog';
  if (
    (weatherCode >= 51 && weatherCode <= 67) ||
    (weatherCode >= 80 && weatherCode <= 82)
  ) {
    return 'rain';
  }
  if (
    (weatherCode >= 71 && weatherCode <= 77) ||
    weatherCode === 85 ||
    weatherCode === 86
  ) {
    return 'snow';
  }
  if (weatherCode >= 95 && weatherCode <= 99) {
    return 'storm';
  }
  return 'partly_cloudy';
}

/**
 * Parses an Open-Meteo sunrise/sunset ISO timestamp (e.g. "2026-12-30T08:44" or ISO UTC)
 * into minutes since local midnight [0..1439] so comparisons stay resilient across days.
 */
function parseTimeOfDayMinutes(isoString?: string): number | null {
  if (!isoString) return null;
  const match = isoString.match(/T(\d{2}):(\d{2})/);
  if (match) {
    const hours = parseInt(match[1], 10);
    const mins = parseInt(match[2], 10);
    if (!Number.isNaN(hours) && !Number.isNaN(mins)) {
      return hours * 60 + mins;
    }
  }
  const parsed = new Date(isoString);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.getHours() * 60 + parsed.getMinutes();
  }
  return null;
}

export function formatSolarClockLabel(isoString?: string): string | null {
  const totalMins = parseTimeOfDayMinutes(isoString);
  if (totalMins === null) return null;
  const h = Math.floor(totalMins / 60) % 24;
  const m = totalMins % 60;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function getSolarPhase(
  now: Date,
  sunriseIso?: string,
  sunsetIso?: string,
  isDayFallback?: boolean
): SolarPhase {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const sunriseMins = parseTimeOfDayMinutes(sunriseIso);
  const sunsetMins = parseTimeOfDayMinutes(sunsetIso);

  if (sunriseMins !== null && sunsetMins !== null && sunsetMins > sunriseMins) {
    const dawnStart = sunriseMins - 45;
    const dawnEnd = sunriseMins + 65;
    const goldenStart = Math.max(dawnEnd, sunsetMins - 75);
    const goldenEnd = sunsetMins + 15;
    const duskEnd = sunsetMins + 60;

    if (nowMinutes >= dawnStart && nowMinutes <= dawnEnd) return 'dawn';
    if (nowMinutes > dawnEnd && nowMinutes < goldenStart) return 'day';
    if (nowMinutes >= goldenStart && nowMinutes <= goldenEnd) return 'golden';
    if (nowMinutes > goldenEnd && nowMinutes <= duskEnd) return 'dusk';
    return 'night';
  }

  // Fallback clock schedule if sunrise/sunset hasn't loaded yet
  if (typeof isDayFallback === 'boolean' && !isDayFallback) {
    if (nowMinutes >= 18 * 60 + 30 && nowMinutes <= 19 * 60 + 45) return 'dusk';
    return 'night';
  }
  if (nowMinutes >= 5 * 60 + 30 && nowMinutes < 7 * 60 + 30) return 'dawn';
  if (nowMinutes >= 7 * 60 + 30 && nowMinutes < 16 * 60 + 45) return 'day';
  if (nowMinutes >= 16 * 60 + 45 && nowMinutes < 18 * 60 + 30) return 'golden';
  if (nowMinutes >= 18 * 60 + 30 && nowMinutes < 19 * 60 + 45) return 'dusk';
  return 'night';
}

export interface DynamicWallpaperResolution {
  preset: WallpaperPreset;
  solarPhase: SolarPhase;
  solarLabel: string;
  weatherMood: WeatherMood;
  weatherLabel: string;
  sunriseLabel: string | null;
  sunsetLabel: string | null;
  candidates: WallpaperPreset[];
}

export function resolveWeatherTimeWallpaper(
  weather: WeatherData | null,
  options?: {
    now?: Date;
    overrideSolarPhase?: SolarPhase;
    overrideWeatherMood?: WeatherMood;
    variationIntervalMinutes?: number;
  }
): DynamicWallpaperResolution {
  const now = options?.now ?? new Date();
  const sunriseIso = weather?.sunrise || weather?.daily?.[0]?.sunrise;
  const sunsetIso = weather?.sunset || weather?.daily?.[0]?.sunset;

  const solarPhase =
    options?.overrideSolarPhase ??
    getSolarPhase(now, sunriseIso, sunsetIso, weather?.isDay);
  const weatherMood =
    options?.overrideWeatherMood ?? classifyWeatherMood(weather?.weatherCode);

  const candidateIds =
    WEATHER_SOLAR_MATRIX[weatherMood]?.[solarPhase] || ['mountain-lake'];
  const candidates = candidateIds.map((id) => getPresetById(id));

  // Rotate gently among matching scenes on the configured wide interval (default 12h)
  const intervalMins = Math.max(60, options?.variationIntervalMinutes || 720);
  const bucket = Math.floor(now.getTime() / (intervalMins * 60 * 1000));
  const chosenPreset =
    options?.overrideSolarPhase || options?.overrideWeatherMood
      ? candidates[0]
      : candidates[bucket % candidates.length];

  return {
    preset: chosenPreset,
    solarPhase,
    solarLabel: SOLAR_PHASE_META[solarPhase].label,
    weatherMood,
    weatherLabel: WEATHER_MOOD_META[weatherMood].label,
    sunriseLabel: formatSolarClockLabel(sunriseIso),
    sunsetLabel: formatSolarClockLabel(sunsetIso),
    candidates,
  };
}

// =========================================================================
// Persistent Non-Repeating Shuffle Engine for 4K Presets (1h / 12h / Daily)
// =========================================================================

function readShuffleState(): StoredShuffleState | null {
  try {
    const raw = window.localStorage.getItem(SHUFFLE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.scopeKey === 'string' &&
      Array.isArray(parsed.deckIds) &&
      typeof parsed.cursor === 'number' &&
      typeof parsed.lastChangedAt === 'number'
    ) {
      return parsed as StoredShuffleState;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function writeShuffleState(state: StoredShuffleState): void {
  try {
    window.localStorage.setItem(SHUFFLE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota/privacy errors
  }
}

function buildDeckIds(pool: WallpaperPreset[], avoidFirstId?: string): string[] {
  if (pool.length === 0) return [WALLPAPER_PRESETS[0].id];
  const avoidIdx = avoidFirstId ? pool.findIndex((p) => p.id === avoidFirstId) : -1;
  const order = createShuffledDeck(pool.length, avoidIdx);
  return order.map((idx) => pool[idx].id);
}

export function getPresetPoolForMode(
  mode: PresetShuffleMode,
  categoryId?: WallpaperCategoryId
): WallpaperPreset[] {
  if (mode === 'shuffle_category') {
    const catPool = getPresetsByCategory(categoryId || 'mountains');
    return catPool.length > 0 ? catPool : WALLPAPER_PRESETS;
  }
  return WALLPAPER_PRESETS;
}

/**
 * Resolves the active 4K preset wallpaper for single, shuffle_category, or shuffle_all modes.
 * Persists shuffle position & timestamp in localStorage so wide intervals (1h / 12h / Daily)
 * survive page reloads and only advance when the interval elapses or the user clicks Shuffle Now.
 */
export function resolveActivePresetWallpaper(options: {
  presetWallpaper: string;
  presetMode?: PresetShuffleMode;
  presetCategory?: WallpaperCategoryId;
  rotateIntervalMinutes?: number;
  forceNext?: boolean;
  nowMs?: number;
}): {
  preset: WallpaperPreset;
  nextChangeAt: number | null;
  poolSize: number;
} {
  const mode: PresetShuffleMode = options.presetMode || 'single';
  if (mode === 'single') {
    return {
      preset: getPresetById(options.presetWallpaper),
      nextChangeAt: null,
      poolSize: 1,
    };
  }

  const categoryId: WallpaperCategoryId = options.presetCategory || 'mountains';
  const pool = getPresetPoolForMode(mode, categoryId);
  const poolIdSet = new Set(pool.map((p) => p.id));
  const scopeKey = mode === 'shuffle_category' ? `cat:${categoryId}` : 'all';
  const intervalMinutes =
    options.rotateIntervalMinutes && options.rotateIntervalMinutes >= 60
      ? options.rotateIntervalMinutes
      : 720;
  const intervalMs = intervalMinutes * 60 * 1000;
  const nowMs = options.nowMs ?? Date.now();

  let state = readShuffleState();

  // Initialize fresh deck if scope changed or deck has invalid IDs
  const isValidExisting =
    state &&
    state.scopeKey === scopeKey &&
    state.deckIds.length === pool.length &&
    state.deckIds.every((id) => poolIdSet.has(id));

  if (!isValidExisting) {
    const deckIds = buildDeckIds(pool);
    state = {
      scopeKey,
      deckIds,
      cursor: 0,
      lastChangedAt: nowMs,
    };
    writeShuffleState(state);
  } else if (state && (options.forceNext || nowMs - state.lastChangedAt >= intervalMs)) {
    const currentId = state.deckIds[state.cursor % state.deckIds.length];
    const nextCursor = state.cursor + 1;
    if (nextCursor >= state.deckIds.length) {
      state = {
        scopeKey,
        deckIds: buildDeckIds(pool, currentId),
        cursor: 0,
        lastChangedAt: nowMs,
      };
    } else {
      state = {
        ...state,
        cursor: nextCursor,
        lastChangedAt: nowMs,
      };
    }
    writeShuffleState(state);
  }

  const activeId = state!.deckIds[state!.cursor % state!.deckIds.length];
  return {
    preset: getPresetById(activeId),
    nextChangeAt: state!.lastChangedAt + intervalMs,
    poolSize: pool.length,
  };
}

export function formatShuffleIntervalLabel(minutes?: number): string {
  if (!minutes || minutes < 60) return '12 Hours';
  if (minutes === 60) return '1 Hour';
  if (minutes === 720) return '12 Hours';
  if (minutes === 1440) return 'Daily';
  if (minutes % 60 === 0) return `${minutes / 60} Hours`;
  return `${minutes} min`;
}
