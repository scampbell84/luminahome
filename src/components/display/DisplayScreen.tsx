import React, { useState, useEffect, useRef, useMemo } from 'react';
import { AppConfig, CountdownItem, ICloudPhoto, WeatherData } from '../../types/config';
import { DEFAULT_ICLOUD_SAMPLE_PHOTOS } from '../../constants/defaultConfig';
import { ClockWidget } from '../widgets/ClockWidget';
import { WeatherWidget } from '../widgets/WeatherWidget';
import { CalendarWidget } from '../widgets/CalendarWidget';
import { CountdownWidget } from '../widgets/CountdownWidget';
import { NewsWidget } from '../widgets/NewsWidget';
import { NotesWidget } from '../widgets/NotesWidget';
import { SystemWidget } from '../widgets/SystemWidget';
import { SmartBriefingWidget } from '../widgets/SmartBriefingWidget';
import { RewardStarsWidget } from '../widgets/RewardStarsWidget';
import { MealsWidget } from '../widgets/MealsWidget';
import { NowPlayingBar } from '../widgets/NowPlayingBar';
import { SmartBriefingModal } from '../modals/SmartBriefingModal';
import { AlertCircle, Camera, Sparkles } from 'lucide-react';
import { createShuffledDeck, expandShuffledDeck } from '../../utils/shuffleDeck';
import { resolveActivePresetWallpaper, resolveWeatherTimeWallpaper } from '../../utils/dynamicWallpaper';
import { MediaWallpaper } from './MediaWallpaper';

interface DisplayScreenProps {
  config: AppConfig;
  onOpenAdmin: () => void;
  onOpenRewards?: () => void;
  onOpenKitchen?: () => void;
  onOpenMusicAssistant?: () => void;
  onRefreshConfig: () => void;
  onUpdateConfig?: (updatedConfig: AppConfig) => void;
  onTriggerPartyMode?: () => void;
}

export const DisplayScreen: React.FC<DisplayScreenProps> = ({
  config,
  onOpenAdmin,
  onOpenRewards,
  onOpenKitchen,
  onOpenMusicAssistant,
  onRefreshConfig,
  onUpdateConfig,
}) => {
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [lastHeartbeat, setLastHeartbeat] = useState<Date | null>(new Date());
  const [mouseActive, setMouseActive] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [wallpaperTick, setWallpaperTick] = useState<number>(0);
  const [liveWeatherForWallpaper, setLiveWeatherForWallpaper] = useState<WeatherData | null>(null);
  const [icloudPhotos, setIcloudPhotos] = useState<ICloudPhoto[]>(DEFAULT_ICLOUD_SAMPLE_PHOTOS);
  const [activeICloudIndex, setActiveICloudIndex] = useState<number>(0);
  const [albumInfo, setAlbumInfo] = useState<{ title?: string; owner?: string }>({});
  const [isBriefingOpen, setIsBriefingOpen] = useState<boolean>(false);
  const [briefingSlotLabel, setBriefingSlotLabel] = useState<string>('Household Briefing');
  const mouseTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-display Briefing Overlay at scheduled times (Default: 7:00 AM morning, 12:00 PM afternoon, 4:30 PM evening)
  useEffect(() => {
    if (config.briefing?.enabled === false || config.briefing?.autoPopup === false) {
      return;
    }

    const morningTarget = config.briefing?.morningTime || '07:00';
    const afternoonTarget = config.briefing?.afternoonTime || '12:00';
    const eveningTarget = config.briefing?.eveningTime || '16:30';

    const parseTimeToMinutes = (t: string) => {
      const [h, m] = t.split(':').map((x) => parseInt(x, 10));
      return (isNaN(h) ? 0 : h) * 60 + (isNaN(m) ? 0 : m);
    };

    const morningMin = parseTimeToMinutes(morningTarget);
    const afternoonMin = parseTimeToMinutes(afternoonTarget);
    const eveningMin = parseTimeToMinutes(eveningTarget);

    const checkBriefingSchedule = () => {
      const now = new Date();
      const currentMin = now.getHours() * 60 + now.getMinutes();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

      type SlotType = 'morning' | 'afternoon' | 'evening';
      let activeSlot: { slot: SlotType; label: string } | null = null;

      // Check slot trigger windows: triggers once scheduled time is reached, and remains active for up to 60 mins
      if (currentMin >= morningMin && currentMin < morningMin + 60 && currentMin < afternoonMin) {
        activeSlot = { slot: 'morning', label: 'Morning Briefing' };
      } else if (currentMin >= afternoonMin && currentMin < afternoonMin + 60 && currentMin < eveningMin) {
        activeSlot = { slot: 'afternoon', label: 'Afternoon Briefing' };
      } else if (currentMin >= eveningMin && currentMin < eveningMin + 60) {
        activeSlot = { slot: 'evening', label: 'Evening Briefing' };
      }

      if (activeSlot) {
        const storageKey = `lumina_briefing_seen_${todayStr}_${activeSlot.slot}`;
        const hasTriggered = sessionStorage.getItem(storageKey);
        if (!hasTriggered) {
          sessionStorage.setItem(storageKey, 'true');
          setBriefingSlotLabel(activeSlot.label);
          setIsBriefingOpen(true);
        }
      }
    };

    checkBriefingSchedule();
    const interval = setInterval(checkBriefingSchedule, 5000);
    return () => clearInterval(interval);
  }, [
    config.briefing?.enabled,
    config.briefing?.autoPopup,
    config.briefing?.morningTime,
    config.briefing?.afternoonTime,
    config.briefing?.eveningTime,
  ]);

  // Allow Local Wi-Fi Phone Remote to open the Daily Briefing overlay
  useEffect(() => {
    const handleRemoteBriefing = () => {
      const hour = new Date().getHours();
      let label = 'Household Briefing';
      if (hour >= 5 && hour < 12) label = 'Morning Briefing';
      else if (hour >= 12 && hour < 17) label = 'Afternoon Briefing';
      else if (hour >= 17) label = 'Evening Briefing';
      setBriefingSlotLabel(label);
      setIsBriefingOpen(true);
    };
    window.addEventListener('lumina:open-briefing', handleRemoteBriefing);
    return () => window.removeEventListener('lumina:open-briefing', handleRemoteBriefing);
  }, []);

  // Self-healing Heartbeat checker
  useEffect(() => {
    const heartbeatInterval = Math.max(10, config.general.heartbeatIntervalSeconds || 30) * 1000;
    
    const checkHealth = async () => {
      try {
        const res = await fetch('/api/health', { signal: AbortSignal.timeout(6000) });
        if (res.ok) {
          setIsOnline(true);
          setLastHeartbeat(new Date());
        } else {
          setIsOnline(false);
        }
      } catch (err) {
        setIsOnline(false);
      }
    };

    checkHealth();
    const interval = setInterval(checkHealth, heartbeatInterval);
    return () => clearInterval(interval);
  }, [config.general.heartbeatIntervalSeconds]);

  // Smart Shuffle Deck for Wallpaper
  const isWallpaperShuffleEnabled = config.general.icloudShuffle !== false;
  const wallpaperDeckRef = useRef<number[]>([]);
  const wallpaperPosRef = useRef<number>(0);

  useEffect(() => {
    if (icloudPhotos.length === 0) {
      wallpaperDeckRef.current = [];
      wallpaperPosRef.current = 0;
      return;
    }

    if (wallpaperDeckRef.current.length === 0) {
      const initialDeck = isWallpaperShuffleEnabled
        ? createShuffledDeck(icloudPhotos.length)
        : Array.from({ length: icloudPhotos.length }, (_, i) => i);
      wallpaperDeckRef.current = initialDeck;
      wallpaperPosRef.current = 0;
      setActiveICloudIndex(initialDeck[0] || 0);
    } else if (icloudPhotos.length > wallpaperDeckRef.current.length) {
      if (isWallpaperShuffleEnabled) {
        wallpaperDeckRef.current = expandShuffledDeck(
          wallpaperDeckRef.current,
          wallpaperPosRef.current,
          icloudPhotos.length
        );
      } else {
        wallpaperDeckRef.current = Array.from({ length: icloudPhotos.length }, (_, i) => i);
      }
    }
  }, [icloudPhotos.length, isWallpaperShuffleEnabled]);

  // Fetch Apple Photos iCloud Shared Album with background progressive sync
  useEffect(() => {
    if (config.general.backgroundType !== 'icloud_album') return;

    const albumUrl = (config.general.icloudAlbumUrl || '').trim();
    if (!albumUrl) {
      setIcloudPhotos(DEFAULT_ICLOUD_SAMPLE_PHOTOS);
      return;
    }

    let isMounted = true;
    let pollTimer: NodeJS.Timeout | null = null;

    const fetchAlbum = async () => {
      try {
        const res = await fetch(`/api/icloud-album?url=${encodeURIComponent(albumUrl)}`);
        if (res.ok) {
          const data = await res.json();
          if (isMounted) {
            if (data.photos && data.photos.length > 0) {
              setIcloudPhotos(data.photos);
            } else if (data.fallbackPhotos) {
              setIcloudPhotos(data.fallbackPhotos);
            }
            if (data.streamName) {
              setAlbumInfo({ title: data.streamName, owner: data.owner });
            }

            // Progressive streaming: poll every 6s while background harvest is syncing, then 20m when complete
            if (data.isSyncing) {
              pollTimer = setTimeout(fetchAlbum, 6000);
            } else {
              pollTimer = setTimeout(fetchAlbum, 20 * 60 * 1000);
            }
          }
        }
      } catch (err) {
        console.warn('Could not fetch iCloud shared album for wallpaper:', err);
      }
    };

    fetchAlbum();
    return () => {
      isMounted = false;
      if (pollTimer) clearTimeout(pollTimer);
    };
  }, [config.general.backgroundType, config.general.icloudAlbumUrl]);

  // iCloud Photos cycling timer (1 min, 3 min, 5 min, etc.) with Smart Shuffle
  useEffect(() => {
    if (config.general.backgroundType !== 'icloud_album' || icloudPhotos.length <= 1) return;
    const cycleMinutes = Math.max(1, config.general.icloudCycleMinutes || 3);
    const interval = setInterval(() => {
      if (isWallpaperShuffleEnabled) {
        const currentDeck = wallpaperDeckRef.current;
        if (currentDeck.length === 0) return;

        let nextPos = wallpaperPosRef.current + 1;
        if (nextPos >= currentDeck.length) {
          const lastIdx = currentDeck[currentDeck.length - 1];
          const newDeck = createShuffledDeck(icloudPhotos.length, lastIdx);
          wallpaperDeckRef.current = newDeck;
          wallpaperPosRef.current = 0;
          setActiveICloudIndex(newDeck[0] || 0);
        } else {
          wallpaperPosRef.current = nextPos;
          setActiveICloudIndex(currentDeck[nextPos]);
        }
      } else {
        setActiveICloudIndex((prev) => (prev + 1) % icloudPhotos.length);
      }
    }, cycleMinutes * 60 * 1000);
    return () => clearInterval(interval);
  }, [config.general.backgroundType, config.general.icloudCycleMinutes, icloudPhotos.length, isWallpaperShuffleEnabled]);

  // Schedule heartbeat for wide preset shuffle intervals (1h / 12h / daily) and solar phase transitions
  useEffect(() => {
    const needsScheduleTick =
      config.general.backgroundType === 'weather_time' ||
      (config.general.backgroundType === 'preset' &&
        (config.general.presetMode || 'single') !== 'single');
    if (!needsScheduleTick) return;
    const interval = setInterval(() => {
      setWallpaperTick((prev) => prev + 1);
    }, 60 * 1000);
    return () => clearInterval(interval);
  }, [config.general.backgroundType, config.general.presetMode, config.general.rotateBackgroundInterval]);

  // Live weather polling for Weather & Time of Day dynamic wallpaper mode
  useEffect(() => {
    if (config.general.backgroundType !== 'weather_time') return;
    let active = true;

    const fetchDynamicWeather = async () => {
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
        if (active) setLiveWeatherForWallpaper(data);
      } catch {
        // Retain previous weather or use clock-based solar fallback
      }
    };

    fetchDynamicWeather();
    const refreshMins = Math.max(10, config.weather.refreshIntervalMinutes || 15);
    const interval = setInterval(fetchDynamicWeather, refreshMins * 60 * 1000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [
    config.general.backgroundType,
    config.weather.latitude,
    config.weather.longitude,
    config.weather.units,
    config.weather.cityName,
    config.weather.model,
    config.weather.refreshIntervalMinutes,
  ]);

  // Auto-hide mouse cursor in kiosk mode
  useEffect(() => {
    let lastMoveTime = 0;
    const handleMouseMove = () => {
      const now = Date.now();
      if (now - lastMoveTime < 1000) return;
      lastMoveTime = now;
      setMouseActive(true);
      if (mouseTimerRef.current) clearTimeout(mouseTimerRef.current);
      if (config.general.kioskHideCursor) {
        mouseTimerRef.current = setTimeout(() => {
          setMouseActive(false);
        }, 3000);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'a' || e.key === 'A') {
        onOpenAdmin();
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('keydown', handleKeyDown);

    if (config.general.kioskHideCursor) {
      mouseTimerRef.current = setTimeout(() => setMouseActive(false), 3000);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keydown', handleKeyDown);
      if (mouseTimerRef.current) clearTimeout(mouseTimerRef.current);
    };
  }, [config.general.kioskHideCursor, onOpenAdmin]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
        setIsFullscreen(false);
      }
    }
  };

  // Determine current wallpaper URL & fallback gradient
  const resolvedPresetBackground = useMemo(() => {
    if (config.general.backgroundType === 'preset') {
      return resolveActivePresetWallpaper({
        presetWallpaper: config.general.presetWallpaper,
        presetMode: config.general.presetMode || 'single',
        presetCategory: config.general.presetCategory || 'mountains',
        rotateIntervalMinutes: config.general.rotateBackgroundInterval,
      }).preset;
    }
    if (config.general.backgroundType === 'weather_time') {
      return resolveWeatherTimeWallpaper(liveWeatherForWallpaper, {
        variationIntervalMinutes: config.general.rotateBackgroundInterval,
      }).preset;
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    config.general.backgroundType,
    config.general.presetWallpaper,
    config.general.presetMode,
    config.general.presetCategory,
    config.general.rotateBackgroundInterval,
    liveWeatherForWallpaper,
    wallpaperTick,
  ]);

  let backgroundImageUrl = '';
  let backgroundFallbackGradient: string | undefined;
  let activeICloudPhoto: ICloudPhoto | null = null;
  if (
    (config.general.backgroundType === 'preset' || config.general.backgroundType === 'weather_time') &&
    resolvedPresetBackground
  ) {
    backgroundImageUrl = resolvedPresetBackground.url;
    backgroundFallbackGradient = resolvedPresetBackground.fallbackGradient;
  } else if (config.general.backgroundType === 'unsplash') {
    const keyword = encodeURIComponent(config.general.unsplashKeyword || 'landscape,nature,mountains');
    backgroundImageUrl = `https://images.unsplash.com/featured/?${keyword}&auto=format&fit=crop&w=2560&q=80`;
  } else if (config.general.backgroundType === 'custom_url') {
    backgroundImageUrl = config.general.customBackgroundUrl;
  } else if (config.general.backgroundType === 'icloud_album') {
    if (icloudPhotos.length > 0) {
      activeICloudPhoto = icloudPhotos[activeICloudIndex % icloudPhotos.length];
      backgroundImageUrl = `/api/icloud-photo-proxy?url=${encodeURIComponent(activeICloudPhoto.url)}`;
    }
  }

  const isPortrait = config.general.orientation === 'portrait';
  const rawGridItems = config.layout.gridItems;
  const gridItems = useMemo(() => {
    if (!rawGridItems || rawGridItems.length === 0) return rawGridItems;
    const items = [...rawGridItems];
    const hasRewards = items.some((item) => item.i === 'rewards');
    if (!hasRewards && config.rewards?.enabled !== false && config.rewards?.showWidget !== false) {
      items.push({ i: 'rewards', x: 8, y: 3, w: 4, h: 2, minW: 3, minH: 2 });
    }
    const hasMeals = items.some((item) => item.i === 'meals');
    if (!hasMeals && config.kitchen?.showWidget !== false) {
      const rightColBottom = items
        .filter((item) => item.x >= 6 && item.i !== 'news')
        .reduce((max, item) => Math.max(max, item.y + item.h), 3);
      items.push({ i: 'meals', x: 8, y: rightColBottom, w: 4, h: 2, minW: 3, minH: 2 });
    }
    return items;
  }, [rawGridItems, config.rewards?.enabled, config.rewards?.showWidget, config.kitchen?.showWidget]);

  const handleUpdateCountdownItems = (items: CountdownItem[]) => {
    if (onUpdateConfig) {
      onUpdateConfig({
        ...config,
        countdown: {
          ...config.countdown,
          items,
        },
      });
    }
  };

  const openBriefingNow = () => {
    const now = new Date();
    const hour = now.getHours();
    let label = 'Household Briefing';
    if (hour >= 5 && hour < 12) label = 'Morning Briefing';
    else if (hour >= 12 && hour < 17) label = 'Afternoon Briefing';
    else if (hour >= 17) label = 'Evening Briefing';
    setBriefingSlotLabel(label);
    setIsBriefingOpen(true);
  };

  const showCompactBriefingButton =
    config.briefing?.enabled !== false && !config.briefing?.showInHeader;

  const compactBriefingButton = showCompactBriefingButton ? (
    <button
      type="button"
      onClick={openBriefingNow}
      className="min-h-[38px] inline-flex items-center gap-2 px-3.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white/85 hover:text-white border border-white/12 backdrop-blur-md transition-[background-color,color,transform] duration-150 active:scale-[0.97] cursor-pointer text-[12.5px] font-medium whitespace-nowrap"
      title="Open Daily Summary Briefing"
    >
      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
      <span>Daily Briefing</span>
    </button>
  ) : null;

  const renderWidgetContent = (id: string) => {
    switch (id) {
      case 'clock':
        return config.clock.enabled ? (
          <ClockWidget
            config={config.clock}
            orientation={config.general.orientation}
            footerSlot={compactBriefingButton}
          />
        ) : null;
      case 'weather':
        return config.weather.enabled ? (
          <WeatherWidget config={config.weather} />
        ) : null;
      case 'calendar':
        return config.calendar.enabled ? (
          <CalendarWidget config={config.calendar} />
        ) : null;
      case 'rewards':
      case 'starbank':
        return config.rewards?.enabled !== false && config.rewards?.showWidget !== false ? (
          <RewardStarsWidget
            config={config.rewards}
            allConfig={config}
            onOpenRewards={onOpenRewards}
          />
        ) : null;
      case 'meals':
        return config.kitchen?.showWidget !== false ? (
          <MealsWidget kitchen={config.kitchen} onOpenKitchen={onOpenKitchen} />
        ) : null;
      case 'countdown':
        return config.countdown.enabled ? (
          <CountdownWidget config={config.countdown} onUpdateItems={handleUpdateCountdownItems} />
        ) : null;
      case 'notes':
        return config.notes.enabled ? (
          <NotesWidget config={config.notes} />
        ) : null;
      case 'system':
        return config.system.enabled ? (
          <SystemWidget config={config.system} isOnline={isOnline} lastHeartbeat={lastHeartbeat} />
        ) : null;
      case 'news':
        return config.news.enabled ? (
          <NewsWidget config={config.news} />
        ) : null;
      case 'briefing':
        return config.briefing?.enabled !== false ? (
          <SmartBriefingWidget onEventCreated={onRefreshConfig} />
        ) : null;
      default:
        return null;
    }
  };

  // Compute adaptive band-aware grid tracks so top header widgets (Clock / Weather)
  // never overflow into lower widgets and lower widgets stretch cleanly to 100% height.
  const adaptiveGrid = useMemo(() => {
    if (!gridItems || gridItems.length === 0) return null;

    const visibleItems = gridItems
      .filter((item) => item.i !== 'news')
      .map((item) => ({ item, content: renderWidgetContent(item.i) }))
      .filter(
        (entry): entry is { item: (typeof gridItems)[number]; content: React.JSX.Element } =>
          entry.content !== null
      );

    if (visibleItems.length === 0) return null;

    const minY = Math.min(...visibleItems.map((e) => e.item.y));
    const maxY = Math.max(...visibleItems.map((e) => e.item.y + e.item.h));

    // Identify horizontal cut-lines where no visible widget strictly spans across the boundary
    const cutPoints: number[] = [minY];
    for (let y = minY + 1; y < maxY; y += 1) {
      const crossed = visibleItems.some(({ item }) => item.y < y && item.y + item.h > y);
      if (!crossed) {
        cutPoints.push(y);
      }
    }
    cutPoints.push(maxY);

    const HEADER_WIDGET_IDS = new Set(['clock', 'weather', 'system']);
    const tracks: string[] = [];
    const placements: Array<{
      id: string;
      content: React.ReactNode;
      colStart: number;
      colSpan: number;
      rowStart: number;
      rowSpan: number;
      w: number;
    }> = [];

    for (let b = 0; b < cutPoints.length - 1; b += 1) {
      const bandStart = cutPoints[b];
      const bandEnd = cutPoints[b + 1];
      const bandEntries = visibleItems.filter(
        ({ item }) => item.y >= bandStart && item.y + item.h <= bandEnd
      );
      if (bandEntries.length === 0) continue;

      const trackOffset = tracks.length;
      const hasVerticalStackInBand = bandEntries.some((a, i) =>
        bandEntries.some(
          (bEntry, j) =>
            i !== j &&
            a.item.x < bEntry.item.x + bEntry.item.w &&
            bEntry.item.x < a.item.x + a.item.w
        )
      );

      const isPureHeaderBand =
        b === 0 &&
        !hasVerticalStackInBand &&
        bandEntries.every(
          ({ item }) => HEADER_WIDGET_IDS.has(item.i) && item.y === bandStart
        );

      const allSpanFullBand =
        !hasVerticalStackInBand &&
        bandEntries.every(({ item }) => item.y === bandStart);

      if (isPureHeaderBand) {
        tracks.push('auto');
        bandEntries.forEach(({ item, content }) => {
          placements.push({
            id: item.i,
            content,
            colStart: item.x + 1,
            colSpan: item.w,
            rowStart: trackOffset + 1,
            rowSpan: 1,
            w: item.w,
          });
        });
      } else if (allSpanFullBand) {
        const weight = Math.max(1, bandEnd - bandStart);
        tracks.push(`minmax(0, ${weight}fr)`);
        bandEntries.forEach(({ item, content }) => {
          placements.push({
            id: item.i,
            content,
            colStart: item.x + 1,
            colSpan: item.w,
            rowStart: trackOffset + 1,
            rowSpan: 1,
            w: item.w,
          });
        });
      } else {
        // Compress sub-intervals inside the band so stacked widgets align without dead row gaps
        const ySet = new Set<number>([bandStart, bandEnd]);
        bandEntries.forEach(({ item }) => {
          ySet.add(item.y);
          ySet.add(item.y + item.h);
        });
        const sortedYs = Array.from(ySet).sort((a, c) => a - c);
        for (let k = 0; k < sortedYs.length - 1; k += 1) {
          const spanWeight = Math.max(1, sortedYs[k + 1] - sortedYs[k]);
          tracks.push(`minmax(0, ${spanWeight}fr)`);
        }
        bandEntries.forEach(({ item, content }) => {
          const startIdx = sortedYs.indexOf(item.y);
          const endIdx = sortedYs.indexOf(item.y + item.h);
          placements.push({
            id: item.i,
            content,
            colStart: item.x + 1,
            colSpan: item.w,
            rowStart: trackOffset + startIdx + 1,
            rowSpan: Math.max(1, endIdx - startIdx),
            w: item.w,
          });
        });
      }
    }

    return {
      gridTemplateRows: tracks.join(' '),
      placements,
      hasClockVisible: visibleItems.some(({ item }) => item.i === 'clock'),
    };
  }, [gridItems, config, isOnline, lastHeartbeat, onOpenRewards, onRefreshConfig]);

  const wallpaperFocalY = config.general.photoFocalBias === 'center'
    ? 50
    : config.general.photoFocalBias === 'top'
    ? 10
    : (config.general.photoFocalOffsetY ?? 20);

  return (
    <div
      className={`relative w-screen h-screen overflow-hidden kiosk-screen bg-slate-950 font-sans select-none ${
        config.general.kioskHideCursor && !mouseActive ? 'cursor-none' : ''
      }`}
    >
      {/* Fallback Gradient Layer so transitions and offline states never flash blank */}
      {backgroundFallbackGradient && (
        <div
          className="absolute inset-0 transition-all duration-1000 ease-in-out"
          style={{ background: backgroundFallbackGradient }}
        />
      )}

      {/* Background Wallpaper Layer with smart face-framing, video playback & smooth transition */}
      {config.general.backgroundType === 'icloud_album' && activeICloudPhoto ? (
        <MediaWallpaper
          photo={activeICloudPhoto}
          brightness={config.general.icloudBrightness ?? 50}
          blur={config.general.icloudBlur ?? 0}
          focalOffsetY={wallpaperFocalY}
        />
      ) : backgroundImageUrl ? (
        <div
          className="absolute inset-0 bg-cover transition-all duration-1000 ease-in-out"
          style={{
            backgroundImage: `url('${backgroundImageUrl}')`,
            backgroundPosition: 'center center',
            filter: config.general.backgroundBlur ? `blur(${config.general.backgroundBlur}px)` : undefined,
            transform: (config.general.backgroundBlur || 0) > 0 ? 'scale(1.05)' : undefined,
          }}
        />
      ) : null}

      {/* Dim Overlay Layer for guaranteed text contrast */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          backgroundColor: '#05070e',
          opacity: config.general.backgroundType === 'icloud_album'
            ? Math.max(0.1, config.general.backgroundDim * 0.7) // Slightly lighter if user controls brightness directly
            : config.general.backgroundDim,
        }}
      />

      {/* Gradient Vignette Layer */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/60 pointer-events-none" />

      {/* Optional Photo Caption for iCloud Shared Album */}
      {config.general.backgroundType === 'icloud_album' && activeICloudPhoto && mouseActive && (
        <div
          className={`absolute ${
            config.news.enabled ? 'bottom-[126px] md:bottom-[134px]' : 'bottom-[82px] md:bottom-[90px]'
          } left-5 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/45 backdrop-blur-md border border-white/10 text-white/75 text-[12px] pointer-events-none transition-opacity`}
        >
          <Camera className="w-3.5 h-3.5 text-sky-300 shrink-0" />
          <span className="hig-tabular">
            {albumInfo.title || 'iCloud Photos'} · {activeICloudIndex + 1}/{icloudPhotos.length}
          </span>
          {activeICloudPhoto.caption && (
            <span className="hidden sm:inline text-white/55 border-l border-white/15 pl-2 max-w-[220px] truncate">
              {activeICloudPhoto.caption}
            </span>
          )}
        </div>
      )}

      {/* Main Kiosk Layout Container — Balanced outer margins & full viewport flex scaling */}
      <div
        className={`relative z-10 w-full h-full flex flex-col px-4 md:px-6 lg:px-7 pt-4 md:pt-5 lg:pt-6 ${
          config.news.enabled ? 'pb-[126px] md:pb-[134px]' : 'pb-[80px] md:pb-[86px]'
        } overflow-hidden`}
      >
        {/* Full-width Briefing Banner (only if explicitly enabled in header) or compact fallback when Clock is hidden */}
        {config.briefing?.enabled !== false && config.briefing?.showInHeader && (
          <div className="w-full mb-3.5 shrink-0">
            <SmartBriefingWidget onEventCreated={onRefreshConfig} />
          </div>
        )}
        {showCompactBriefingButton && !config.clock.enabled && (
          <div className="w-full flex justify-end items-center mb-3 shrink-0">
            {compactBriefingButton}
          </div>
        )}

        {adaptiveGrid ? (
          <div
            className={`flex-1 min-h-0 w-full grid grid-cols-12 gap-4 lg:gap-5 items-stretch ${
              isPortrait ? 'auto-rows-auto overflow-y-auto agenda-scroll pr-1' : ''
            }`}
            style={
              !isPortrait
                ? {
                    gridTemplateRows: adaptiveGrid.gridTemplateRows,
                  }
                : undefined
            }
          >
            {adaptiveGrid.placements.map((entry) => (
              <div
                key={entry.id}
                className="w-full h-full min-h-0 min-w-0 flex flex-col"
                style={
                  !isPortrait
                    ? {
                        gridColumn: `${entry.colStart} / span ${entry.colSpan}`,
                        gridRow: `${entry.rowStart} / span ${entry.rowSpan}`,
                      }
                    : {
                        gridColumn: `span ${Math.min(12, entry.w)}`,
                      }
                }
              >
                {entry.content}
              </div>
            ))}
          </div>
        ) : (
          <div className="flex-1 min-h-0 w-full flex flex-col gap-4 lg:gap-5">
            {/* Classic Fallback Layout */}
            <header className="w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shrink-0">
              {config.clock.enabled && (
                <div className="shrink-0">
                  <ClockWidget
                    config={config.clock}
                    orientation={config.general.orientation}
                    footerSlot={compactBriefingButton}
                  />
                </div>
              )}

              {config.weather.enabled && (
                <div className="shrink-0 self-end sm:self-auto max-w-lg w-full sm:w-auto">
                  <WeatherWidget config={config.weather} />
                </div>
              )}
            </header>

            <main
              className={`flex-1 min-h-0 w-full ${
                isPortrait
                  ? 'space-y-4 overflow-y-auto'
                  : 'grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch'
              }`}
            >
              {config.calendar.enabled && (
                <div className={isPortrait ? 'w-full' : 'lg:col-span-8 h-full min-h-0 flex flex-col'}>
                  <CalendarWidget config={config.calendar} />
                </div>
              )}

              <div
                className={`${
                  isPortrait
                    ? 'w-full space-y-4'
                    : 'lg:col-span-4 h-full min-h-0 flex flex-col gap-4'
                }`}
              >
                {config.kitchen?.showWidget !== false && (
                  <MealsWidget
                    kitchen={config.kitchen}
                    onOpenKitchen={onOpenKitchen}
                  />
                )}

                {config.rewards?.enabled !== false && config.rewards?.showWidget !== false && (
                  <RewardStarsWidget
                    config={config.rewards}
                    allConfig={config}
                    onOpenRewards={onOpenRewards}
                  />
                )}

                {config.countdown.enabled && (
                  <div className="flex-1 min-h-0 flex flex-col">
                    <CountdownWidget
                      config={config.countdown}
                      onUpdateItems={handleUpdateCountdownItems}
                    />
                  </div>
                )}

                {config.notes.enabled && (
                  <NotesWidget config={config.notes} />
                )}

                {config.system.enabled && (
                  <div className="pt-1 shrink-0">
                    <SystemWidget
                      config={config.system}
                      isOnline={isOnline}
                      lastHeartbeat={lastHeartbeat}
                    />
                  </div>
                )}
              </div>
            </main>
          </div>
        )}
      </div>

      {/* Subtle Floating Glass Live Now Playing Bar (appears ONLY when Music Assistant is playing) */}
      <NowPlayingBar
        enabled={config.homeAssistant?.showNowPlayingBar !== false}
        hasNewsTicker={config.news.enabled}
        configKey={`${config.homeAssistant?.musicAssistantUrl || ''}|${config.homeAssistant?.musicAssistantToken ? 'tok' : 'none'}`}
        onOpenMusicAssistant={onOpenMusicAssistant}
      />

      {/* Floating Glass News Ticker (Cleanly clears the Floating Liquid Glass Dock) */}
      {config.news.enabled && (
        <div className="fixed bottom-[76px] md:bottom-[82px] left-3 right-3 md:left-5 md:right-5 z-30">
          <NewsWidget config={config.news} />
        </div>
      )}

      {/* Network dropout quiet status capsule (only if disconnected) */}
      {!isOnline && (
        <div className="fixed top-4 left-4 z-50 bg-rose-950/90 text-rose-200 border border-rose-500/40 px-3.5 py-2 rounded-full text-[12px] font-medium flex items-center gap-2 backdrop-blur-md shadow-lg">
          <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
          <span>Reconnecting to Lumina Home…</span>
        </div>
      )}

      {/* Daily Smart Summary Briefing Popup Overlay */}
      <SmartBriefingModal
        isOpen={isBriefingOpen}
        onClose={() => setIsBriefingOpen(false)}
        onEventCreated={onRefreshConfig}
        onOpenKitchen={onOpenKitchen}
        slotLabel={briefingSlotLabel}
      />
    </div>
  );
};
