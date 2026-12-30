export interface MoonPhaseInfo {
  phaseName: string;
  illuminationPercent: number;
  ageDays: number;
  cycleProgress: number; // 0..1 (0 = new, 0.5 = full)
  daysToFullMoon: number;
  daysToNewMoon: number;
}

const SYNODIC_MONTH = 29.53058867;
const KNOWN_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);

export function getMoonPhaseInfo(date: Date = new Date()): MoonPhaseInfo {
  const diffDays = (date.getTime() - KNOWN_NEW_MOON_MS) / 86400000;
  const ageDays = ((diffDays % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
  const cycleProgress = ageDays / SYNODIC_MONTH;
  const illuminationPercent = Math.round(((1 - Math.cos(cycleProgress * 2 * Math.PI)) / 2) * 100);

  let phaseName = 'New Moon';
  if (cycleProgress < 0.03 || cycleProgress >= 0.97) phaseName = 'New Moon';
  else if (cycleProgress < 0.22) phaseName = 'Waxing Crescent';
  else if (cycleProgress < 0.28) phaseName = 'First Quarter';
  else if (cycleProgress < 0.47) phaseName = 'Waxing Gibbous';
  else if (cycleProgress < 0.53) phaseName = 'Full Moon';
  else if (cycleProgress < 0.72) phaseName = 'Waning Gibbous';
  else if (cycleProgress < 0.78) phaseName = 'Last Quarter';
  else phaseName = 'Waning Crescent';

  const halfCycle = SYNODIC_MONTH / 2;
  const rawDaysToFull = halfCycle - ageDays;
  const daysToFullMoon = Math.round(rawDaysToFull >= 0 ? rawDaysToFull : rawDaysToFull + SYNODIC_MONTH);
  const daysToNewMoon = Math.round(SYNODIC_MONTH - ageDays);

  return {
    phaseName,
    illuminationPercent,
    ageDays: Number(ageDays.toFixed(1)),
    cycleProgress,
    daysToFullMoon,
    daysToNewMoon,
  };
}

const COMPASS_POINTS = [
  'N', 'NNE', 'NE', 'ENE',
  'E', 'ESE', 'SE', 'SSE',
  'S', 'SSW', 'SW', 'WSW',
  'W', 'WNW', 'NW', 'NNW',
];

export function getCompassDirection(degrees?: number): string {
  if (typeof degrees !== 'number' || !Number.isFinite(degrees)) return '—';
  const normalized = ((degrees % 360) + 360) % 360;
  const idx = Math.round(normalized / 22.5) % 16;
  return COMPASS_POINTS[idx];
}

export function getUvCategory(uv?: number): {
  label: string;
  advice: string;
  percent: number;
} {
  const value = typeof uv === 'number' && Number.isFinite(uv) ? Math.max(0, uv) : 0;
  const percent = Math.min(100, (value / 11) * 100);
  if (value < 3) {
    return { label: 'Low', advice: 'No special sun protection needed right now.', percent };
  }
  if (value < 6) {
    return { label: 'Moderate', advice: 'Seek shade near midday and wear SPF if outdoors.', percent };
  }
  if (value < 8) {
    return { label: 'High', advice: 'Sunscreen, sunglasses, and hat recommended outdoors.', percent };
  }
  if (value < 11) {
    return { label: 'Very High', advice: 'Minimize direct sun exposure between 11:00 and 15:00.', percent };
  }
  return { label: 'Extreme', advice: 'Avoid unprotected sun exposure during peak hours.', percent };
}

export function getVisibilityDescriptor(visibility?: number, unit: 'km' | 'mi' = 'km'): string {
  if (typeof visibility !== 'number' || !Number.isFinite(visibility)) {
    return 'Standard atmospheric visibility.';
  }
  const km = unit === 'mi' ? visibility * 1.60934 : visibility;
  if (km >= 15) return 'Crystal clear view across the horizon.';
  if (km >= 10) return 'Clear visibility for travel and outdoor plans.';
  if (km >= 5) return 'Light haze or distant mist reducing far sightlines.';
  if (km >= 2) return 'Reduced visibility due to mist, rain, or low cloud.';
  return 'Low visibility — take extra care on roads.';
}

export function getHumidityComfort(humidity: number, dewPoint?: number, tempUnit: string = '°C'): string {
  const dpNote = typeof dewPoint === 'number' ? `Dew point is ${dewPoint}${tempUnit}. ` : '';
  if (humidity < 35) return `${dpNote}Dry air indoors and outdoors.`;
  if (humidity <= 65) return `${dpNote}Comfortable atmospheric moisture.`;
  if (humidity <= 80) return `${dpNote}Slightly damp air.`;
  return `${dpNote}High moisture — expect damp surfaces or mist.`;
}

export function getFeelsLikeNote(temp: number, apparentTemp: number): string {
  const diff = apparentTemp - temp;
  if (diff <= -3) return 'Wind is making it feel noticeably colder than the air temperature.';
  if (diff <= -1) return 'Light breeze makes it feel slightly cooler.';
  if (diff >= 3) return 'Humidity is making it feel warmer than the actual temperature.';
  if (diff >= 1) return 'Slightly warmer feel due to calm air and moisture.';
  return 'Similar to the actual air temperature.';
}

export function formatClockTimeFromIso(iso?: string, format24 = false): string {
  if (!iso || typeof iso !== 'string') return '—';
  const match = iso.match(/T(\d{2}):(\d{2})/);
  if (!match) return '—';
  const hours = parseInt(match[1], 10);
  const mins = match[2];
  if (format24) {
    return `${String(hours).padStart(2, '0')}:${mins}`;
  }
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 || 12;
  return `${h12}:${mins} ${suffix}`;
}

export function formatHourLabel(hour: number, format24 = false): string {
  if (format24) {
    return `${String(hour).padStart(2, '0')}:00`;
  }
  if (hour === 0) return '12 AM';
  if (hour === 12) return '12 PM';
  return hour > 12 ? `${hour - 12} PM` : `${hour} AM`;
}

export function formatDaylightDuration(seconds?: number): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return '—';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.round((seconds % 3600) / 60);
  return `${hrs}h ${mins}m`;
}

export function getSunProgress(sunriseIso?: string, sunsetIso?: string): {
  progress: number; // 0 at sunrise, 1 at sunset, clamped 0..1 when daytime
  isDaytime: boolean;
} {
  if (!sunriseIso || !sunsetIso) return { progress: 0.5, isDaytime: true };
  const parseMinutes = (iso: string): number | null => {
    const m = iso.match(/T(\d{2}):(\d{2})/);
    if (!m) return null;
    return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
  };
  const rise = parseMinutes(sunriseIso);
  const set = parseMinutes(sunsetIso);
  if (rise === null || set === null || set <= rise) return { progress: 0.5, isDaytime: true };

  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  if (nowMin < rise) return { progress: 0, isDaytime: false };
  if (nowMin > set) return { progress: 1, isDaytime: false };
  return { progress: (nowMin - rise) / (set - rise), isDaytime: true };
}

export interface DynamicSkyTheme {
  backdropGradient: string;
  orbPrimary: string;
  orbSecondary: string;
  mood: 'clear-day' | 'clear-night' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'fog';
}

export function getDynamicSkyTheme(weatherCode: number, isDay = true): DynamicSkyTheme {
  // Thunderstorms
  if (weatherCode >= 95) {
    return {
      backdropGradient: 'linear-gradient(165deg, #0c1222 0%, #1a2338 48%, #0c101d 100%)',
      orbPrimary: 'radial-gradient(circle, rgba(99, 102, 241, 0.28) 0%, transparent 68%)',
      orbSecondary: 'radial-gradient(circle, rgba(56, 189, 248, 0.16) 0%, transparent 68%)',
      mood: 'storm',
    };
  }
  // Snow / Freezing
  if ((weatherCode >= 71 && weatherCode <= 77) || weatherCode === 85 || weatherCode === 86) {
    return {
      backdropGradient: isDay
        ? 'linear-gradient(165deg, #1b2f48 0%, #2c4663 48%, #121e30 100%)'
        : 'linear-gradient(165deg, #0d1828 0%, #1a2c44 48%, #0a111d 100%)',
      orbPrimary: 'radial-gradient(circle, rgba(186, 230, 253, 0.28) 0%, transparent 68%)',
      orbSecondary: 'radial-gradient(circle, rgba(148, 163, 184, 0.2) 0%, transparent 68%)',
      mood: 'snow',
    };
  }
  // Rain / Showers / Drizzle
  if ((weatherCode >= 51 && weatherCode <= 67) || (weatherCode >= 80 && weatherCode <= 82)) {
    return {
      backdropGradient: isDay
        ? 'linear-gradient(165deg, #132238 0%, #1f3551 50%, #0d1626 100%)'
        : 'linear-gradient(165deg, #091220 0%, #142236 50%, #070d18 100%)',
      orbPrimary: 'radial-gradient(circle, rgba(56, 189, 248, 0.22) 0%, transparent 68%)',
      orbSecondary: 'radial-gradient(circle, rgba(100, 116, 139, 0.22) 0%, transparent 68%)',
      mood: 'rain',
    };
  }
  // Fog
  if (weatherCode === 45 || weatherCode === 48) {
    return {
      backdropGradient: isDay
        ? 'linear-gradient(165deg, #253345 0%, #36475c 50%, #182230 100%)'
        : 'linear-gradient(165deg, #121b28 0%, #1f2b3b 50%, #0c121c 100%)',
      orbPrimary: 'radial-gradient(circle, rgba(203, 213, 225, 0.2) 0%, transparent 70%)',
      orbSecondary: 'radial-gradient(circle, rgba(148, 163, 184, 0.16) 0%, transparent 70%)',
      mood: 'fog',
    };
  }
  // Overcast / Cloudy
  if (weatherCode === 2 || weatherCode === 3) {
    return {
      backdropGradient: isDay
        ? 'linear-gradient(165deg, #173459 0%, #274a73 48%, #102038 100%)'
        : 'linear-gradient(165deg, #0a1426 0%, #162540 48%, #080f1c 100%)',
      orbPrimary: 'radial-gradient(circle, rgba(125, 211, 252, 0.24) 0%, transparent 68%)',
      orbSecondary: 'radial-gradient(circle, rgba(148, 163, 184, 0.18) 0%, transparent 68%)',
      mood: 'cloudy',
    };
  }
  // Clear / Mainly Clear
  if (!isDay) {
    return {
      backdropGradient: 'linear-gradient(165deg, #070e1f 0%, #112244 48%, #070c18 100%)',
      orbPrimary: 'radial-gradient(circle, rgba(56, 189, 248, 0.2) 0%, transparent 68%)',
      orbSecondary: 'radial-gradient(circle, rgba(99, 102, 241, 0.18) 0%, transparent 68%)',
      mood: 'clear-night',
    };
  }

  return {
    backdropGradient: 'linear-gradient(165deg, #10417a 0%, #1f60a3 46%, #0f2c54 100%)',
    orbPrimary: 'radial-gradient(circle, rgba(125, 211, 252, 0.34) 0%, transparent 66%)',
    orbSecondary: 'radial-gradient(circle, rgba(251, 191, 36, 0.16) 0%, transparent 68%)',
    mood: 'clear-day',
  };
}

export function getAqiSpectrumPercent(euAqi: number): number {
  return Math.min(100, Math.max(2, (euAqi / 100) * 100));
}
