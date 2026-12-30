import React, { useState, useMemo, useEffect, useRef } from 'react';
import { WeatherData, DetailedDailyForecast, HourlyPoint } from '../../types/config';
import { WeatherIcon } from '../widgets/WeatherIcon';
import {
  formatClockTimeFromIso,
  formatDaylightDuration,
  formatHourLabel,
  getCompassDirection,
  getHumidityComfort,
  getUvCategory,
  getVisibilityDescriptor,
} from '../../utils/weatherHelpers';
import {
  X,
  Thermometer,
  CloudRain,
  Wind,
  Droplets,
  Sun,
  Gauge,
  Sunrise,
  Sunset,
  Navigation,
} from 'lucide-react';

export type WeatherDetailMetric =
  | 'temperature'
  | 'precipitation'
  | 'wind'
  | 'humidity'
  | 'uv'
  | 'pressure';

interface WeatherDayDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  weather: WeatherData;
  initialDayIndex?: number;
  initialMetric?: WeatherDetailMetric;
  format24?: boolean;
}

const METRIC_TABS: Array<{
  id: WeatherDetailMetric;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'temperature', label: 'Temperature', icon: Thermometer },
  { id: 'precipitation', label: 'Precipitation', icon: CloudRain },
  { id: 'wind', label: 'Wind', icon: Wind },
  { id: 'humidity', label: 'Humidity', icon: Droplets },
  { id: 'uv', label: 'UV Index', icon: Sun },
  { id: 'pressure', label: 'Pressure', icon: Gauge },
];

function buildSmoothSvgPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export const WeatherDayDetailModal: React.FC<WeatherDayDetailModalProps> = ({
  isOpen,
  onClose,
  weather,
  initialDayIndex = 0,
  initialMetric = 'temperature',
  format24 = false,
}) => {
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(initialDayIndex);
  const [activeMetric, setActiveMetric] = useState<WeatherDetailMetric>(initialMetric);
  const [tempSubMode, setTempSubMode] = useState<'actual' | 'feels_like'>('actual');
  const [scrubIdx, setScrubIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      const safeIdx = Math.max(0, Math.min(initialDayIndex, (weather.daily?.length || 1) - 1));
      setSelectedDayIdx(safeIdx);
      setActiveMetric(initialMetric);
      setScrubIdx(null);
    }
  }, [isOpen, initialDayIndex, initialMetric, weather.daily?.length]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const days: DetailedDailyForecast[] = weather.daily || [];
  const selectedDay: DetailedDailyForecast | undefined = days[selectedDayIdx] || days[0];
  const hourly: HourlyPoint[] = selectedDay?.hourly || [];
  const isToday = selectedDayIdx === 0;
  const currentHour = new Date().getHours();
  const precipUnit = weather.precipUnit || 'mm';
  const visibilityUnit = weather.visibilityUnit || 'km';

  const fullDateLabel = useMemo(() => {
    if (!selectedDay?.date) return 'Forecast Details';
    try {
      const d = new Date(`${selectedDay.date}T00:00:00`);
      return d.toLocaleDateString(undefined, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      });
    } catch {
      return selectedDay.dayName;
    }
  }, [selectedDay?.date, selectedDay?.dayName]);

  // SVG layout geometry
  const W = 860;
  const H = 230;
  const padL = 48;
  const padR = 20;
  const padT = 22;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const getX = (idx: number) => {
    const count = Math.max(1, hourly.length - 1);
    return padL + (idx / count) * plotW;
  };

  // Compute primary & secondary series for the chosen metric
  const chartSpec = useMemo(() => {
    if (hourly.length === 0) {
      return {
        primary: [] as number[],
        secondary: null as number[] | null,
        minY: 0,
        maxY: 100,
        ticks: [0, 50, 100],
        stroke: '#38bdf8',
        fillTop: 'rgba(56, 189, 248, 0.28)',
        secondaryStroke: 'rgba(255, 255, 255, 0.45)',
        unitLabel: '',
        mode: 'line' as 'line' | 'precip',
      };
    }

    if (activeMetric === 'temperature') {
      const primary = hourly.map((h) => (tempSubMode === 'actual' ? h.temp : h.apparentTemp));
      const secondary = hourly.map((h) => (tempSubMode === 'actual' ? h.apparentTemp : h.temp));
      const allVals = [...primary, ...secondary];
      const rawMin = Math.min(...allVals);
      const rawMax = Math.max(...allVals);
      const minY = Math.floor((rawMin - 2) / 2) * 2;
      const maxY = Math.ceil((rawMax + 2) / 2) * 2;
      const span = Math.max(4, maxY - minY);
      const step = Math.max(2, Math.ceil(span / 4));
      const ticks: number[] = [];
      for (let v = minY; v <= maxY + 0.1; v += step) ticks.push(Math.round(v));
      return {
        primary,
        secondary,
        minY,
        maxY: Math.max(maxY, minY + 4),
        ticks,
        stroke: tempSubMode === 'actual' ? '#fbbf24' : '#38bdf8',
        fillTop: tempSubMode === 'actual' ? 'rgba(251, 191, 36, 0.24)' : 'rgba(56, 189, 248, 0.24)',
        secondaryStroke: 'rgba(255, 255, 255, 0.34)',
        unitLabel: '°',
        mode: 'line' as const,
      };
    }

    if (activeMetric === 'precipitation') {
      const prob = hourly.map((h) => h.precipitationProb ?? 0);
      const amounts = hourly.map((h) => h.precipitationAmount ?? 0);
      return {
        primary: prob,
        secondary: amounts,
        minY: 0,
        maxY: 100,
        ticks: [0, 25, 50, 75, 100],
        stroke: '#38bdf8',
        fillTop: 'rgba(56, 189, 248, 0.25)',
        secondaryStroke: '#60a5fa',
        unitLabel: '%',
        mode: 'precip' as const,
      };
    }

    if (activeMetric === 'wind') {
      const speed = hourly.map((h) => h.windSpeed ?? weather.windSpeed);
      const gusts = hourly.map((h) => h.windGusts ?? Math.round((h.windSpeed ?? weather.windSpeed) * 1.35));
      const maxVal = Math.max(15, ...gusts, ...speed);
      const maxY = Math.ceil((maxVal + 4) / 5) * 5;
      const step = Math.max(5, Math.ceil(maxY / 4 / 5) * 5);
      const ticks: number[] = [];
      for (let v = 0; v <= maxY; v += step) ticks.push(v);
      return {
        primary: speed,
        secondary: gusts,
        minY: 0,
        maxY,
        ticks,
        stroke: '#34d399',
        fillTop: 'rgba(52, 211, 153, 0.24)',
        secondaryStroke: 'rgba(251, 191, 36, 0.65)',
        unitLabel: '',
        mode: 'line' as const,
      };
    }

    if (activeMetric === 'humidity') {
      const hum = hourly.map((h) => h.humidity ?? weather.humidity);
      return {
        primary: hum,
        secondary: null,
        minY: 0,
        maxY: 100,
        ticks: [0, 25, 50, 75, 100],
        stroke: '#38bdf8',
        fillTop: 'rgba(56, 189, 248, 0.24)',
        secondaryStroke: 'rgba(255, 255, 255, 0.35)',
        unitLabel: '%',
        mode: 'line' as const,
      };
    }

    if (activeMetric === 'uv') {
      const uv = hourly.map((h) => h.uvIndex ?? 0);
      const peak = Math.max(5, ...uv);
      const maxY = Math.min(12, Math.max(6, Math.ceil(peak + 1)));
      const ticks = maxY <= 6 ? [0, 2, 4, 6] : maxY <= 9 ? [0, 3, 6, 9] : [0, 3, 6, 9, 12];
      return {
        primary: uv,
        secondary: null,
        minY: 0,
        maxY,
        ticks,
        stroke: '#fb923c',
        fillTop: 'rgba(251, 146, 60, 0.28)',
        secondaryStroke: 'rgba(255, 255, 255, 0.35)',
        unitLabel: '',
        mode: 'line' as const,
      };
    }

    // Pressure
    const pres = hourly.map((h) => h.pressure ?? weather.pressure ?? 1013);
    const minP = Math.min(...pres);
    const maxP = Math.max(...pres);
    const minY = Math.floor((minP - 3) / 5) * 5;
    const maxY = Math.ceil((maxP + 3) / 5) * 5;
    const span = Math.max(10, maxY - minY);
    const step = Math.max(4, Math.round(span / 4));
    const ticks: number[] = [];
    for (let v = minY; v <= maxY; v += step) ticks.push(v);
    return {
      primary: pres,
      secondary: null,
      minY,
      maxY: Math.max(maxY, minY + 10),
      ticks,
      stroke: '#a78bfa',
      fillTop: 'rgba(167, 139, 250, 0.24)',
      secondaryStroke: 'rgba(255, 255, 255, 0.35)',
      unitLabel: '',
      mode: 'line' as const,
    };
  }, [hourly, activeMetric, tempSubMode, weather.windSpeed, weather.humidity, weather.pressure]);

  const getY = (val: number) => {
    const ratio = (val - chartSpec.minY) / Math.max(0.0001, chartSpec.maxY - chartSpec.minY);
    return padT + plotH - Math.max(0, Math.min(1, ratio)) * plotH;
  };

  const primaryPoints = useMemo(
    () => chartSpec.primary.map((v, i) => ({ x: getX(i), y: getY(v) })),
    [chartSpec]
  );

  const secondaryPoints = useMemo(() => {
    if (!chartSpec.secondary || chartSpec.mode === 'precip') return [];
    return chartSpec.secondary.map((v, i) => ({ x: getX(i), y: getY(v) }));
  }, [chartSpec]);

  const primaryPath = useMemo(() => buildSmoothSvgPath(primaryPoints), [primaryPoints]);
  const secondaryPath = useMemo(() => buildSmoothSvgPath(secondaryPoints), [secondaryPoints]);
  const areaPath = useMemo(() => {
    if (primaryPoints.length === 0) return '';
    const last = primaryPoints[primaryPoints.length - 1];
    const first = primaryPoints[0];
    return `${primaryPath} L ${last.x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${first.x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;
  }, [primaryPath, primaryPoints]);

  const handlePointerScrub = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg || hourly.length === 0) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * W;
    const ratio = Math.max(0, Math.min(1, (relX - padL) / plotW));
    const idx = Math.round(ratio * (hourly.length - 1));
    setScrubIdx(idx);
  };

  if (!isOpen || !selectedDay) return null;

  const activeHourPoint: HourlyPoint | undefined =
    scrubIdx !== null
      ? hourly[scrubIdx]
      : isToday
        ? hourly.find((h) => h.hour === currentHour) || hourly[0]
        : undefined;

  const maxPrecipAmount = Math.max(
    precipUnit === 'in' ? 0.25 : 4,
    ...hourly.map((h) => h.precipitationAmount || 0)
  );

  // Header KPI readout synchronized with scrub hour or day summary
  const renderHeadlineKpi = () => {
    if (activeMetric === 'temperature') {
      if (activeHourPoint) {
        const mainVal = tempSubMode === 'actual' ? activeHourPoint.temp : activeHourPoint.apparentTemp;
        const altVal = tempSubMode === 'actual' ? activeHourPoint.apparentTemp : activeHourPoint.temp;
        return (
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="text-[42px] font-semibold leading-none text-white hig-tabular">
              {mainVal}°
            </span>
            <div className="text-[13px] text-white/65 hig-tabular">
              <span>{tempSubMode === 'actual' ? `Feels like ${altVal}°` : `Actual ${altVal}°`}</span>
              <span className="mx-1.5">·</span>
              <span>{scrubIdx !== null ? formatHourLabel(activeHourPoint.hour, format24) : 'Now'}</span>
              <span className="mx-1.5">·</span>
              <span>{activeHourPoint.condition}</span>
            </div>
          </div>
        );
      }
      return (
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="text-[42px] font-semibold leading-none text-white hig-tabular">
            {selectedDay.maxTemp}°
          </span>
          <span className="text-[24px] font-medium text-white/50 hig-tabular">
            / {selectedDay.minTemp}°
          </span>
          <span className="text-[13px] text-white/65">{selectedDay.condition}</span>
        </div>
      );
    }

    if (activeMetric === 'precipitation') {
      if (activeHourPoint && scrubIdx !== null) {
        return (
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="text-[40px] font-semibold leading-none text-sky-300 hig-tabular">
              {activeHourPoint.precipitationProb}%
            </span>
            <div className="text-[13px] text-white/70 hig-tabular">
              <span>{activeHourPoint.precipitationAmount} {precipUnit}</span>
              <span className="mx-1.5">·</span>
              <span>{formatHourLabel(activeHourPoint.hour, format24)}</span>
            </div>
          </div>
        );
      }
      return (
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="text-[40px] font-semibold leading-none text-sky-300 hig-tabular">
            {selectedDay.precipitationAmount ?? 0} {precipUnit}
          </span>
          <span className="text-[13px] text-white/65 hig-tabular">
            Daily total · Peak chance {selectedDay.precipitationProb}%
          </span>
        </div>
      );
    }

    if (activeMetric === 'wind') {
      const spd = scrubIdx !== null && activeHourPoint
        ? activeHourPoint.windSpeed ?? weather.windSpeed
        : selectedDay.windSpeedMax ?? weather.windSpeed;
      const gst = scrubIdx !== null && activeHourPoint
        ? activeHourPoint.windGusts
        : selectedDay.windGustsMax;
      const dir = scrubIdx !== null && activeHourPoint
        ? activeHourPoint.windDirection
        : selectedDay.windDirectionDominant;
      return (
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="text-[40px] font-semibold leading-none text-emerald-300 hig-tabular">
            {spd} <span className="text-[20px] font-medium text-white/65">{weather.windUnit}</span>
          </span>
          <div className="text-[13px] text-white/70 hig-tabular flex items-center gap-1.5">
            {typeof gst === 'number' && <span>Gusts {gst} {weather.windUnit}</span>}
            {typeof dir === 'number' && (
              <>
                <span>·</span>
                <span>{getCompassDirection(dir)} ({dir}°)</span>
              </>
            )}
            {scrubIdx !== null && activeHourPoint && (
              <>
                <span>·</span>
                <span>{formatHourLabel(activeHourPoint.hour, format24)}</span>
              </>
            )}
          </div>
        </div>
      );
    }

    if (activeMetric === 'humidity') {
      const hum = scrubIdx !== null && activeHourPoint
        ? activeHourPoint.humidity ?? weather.humidity
        : selectedDay.humidityMean ?? weather.humidity;
      const dp = scrubIdx !== null && activeHourPoint ? activeHourPoint.dewPoint : weather.dewPoint;
      return (
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="text-[40px] font-semibold leading-none text-sky-300 hig-tabular">
            {hum}%
          </span>
          <span className="text-[13px] text-white/65 hig-tabular">
            {scrubIdx !== null && activeHourPoint
              ? `${formatHourLabel(activeHourPoint.hour, format24)} · Dew point ${dp ?? '—'}${weather.tempUnit}`
              : getHumidityComfort(hum, dp, weather.tempUnit)}
          </span>
        </div>
      );
    }

    if (activeMetric === 'uv') {
      const uvVal = scrubIdx !== null && activeHourPoint
        ? activeHourPoint.uvIndex ?? 0
        : selectedDay.uvIndexMax ?? weather.uvIndex ?? 0;
      const cat = getUvCategory(uvVal);
      return (
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="text-[40px] font-semibold leading-none text-amber-300 hig-tabular">
            {uvVal.toFixed(1)}
          </span>
          <span className="text-[13px] text-white/70">
            {cat.label}
            {scrubIdx !== null && activeHourPoint
              ? ` · ${formatHourLabel(activeHourPoint.hour, format24)}`
              : ` · ${cat.advice}`}
          </span>
        </div>
      );
    }

    // Pressure & Visibility
    const presVal = scrubIdx !== null && activeHourPoint
      ? activeHourPoint.pressure ?? weather.pressure ?? 1013
      : selectedDay.pressureMean ?? weather.pressure ?? 1013;
    const visVal = scrubIdx !== null && activeHourPoint
      ? activeHourPoint.visibility
      : selectedDay.visibilityMean ?? weather.visibility;
    const cloudVal = scrubIdx !== null && activeHourPoint
      ? activeHourPoint.cloudCover
      : weather.cloudCover;
    return (
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="text-[40px] font-semibold leading-none text-violet-300 hig-tabular">
          {presVal} <span className="text-[19px] font-medium text-white/60">hPa</span>
        </span>
        <span className="text-[13px] text-white/70 hig-tabular">
          {typeof visVal === 'number' ? `Visibility ${visVal} ${visibilityUnit}` : getVisibilityDescriptor(visVal, visibilityUnit)}
          {typeof cloudVal === 'number' ? ` · Cloud cover ${cloudVal}%` : ''}
          {scrubIdx !== null && activeHourPoint ? ` · ${formatHourLabel(activeHourPoint.hour, format24)}` : ''}
        </span>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Detailed weather for ${fullDateLabel}`}
    >
      <div
        className="hig-sheet-surface hig-sheet-enter w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Sheet Bar */}
        <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-white/[0.08] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="text-[18px] sm:text-[20px] font-semibold text-white tracking-[-0.02em] truncate">
              {fullDateLabel}
            </h2>
            <p className="text-[12.5px] text-white/55 truncate mt-0.5">
              {weather.city} · Touch or drag across the graph to inspect any hour
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close day details"
            className="w-11 h-11 rounded-full bg-white/[0.07] hover:bg-white/[0.14] text-white/80 hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Sheet Body */}
        <div className="flex-1 overflow-y-auto agenda-scroll px-5 sm:px-6 py-4 space-y-5">
          {/* 10-Day Selector Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
            {days.map((day, idx) => {
              const selected = idx === selectedDayIdx;
              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => {
                    setSelectedDayIdx(idx);
                    setScrubIdx(null);
                  }}
                  className={`min-h-[60px] min-w-[66px] px-3 py-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-sky-400/22 border border-sky-300/40 text-white'
                      : 'bg-white/[0.04] hover:bg-white/[0.08] border border-transparent text-white/65 hover:text-white'
                  }`}
                >
                  <span className="text-[11px] font-medium">
                    {idx === 0 ? 'Today' : day.shortDay}
                  </span>
                  <span className="text-[15px] font-semibold hig-tabular leading-none">
                    {day.dayNum}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Metric Segmented Tabs */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div
              className="inline-flex items-center gap-1 p-1 rounded-2xl bg-white/[0.05] border border-white/[0.08] overflow-x-auto scrollbar-none max-w-full"
              role="tablist"
              aria-label="Inspect weather metric"
            >
              {METRIC_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeMetric === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setActiveMetric(tab.id);
                      setScrubIdx(null);
                    }}
                    className={`min-h-[40px] px-3.5 rounded-xl text-[13px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-sky-400/22 text-white border border-sky-300/35'
                        : 'text-white/65 hover:text-white border border-transparent'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-sky-300' : 'text-white/55'}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {activeMetric === 'temperature' && (
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.05] border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setTempSubMode('actual')}
                  className={`min-h-[34px] px-3 rounded-lg text-[12px] font-medium transition-colors cursor-pointer ${
                    tempSubMode === 'actual' ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white'
                  }`}
                >
                  Actual
                </button>
                <button
                  type="button"
                  onClick={() => setTempSubMode('feels_like')}
                  className={`min-h-[34px] px-3 rounded-lg text-[12px] font-medium transition-colors cursor-pointer ${
                    tempSubMode === 'feels_like' ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white'
                  }`}
                >
                  Feels Like
                </button>
              </div>
            )}
          </div>

          {/* Synchronized KPI Headline */}
          <div className="flex items-center justify-between gap-4">
            {renderHeadlineKpi()}
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <WeatherIcon icon={activeHourPoint?.icon || selectedDay.icon} className="w-10 h-10" />
            </div>
          </div>

          {/* Interactive 24-Hour SVG Chart */}
          <div className="rounded-[18px] bg-white/[0.03] border border-white/[0.08] p-3 sm:p-4">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              className="w-full h-[210px] sm:h-[240px] touch-none select-none cursor-crosshair"
              onMouseMove={(e) => handlePointerScrub(e.clientX)}
              onMouseLeave={() => setScrubIdx(null)}
              onTouchStart={(e) => {
                if (e.touches[0]) handlePointerScrub(e.touches[0].clientX);
              }}
              onTouchMove={(e) => {
                if (e.touches[0]) handlePointerScrub(e.touches[0].clientX);
              }}
              onTouchEnd={() => setScrubIdx(null)}
            >
              <defs>
                <linearGradient id="weather-metric-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={chartSpec.fillTop} />
                  <stop offset="100%" stopColor="rgba(15, 23, 42, 0)" />
                </linearGradient>
              </defs>

              {/* Horizontal gridlines + Y ticks */}
              {chartSpec.ticks.map((tick) => {
                const y = getY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={padL}
                      x2={W - padR}
                      y1={y}
                      y2={y}
                      stroke="rgba(255,255,255,0.08)"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={padL - 10}
                      y={y + 4}
                      textAnchor="end"
                      fill="rgba(255,255,255,0.5)"
                      fontSize="11"
                      className="hig-tabular"
                    >
                      {tick}
                      {chartSpec.unitLabel}
                    </text>
                  </g>
                );
              })}

              {/* X-axis 6-hour guide labels */}
              {[0, 6, 12, 18, 23].map((hIdx) => {
                const pt = hourly[hIdx];
                if (!pt) return null;
                const x = getX(hIdx);
                return (
                  <g key={hIdx}>
                    <line
                      x1={x}
                      x2={x}
                      y1={padT}
                      y2={padT + plotH}
                      stroke="rgba(255,255,255,0.05)"
                    />
                    <text
                      x={x}
                      y={H - 10}
                      textAnchor="middle"
                      fill="rgba(255,255,255,0.52)"
                      fontSize="11"
                      className="hig-tabular"
                    >
                      {formatHourLabel(pt.hour, format24)}
                    </text>
                  </g>
                );
              })}

              {/* Precipitation volume bars when in precipitation mode */}
              {chartSpec.mode === 'precip' &&
                hourly.map((h, idx) => {
                  const amt = h.precipitationAmount || 0;
                  if (amt <= 0) return null;
                  const barH = Math.max(4, (amt / maxPrecipAmount) * (plotH * 0.88));
                  const x = getX(idx);
                  const barW = Math.max(8, plotW / Math.max(24, hourly.length) - 6);
                  return (
                    <rect
                      key={h.time}
                      x={x - barW / 2}
                      y={padT + plotH - barH}
                      width={barW}
                      height={barH}
                      rx={4}
                      fill="rgba(56, 189, 248, 0.45)"
                    />
                  );
                })}

              {/* Secondary curve (Feels Like or Wind Gusts) */}
              {secondaryPath && (
                <path
                  d={secondaryPath}
                  fill="none"
                  stroke={chartSpec.secondaryStroke}
                  strokeWidth="2"
                  strokeDasharray="5 5"
                  strokeLinecap="round"
                />
              )}

              {/* Primary filled area + smooth spline */}
              {areaPath && <path d={areaPath} fill="url(#weather-metric-area)" />}
              {primaryPath && (
                <path
                  d={primaryPath}
                  fill="none"
                  stroke={chartSpec.stroke}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              )}

              {/* Current-hour marker when viewing Today and not scrubbing */}
              {isToday && scrubIdx === null && (() => {
                const nowIdx = hourly.findIndex((h) => h.hour === currentHour);
                if (nowIdx < 0 || !primaryPoints[nowIdx]) return null;
                const pt = primaryPoints[nowIdx];
                return (
                  <g>
                    <line
                      x1={pt.x}
                      x2={pt.x}
                      y1={padT}
                      y2={padT + plotH}
                      stroke="rgba(255,255,255,0.28)"
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={5.5}
                      fill="#ffffff"
                      stroke={chartSpec.stroke}
                      strokeWidth="3"
                    />
                  </g>
                );
              })()}

              {/* Active scrub crosshair */}
              {scrubIdx !== null && primaryPoints[scrubIdx] && (
                <g>
                  <line
                    x1={primaryPoints[scrubIdx].x}
                    x2={primaryPoints[scrubIdx].x}
                    y1={padT}
                    y2={padT + plotH}
                    stroke="rgba(255,255,255,0.65)"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={primaryPoints[scrubIdx].x}
                    cy={primaryPoints[scrubIdx].y}
                    r={6.5}
                    fill="#ffffff"
                    stroke={chartSpec.stroke}
                    strokeWidth="3"
                  />
                </g>
              )}
            </svg>

            {/* Wind hourly direction compass strip when in Wind mode */}
            {activeMetric === 'wind' && hourly.length > 0 && (
              <div className="mt-3 pt-3 border-t border-white/[0.07] grid grid-cols-6 sm:grid-cols-8 gap-2">
                {hourly
                  .filter((_, idx) => idx % 3 === 0)
                  .slice(0, 8)
                  .map((pt) => (
                    <div
                      key={pt.time}
                      className="flex flex-col items-center gap-1 py-1.5 rounded-xl bg-white/[0.03]"
                    >
                      <span className="text-[11px] text-white/55 hig-tabular">
                        {formatHourLabel(pt.hour, format24)}
                      </span>
                      <Navigation
                        className="w-3.5 h-3.5 text-emerald-300"
                        style={{
                          transform: `rotate(${((pt.windDirection ?? 0) + 180) % 360}deg)`,
                        }}
                      />
                      <span className="text-[12px] font-medium text-white hig-tabular">
                        {pt.windSpeed ?? '—'}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Selected Day Snapshot Row (Sunrise, Sunset, Wind Max, UV Peak, Humidity, Pressure) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white/[0.04] border border-white/[0.07] p-3.5">
              <div className="flex items-center gap-1.5 text-[12px] text-white/55">
                <Sunrise className="w-3.5 h-3.5 text-amber-300" />
                <span>Sunrise & Sunset</span>
              </div>
              <div className="text-[14px] font-semibold text-white hig-tabular mt-1.5">
                {formatClockTimeFromIso(selectedDay.sunrise, format24)} · {formatClockTimeFromIso(selectedDay.sunset, format24)}
              </div>
              <div className="text-[12px] text-white/50 mt-0.5 hig-tabular">
                Daylight {formatDaylightDuration(selectedDay.daylightDurationSeconds)}
              </div>
            </div>

            <div className="rounded-2xl bg-white/[0.04] border border-white/[0.07] p-3.5">
              <div className="flex items-center gap-1.5 text-[12px] text-white/55">
                <Wind className="w-3.5 h-3.5 text-emerald-300" />
                <span>Peak Wind</span>
              </div>
              <div className="text-[15px] font-semibold text-white hig-tabular mt-1.5">
                {selectedDay.windSpeedMax ?? weather.windSpeed} {weather.windUnit}
              </div>
              <div className="text-[12px] text-white/50 mt-0.5 hig-tabular">
                Gusts {selectedDay.windGustsMax ?? '—'} {weather.windUnit} · {getCompassDirection(selectedDay.windDirectionDominant)}
              </div>
            </div>

            <div className="rounded-2xl bg-white/[0.04] border border-white/[0.07] p-3.5">
              <div className="flex items-center gap-1.5 text-[12px] text-white/55">
                <Sun className="w-3.5 h-3.5 text-amber-300" />
                <span>Peak UV Index</span>
              </div>
              <div className="text-[15px] font-semibold text-white hig-tabular mt-1.5">
                {selectedDay.uvIndexMax !== undefined ? selectedDay.uvIndexMax.toFixed(1) : '—'} · {getUvCategory(selectedDay.uvIndexMax).label}
              </div>
              <div className="text-[12px] text-white/50 mt-0.5">
                Solar peak around midday
              </div>
            </div>

            <div className="rounded-2xl bg-white/[0.04] border border-white/[0.07] p-3.5">
              <div className="flex items-center gap-1.5 text-[12px] text-white/55">
                <Sunset className="w-3.5 h-3.5 text-sky-300" />
                <span>Humidity & Pressure</span>
              </div>
              <div className="text-[15px] font-semibold text-white hig-tabular mt-1.5">
                {selectedDay.humidityMean ?? weather.humidity}% · {selectedDay.pressureMean ?? weather.pressure ?? '—'} hPa
              </div>
              <div className="text-[12px] text-white/50 mt-0.5 hig-tabular">
                Visibility {selectedDay.visibilityMean ?? weather.visibility ?? '—'} {visibilityUnit}
              </div>
            </div>
          </div>

          {/* Daily Summary Narrative */}
          {selectedDay.summaryText && (
            <div className="rounded-2xl bg-white/[0.035] border border-white/[0.07] px-4 py-3.5">
              <div className="text-[12.5px] font-medium text-white/55 mb-1">Daily Summary</div>
              <p className="text-[14px] text-white/88 leading-relaxed">
                {selectedDay.summaryText}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
