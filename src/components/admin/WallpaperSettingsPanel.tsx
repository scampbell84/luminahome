import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Image as ImageIcon,
  Layers,
  Moon,
  RefreshCw,
  Shuffle,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';
import {
  AppConfig,
  PresetShuffleMode,
  SolarPhase,
  WallpaperCategoryId,
  WeatherData,
  WeatherMood,
} from '../../types/config';
import {
  WALLPAPER_CATEGORIES,
  WALLPAPER_PRESETS,
  WALLPAPER_SHUFFLE_INTERVALS,
  getPresetById,
  getPresetsByCategory,
} from '../../constants/wallpapers';
import {
  SOLAR_PHASE_META,
  WEATHER_MOOD_META,
  formatShuffleIntervalLabel,
  resolveActivePresetWallpaper,
  resolveWeatherTimeWallpaper,
} from '../../utils/dynamicWallpaper';

interface WallpaperSettingsPanelProps {
  config: AppConfig;
  setConfig: React.Dispatch<React.SetStateAction<AppConfig>>;
}

const SOLAR_PHASES: SolarPhase[] = ['dawn', 'day', 'golden', 'dusk', 'night'];
const WEATHER_MOODS: WeatherMood[] = [
  'clear',
  'partly_cloudy',
  'cloudy',
  'fog',
  'rain',
  'storm',
  'snow',
];

function SolarPhaseIcon({ phase, className }: { phase: SolarPhase; className?: string }) {
  switch (phase) {
    case 'dawn':
      return <Sunrise className={className} />;
    case 'day':
      return <Sun className={className} />;
    case 'golden':
      return <Sunset className={className} />;
    case 'dusk':
      return <CloudSun className={className} />;
    case 'night':
      return <Moon className={className} />;
  }
}

function WeatherMoodIcon({ mood, className }: { mood: WeatherMood; className?: string }) {
  switch (mood) {
    case 'clear':
      return <Sun className={className} />;
    case 'partly_cloudy':
      return <CloudSun className={className} />;
    case 'cloudy':
      return <Cloud className={className} />;
    case 'fog':
      return <CloudFog className={className} />;
    case 'rain':
      return <CloudRain className={className} />;
    case 'storm':
      return <CloudLightning className={className} />;
    case 'snow':
      return <CloudSnow className={className} />;
  }
}

export const WallpaperPresetsSettingsPanel: React.FC<WallpaperSettingsPanelProps> = ({
  config,
  setConfig,
}) => {
  const presetMode: PresetShuffleMode = config.general.presetMode || 'single';
  const presetCategory: WallpaperCategoryId = config.general.presetCategory || 'mountains';
  const rotateInterval =
    config.general.rotateBackgroundInterval && config.general.rotateBackgroundInterval >= 60
      ? config.general.rotateBackgroundInterval
      : 720;

  // Local filter tab for browsing in Single or Shuffle All mode
  const [browseCategory, setBrowseCategory] = useState<'all' | WallpaperCategoryId>(() => {
    const current = getPresetById(config.general.presetWallpaper);
    return current?.categoryId || 'all';
  });
  const [shuffleTick, setShuffleTick] = useState(0);

  const activeShuffleResolution = useMemo(() => {
    return resolveActivePresetWallpaper({
      presetWallpaper: config.general.presetWallpaper,
      presetMode,
      presetCategory,
      rotateIntervalMinutes: rotateInterval,
      forceNext: false,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.general.presetWallpaper, presetMode, presetCategory, rotateInterval, shuffleTick]);

  const displayedPresets = useMemo(() => {
    if (presetMode === 'shuffle_category') {
      return getPresetsByCategory(presetCategory);
    }
    if (browseCategory === 'all') return WALLPAPER_PRESETS;
    return getPresetsByCategory(browseCategory);
  }, [presetMode, presetCategory, browseCategory]);

  const handleModeChange = (mode: PresetShuffleMode) => {
    setConfig((prev) => ({
      ...prev,
      general: {
        ...prev.general,
        presetMode: mode,
        presetCategory: prev.general.presetCategory || 'mountains',
        rotateBackgroundInterval:
          prev.general.rotateBackgroundInterval && prev.general.rotateBackgroundInterval >= 60
            ? prev.general.rotateBackgroundInterval
            : 720,
      },
    }));
  };

  const handleIntervalChange = (minutes: number) => {
    setConfig((prev) => ({
      ...prev,
      general: {
        ...prev.general,
        rotateBackgroundInterval: minutes,
      },
    }));
  };

  const handleShuffleNow = () => {
    resolveActivePresetWallpaper({
      presetWallpaper: config.general.presetWallpaper,
      presetMode,
      presetCategory,
      rotateIntervalMinutes: rotateInterval,
      forceNext: true,
    });
    setShuffleTick((t) => t + 1);
  };

  const activeCategoryMeta = WALLPAPER_CATEGORIES.find((c) => c.id === presetCategory);

  return (
    <div className="space-y-4">
      {/* Selection Mode Segmented Control */}
      <div className="p-3.5 rounded-xl bg-slate-950/75 border border-white/10 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-[13px] font-semibold text-white">Wallpaper Selection Mode</h4>
            <p className="text-[12px] text-white/50">
              Pin a single 4K scene, or shuffle automatically within a category or across all {WALLPAPER_PRESETS.length} wallpapers.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(
            [
              {
                id: 'single' as PresetShuffleMode,
                title: 'Specific Wallpaper',
                subtitle: 'Keep one chosen scene',
                icon: ImageIcon,
              },
              {
                id: 'shuffle_category' as PresetShuffleMode,
                title: 'Shuffle Category',
                subtitle: 'Cycle within one category',
                icon: Layers,
              },
              {
                id: 'shuffle_all' as PresetShuffleMode,
                title: 'Shuffle All',
                subtitle: `All ${WALLPAPER_PRESETS.length} wallpapers`,
                icon: Shuffle,
              },
            ] as const
          ).map((opt) => {
            const Icon = opt.icon;
            const active = presetMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleModeChange(opt.id)}
                className={`min-h-[54px] px-3.5 py-2.5 rounded-xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                  active
                    ? 'border-sky-400/60 bg-sky-400/12 text-white'
                    : 'border-white/8 bg-white/[0.03] text-white/70 hover:bg-white/[0.06] hover:border-white/15'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    active ? 'bg-sky-400/20 text-sky-300' : 'bg-white/[0.06] text-white/45'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold leading-tight truncate">{opt.title}</div>
                  <div className="text-[11px] text-white/50 truncate mt-0.5">{opt.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Wide Shuffle Interval Controls (visible in Shuffle Category / Shuffle All) */}
        {presetMode !== 'single' && (
          <div className="pt-3 border-t border-white/8 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] font-medium text-white/60 inline-flex items-center gap-1.5 mr-1">
                <Clock className="w-3.5 h-3.5 text-sky-400" />
                Change Interval:
              </span>
              {WALLPAPER_SHUFFLE_INTERVALS.map((item) => {
                const isSelected = rotateInterval === item.minutes;
                return (
                  <button
                    key={item.minutes}
                    type="button"
                    onClick={() => handleIntervalChange(item.minutes)}
                    className={`min-h-[38px] px-3.5 rounded-lg border text-[12.5px] font-medium transition-all cursor-pointer ${
                      isSelected
                        ? 'border-sky-400/60 bg-sky-400/15 text-sky-200'
                        : 'border-white/10 bg-white/[0.03] text-white/65 hover:bg-white/[0.07] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/8 min-w-0">
                <div
                  className="w-10 h-6 rounded overflow-hidden shrink-0 bg-slate-800"
                  style={{ background: activeShuffleResolution.preset.fallbackGradient }}
                >
                  <img
                    src={activeShuffleResolution.preset.thumbnail}
                    alt={activeShuffleResolution.preset.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] text-white/45 leading-none">Now showing</div>
                  <div className="text-[12px] font-medium text-white truncate max-w-[160px] mt-0.5">
                    {activeShuffleResolution.preset.name}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleShuffleNow}
                className="min-h-[38px] px-3 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/12 text-white text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5 text-sky-300" />
                <span>Next</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Category Filter / Selector Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-medium text-white/60">
            {presetMode === 'shuffle_category'
              ? 'Choose Category to Shuffle'
              : 'Browse by Category'}
          </span>
          <span className="text-[11.5px] text-white/45 hig-tabular">
            {presetMode === 'shuffle_category'
              ? `Shuffling ${displayedPresets.length} scenes in ${activeCategoryMeta?.name || presetCategory} · ${formatShuffleIntervalLabel(rotateInterval)}`
              : presetMode === 'shuffle_all'
              ? `Shuffling all ${WALLPAPER_PRESETS.length} scenes · ${formatShuffleIntervalLabel(rotateInterval)}`
              : `${displayedPresets.length} 4K wallpapers`}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {presetMode !== 'shuffle_category' && (
            <button
              type="button"
              onClick={() => setBrowseCategory('all')}
              className={`min-h-[36px] px-3 rounded-lg border text-[12px] font-medium transition-all cursor-pointer ${
                browseCategory === 'all'
                  ? 'border-sky-400/55 bg-sky-400/15 text-sky-200'
                  : 'border-white/8 bg-white/[0.03] text-white/65 hover:bg-white/[0.07] hover:text-white'
              }`}
            >
              All ({WALLPAPER_PRESETS.length})
            </button>
          )}

          {WALLPAPER_CATEGORIES.map((cat) => {
            const count = getPresetsByCategory(cat.id).length;
            const isSelected =
              presetMode === 'shuffle_category'
                ? presetCategory === cat.id
                : browseCategory === cat.id;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  if (presetMode === 'shuffle_category') {
                    setConfig((prev) => ({
                      ...prev,
                      general: {
                        ...prev.general,
                        presetCategory: cat.id,
                      },
                    }));
                  } else {
                    setBrowseCategory(cat.id);
                  }
                }}
                className={`min-h-[36px] px-3 rounded-lg border text-[12px] font-medium transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                  isSelected
                    ? 'border-sky-400/55 bg-sky-400/15 text-sky-200'
                    : 'border-white/8 bg-white/[0.03] text-white/65 hover:bg-white/[0.07] hover:text-white'
                }`}
              >
                {presetMode === 'shuffle_category' && isSelected && (
                  <Shuffle className="w-3 h-3 text-sky-300" />
                )}
                <span>{cat.name}</span>
                <span className="text-[11px] opacity-60 hig-tabular">({count})</span>
              </button>
            );
          })}
        </div>

        {presetMode === 'shuffle_category' && activeCategoryMeta && (
          <p className="text-[11.5px] text-white/45">
            {activeCategoryMeta.description} — tap any wallpaper below to pin it as a single wallpaper instead.
          </p>
        )}
      </div>

      {/* 4K Preset Gallery Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 max-h-[460px] overflow-y-auto pr-1">
        {displayedPresets.map((preset) => {
          const isPinnedSelected =
            presetMode === 'single' && config.general.presetWallpaper === preset.id;
          const isCurrentlyActiveShuffle =
            presetMode !== 'single' && activeShuffleResolution.preset.id === preset.id;

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() =>
                setConfig((prev) => ({
                  ...prev,
                  general: {
                    ...prev.general,
                    presetWallpaper: preset.id,
                    presetMode: 'single',
                    presetCategory: preset.categoryId,
                  },
                }))
              }
              className={`group text-left rounded-xl overflow-hidden border transition-all relative cursor-pointer bg-slate-950/90 ${
                isPinnedSelected
                  ? 'border-sky-400 ring-2 ring-sky-400/30'
                  : isCurrentlyActiveShuffle
                  ? 'border-sky-400/60 ring-1 ring-sky-400/20'
                  : 'border-white/10 hover:border-white/25'
              }`}
            >
              <div
                className="aspect-[16/10] w-full overflow-hidden relative"
                style={{ background: preset.fallbackGradient }}
              >
                <img
                  src={preset.thumbnail}
                  alt={preset.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/65 to-transparent pointer-events-none" />
              </div>

              <div className="px-2.5 py-2">
                <span className="text-[12.5px] font-medium text-white block truncate leading-snug">
                  {preset.name}
                </span>
                <span className="text-[11px] text-white/45 block truncate mt-0.5">
                  {preset.location || preset.category}
                </span>
              </div>

              {isPinnedSelected && (
                <div className="absolute top-2 right-2 bg-sky-500 text-white rounded-full p-1 shadow-md">
                  <Check className="w-3 h-3" />
                </div>
              )}

              {isCurrentlyActiveShuffle && (
                <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-md border border-white/15 text-[10px] font-medium text-sky-300">
                  Active
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const WeatherTimeWallpaperPanel: React.FC<WallpaperSettingsPanelProps> = ({
  config,
  setConfig,
}) => {
  const [liveWeather, setLiveWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [previewSolar, setPreviewSolar] = useState<SolarPhase | 'live'>('live');
  const [previewMood, setPreviewMood] = useState<WeatherMood | 'live'>('live');

  useEffect(() => {
    let active = true;
    const fetchLive = async () => {
      try {
        const params = new URLSearchParams({
          lat: String(config.weather.latitude),
          lon: String(config.weather.longitude),
          units: config.weather.units,
          city: config.weather.cityName,
          model: config.weather.model || 'auto',
        });
        const res = await fetch(`/api/weather?${params.toString()}`);
        if (!res.ok) return;
        const data: WeatherData = await res.json();
        if (active) setLiveWeather(data);
      } catch {
        // Fallback schedule still works cleanly
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchLive();
    return () => {
      active = false;
    };
  }, [
    config.weather.latitude,
    config.weather.longitude,
    config.weather.units,
    config.weather.cityName,
    config.weather.model,
  ]);

  const rotateInterval =
    config.general.rotateBackgroundInterval && config.general.rotateBackgroundInterval >= 60
      ? config.general.rotateBackgroundInterval
      : 720;

  const resolution = useMemo(() => {
    return resolveWeatherTimeWallpaper(liveWeather, {
      overrideSolarPhase: previewSolar === 'live' ? undefined : previewSolar,
      overrideWeatherMood: previewMood === 'live' ? undefined : previewMood,
      variationIntervalMinutes: rotateInterval,
    });
  }, [liveWeather, previewSolar, previewMood, rotateInterval]);

  const isPreviewing = previewSolar !== 'live' || previewMood !== 'live';

  return (
    <div className="space-y-4">
      {/* Live Dynamic Wallpaper Preview Card */}
      <div className="rounded-xl overflow-hidden border border-white/12 bg-slate-950 relative">
        <div
          className="relative h-52 sm:h-60 w-full overflow-hidden"
          style={{ background: resolution.preset.fallbackGradient }}
        >
          <img
            src={resolution.preset.url}
            alt={resolution.preset.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-all duration-700"
          />
          <div
            className="absolute inset-0 bg-[#05070e]"
            style={{ opacity: Math.min(0.65, Math.max(0.25, config.general.backgroundDim * 0.85)) }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/35" />

          {/* Top Bar: Location & Live/Preview State */}
          <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between gap-2">
            <div className="text-[12px] font-medium text-white/85 flex items-center gap-2 min-w-0">
              <CloudSun className="w-4 h-4 text-sky-300 shrink-0" />
              <span className="truncate">
                {config.weather.cityName || 'Home Location'}
                {liveWeather && !isPreviewing
                  ? ` · ${Math.round(liveWeather.temp)}${liveWeather.tempUnit} · ${liveWeather.condition}`
                  : ''}
              </span>
            </div>

            {isPreviewing ? (
              <button
                type="button"
                onClick={() => {
                  setPreviewSolar('live');
                  setPreviewMood('live');
                }}
                className="min-h-[30px] px-2.5 rounded-lg bg-sky-500/25 hover:bg-sky-500/35 border border-sky-400/40 text-sky-200 text-[11.5px] font-medium transition-colors cursor-pointer shrink-0"
              >
                Back to Live
              </button>
            ) : (
              <span className="text-[11px] font-medium text-emerald-300/90 shrink-0">
                {loading ? 'Syncing weather…' : 'Live Sunrise & Weather'}
              </span>
            )}
          </div>

          {/* Bottom Metadata Overlay */}
          <div className="absolute bottom-3.5 left-4 right-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <div className="text-[11.5px] text-sky-300 font-medium flex items-center gap-1.5">
                <SolarPhaseIcon phase={resolution.solarPhase} className="w-3.5 h-3.5" />
                <span>{resolution.solarLabel}</span>
                <span className="text-white/35">·</span>
                <WeatherMoodIcon mood={resolution.weatherMood} className="w-3.5 h-3.5" />
                <span>{resolution.weatherLabel}</span>
              </div>
              <div className="text-[17px] font-semibold text-white mt-0.5 leading-snug">
                {resolution.preset.name}
              </div>
            </div>

            {(resolution.sunriseLabel || resolution.sunsetLabel) && (
              <div className="flex items-center gap-3 text-[12px] text-white/75 hig-tabular">
                {resolution.sunriseLabel && (
                  <span className="inline-flex items-center gap-1.5">
                    <Sunrise className="w-3.5 h-3.5 text-amber-300" />
                    <span>{resolution.sunriseLabel}</span>
                  </span>
                )}
                {resolution.sunsetLabel && (
                  <span className="inline-flex items-center gap-1.5">
                    <Sunset className="w-3.5 h-3.5 text-orange-300" />
                    <span>{resolution.sunsetLabel}</span>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Solar & Weather Preview Controls */}
      <div className="p-3.5 rounded-xl bg-slate-950/75 border border-white/10 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="text-[13px] font-semibold text-white">
              Preview Sunrise, Sunset & Weather Transitions
            </h4>
            <p className="text-[12px] text-white/50">
              Automatically adapts to outside conditions and your home location’s real sunrise and sunset schedule.
            </p>
          </div>
        </div>

        {/* Solar Phase Strip */}
        <div className="space-y-1.5">
          <span className="text-[11.5px] font-medium text-white/55 block">Time of Day (Solar Phase)</span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setPreviewSolar('live')}
              className={`min-h-[34px] px-3 rounded-lg border text-[12px] font-medium transition-all cursor-pointer ${
                previewSolar === 'live'
                  ? 'border-sky-400/55 bg-sky-400/15 text-sky-200'
                  : 'border-white/8 bg-white/[0.03] text-white/65 hover:bg-white/[0.07]'
              }`}
            >
              Live
            </button>
            {SOLAR_PHASES.map((phase) => (
              <button
                key={phase}
                type="button"
                onClick={() => setPreviewSolar(phase)}
                className={`min-h-[34px] px-3 rounded-lg border text-[12px] font-medium transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                  previewSolar === phase
                    ? 'border-sky-400/55 bg-sky-400/15 text-sky-200'
                    : 'border-white/8 bg-white/[0.03] text-white/65 hover:bg-white/[0.07]'
                }`}
              >
                <SolarPhaseIcon phase={phase} className="w-3.5 h-3.5" />
                <span>{SOLAR_PHASE_META[phase].shortLabel}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Weather Condition Strip */}
        <div className="space-y-1.5">
          <span className="text-[11.5px] font-medium text-white/55 block">Weather Condition</span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setPreviewMood('live')}
              className={`min-h-[34px] px-3 rounded-lg border text-[12px] font-medium transition-all cursor-pointer ${
                previewMood === 'live'
                  ? 'border-sky-400/55 bg-sky-400/15 text-sky-200'
                  : 'border-white/8 bg-white/[0.03] text-white/65 hover:bg-white/[0.07]'
              }`}
            >
              Live
            </button>
            {WEATHER_MOODS.map((mood) => (
              <button
                key={mood}
                type="button"
                onClick={() => setPreviewMood(mood)}
                className={`min-h-[34px] px-3 rounded-lg border text-[12px] font-medium transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                  previewMood === mood
                    ? 'border-sky-400/55 bg-sky-400/15 text-sky-200'
                    : 'border-white/8 bg-white/[0.03] text-white/65 hover:bg-white/[0.07]'
                }`}
              >
                <WeatherMoodIcon mood={mood} className="w-3.5 h-3.5" />
                <span>{WEATHER_MOOD_META[mood].shortLabel}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Scene Variety Interval */}
        <div className="pt-3 border-t border-white/8 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] text-white/60 inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-sky-400" />
            <span>Scene variation when weather stays steady:</span>
          </span>
          <div className="flex items-center gap-1.5">
            {WALLPAPER_SHUFFLE_INTERVALS.map((item) => {
              const isSelected = rotateInterval === item.minutes;
              return (
                <button
                  key={item.minutes}
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      general: { ...prev.general, rotateBackgroundInterval: item.minutes },
                    }))
                  }
                  className={`min-h-[34px] px-3 rounded-lg border text-[12px] font-medium transition-all cursor-pointer ${
                    isSelected
                      ? 'border-sky-400/55 bg-sky-400/15 text-sky-200'
                      : 'border-white/8 bg-white/[0.03] text-white/65 hover:bg-white/[0.07]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
