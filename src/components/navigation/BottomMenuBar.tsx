import React, { useState, useEffect } from 'react';
import {
  Home,
  Calendar,
  CloudSun,
  UtensilsCrossed,
  Settings,
  Maximize2,
  Minimize2,
  MoonStar,
  RefreshCw,
  PartyPopper,
  Star,
  Gift,
  Zap,
  Music,
  Keyboard,
} from 'lucide-react';
import { getNavTabTone, JEWEL_TONES } from '../../utils/iconTones';

export type NavigationTab =
  | 'home'
  | 'calendar'
  | 'weather'
  | 'kitchen'
  | 'rewards'
  | 'advent'
  | 'home-assistant'
  | 'music-assistant'
  | 'settings';

interface BottomMenuBarProps {
  activeTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  format24?: boolean;
  showCalendarTab?: boolean;
  showWeatherTab?: boolean;
  showKitchenTab?: boolean;
  showRewardsTab?: boolean;
  showAdventTab?: boolean;
  showHomeAssistantTab?: boolean;
  showMusicAssistantTab?: boolean;
  showPartyButton?: boolean;
  showScreensaverButton?: boolean;
  showKeyboardButton?: boolean;
  onTriggerScreensaver?: () => void;
  onTriggerPartyMode?: () => void;
  onToggleKeyboard?: () => void;
  onRefresh?: () => void;
}

export const BottomMenuBar: React.FC<BottomMenuBarProps> = ({
  activeTab,
  onSelectTab,
  format24 = false,
  showCalendarTab = true,
  showWeatherTab = false,
  showKitchenTab = false,
  showRewardsTab = false,
  showAdventTab = false,
  showHomeAssistantTab = false,
  showMusicAssistantTab = false,
  showPartyButton = false,
  showScreensaverButton = false,
  showKeyboardButton = true,
  onTriggerScreensaver,
  onTriggerPartyMode,
  onToggleKeyboard,
  onRefresh,
}) => {
  const [timeStr, setTimeStr] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      if (format24) {
        setTimeStr(
          now.toLocaleTimeString(undefined, {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          })
        );
      } else {
        setTimeStr(
          now.toLocaleTimeString(undefined, {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
          })
        );
      }
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [format24]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleRefreshClick = async () => {
    if (onRefresh && !isRefreshing) {
      setIsRefreshing(true);
      try {
        await Promise.resolve(onRefresh());
      } finally {
        setTimeout(() => setIsRefreshing(false), 700);
      }
    }
  };

  const navItems: Array<{
    id: NavigationTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'home', label: 'Home', icon: Home },
    ...(showCalendarTab
      ? [{ id: 'calendar' as NavigationTab, label: 'Calendar', icon: Calendar }]
      : []),
    ...(showWeatherTab
      ? [{ id: 'weather' as NavigationTab, label: 'Weather', icon: CloudSun }]
      : []),
    ...(showKitchenTab
      ? [{ id: 'kitchen' as NavigationTab, label: 'Kitchen', icon: UtensilsCrossed }]
      : []),
    ...(showRewardsTab
      ? [{ id: 'rewards' as NavigationTab, label: 'Rewards', icon: Star }]
      : []),
    ...(showAdventTab
      ? [{ id: 'advent' as NavigationTab, label: 'Advent', icon: Gift }]
      : []),
    ...(showHomeAssistantTab
      ? [{ id: 'home-assistant' as NavigationTab, label: 'Home Assistant', icon: Zap }]
      : []),
    ...(showMusicAssistantTab
      ? [{ id: 'music-assistant' as NavigationTab, label: 'Music', icon: Music }]
      : []),
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const hasLeadingUtilityButtons = Boolean(
    (showPartyButton && onTriggerPartyMode) ||
    (showScreensaverButton && onTriggerScreensaver) ||
    (showKeyboardButton && onToggleKeyboard)
  );

  return (
    <nav
      aria-label="Smart Display Navigation"
      className="fixed bottom-2.5 md:bottom-3.5 left-3 right-3 md:left-5 md:right-5 z-40 pointer-events-none select-none flex items-center justify-between gap-2.5"
    >
      {/* Primary Floating Liquid Glass Navigation Capsule */}
      <div className="hig-liquid-glass pointer-events-auto rounded-full p-1.5 flex items-center gap-1 overflow-x-auto scrollbar-none min-w-0">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          const IconComponent = item.icon;
          const tone = getNavTabTone(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] px-3.5 md:px-4 rounded-full flex items-center gap-2 transition-[background-color,color,transform] duration-150 whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] border ${
                isActive
                  ? tone.activeSurface
                  : 'text-white/75 hover:text-white hover:bg-white/[0.08] border-transparent'
              }`}
            >
              <IconComponent
                className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                  isActive ? tone.icon : tone.iconRest
                }`}
              />
              <span className="text-[13px] font-medium tracking-[-0.01em] hidden sm:inline">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Secondary Floating Liquid Glass System Utility Capsule */}
      <div className="hig-liquid-glass pointer-events-auto rounded-full p-1.5 flex items-center gap-1 shrink-0">
        {showPartyButton && onTriggerPartyMode && (
          <button
            type="button"
            onClick={onTriggerPartyMode}
            className="min-h-[44px] px-3 rounded-full text-white/80 hover:text-white hover:bg-white/[0.09] transition-[background-color,color,transform] duration-150 flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap active:scale-[0.97] cursor-pointer"
            title="Party Mode"
            aria-label="Launch Party Mode"
          >
            <PartyPopper className={`w-[18px] h-[18px] shrink-0 ${JEWEL_TONES.fuchsia.icon}`} />
            <span className="hidden xl:inline">Party</span>
          </button>
        )}

        {showScreensaverButton && onTriggerScreensaver && (
          <button
            type="button"
            onClick={onTriggerScreensaver}
            className="min-h-[44px] px-3 rounded-full text-white/80 hover:text-white hover:bg-white/[0.09] transition-[background-color,color,transform] duration-150 flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap active:scale-[0.97] cursor-pointer"
            title="Screen Saver"
            aria-label="Start Screen Saver"
          >
            <MoonStar className={`w-[18px] h-[18px] shrink-0 ${JEWEL_TONES.indigo.icon}`} />
            <span className="hidden xl:inline">Screen Saver</span>
          </button>
        )}

        {showKeyboardButton && onToggleKeyboard && (
          <button
            type="button"
            data-virtual-keyboard-trigger="true"
            onMouseDown={(e) => e.preventDefault()}
            onPointerDown={(e) => e.preventDefault()}
            onClick={onToggleKeyboard}
            className="min-h-[44px] min-w-[44px] rounded-full text-sky-300 hover:text-sky-200 hover:bg-white/[0.09] transition-[background-color,color,transform] duration-150 active:scale-[0.96] cursor-pointer flex items-center justify-center"
            title="Toggle On-Screen Keyboard"
            aria-label="Toggle On-Screen Keyboard"
          >
            <Keyboard className="w-6 h-6" />
          </button>
        )}

        {timeStr && (
          <div
            className={`hidden lg:flex items-center pr-1.5 ${
              hasLeadingUtilityButtons ? 'pl-2.5 ml-0.5 border-l border-white/12' : 'pl-3'
            }`}
          >
            <span className="text-[14px] font-medium hig-tabular text-white/88 tracking-[-0.01em] whitespace-nowrap">
              {timeStr}
            </span>
          </div>
        )}

        {onRefresh && (
          <button
            type="button"
            onClick={handleRefreshClick}
            disabled={isRefreshing}
            className="min-h-[44px] min-w-[44px] rounded-full text-white/70 hover:text-white hover:bg-white/[0.09] transition-[background-color,color,transform] duration-150 active:scale-[0.96] disabled:opacity-50 flex items-center justify-center cursor-pointer"
            title="Refresh Dashboard & Feeds"
            aria-label="Refresh Dashboard & Feeds"
          >
            <RefreshCw
              className={`w-[17px] h-[17px] ${isRefreshing ? 'animate-spin text-sky-300' : ''}`}
            />
          </button>
        )}

        <button
          type="button"
          onClick={toggleFullscreen}
          className="min-h-[44px] min-w-[44px] rounded-full text-white/65 hover:text-white hover:bg-white/[0.09] transition-[background-color,color,transform] duration-150 active:scale-[0.96] flex items-center justify-center cursor-pointer"
          title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
        >
          {isFullscreen ? (
            <Minimize2 className="w-[17px] h-[17px]" />
          ) : (
            <Maximize2 className="w-[17px] h-[17px]" />
          )}
        </button>
      </div>
    </nav>
  );
};
