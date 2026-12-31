import React from 'react';
import { NavigationConfig } from '../../types/config';
import { DEFAULT_NAVIGATION_CONFIG } from '../../constants/defaultConfig';
import {
  Home,
  Calendar,
  CloudSun,
  UtensilsCrossed,
  Star,
  Gift,
  Zap,
  Music,
  Settings,
  PartyPopper,
  MoonStar,
  Lock,
  RotateCcw,
} from 'lucide-react';
import { JEWEL_TONES, JewelTone } from '../../utils/iconTones';

interface NavigationSettingsTabProps {
  navigationConfig: NavigationConfig;
  onUpdateNavigation: (updater: (prev: NavigationConfig) => NavigationConfig) => void;
}

interface ScreenToggleRow {
  key: keyof NavigationConfig;
  label: string;
  dockLabel: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: JewelTone;
}

const PRIMARY_SCREEN_ROWS: ScreenToggleRow[] = [
  {
    key: 'showCalendar',
    label: 'Calendar',
    dockLabel: 'Calendar',
    description: 'Full-screen monthly calendar and family agenda view.',
    icon: Calendar,
    tone: 'rose',
  },
  {
    key: 'showWeather',
    label: 'Weather',
    dockLabel: 'Weather',
    description: 'Full-screen hourly & 10-day forecast, live radar/wind maps, and atmospheric metrics.',
    icon: CloudSun,
    tone: 'amber',
  },
  {
    key: 'showKitchen',
    label: 'Kitchen & Meals',
    dockLabel: 'Kitchen',
    description: 'Weekly meal planner, shared grocery list, and synchronized kitchen timers.',
    icon: UtensilsCrossed,
    tone: 'emerald',
  },
  {
    key: 'showRewards',
    label: 'Rewards',
    dockLabel: 'Rewards',
    description: 'Children star chart, daily habits, and reward shop.',
    icon: Star,
    tone: 'yellow',
  },
  {
    key: 'showAdvent',
    label: 'Advent Calendar',
    dockLabel: 'Advent',
    description: 'Seasonal 24-door interactive winter countdown.',
    icon: Gift,
    tone: 'rose',
  },
  {
    key: 'showHomeAssistant',
    label: 'Home Assistant',
    dockLabel: 'Home Assistant',
    description: 'Embedded smart home dashboard for lights, climate, and devices.',
    icon: Zap,
    tone: 'cyan',
  },
  {
    key: 'showMusicAssistant',
    label: 'Music Assistant',
    dockLabel: 'Music',
    description: 'Full-screen Music Assistant library and speaker controls.',
    icon: Music,
    tone: 'fuchsia',
  },
];

const MODE_SCREEN_ROWS: ScreenToggleRow[] = [
  {
    key: 'showParty',
    label: 'Party Mode',
    dockLabel: 'Party',
    description: 'Quick-launch button for Party & Events celebration display.',
    icon: PartyPopper,
    tone: 'fuchsia',
  },
  {
    key: 'showScreensaver',
    label: 'Screen Saver',
    dockLabel: 'Screen Saver',
    description: 'Quick-launch button for StandBy mode. Idle auto-start is still configured in Screen Saver settings.',
    icon: MoonStar,
    tone: 'indigo',
  },
];

export const NavigationSettingsTab: React.FC<NavigationSettingsTabProps> = ({
  navigationConfig,
  onUpdateNavigation,
}) => {
  const isDefault =
    navigationConfig.showCalendar === DEFAULT_NAVIGATION_CONFIG.showCalendar &&
    Boolean(navigationConfig.showWeather) === Boolean(DEFAULT_NAVIGATION_CONFIG.showWeather) &&
    Boolean(navigationConfig.showKitchen) === Boolean(DEFAULT_NAVIGATION_CONFIG.showKitchen) &&
    navigationConfig.showRewards === DEFAULT_NAVIGATION_CONFIG.showRewards &&
    navigationConfig.showAdvent === DEFAULT_NAVIGATION_CONFIG.showAdvent &&
    navigationConfig.showHomeAssistant === DEFAULT_NAVIGATION_CONFIG.showHomeAssistant &&
    navigationConfig.showMusicAssistant === DEFAULT_NAVIGATION_CONFIG.showMusicAssistant &&
    navigationConfig.showParty === DEFAULT_NAVIGATION_CONFIG.showParty &&
    navigationConfig.showScreensaver === DEFAULT_NAVIGATION_CONFIG.showScreensaver;

  const toggleKey = (key: keyof NavigationConfig, checked: boolean) => {
    onUpdateNavigation((prev) => ({
      ...prev,
      [key]: checked,
    }));
  };

  const handleResetDefault = () => {
    onUpdateNavigation(() => ({ ...DEFAULT_NAVIGATION_CONFIG }));
  };

  const enabledPrimary = PRIMARY_SCREEN_ROWS.filter((row) => navigationConfig[row.key]);
  const enabledModes = MODE_SCREEN_ROWS.filter((row) => navigationConfig[row.key]);

  return (
    <div className="space-y-6">
      {/* Live Home Bar Preview */}
      <div className="hig-content-surface rounded-[20px] p-5 md:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-[16px] font-semibold text-white tracking-[-0.015em]">
              Home Bar Preview
            </h3>
            <p className="text-[13px] text-white/55 mt-0.5">
              Home and Settings are always pinned. Choose which extra screens appear in the floating dock.
            </p>
          </div>
          {!isDefault && (
            <button
              type="button"
              onClick={handleResetDefault}
              className="min-h-[40px] px-4 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.10] text-white/85 text-[13px] font-medium flex items-center gap-2 transition-colors shrink-0 self-start sm:self-auto cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Default</span>
            </button>
          )}
        </div>

        <div className="rounded-[16px] bg-black/35 border border-white/[0.07] px-4 py-5 flex flex-wrap items-center justify-between gap-3">
          {/* Primary dock capsule preview */}
          <div className="hig-liquid-glass rounded-full p-1.5 flex items-center gap-1 overflow-x-auto scrollbar-none max-w-full">
            <div className={`min-h-[38px] px-3.5 rounded-full border flex items-center gap-2 whitespace-nowrap ${JEWEL_TONES.sky.activeSurface}`}>
              <Home className={`w-4 h-4 shrink-0 ${JEWEL_TONES.sky.icon}`} />
              <span className="text-[12.5px] font-medium">Home</span>
            </div>
            {enabledPrimary.map((item) => {
              const Icon = item.icon;
              const tone = JEWEL_TONES[item.tone];
              return (
                <div
                  key={item.key}
                  className="min-h-[38px] px-3.5 rounded-full text-white/80 flex items-center gap-2 whitespace-nowrap"
                >
                  <Icon className={`w-4 h-4 shrink-0 ${tone.iconRest}`} />
                  <span className="text-[12.5px] font-medium">{item.dockLabel}</span>
                </div>
              );
            })}
            <div className="min-h-[38px] px-3.5 rounded-full text-white/80 flex items-center gap-2 whitespace-nowrap">
              <Settings className={`w-4 h-4 shrink-0 ${JEWEL_TONES.indigo.iconRest}`} />
              <span className="text-[12.5px] font-medium">Settings</span>
            </div>
          </div>

          {/* Secondary utility capsule preview (if quick modes enabled) */}
          {enabledModes.length > 0 && (
            <div className="hig-liquid-glass rounded-full p-1.5 flex items-center gap-1">
              {enabledModes.map((item) => {
                const Icon = item.icon;
                const tone = JEWEL_TONES[item.tone];
                return (
                  <div
                    key={item.key}
                    className="min-h-[38px] px-3 rounded-full text-white/80 flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${tone.icon}`} />
                    <span className="text-[12.5px] font-medium">{item.dockLabel}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Navigation Screens Group */}
      <div className="space-y-2.5">
        <h4 className="px-2 text-[13px] font-medium text-white/55">
          Screens in Home Bar
        </h4>
        <div className="hig-content-surface rounded-[20px] overflow-hidden divide-y divide-white/[0.08]">
          {PRIMARY_SCREEN_ROWS.map((row) => {
            const Icon = row.icon;
            const checked = Boolean(navigationConfig[row.key]);
            return (
              <div
                key={row.key}
                className="min-h-[64px] px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-opacity ${JEWEL_TONES[row.tone].badge} ${
                      checked ? 'opacity-100' : 'opacity-55'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium text-white leading-snug">
                      {row.label}
                    </div>
                    <p className="text-[12.5px] text-white/50 mt-0.5 leading-snug">
                      {row.description}
                    </p>
                  </div>
                </div>

                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => toggleKey(row.key, e.target.checked)}
                    aria-label={`Show ${row.label} in Home Bar`}
                    className="sr-only peer"
                  />
                  <div className="w-12 h-7 bg-white/[0.14] peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-sky-400/70 rounded-full peer peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:shadow-sm after:transition-transform peer-checked:bg-sky-400" />
                </label>
              </div>
            );
          })}
        </div>
      </div>

      {/* Full-Screen Mode Buttons Group */}
      <div className="space-y-2.5">
        <h4 className="px-2 text-[13px] font-medium text-white/55">
          Quick Mode Buttons in Home Bar
        </h4>
        <div className="hig-content-surface rounded-[20px] overflow-hidden divide-y divide-white/[0.08]">
          {MODE_SCREEN_ROWS.map((row) => {
            const Icon = row.icon;
            const checked = Boolean(navigationConfig[row.key]);
            return (
              <div
                key={row.key}
                className="min-h-[64px] px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-opacity ${JEWEL_TONES[row.tone].badge} ${
                      checked ? 'opacity-100' : 'opacity-55'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium text-white leading-snug">
                      {row.label}
                    </div>
                    <p className="text-[12.5px] text-white/50 mt-0.5 leading-snug">
                      {row.description}
                    </p>
                  </div>
                </div>

                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => toggleKey(row.key, e.target.checked)}
                    aria-label={`Show ${row.label} in Home Bar`}
                    className="sr-only peer"
                  />
                  <div className="w-12 h-7 bg-white/[0.14] peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-sky-400/70 rounded-full peer peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:shadow-sm after:transition-transform peer-checked:bg-sky-400" />
                </label>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pinned Always-Visible Screens */}
      <div className="space-y-2.5">
        <h4 className="px-2 text-[13px] font-medium text-white/55">
          Always Pinned
        </h4>
        <div className="hig-content-surface rounded-[20px] overflow-hidden divide-y divide-white/[0.08]">
          {[
            { label: 'Home', description: 'Main ambient smart display dashboard.', icon: Home, tone: 'sky' as JewelTone },
            { label: 'Settings', description: 'Configure display, feeds, and device preferences.', icon: Settings, tone: 'indigo' as JewelTone },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="min-h-[60px] px-5 py-3 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${JEWEL_TONES[item.tone].badge}`}>
                    <Icon className="w-[18px] h-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium text-white/85 leading-snug">
                      {item.label}
                    </div>
                    <p className="text-[12.5px] text-white/45 mt-0.5 leading-snug">
                      {item.description}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-[12.5px] text-white/45 shrink-0">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Always shown</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
