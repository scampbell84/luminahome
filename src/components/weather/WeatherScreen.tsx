import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { AppConfig, HourlyPoint, WeatherData } from '../../types/config';
import { WeatherIcon } from '../widgets/WeatherIcon';
import { WeatherInteractiveMap, WeatherMapLayer } from './WeatherInteractiveMap';
import { WeatherDayDetailModal, WeatherDetailMetric } from './WeatherDayDetailModal';
import {
  formatClockTimeFromIso,
  formatDaylightDuration,
  formatHourLabel,
  getAqiSpectrumPercent,
  getCompassDirection,
  getDynamicSkyTheme,
  getFeelsLikeNote,
  getHumidityComfort,
  getMoonPhaseInfo,
  getSunProgress,
  getUvCategory,
  getVisibilityDescriptor,
} from '../../utils/weatherHelpers';
import {
  RefreshCw,
  SlidersHorizontal,
  AlertTriangle,
  Sunrise,
  Sunset,
  Wind,
  Droplets,
  Thermometer,
  Eye,
  Gauge,
  Sun,
  CloudRain,
  Moon,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Minus,
  ChevronRight,
} from 'lucide-react';
import { JEWEL_TONES } from '../../utils/iconTones';

interface WeatherScreenProps {
  config: AppConfig;
  isActive?: boolean;
  onOpenSettings?: () => void;
}

type HourlyTimelineItem =
  | { kind: 'hour'; id: string; point: HourlyPoint; isNow: boolean }
  | { kind: 'sun'; id: string; event: 'sunrise' | 'sunset'; timeLabel: string };

/** Renders an accurate illuminated lunar disc SVG for any cycleProgress in [0, 1) */
const MoonPhaseDisc: React.FC<{ cycleProgress: number }> = ({ cycleProgress }) => {
  // 0 = New, 0.25 = First Quarter (right half lit), 0.5 = Full, 0.75 = Last Quarter (left half lit)
  const r = 24;
  const cx = 28;
  const cy = 28;
  const phaseAngle = cycleProgress * 2 * Math.PI;
  const cosPhase = Math.cos(phaseAngle);
  const rx = Math.abs(cosPhase) * r;
  const isWaxing = cycleProgress < 0.5;
  const isGibbous = cycleProgress > 0.25 && cycleProgress < 0.75;

  // Sweep flags for outer semicircle + inner terminator ellipse
  const outerSweep = isWaxing ? 1 : 0;
  const innerSweep = isWaxing ? (isGibbous ? 1 : 0) : (isGibbous ? 0 : 1);

  const litPath =
    cycleProgress < 0.02 || cycleProgress > 0.98
      ? ''
      : Math.abs(cycleProgress - 0.5) < 0.02
        ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`
        : `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${outerSweep} ${cx} ${cy + r} A ${rx.toFixed(2)} ${r} 0 0 ${innerSweep} ${cx} ${cy - r} Z`;

  return (
    <svg viewBox="0 0 56 56" className="w-14 h-14 shrink-0" aria-hidden="true">
      <circle cx={cx} cy={cy} r={r} fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.22)" strokeWidth="1.25" />
      {litPath && <path d={litPath} fill="rgba(226, 238, 255, 0.92)" />}
    </svg>
  );
};

export const WeatherScreen: React.FC<WeatherScreenProps> = ({
  config,
  isActive = true,
  onOpenSettings,
}) => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [mapLayer, setMapLayer] = useState<WeatherMapLayer>('precipitation');
  const [isMapExpanded, setIsMapExpanded] = useState<boolean>(false);

  const [detailModalOpen, setDetailModalOpen] = useState<boolean>(false);
  const [detailDayIndex, setDetailDayIndex] = useState<number>(0);
  const [detailMetric, setDetailMetric] = useState<WeatherDetailMetric>('temperature');

  const weatherConfig = config.weather;
  const format24 = config.clock?.format24 ?? false;

  const fetchWeather = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const query = new URLSearchParams({
        lat: String(weatherConfig.latitude),
        lon: String(weatherConfig.longitude),
        units: weatherConfig.units,
        city: weatherConfig.cityName,
        model: weatherConfig.model || 'auto',
      });
      if (weatherConfig.testAlert) {
        query.set('testAlert', 'true');
      }
      const res = await fetch(`/api/weather?${query.toString()}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error('Unable to load weather forecast');
      const data: WeatherData = await res.json();
      setWeather(data);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Unable to load weather data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [
    weatherConfig.latitude,
    weatherConfig.longitude,
    weatherConfig.units,
    weatherConfig.cityName,
    weatherConfig.model,
    weatherConfig.testAlert,
  ]);

  useEffect(() => {
    fetchWeather(false);
    const intervalMs = Math.max(5, weatherConfig.refreshIntervalMinutes || 30) * 60 * 1000;
    const timer = window.setInterval(() => fetchWeather(false), intervalMs);
    return () => window.clearInterval(timer);
  }, [fetchWeather, weatherConfig.refreshIntervalMinutes]);

  // Close expanded map on ESC
  useEffect(() => {
    if (!isMapExpanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMapExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isMapExpanded]);

  const openDayDetail = (dayIdx: number, metric: WeatherDetailMetric = 'temperature') => {
    setDetailDayIndex(dayIdx);
    setDetailMetric(metric);
    setDetailModalOpen(true);
  };

  // Build upcoming hourly timeline with inline Sunrise & Sunset milestones
  const hourlyTimeline = useMemo<HourlyTimelineItem[]>(() => {
    if (!weather) return [];
    const sourceHours: HourlyPoint[] =
      weather.hourlyUpcoming && weather.hourlyUpcoming.length > 0
        ? weather.hourlyUpcoming.slice(0, 30)
        : [
            ...(weather.daily[0]?.hourly || []),
            ...(weather.daily[1]?.hourly || []),
          ].slice(0, 30);

    const sunMap = new Map<string, { event: 'sunrise' | 'sunset'; timeLabel: string }>();
    weather.daily.slice(0, 3).forEach((d) => {
      if (d.sunrise) {
        const key = d.sunrise.slice(0, 13);
        sunMap.set(`${key}:sunrise`, {
          event: 'sunrise',
          timeLabel: formatClockTimeFromIso(d.sunrise, format24),
        });
      }
      if (d.sunset) {
        const key = d.sunset.slice(0, 13);
        sunMap.set(`${key}:sunset`, {
          event: 'sunset',
          timeLabel: formatClockTimeFromIso(d.sunset, format24),
        });
      }
    });

    const items: HourlyTimelineItem[] = [];
    sourceHours.forEach((pt, idx) => {
      items.push({ kind: 'hour', id: `${pt.time}-${idx}`, point: pt, isNow: idx === 0 });
      const hourPrefix = pt.time.slice(0, 13);
      const rise = sunMap.get(`${hourPrefix}:sunrise`);
      if (rise) {
        items.push({ kind: 'sun', id: `sun-rise-${hourPrefix}`, ...rise });
      }
      const set = sunMap.get(`${hourPrefix}:sunset`);
      if (set) {
        items.push({ kind: 'sun', id: `sun-set-${hourPrefix}`, ...set });
      }
    });
    return items;
  }, [weather, format24]);

  // Global min/max across 10-day forecast for Apple-style normalized thermal bars
  const { globalMin, globalMax } = useMemo(() => {
    if (!weather?.daily?.length) return { globalMin: 0, globalMax: 20 };
    const min = Math.min(...weather.daily.map((d) => d.minTemp));
    const max = Math.max(...weather.daily.map((d) => d.maxTemp));
    return { globalMin: min, globalMax: Math.max(max, min + 1) };
  }, [weather?.daily]);

  const moonInfo = useMemo(() => getMoonPhaseInfo(), []);

  const skyTheme = useMemo(
    () => getDynamicSkyTheme(weather?.weatherCode ?? 2, weather?.isDay ?? true),
    [weather?.weatherCode, weather?.isDay]
  );

  const today = weather?.daily?.[0];
  const uvInfo = getUvCategory(weather?.uvIndex ?? today?.uvIndexMax);
  const sunProgress = getSunProgress(weather?.sunrise ?? today?.sunrise, weather?.sunset ?? today?.sunset);
  const precipUnit = weather?.precipUnit || (weatherConfig.units === 'imperial' ? 'in' : 'mm');
  const visibilityUnit = weather?.visibilityUnit || (weatherConfig.units === 'imperial' ? 'mi' : 'km');

  const updatedTimeLabel = weather?.lastUpdated
    ? new Date(weather.lastUpdated).toLocaleTimeString(undefined, {
        hour: format24 ? '2-digit' : 'numeric',
        minute: '2-digit',
        hour12: !format24,
      })
    : '';

  // Solar Horizon Arc coordinates (viewBox 220 x 78)
  const sunArcX = 16 + sunProgress.progress * 188;
  const sunArcY = sunProgress.isDaytime
    ? 56 - Math.sin(sunProgress.progress * Math.PI) * 40
    : 64;

  // Barometric pressure needle angle (-125° to +125° across 975..1045 hPa)
  const pressureVal = weather?.pressure ?? today?.pressureMean ?? 1013;
  const pressureNorm = Math.max(0, Math.min(1, (pressureVal - 975) / 70));
  const pressureAngleDeg = -120 + pressureNorm * 240;

  return (
    <div
      className="relative w-full h-full overflow-hidden text-white select-none"
      style={{ background: skyTheme.backdropGradient }}
    >
      {/* Dynamic Atmospheric Sky Backdrop Layer */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="weather-sky-drift absolute -top-32 -left-24 w-[580px] h-[580px] rounded-full blur-3xl"
          style={{ background: skyTheme.orbPrimary }}
        />
        <div
          className="weather-sky-drift absolute top-1/3 -right-32 w-[520px] h-[520px] rounded-full blur-3xl"
          style={{ background: skyTheme.orbSecondary, animationDelay: '-9s' }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(6, 10, 20, 0.14) 0%, rgba(6, 10, 20, 0.34) 60%, rgba(6, 10, 20, 0.62) 100%)',
          }}
        />
      </div>

      {/* Main Scrollable Bento Canvas */}
      <div className="relative z-10 w-full h-full overflow-y-auto agenda-scroll px-4 sm:px-6 lg:px-8 pt-5 pb-10">
        <div className="max-w-[1440px] mx-auto space-y-5">
          {/* Loading Skeleton */}
          {loading && !weather && (
            <div className="space-y-5 animate-pulse">
              <div className="h-36 rounded-[24px] bg-white/[0.06]" />
              <div className="h-36 rounded-[22px] bg-white/[0.06]" />
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-5 h-[460px] rounded-[22px] bg-white/[0.06]" />
                <div className="lg:col-span-7 h-[460px] rounded-[22px] bg-white/[0.06]" />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <div key={idx} className="h-44 rounded-[22px] bg-white/[0.06]" />
                ))}
              </div>
            </div>
          )}

          {/* Error Recovery State (when no cached weather exists) */}
          {!loading && error && !weather && (
            <div className="weather-bento-card p-8 text-center max-w-lg mx-auto mt-16 space-y-4">
              <AlertTriangle className="w-10 h-10 text-amber-300 mx-auto" />
              <h2 className="text-[20px] font-semibold text-white">Weather temporarily unavailable</h2>
              <p className="text-[14px] text-white/65">{error}</p>
              <button
                type="button"
                onClick={() => fetchWeather(true)}
                className="min-h-[44px] px-5 rounded-full bg-sky-400/22 hover:bg-sky-400/32 border border-sky-300/35 text-white text-[14px] font-medium transition-colors cursor-pointer"
              >
                Try Again
              </button>
            </div>
          )}

          {weather && (
            <>
              {/* Hero Header: Location, Live Temp, Condition, H/L & Quiet Utility Controls */}
              <header className="flex flex-col md:flex-row md:items-end justify-between gap-5 px-1 pt-1">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-7">
                  <div className="flex items-center gap-4">
                    <WeatherIcon icon={weather.icon} className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 drop-shadow-lg" />
                    <div className="font-apple-display text-[68px] sm:text-[84px] font-semibold leading-none tracking-[-0.04em] text-white hig-tabular">
                      {weather.temp}°
                    </div>
                  </div>

                  <div className="space-y-1">
                    <h1 className="text-[24px] sm:text-[30px] font-semibold tracking-[-0.025em] text-white leading-tight [text-wrap:balance]">
                      {weather.city}
                    </h1>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-white/80 font-medium hig-tabular">
                      <span>{weather.condition}</span>
                      {today && (
                        <>
                          <span className="text-white/35" aria-hidden="true">·</span>
                          <span>H: {today.maxTemp}°</span>
                          <span>L: {today.minTemp}°</span>
                        </>
                      )}
                      <span className="text-white/35" aria-hidden="true">·</span>
                      <span className="text-white/65">Feels like {weather.apparentTemp}°</span>
                    </div>
                  </div>
                </div>

                {/* Quiet Metadata & Functional Actions */}
                <div className="flex flex-wrap items-center gap-2.5 self-start md:self-end">
                  <div className="text-[12.5px] text-white/58 hig-tabular mr-1">
                    {weather.modelSource && <span>{weather.modelSource}</span>}
                    {updatedTimeLabel && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>Updated {updatedTimeLabel}</span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => fetchWeather(true)}
                    disabled={refreshing}
                    aria-label="Refresh weather"
                    className="min-h-[44px] min-w-[44px] px-3.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-white/88 text-[13px] font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-sky-300' : ''}`} />
                    <span className="hidden sm:inline">Refresh</span>
                  </button>
                  {onOpenSettings && (
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      aria-label="Weather location settings"
                      className="min-h-[44px] min-w-[44px] px-3.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-white/88 text-[13px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                      <span className="hidden sm:inline">Location</span>
                    </button>
                  )}
                </div>
              </header>

              {/* Active Weather Alert Banner (Only when active) */}
              {weather.activeAlert && (
                <div
                  role="alert"
                  className="weather-bento-card px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-amber-400/35 bg-amber-500/12"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5 sm:mt-0" />
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold text-white leading-snug">
                        {weather.activeAlert.event}
                      </div>
                      <p className="text-[13px] text-white/75 leading-snug mt-0.5">
                        {weather.activeAlert.headline}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openDayDetail(0, 'precipitation')}
                    className="min-h-[40px] px-4 rounded-full bg-white/10 hover:bg-white/16 text-[13px] font-medium text-white whitespace-nowrap shrink-0 self-start sm:self-center transition-colors cursor-pointer"
                  >
                    Inspect Today
                  </button>
                </div>
              )}

              {/* Hourly Forecast Strip (24–36 Hours + Sunrise/Sunset Milestones) */}
              <section
                aria-label="Hourly Forecast"
                className="weather-bento-card p-4 sm:p-5 space-y-3.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-[13px] font-medium text-white/62">Hourly Forecast</h2>
                    {today?.summaryText && (
                      <p className="text-[13.5px] text-white/85 mt-0.5 line-clamp-1">
                        {today.summaryText}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => openDayDetail(0, 'temperature')}
                    className="min-h-[40px] px-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[12.5px] font-medium text-white/80 hover:text-white flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    <span>Hourly Charts</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-stretch gap-2 overflow-x-auto scrollbar-none pt-1 pb-1">
                  {hourlyTimeline.map((item) => {
                    if (item.kind === 'sun') {
                      const isRise = item.event === 'sunrise';
                      return (
                        <div
                          key={item.id}
                          className="min-w-[74px] px-2.5 py-3 rounded-2xl bg-amber-400/10 border border-amber-300/20 flex flex-col items-center justify-between gap-2 shrink-0"
                        >
                          <span className="text-[12px] font-medium text-amber-200 hig-tabular whitespace-nowrap">
                            {item.timeLabel}
                          </span>
                          {isRise ? (
                            <Sunrise className="w-6 h-6 text-amber-300" />
                          ) : (
                            <Sunset className="w-6 h-6 text-orange-300" />
                          )}
                          <span className="text-[12px] font-medium text-white/90">
                            {isRise ? 'Sunrise' : 'Sunset'}
                          </span>
                        </div>
                      );
                    }

                    const pt = item.point;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openDayDetail(0, 'temperature')}
                        className={`min-w-[68px] px-2.5 py-3 rounded-2xl flex flex-col items-center justify-between gap-1.5 shrink-0 transition-colors cursor-pointer ${
                          item.isNow
                            ? 'bg-sky-400/20 border border-sky-300/35'
                            : 'bg-white/[0.03] hover:bg-white/[0.08] border border-transparent'
                        }`}
                      >
                        <span className="text-[12px] font-medium text-white/85 hig-tabular whitespace-nowrap">
                          {item.isNow ? 'Now' : formatHourLabel(pt.hour, format24)}
                        </span>
                        <div className="flex flex-col items-center gap-0.5 my-0.5">
                          <WeatherIcon icon={pt.icon} className="w-7 h-7" />
                          <span
                            className={`text-[11px] font-medium hig-tabular h-4 ${
                              pt.precipitationProb >= 20 ? 'text-sky-300' : 'text-transparent'
                            }`}
                          >
                            {pt.precipitationProb}%
                          </span>
                        </div>
                        <span className="text-[15px] font-semibold text-white hig-tabular">
                          {pt.temp}°
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Primary 12-Column Split: 10-Day Forecast (5 cols) + Interactive Radar & Wind Map (7 cols) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* 10-Day Forecast List */}
                <section
                  aria-label="10-Day Forecast"
                  className="lg:col-span-5 weather-bento-card p-4 sm:p-5 flex flex-col"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="text-[13px] font-medium text-white/62">
                      {weather.daily.length}-Day Forecast
                    </h2>
                    <span className="text-[12px] text-white/48">
                      Tap a day for full charts
                    </span>
                  </div>

                  <div className="divide-y divide-white/[0.08] flex-1 flex flex-col justify-between">
                    {weather.daily.map((day, idx) => {
                      const span = Math.max(1, globalMax - globalMin);
                      const leftPct = ((day.minTemp - globalMin) / span) * 100;
                      const widthPct = Math.max(8, ((day.maxTemp - day.minTemp) / span) * 100);
                      const nowDotPct =
                        idx === 0
                          ? Math.max(
                              leftPct,
                              Math.min(leftPct + widthPct, ((weather.temp - globalMin) / span) * 100)
                            )
                          : null;

                      return (
                        <button
                          key={day.date}
                          type="button"
                          onClick={() => openDayDetail(idx, 'temperature')}
                          className="min-h-[48px] w-full py-2 px-2 -mx-2 rounded-xl hover:bg-white/[0.06] transition-colors flex items-center gap-3 text-left cursor-pointer"
                        >
                          <div className="w-[54px] shrink-0">
                            <div className="text-[14px] font-medium text-white leading-tight">
                              {day.dayName}
                            </div>
                          </div>

                          <div className="w-[54px] flex items-center gap-1.5 shrink-0">
                            <WeatherIcon icon={day.icon} className="w-6 h-6 shrink-0" />
                            <span
                              className={`text-[11.5px] font-medium hig-tabular ${
                                day.precipitationProb >= 20 ? 'text-sky-300' : 'text-transparent'
                              }`}
                            >
                              {day.precipitationProb}%
                            </span>
                          </div>

                          <span className="w-9 text-right text-[14px] text-white/55 hig-tabular shrink-0">
                            {day.minTemp}°
                          </span>

                          {/* Apple-style normalized temperature range bar */}
                          <div className="relative flex-1 h-1.5 rounded-full bg-white/[0.12] overflow-visible">
                            <div
                              className="absolute top-0 bottom-0 rounded-full"
                              style={{
                                left: `${leftPct}%`,
                                width: `${widthPct}%`,
                                background:
                                  'linear-gradient(90deg, #38bdf8 0%, #34d399 45%, #fbbf24 80%, #fb923c 100%)',
                              }}
                            />
                            {nowDotPct !== null && (
                              <div
                                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white border-2 border-[#0c1629] shadow-sm"
                                style={{ left: `${nowDotPct}%` }}
                              />
                            )}
                          </div>

                          <span className="w-9 text-right text-[14px] font-semibold text-white hig-tabular shrink-0">
                            {day.maxTemp}°
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Live Interactive Precipitation Radar & Wind Map Card */}
                <section
                  aria-label="Precipitation and Wind Map"
                  className="lg:col-span-7 weather-bento-card overflow-hidden min-h-[430px] lg:min-h-[510px] flex flex-col"
                >
                  <div className="relative flex-1 w-full h-full">
                    <WeatherInteractiveMap
                      latitude={weather.latitude ?? weatherConfig.latitude}
                      longitude={weather.longitude ?? weatherConfig.longitude}
                      cityName={weather.city}
                      units={weatherConfig.units}
                      activeLayer={mapLayer}
                      onChangeLayer={setMapLayer}
                      format24={format24}
                      isExpanded={false}
                      onToggleExpand={() => setIsMapExpanded(true)}
                      isVisible={isActive && !isMapExpanded}
                    />
                  </div>
                </section>
              </div>

              {/* Atmospheric Telemetry Bento Grid (Full Apple Weather 10-Card Suite) */}
              <section aria-label="Atmospheric Metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {/* 1. Air Quality (AQI) */}
                <div className="weather-bento-card p-4 sm:p-5 flex flex-col justify-between gap-3 min-h-[184px]">
                  <div className="flex items-center gap-2 text-[13px] font-medium text-white/70">
                    <span className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${JEWEL_TONES.emerald.badge}`}>
                      <Sparkles className="w-3.5 h-3.5" />
                    </span>
                    <span>Air Quality</span>
                  </div>
                  {weather.airQuality ? (
                    <>
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-[30px] font-semibold text-white leading-none hig-tabular">
                            {weather.airQuality.europeanAqi}
                          </span>
                          <span className="text-[14px] font-medium text-white/85">
                            {weather.airQuality.category}
                          </span>
                        </div>
                        {/* AQI Spectrum Bar */}
                        <div className="relative h-1.5 rounded-full mt-3" style={{ background: 'linear-gradient(90deg, #34d399 0%, #a3e635 28%, #facc15 52%, #fb923c 76%, #ef4444 100%)' }}>
                          <div
                            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white border-2 border-[#0b1322] shadow"
                            style={{ left: `${getAqiSpectrumPercent(weather.airQuality.europeanAqi)}%` }}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="text-[12px] text-white/60 hig-tabular">
                          PM2.5 {weather.airQuality.pm2_5} · PM10 {weather.airQuality.pm10} µg/m³
                        </div>
                        <p className="text-[12px] text-white/52 leading-snug line-clamp-2">
                          {weather.airQuality.advice}
                        </p>
                      </div>
                    </>
                  ) : (
                    <p className="text-[13px] text-white/55">Air quality telemetry currently unavailable for this location.</p>
                  )}
                </div>

                {/* 2. UV Index */}
                <button
                  type="button"
                  onClick={() => openDayDetail(0, 'uv')}
                  className="weather-bento-card p-4 sm:p-5 flex flex-col justify-between gap-3 min-h-[184px] text-left hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-[13px] font-medium text-white/70">
                    <span className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${JEWEL_TONES.amber.badge}`}>
                      <Sun className="w-3.5 h-3.5" />
                    </span>
                    <span>UV Index</span>
                  </div>
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-[30px] font-semibold text-white leading-none hig-tabular">
                        {(weather.uvIndex ?? today?.uvIndexMax ?? 0).toFixed(1)}
                      </span>
                      <span className="text-[14px] font-medium text-white/85">{uvInfo.label}</span>
                    </div>
                    <div
                      className="relative h-1.5 rounded-full mt-3"
                      style={{
                        background:
                          'linear-gradient(90deg, #34d399 0%, #facc15 35%, #fb923c 65%, #f43f5e 85%, #a855f7 100%)',
                      }}
                    >
                      <div
                        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white border-2 border-[#0b1322] shadow"
                        style={{ left: `${Math.max(3, Math.min(97, uvInfo.percent))}%` }}
                      />
                    </div>
                  </div>
                  <p className="text-[12px] text-white/58 leading-snug line-clamp-2">
                    {uvInfo.advice}
                  </p>
                </button>

                {/* 3. Sunrise & Sunset Horizon Arc */}
                <button
                  type="button"
                  onClick={() => openDayDetail(0, 'temperature')}
                  className="weather-bento-card p-4 sm:p-5 flex flex-col justify-between gap-2 min-h-[184px] text-left hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-[13px] font-medium text-white/70">
                    <span className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${JEWEL_TONES.orange.badge}`}>
                      {sunProgress.isDaytime ? (
                        <Sunset className="w-3.5 h-3.5" />
                      ) : (
                        <Sunrise className="w-3.5 h-3.5" />
                      )}
                    </span>
                    <span>{sunProgress.isDaytime ? 'Sunset' : 'Sunrise'}</span>
                  </div>

                  <div>
                    <div className="text-[28px] font-semibold text-white leading-none hig-tabular">
                      {formatClockTimeFromIso(
                        sunProgress.isDaytime
                          ? (weather.sunset ?? today?.sunset)
                          : (weather.sunrise ?? today?.sunrise),
                        format24
                      )}
                    </div>
                    {/* Solar Horizon Arc SVG */}
                    <svg viewBox="0 0 220 76" className="w-full h-14 mt-1" aria-hidden="true">
                      <line
                        x1="8"
                        x2="212"
                        y1="56"
                        y2="56"
                        stroke="rgba(255,255,255,0.18)"
                        strokeDasharray="3 4"
                      />
                      <path
                        d="M 16 56 Q 110 -20 204 56"
                        fill="none"
                        stroke="rgba(251, 191, 36, 0.45)"
                        strokeWidth="2.5"
                      />
                      <circle
                        cx={sunArcX}
                        cy={sunArcY}
                        r={6}
                        fill={sunProgress.isDaytime ? '#fde047' : '#94a3b8'}
                        stroke="rgba(255,255,255,0.85)"
                        strokeWidth="2"
                      />
                    </svg>
                  </div>

                  <div className="text-[12px] text-white/58 hig-tabular">
                    {sunProgress.isDaytime ? 'Sunrise' : 'Sunset'}{' '}
                    {formatClockTimeFromIso(
                      sunProgress.isDaytime
                        ? (weather.sunrise ?? today?.sunrise)
                        : (weather.sunset ?? today?.sunset),
                      format24
                    )}{' '}
                    · {formatDaylightDuration(weather.daylightDurationSeconds ?? today?.daylightDurationSeconds)}
                  </div>
                </button>

                {/* 4. Wind Compass Dial */}
                <button
                  type="button"
                  onClick={() => openDayDetail(0, 'wind')}
                  className="weather-bento-card p-4 sm:p-5 flex flex-col justify-between gap-2 min-h-[184px] text-left hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-[13px] font-medium text-white/70">
                    <span className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${JEWEL_TONES.teal.badge}`}>
                      <Wind className="w-3.5 h-3.5" />
                    </span>
                    <span>Wind</span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[28px] font-semibold text-white leading-none hig-tabular">
                        {weather.windSpeed}
                        <span className="text-[14px] font-medium text-white/60 ml-1">
                          {weather.windUnit}
                        </span>
                      </div>
                      <div className="text-[12.5px] text-white/65 mt-1.5 hig-tabular">
                        {getCompassDirection(weather.windDirection)}
                        {typeof weather.windDirection === 'number' ? ` · ${weather.windDirection}°` : ''}
                      </div>
                    </div>

                    {/* Compass Rose SVG */}
                    <svg viewBox="0 0 68 68" className="w-16 h-16 shrink-0" aria-hidden="true">
                      <circle cx="34" cy="34" r="29" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.16)" strokeWidth="1.25" />
                      <text x="34" y="13" textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="8" fontWeight="600">N</text>
                      <text x="34" y="61" textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize="8">S</text>
                      <text x="58" y="37" textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize="8">E</text>
                      <text x="10" y="37" textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize="8">W</text>
                      <g transform={`rotate(${((weather.windDirection ?? 0) + 180) % 360} 34 34)`}>
                        <line x1="34" y1="48" x2="34" y2="20" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" />
                        <polygon points="34,16 30,24 38,24" fill="#34d399" />
                      </g>
                      <circle cx="34" cy="34" r="3.5" fill="#0b1322" stroke="#34d399" strokeWidth="1.75" />
                    </svg>
                  </div>

                  <div className="text-[12px] text-white/55 hig-tabular">
                    Gusts up to {weather.windGusts ?? today?.windGustsMax ?? weather.windSpeed} {weather.windUnit}
                  </div>
                </button>

                {/* 5. Precipitation */}
                <button
                  type="button"
                  onClick={() => openDayDetail(0, 'precipitation')}
                  className="weather-bento-card p-4 sm:p-5 flex flex-col justify-between gap-3 min-h-[184px] text-left hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-[13px] font-medium text-white/70">
                    <span className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${JEWEL_TONES.sky.badge}`}>
                      <CloudRain className="w-3.5 h-3.5" />
                    </span>
                    <span>Precipitation</span>
                  </div>
                  <div>
                    <div className="text-[30px] font-semibold text-white leading-none hig-tabular">
                      {weather.next24hPrecipitation ?? 0}
                      <span className="text-[15px] font-medium text-white/60 ml-1">{precipUnit}</span>
                    </div>
                    <div className="text-[12.5px] text-white/68 mt-1.5">
                      Expected in next 24h
                    </div>
                  </div>
                  <div className="text-[12px] text-white/55 hig-tabular">
                    Past 24h: {weather.past24hPrecipitation ?? 0} {precipUnit} · Chance {weather.precipitationProb ?? today?.precipitationProb ?? 0}%
                  </div>
                </button>

                {/* 6. Feels Like */}
                <button
                  type="button"
                  onClick={() => openDayDetail(0, 'temperature')}
                  className="weather-bento-card p-4 sm:p-5 flex flex-col justify-between gap-3 min-h-[184px] text-left hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-[13px] font-medium text-white/70">
                    <span className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${JEWEL_TONES.rose.badge}`}>
                      <Thermometer className="w-3.5 h-3.5" />
                    </span>
                    <span>Feels Like</span>
                  </div>
                  <div>
                    <div className="text-[30px] font-semibold text-white leading-none hig-tabular">
                      {weather.apparentTemp}°
                    </div>
                    <div className="text-[12.5px] text-white/65 mt-1.5 hig-tabular">
                      Actual temperature {weather.temp}°
                    </div>
                  </div>
                  <p className="text-[12px] text-white/55 leading-snug line-clamp-2">
                    {getFeelsLikeNote(weather.temp, weather.apparentTemp)}
                  </p>
                </button>

                {/* 7. Humidity & Dew Point */}
                <button
                  type="button"
                  onClick={() => openDayDetail(0, 'humidity')}
                  className="weather-bento-card p-4 sm:p-5 flex flex-col justify-between gap-3 min-h-[184px] text-left hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-[13px] font-medium text-white/70">
                    <span className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${JEWEL_TONES.cyan.badge}`}>
                      <Droplets className="w-3.5 h-3.5" />
                    </span>
                    <span>Humidity</span>
                  </div>
                  <div>
                    <div className="text-[30px] font-semibold text-white leading-none hig-tabular">
                      {weather.humidity}%
                    </div>
                    {typeof weather.dewPoint === 'number' && (
                      <div className="text-[12.5px] text-white/65 mt-1.5 hig-tabular">
                        Dew point {weather.dewPoint}{weather.tempUnit}
                      </div>
                    )}
                  </div>
                  <p className="text-[12px] text-white/55 leading-snug line-clamp-2">
                    {getHumidityComfort(weather.humidity, weather.dewPoint, weather.tempUnit)}
                  </p>
                </button>

                {/* 8. Visibility */}
                <button
                  type="button"
                  onClick={() => openDayDetail(0, 'pressure')}
                  className="weather-bento-card p-4 sm:p-5 flex flex-col justify-between gap-3 min-h-[184px] text-left hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-[13px] font-medium text-white/70">
                    <span className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${JEWEL_TONES.sky.badge}`}>
                      <Eye className="w-3.5 h-3.5" />
                    </span>
                    <span>Visibility</span>
                  </div>
                  <div>
                    <div className="text-[30px] font-semibold text-white leading-none hig-tabular">
                      {weather.visibility !== undefined ? weather.visibility : '—'}
                      <span className="text-[15px] font-medium text-white/60 ml-1">{visibilityUnit}</span>
                    </div>
                    {typeof weather.cloudCover === 'number' && (
                      <div className="text-[12.5px] text-white/65 mt-1.5 hig-tabular">
                        Cloud cover {weather.cloudCover}%
                      </div>
                    )}
                  </div>
                  <p className="text-[12px] text-white/55 leading-snug line-clamp-2">
                    {getVisibilityDescriptor(weather.visibility, visibilityUnit)}
                  </p>
                </button>

                {/* 9. Barometric Pressure Gauge */}
                <button
                  type="button"
                  onClick={() => openDayDetail(0, 'pressure')}
                  className="weather-bento-card p-4 sm:p-5 flex flex-col justify-between gap-2 min-h-[184px] text-left hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-[13px] font-medium text-white/70">
                    <span className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${JEWEL_TONES.violet.badge}`}>
                      <Gauge className="w-3.5 h-3.5" />
                    </span>
                    <span>Pressure</span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[28px] font-semibold text-white leading-none hig-tabular">
                        {pressureVal}
                      </div>
                      <div className="text-[12px] text-white/60 mt-1">hPa</div>
                    </div>

                    {/* Radial Barometer Arc */}
                    <svg viewBox="0 0 68 68" className="w-16 h-16 shrink-0" aria-hidden="true">
                      <path
                        d="M 14 52 A 26 26 0 1 1 54 52"
                        fill="none"
                        stroke="rgba(255,255,255,0.14)"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                      <g transform={`rotate(${pressureAngleDeg} 34 34)`}>
                        <line x1="34" y1="34" x2="34" y2="12" stroke="#c4b5fd" strokeWidth="2.5" strokeLinecap="round" />
                      </g>
                      <circle cx="34" cy="34" r="3.5" fill="#c4b5fd" />
                    </svg>
                  </div>

                  <div className="flex items-center gap-1.5 text-[12px] text-white/60">
                    {weather.pressureTrend === 'rising' ? (
                      <>
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-300" />
                        <span>Rising steadily</span>
                      </>
                    ) : weather.pressureTrend === 'falling' ? (
                      <>
                        <TrendingDown className="w-3.5 h-3.5 text-amber-300" />
                        <span>Falling</span>
                      </>
                    ) : (
                      <>
                        <Minus className="w-3.5 h-3.5 text-white/55" />
                        <span>Steady</span>
                      </>
                    )}
                  </div>
                </button>

                {/* 10. Moon Phase */}
                <div className="weather-bento-card p-4 sm:p-5 flex flex-col justify-between gap-2 min-h-[184px]">
                  <div className="flex items-center gap-2 text-[13px] font-medium text-white/70">
                    <span className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${JEWEL_TONES.indigo.badge}`}>
                      <Moon className="w-3.5 h-3.5" />
                    </span>
                    <span>Moon Phase</span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[17px] font-semibold text-white leading-snug">
                        {moonInfo.phaseName}
                      </div>
                      <div className="text-[12.5px] text-white/65 mt-1 hig-tabular">
                        {moonInfo.illuminationPercent}% illuminated
                      </div>
                    </div>
                    <MoonPhaseDisc cycleProgress={moonInfo.cycleProgress} />
                  </div>

                  <div className="text-[12px] text-white/55 hig-tabular">
                    Next full moon in {moonInfo.daysToFullMoon} {moonInfo.daysToFullMoon === 1 ? 'day' : 'days'}
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      </div>

      {/* Multi-Metric Selected Day Detail Inspector Sheet */}
      {weather && (
        <WeatherDayDetailModal
          isOpen={detailModalOpen}
          onClose={() => setDetailModalOpen(false)}
          weather={weather}
          initialDayIndex={detailDayIndex}
          initialMetric={detailMetric}
          format24={format24}
        />
      )}

      {/* Full-Screen Expanded Interactive Radar & Wind Map Overlay */}
      {isMapExpanded && weather && (
        <div
          className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-md p-3 sm:p-5 flex items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Full-screen interactive weather map"
        >
          <div className="w-full h-full max-w-[1600px] rounded-[24px] overflow-hidden border border-white/15 shadow-2xl">
            <WeatherInteractiveMap
              latitude={weather.latitude ?? weatherConfig.latitude}
              longitude={weather.longitude ?? weatherConfig.longitude}
              cityName={weather.city}
              units={weatherConfig.units}
              activeLayer={mapLayer}
              onChangeLayer={setMapLayer}
              format24={format24}
              isExpanded={true}
              onToggleExpand={() => setIsMapExpanded(false)}
              isVisible={true}
            />
          </div>
        </div>
      )}
    </div>
  );
};
