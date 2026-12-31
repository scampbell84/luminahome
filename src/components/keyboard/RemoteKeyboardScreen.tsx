import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AppConfig,
  AmbientDimmingConfig,
  DayMealPlan,
  GroceryAisle,
  KitchenConfig,
  MealDayKey,
  NavigationConfig,
} from '../../types/config';
import { DEFAULT_KITCHEN_CONFIG, DEFAULT_NAVIGATION_CONFIG } from '../../constants/defaultConfig';
import { DEFAULT_AMBIENT_DIMMING, resolveAmbientDimming } from '../../utils/ambientDimming';
import {
  AISLE_LABELS,
  GROCERY_AISLES,
  MEAL_DAYS,
  QUICK_TIMER_PRESETS,
  formatDurationClock,
  getTodayMealKey,
  getTimerRemainingSeconds,
  isTimerComplete,
} from '../../utils/kitchenHelpers';
import { NowPlayingState } from '../widgets/NowPlayingBar';
import { NavigationTab } from '../navigation/BottomMenuBar';
import { getNavTabTone, JEWEL_TONES, JewelTone } from '../../utils/iconTones';
import {
  Keyboard,
  Send,
  Eye,
  EyeOff,
  CornerDownLeft,
  Delete,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Monitor,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Download,
  Copy,
  Check,
  RefreshCw,
  Trash2,
  Sliders,
  Home,
  Calendar,
  CloudSun,
  UtensilsCrossed,
  Star,
  Gift,
  Zap,
  Music,
  Settings,
  MoonStar,
  PartyPopper,
  Moon,
  Sun,
  Sunset,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  Save,
  Plus,
  Timer,
  RotateCcw,
  CheckCheck,
  BellRing,
  CalendarPlus,
  ListChecks,
} from 'lucide-react';

interface KeyboardStatus {
  platform: string;
  isLinux: boolean;
  displayServer: 'wayland' | 'x11' | 'unknown';
  hasOsk: boolean;
  oskTool: string | null;
  oskRunning: boolean;
  hasTyper: boolean;
  typerTool: string | null;
  installCommand: string;
  canAutoInstall: boolean;
  remoteUrl?: string;
}

interface WallDisplayState {
  activeTab: string;
  isScreensaverActive: boolean;
  isPartyActive: boolean;
  connectedDisplays: number;
  updatedAt: string;
}

interface RemoteKeyboardScreenProps {
  onBackToDisplay: () => void;
}

type CompanionTab = 'remote' | 'household' | 'controls' | 'keyboard';

function formatTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const RemoteKeyboardScreen: React.FC<RemoteKeyboardScreenProps> = ({
  onBackToDisplay,
}) => {
  const [activeTab, setActiveTab] = useState<CompanionTab>('remote');

  // Shared live state
  const [wallState, setWallState] = useState<WallDisplayState | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [nowPlaying, setNowPlaying] = useState<NowPlayingState | null>(null);
  const [savingSettings, setSavingSettings] = useState<boolean>(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Household editing states
  const todayMealKey = useMemo(() => getTodayMealKey(), []);
  const [selectedMealDay, setSelectedMealDay] = useState<MealDayKey>(todayMealKey);
  const [mealDraft, setMealDraft] = useState<DayMealPlan>({
    breakfast: '',
    lunch: '',
    dinner: '',
    notes: '',
  });
  const [newGroceryName, setNewGroceryName] = useState<string>('');
  const [newGroceryQty, setNewGroceryQty] = useState<string>('');
  const [newGroceryAisle, setNewGroceryAisle] = useState<GroceryAisle>('produce');
  const [newChecklistText, setNewChecklistText] = useState<string>('');

  // Quick Calendar Event form state
  const [eventTitle, setEventTitle] = useState<string>('');
  const [eventDate, setEventDate] = useState<string>(() => formatTodayIso());
  const [eventAllDay, setEventAllDay] = useState<boolean>(false);
  const [eventStartTime, setEventStartTime] = useState<string>('18:00');
  const [eventEndTime, setEventEndTime] = useState<string>('19:00');
  const [eventLocation, setEventLocation] = useState<string>('');

  // Keyboard tab state
  const [status, setStatus] = useState<KeyboardStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState<boolean>(true);
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [freeText, setFreeText] = useState<string>('');
  const [copiedInstall, setCopiedInstall] = useState<boolean>(false);

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3000);
  }, []);

  const loadCompanionData = useCallback(async () => {
    try {
      const [stateRes, cfgRes, npRes] = await Promise.all([
        fetch('/api/remote/state').catch(() => null),
        fetch('/api/config').catch(() => null),
        fetch('/api/music-assistant/now-playing').catch(() => null),
      ]);
      if (stateRes?.ok) {
        const s = await stateRes.json();
        if (s.ok && s.state) setWallState(s.state);
      }
      if (cfgRes?.ok) {
        const c: AppConfig = await cfgRes.json();
        setConfig(c);
      }
      if (npRes?.ok) {
        const np: NowPlayingState = await npRes.json();
        setNowPlaying(np);
      }
    } catch {
      // Non-fatal
    }
  }, []);

  const loadKeyboardStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const res = await fetch('/api/system/keyboard/status');
      if (res.ok) {
        const data = await res.json();
        setStatus(data);
      }
    } catch {
      // Non-fatal
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    loadCompanionData();
    loadKeyboardStatus();
    const interval = window.setInterval(() => {
      fetch('/api/remote/state')
        .then((r) => (r.ok ? r.json() : null))
        .then((s) => {
          if (s?.ok && s.state) setWallState(s.state);
        })
        .catch(() => {});
      fetch('/api/music-assistant/now-playing')
        .then((r) => (r.ok ? r.json() : null))
        .then((np) => {
          if (np) setNowPlaying(np);
        })
        .catch(() => {});
    }, 6000);
    return () => window.clearInterval(interval);
  }, [loadCompanionData, loadKeyboardStatus]);

  // Keep meal draft synced when selected day or server config changes
  const kitchen: KitchenConfig = config?.kitchen || DEFAULT_KITCHEN_CONFIG;
  useEffect(() => {
    const plan = kitchen.meals?.[selectedMealDay] || DEFAULT_KITCHEN_CONFIG.meals[selectedMealDay];
    setMealDraft({
      breakfast: plan.breakfast || '',
      lunch: plan.lunch || '',
      dinner: plan.dinner || '',
      notes: plan.notes || '',
    });
  }, [selectedMealDay, kitchen.meals]);

  // Live tick while timers are running
  const hasRunningTimers = useMemo(
    () => (kitchen.timers || []).some((t) => t.status === 'running'),
    [kitchen.timers]
  );

  useEffect(() => {
    if (!hasRunningTimers) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [hasRunningTimers]);

  const sendWallCommand = async (
    payload: Record<string, unknown>,
    successLabel: string,
    actionId: string
  ) => {
    setBusyAction(actionId);
    try {
      const res = await fetch('/api/remote/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        if (data.state) setWallState(data.state);
        showNotice('success', successLabel);
      } else {
        showNotice('error', data.message || 'Could not send command to wall screen.');
      }
    } catch {
      showNotice('error', 'Could not reach Lumina Home server.');
    } finally {
      setBusyAction(null);
    }
  };

  const saveUpdatedConfig = async (nextConfig: AppConfig, toastText = 'Synced with wall display') => {
    setSavingSettings(true);
    setConfig(nextConfig);
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextConfig),
      });
      if (res.ok) {
        showNotice('success', toastText);
      } else {
        showNotice('error', 'Failed to save changes.');
      }
    } catch {
      showNotice('error', 'Network error saving changes.');
    } finally {
      setSavingSettings(false);
    }
  };

  const updateAmbientDimming = (
    patch: Partial<AmbientDimmingConfig>,
    persistImmediately = false,
    toastText = 'Updated brightness'
  ) => {
    if (!config) return;
    const current: AmbientDimmingConfig = {
      ...DEFAULT_AMBIENT_DIMMING,
      ...(config.ambientDimming || {}),
    };
    const nextConfig: AppConfig = {
      ...config,
      ambientDimming: { ...current, ...patch },
    };
    setConfig(nextConfig);
    if (persistImmediately) {
      void saveUpdatedConfig(nextConfig, toastText);
    }
  };

  const updateNavigationToggle = (key: keyof NavigationConfig, checked: boolean, label: string) => {
    if (!config) return;
    const nextNav: NavigationConfig = {
      ...DEFAULT_NAVIGATION_CONFIG,
      ...(config.navigation || {}),
      [key]: checked,
    };
    const nextConfig: AppConfig = {
      ...config,
      navigation: nextNav,
      ...(key === 'showAdvent' && config.advent
        ? { advent: { ...config.advent, enabled: checked } }
        : {}),
      ...(key === 'showHomeAssistant' && config.homeAssistant
        ? { homeAssistant: { ...config.homeAssistant, enabled: checked } }
        : {}),
      ...(key === 'showMusicAssistant' && config.homeAssistant
        ? { homeAssistant: { ...config.homeAssistant, musicAssistantEnabled: checked } }
        : {}),
    };
    void saveUpdatedConfig(nextConfig, `${label} ${checked ? 'added to' : 'hidden from'} Home Bar`);
  };

  // Kitchen API handlers
  const handleAddGrocery = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newGroceryName.trim();
    if (!clean) return;
    setBusyAction('add-grocery');
    try {
      const res = await fetch('/api/kitchen/groceries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: clean,
          quantity: newGroceryQty.trim() || undefined,
          aisle: newGroceryAisle,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.kitchen) {
        setConfig((prev) => (prev ? { ...prev, kitchen: data.kitchen } : prev));
        setNewGroceryName('');
        setNewGroceryQty('');
        showNotice('success', `Added "${clean}" to Grocery List`);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleGrocery = async (id: string, checked: boolean) => {
    const res = await fetch(`/api/kitchen/groceries/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ checked }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.kitchen) {
      setConfig((prev) => (prev ? { ...prev, kitchen: data.kitchen } : prev));
    }
  };

  const handleDeleteGrocery = async (id: string) => {
    const res = await fetch(`/api/kitchen/groceries/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.kitchen) {
      setConfig((prev) => (prev ? { ...prev, kitchen: data.kitchen } : prev));
    }
  };

  const handleClearCheckedGroceries = async () => {
    const res = await fetch('/api/kitchen/groceries/clear-checked', { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.kitchen) {
      setConfig((prev) => (prev ? { ...prev, kitchen: data.kitchen } : prev));
      showNotice('success', 'Cleared checked items');
    }
  };

  const handleSaveMealPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('save-meal');
    try {
      const res = await fetch('/api/kitchen/meals', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          day: selectedMealDay,
          ...mealDraft,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.kitchen) {
        setConfig((prev) => (prev ? { ...prev, kitchen: data.kitchen } : prev));
        const dayLabel = MEAL_DAYS.find((d) => d.key === selectedMealDay)?.label || 'Day';
        showNotice('success', `Saved ${dayLabel} meal plan`);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleStartPresetTimer = async (label: string, seconds: number) => {
    setBusyAction(`timer-${seconds}`);
    try {
      const res = await fetch('/api/kitchen/timers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label, durationSeconds: seconds, autoStart: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.kitchen) {
        setConfig((prev) => (prev ? { ...prev, kitchen: data.kitchen } : prev));
        showNotice('success', `Started ${label} timer on wall`);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleTimerAction = async (
    id: string,
    action: 'pause' | 'resume' | 'reset' | 'add',
    addSeconds?: number
  ) => {
    const res = await fetch(`/api/kitchen/timers/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, addSeconds }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.kitchen) {
      setConfig((prev) => (prev ? { ...prev, kitchen: data.kitchen } : prev));
    }
  };

  const handleDeleteTimer = async (id: string) => {
    const res = await fetch(`/api/kitchen/timers/${encodeURIComponent(id)}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.kitchen) {
      setConfig((prev) => (prev ? { ...prev, kitchen: data.kitchen } : prev));
    }
  };

  // Calendar event quick-add
  const handleCreateCalendarEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = eventTitle.trim();
    if (!title || !eventDate) return;
    setBusyAction('add-event');
    try {
      const start = eventAllDay ? `${eventDate}T00:00:00` : `${eventDate}T${eventStartTime}:00`;
      const end = eventAllDay ? `${eventDate}T23:59:59` : `${eventDate}T${eventEndTime}:00`;
      const res = await fetch('/api/calendar/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          start,
          end,
          allDay: eventAllDay,
          location: eventLocation.trim() || undefined,
          color: '#38bdf8',
        }),
      });
      if (res.ok) {
        setEventTitle('');
        setEventLocation('');
        showNotice('success', `Added "${title}" to wall calendar`);
      } else {
        showNotice('error', 'Could not add calendar event.');
      }
    } catch {
      showNotice('error', 'Network error adding event.');
    } finally {
      setBusyAction(null);
    }
  };

  // Home Dashboard Checklist quick edit
  const handleAddChecklistItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = newChecklistText.trim();
    if (!config || !text) return;
    const nextList = [
      ...(config.notes?.checklist || []),
      { id: `chk-${Date.now()}`, text, completed: false },
    ];
    setNewChecklistText('');
    await saveUpdatedConfig(
      { ...config, notes: { ...config.notes, checklist: nextList } },
      'Added to Home checklist'
    );
  };

  const handleToggleChecklistItem = async (id: string) => {
    if (!config) return;
    const nextList = (config.notes?.checklist || []).map((item) =>
      item.id === id ? { ...item, completed: !item.completed } : item
    );
    await saveUpdatedConfig(
      { ...config, notes: { ...config.notes, checklist: nextList } },
      'Updated Home checklist'
    );
  };

  const handleDeleteChecklistItem = async (id: string) => {
    if (!config) return;
    const nextList = (config.notes?.checklist || []).filter((item) => item.id !== id);
    await saveUpdatedConfig(
      { ...config, notes: { ...config.notes, checklist: nextList } },
      'Removed checklist item'
    );
  };

  const sendMusicCommand = async (
    command: 'play_pause' | 'next' | 'previous' | 'volume_up' | 'volume_down'
  ) => {
    if (!nowPlaying?.playerId) return;
    setBusyAction(`ma-${command}`);
    try {
      const res = await fetch('/api/music-assistant/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: nowPlaying.playerId, command }),
      });
      if (res.ok) {
        window.setTimeout(() => {
          fetch('/api/music-assistant/now-playing')
            .then((r) => (r.ok ? r.json() : null))
            .then((np) => {
              if (np) setNowPlaying(np);
            })
            .catch(() => {});
        }, 350);
      }
    } catch {
      showNotice('error', 'Could not reach Music Assistant.');
    } finally {
      setBusyAction(null);
    }
  };

  // Keyboard helpers
  const sendText = async (
    text: string,
    followKey?: 'Tab' | 'Return',
    actionKey = 'text',
    onSuccess?: () => void
  ) => {
    if (!text) return;
    setBusyAction(actionKey);
    try {
      const res = await fetch('/api/system/keyboard/type', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, followKey }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onSuccess?.();
        showNotice(
          'success',
          followKey === 'Tab'
            ? 'Sent username and pressed Tab'
            : followKey === 'Return'
            ? 'Sent password and pressed Enter'
            : 'Sent text to wall display'
        );
      } else {
        showNotice('error', data.message || 'Could not send keystrokes.');
      }
    } catch {
      showNotice('error', 'Network error contacting device.');
    } finally {
      setBusyAction(null);
    }
  };

  const sendKey = async (key: string, label: string) => {
    setBusyAction(`key-${key}`);
    try {
      const res = await fetch('/api/system/keyboard/key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showNotice('success', `Sent ${label}`);
      } else {
        showNotice('error', data.message || `Failed to send ${label}.`);
      }
    } catch {
      showNotice('error', 'Network error contacting device.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleOsk = async () => {
    setBusyAction('osk');
    try {
      const res = await fetch('/api/system/keyboard/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle' }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showNotice('success', data.message || 'Toggled on-screen keyboard');
        loadKeyboardStatus();
      } else {
        showNotice('error', data.message || 'Could not toggle keyboard.');
      }
    } catch {
      showNotice('error', 'Network error contacting device.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleInstallTools = async () => {
    setBusyAction('install');
    try {
      const res = await fetch('/api/system/keyboard/install', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (data.status) {
        setStatus((prev) => ({ ...(prev || {}), ...data.status }));
      }
      showNotice(res.ok ? 'success' : 'error', data.message || 'Installation finished.');
    } catch {
      showNotice('error', 'Could not install input tools automatically.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyCommand = async () => {
    if (!status?.installCommand) return;
    try {
      await navigator.clipboard.writeText(status.installCommand);
      setCopiedInstall(true);
      window.setTimeout(() => setCopiedInstall(false), 2000);
    } catch {
      setCopiedInstall(false);
    }
  };

  const ambientCfg: AmbientDimmingConfig = {
    ...DEFAULT_AMBIENT_DIMMING,
    ...(config?.ambientDimming || {}),
  };
  const resolvedDim = resolveAmbientDimming(ambientCfg);
  const navCfg: NavigationConfig = {
    ...DEFAULT_NAVIGATION_CONFIG,
    ...(config?.navigation || {}),
  };
  const needsPiKeyTools = status && !status.hasTyper && !status.hasOsk;

  const wallNavButtons: Array<{
    id: NavigationTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'calendar', label: 'Calendar', icon: Calendar },
    { id: 'weather', label: 'Weather', icon: CloudSun },
    { id: 'kitchen', label: 'Kitchen', icon: UtensilsCrossed },
    { id: 'rewards', label: 'Rewards', icon: Star },
    { id: 'advent', label: 'Advent', icon: Gift },
    { id: 'home-assistant', label: 'Home Assistant', icon: Zap },
    { id: 'music-assistant', label: 'Music', icon: Music },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const groceries = kitchen.groceries || [];
  const uncheckedGroceries = groceries.filter((g) => !g.checked).length;
  const checkedGroceries = groceries.filter((g) => g.checked).length;

  const currentWallLabel = wallState?.isScreensaverActive
    ? 'Screen Saver'
    : wallState?.isPartyActive
    ? 'Party Mode'
    : (wallState?.activeTab || 'home')
        .split('-')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');

  return (
    <div className="min-h-screen w-full bg-[#090d16] text-white overflow-y-auto">
      {/* Subtle Calm Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 45% at 50% -10%, rgba(56, 189, 248, 0.12), transparent 70%)',
        }}
      />

      {/* Compact Sticky Top App Bar */}
      <header className="sticky top-0 z-30 bg-[#090d16]/80 backdrop-blur-xl border-b border-white/[0.08]">
        <div className="max-w-5xl mx-auto px-4 md:px-6 h-[56px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-[16px] font-semibold tracking-[-0.02em] text-white whitespace-nowrap shrink-0">
              Lumina Companion
            </span>
            <span aria-hidden="true" className="text-white/25 hidden sm:inline">·</span>
            <span className="text-[13px] text-white/55 truncate hidden sm:inline">
              Wall: {currentWallLabel}
            </span>
          </div>

          {/* Desktop Inline Tabs */}
          <nav
            aria-label="Companion Sections"
            className="hidden md:flex items-center gap-1 p-1 rounded-full bg-white/[0.05] border border-white/[0.08]"
          >
            {(
              [
                { id: 'remote', label: 'Remote' },
                { id: 'household', label: 'Household' },
                { id: 'controls', label: 'Controls' },
                { id: 'keyboard', label: 'Keyboard' },
              ] as Array<{ id: CompanionTab; label: string }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[34px] px-4 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-sky-400/22 text-white border border-sky-300/30'
                    : 'text-white/65 hover:text-white border border-transparent'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={onBackToDisplay}
            className="min-h-[38px] px-3.5 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.10] text-[13px] font-medium text-white flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Monitor className="w-4 h-4 text-sky-300" />
            <span>Wall View</span>
          </button>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="relative z-10 max-w-5xl mx-auto px-4 md:px-6 pt-5 pb-28 md:pb-10 space-y-5">
        {/* Live Toast Feedback */}
        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className={`fixed top-16 left-1/2 -translate-x-1/2 z-50 hig-liquid-glass hig-sheet-enter px-4 py-2.5 rounded-full text-[13px] font-medium flex items-center gap-2 whitespace-nowrap ${
              feedback.type === 'success' ? 'text-white border-sky-300/30' : 'text-rose-200 border-rose-400/40'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-sky-300 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 1: REMOTE                                                     */}
        {/* ================================================================= */}
        {activeTab === 'remote' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              {/* Wall Screen Switcher */}
              <section className="hig-content-surface p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[16px] font-semibold text-white tracking-[-0.015em]">
                      Wall Display Screen
                    </h2>
                    <p className="text-[12.5px] text-white/50 mt-0.5">
                      Currently showing {currentWallLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => sendWallCommand({ type: 'refresh' }, 'Refreshed wall display', 'refresh')}
                    disabled={busyAction !== null}
                    className="min-h-[40px] px-3.5 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.10] text-[13px] font-medium text-white flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-sky-300 ${busyAction === 'refresh' ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {wallNavButtons.map((btn) => {
                    const Icon = btn.icon;
                    const tone = getNavTabTone(btn.id);
                    const isCurrent =
                      wallState?.activeTab === btn.id &&
                      !wallState.isScreensaverActive &&
                      !wallState.isPartyActive;
                    return (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() =>
                          sendWallCommand(
                            { type: 'navigate', tab: btn.id },
                            `Switched wall to ${btn.label}`,
                            `nav-${btn.id}`
                          )
                        }
                        disabled={busyAction !== null}
                        className={`min-h-[54px] px-3 rounded-2xl border text-left flex items-center gap-2.5 transition-colors active:scale-[0.98] cursor-pointer ${
                          isCurrent
                            ? tone.activeSurface
                            : 'bg-white/[0.03] hover:bg-white/[0.08] border-white/[0.08] text-white/85'
                        }`}
                      >
                        <span
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${tone.badge}`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="text-[13.5px] font-medium truncate">{btn.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Display Modes */}
              <section className="hig-content-surface p-5 space-y-3.5">
                <h2 className="text-[16px] font-semibold text-white tracking-[-0.015em]">
                  Display Modes
                </h2>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      sendWallCommand(
                        { type: 'screensaver', active: !wallState?.isScreensaverActive },
                        wallState?.isScreensaverActive ? 'Woke wall display' : 'Started Screen Saver',
                        'screensaver'
                      )
                    }
                    disabled={busyAction !== null}
                    className={`min-h-[52px] px-4 rounded-2xl border text-[13.5px] font-medium flex items-center justify-center gap-2 transition-colors active:scale-[0.98] cursor-pointer ${
                      wallState?.isScreensaverActive
                        ? 'bg-sky-400 text-slate-950 border-sky-300 font-semibold'
                        : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.08] text-white'
                    }`}
                  >
                    <MoonStar className={`w-4 h-4 shrink-0 ${wallState?.isScreensaverActive ? '' : JEWEL_TONES.indigo.icon}`} />
                    <span>{wallState?.isScreensaverActive ? 'Wake Screen' : 'Screen Saver'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      sendWallCommand(
                        { type: 'party', active: !wallState?.isPartyActive },
                        wallState?.isPartyActive ? 'Exited Party Mode' : 'Launched Party Mode',
                        'party'
                      )
                    }
                    disabled={busyAction !== null}
                    className={`min-h-[52px] px-4 rounded-2xl border text-[13.5px] font-medium flex items-center justify-center gap-2 transition-colors active:scale-[0.98] cursor-pointer ${
                      wallState?.isPartyActive
                        ? 'bg-sky-400 text-slate-950 border-sky-300 font-semibold'
                        : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.08] text-white'
                    }`}
                  >
                    <PartyPopper className={`w-4 h-4 shrink-0 ${wallState?.isPartyActive ? '' : JEWEL_TONES.fuchsia.icon}`} />
                    <span>{wallState?.isPartyActive ? 'Exit Party' : 'Party Mode'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => sendWallCommand({ type: 'briefing' }, 'Opened Daily Briefing', 'briefing')}
                    disabled={busyAction !== null}
                    className="min-h-[52px] px-4 rounded-2xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-white text-[13.5px] font-medium flex items-center justify-center gap-2 transition-colors active:scale-[0.98] cursor-pointer"
                  >
                    <Sun className={`w-4 h-4 shrink-0 ${JEWEL_TONES.amber.icon}`} />
                    <span>Daily Briefing</span>
                  </button>

                  {config && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextNight = !config.screensaver?.nightMode;
                        void saveUpdatedConfig(
                          {
                            ...config,
                            screensaver: { ...config.screensaver, nightMode: nextNight },
                          },
                          nextNight ? 'Night Mode enabled' : 'Night Mode disabled'
                        );
                      }}
                      disabled={savingSettings}
                      className={`min-h-[52px] px-4 rounded-2xl border text-[13.5px] font-medium flex items-center justify-center gap-2 transition-colors active:scale-[0.98] cursor-pointer ${
                        config.screensaver?.nightMode
                          ? 'bg-rose-500/22 border-rose-400/45 text-rose-200 font-semibold'
                          : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.08] text-white'
                      }`}
                    >
                      <Moon className={`w-4 h-4 shrink-0 ${config.screensaver?.nightMode ? 'text-rose-300' : JEWEL_TONES.violet.icon}`} />
                      <span>{config.screensaver?.nightMode ? 'Night Mode On' : 'Night Mode'}</span>
                    </button>
                  )}
                </div>
              </section>
            </div>

            <div className="lg:col-span-5 space-y-5">
              {/* Live Wall Brightness */}
              {config && (
                <section className="hig-content-surface p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-[16px] font-semibold text-white tracking-[-0.015em]">
                        Wall Brightness
                      </h2>
                      <p className="text-[12.5px] text-white/50 mt-0.5">{resolvedDim.label}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateAmbientDimming(
                          { manualOverrideDim: null },
                          true,
                          'Returned to Auto Schedule'
                        )
                      }
                      className={`min-h-[36px] px-3.5 rounded-full text-[12.5px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        ambientCfg.manualOverrideDim == null
                          ? 'bg-sky-400/20 border-sky-300/35 text-sky-200'
                          : 'bg-white/[0.06] hover:bg-white/[0.11] border-white/[0.09] text-white/75'
                      }`}
                    >
                      Auto
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <Moon className="w-4 h-4 text-white/50 shrink-0" />
                    <input
                      type="range"
                      min={15}
                      max={100}
                      step={5}
                      value={100 - resolvedDim.dimPercent}
                      onChange={(e) => {
                        const brightness = Number(e.target.value);
                        updateAmbientDimming({ manualOverrideDim: 100 - brightness }, false);
                      }}
                      onMouseUp={(e) => {
                        const brightness = Number((e.target as HTMLInputElement).value);
                        updateAmbientDimming(
                          { manualOverrideDim: 100 - brightness },
                          true,
                          `Brightness set to ${brightness}%`
                        );
                      }}
                      onTouchEnd={(e) => {
                        const brightness = Number((e.target as HTMLInputElement).value);
                        updateAmbientDimming(
                          { manualOverrideDim: 100 - brightness },
                          true,
                          `Brightness set to ${brightness}%`
                        );
                      }}
                      aria-label="Wall screen brightness"
                      className="flex-1 accent-sky-400 h-2 cursor-pointer"
                    />
                    <Sun className="w-4 h-4 text-sky-300 shrink-0" />
                    <span className="text-[13px] font-semibold hig-tabular text-white w-10 text-right shrink-0">
                      {100 - resolvedDim.dimPercent}%
                    </span>
                  </div>
                </section>
              )}

              {/* Live Now Playing Controller */}
              {nowPlaying?.available && nowPlaying.title && (
                <section className="hig-content-surface p-5 space-y-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-white/[0.06] border border-white/[0.10] shrink-0 flex items-center justify-center">
                      {nowPlaying.artworkUrl ? (
                        <img
                          src={nowPlaying.artworkUrl}
                          alt={nowPlaying.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Music className="w-5 h-5 text-sky-300" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] text-sky-300 font-medium truncate">
                        {nowPlaying.isPlaying ? 'Now Playing' : 'Paused'} · {nowPlaying.playerName || 'Music Assistant'}
                      </p>
                      <p className="text-[15px] font-semibold text-white truncate">{nowPlaying.title}</p>
                      {nowPlaying.artist && (
                        <p className="text-[12.5px] text-white/55 truncate">{nowPlaying.artist}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    <button
                      type="button"
                      onClick={() => sendMusicCommand('volume_down')}
                      disabled={busyAction !== null}
                      className="min-h-[44px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white/85 flex items-center justify-center cursor-pointer"
                      aria-label="Volume down"
                    >
                      <Volume1 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => sendMusicCommand('previous')}
                      disabled={busyAction !== null}
                      className="min-h-[44px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white flex items-center justify-center cursor-pointer"
                      aria-label="Previous track"
                    >
                      <SkipBack className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => sendMusicCommand('play_pause')}
                      disabled={busyAction !== null}
                      className="min-h-[44px] rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 flex items-center justify-center cursor-pointer"
                      aria-label={nowPlaying.isPlaying ? 'Pause' : 'Play'}
                    >
                      {nowPlaying.isPlaying ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => sendMusicCommand('next')}
                      disabled={busyAction !== null}
                      className="min-h-[44px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white flex items-center justify-center cursor-pointer"
                      aria-label="Next track"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => sendMusicCommand('volume_up')}
                      disabled={busyAction !== null}
                      className="min-h-[44px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white/85 flex items-center justify-center cursor-pointer"
                      aria-label="Volume up"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                </section>
              )}

              {/* Quick Household Summary Card */}
              <section className="hig-content-surface p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[16px] font-semibold text-white">Household Snapshot</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('household')}
                    className="text-[13px] font-medium text-sky-300 hover:text-sky-200 cursor-pointer"
                  >
                    Open Editor
                  </button>
                </div>
                <div className="divide-y divide-white/[0.08] border-t border-white/[0.08] text-[13.5px]">
                  <div className="py-3 flex items-center justify-between gap-3">
                    <span className="text-white/55">Tonight’s Dinner</span>
                    <span className="text-white font-medium truncate max-w-[60%] text-right">
                      {kitchen.meals?.[todayMealKey]?.dinner || 'Not planned'}
                    </span>
                  </div>
                  <div className="py-3 flex items-center justify-between gap-3">
                    <span className="text-white/55">Grocery List</span>
                    <span className="text-white font-medium hig-tabular">
                      {uncheckedGroceries} to buy
                    </span>
                  </div>
                  <div className="py-3 flex items-center justify-between gap-3">
                    <span className="text-white/55">Kitchen Timers</span>
                    <span className="text-white font-medium hig-tabular">
                      {(kitchen.timers || []).filter((t) => t.status === 'running').length} running
                    </span>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2: HOUSEHOLD (FULL LIVE EDITING FROM PHONE)                   */}
        {/* ================================================================= */}
        {activeTab === 'household' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Column: Groceries + Timers */}
            <div className="lg:col-span-6 space-y-5">
              {/* Shared Grocery List */}
              <section className="hig-content-surface p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[16px] font-semibold text-white">Shared Grocery List</h2>
                    <p className="text-[12.5px] text-white/50 mt-0.5 hig-tabular">
                      {uncheckedGroceries} to buy · {checkedGroceries} checked
                    </p>
                  </div>
                  {checkedGroceries > 0 && (
                    <button
                      type="button"
                      onClick={handleClearCheckedGroceries}
                      className="min-h-[38px] px-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] text-[12.5px] font-medium text-white flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCheck className="w-3.5 h-3.5 text-sky-300" />
                      <span>Clear Checked</span>
                    </button>
                  )}
                </div>

                <form onSubmit={handleAddGrocery} className="space-y-2.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newGroceryName}
                      onChange={(e) => setNewGroceryName(e.target.value)}
                      placeholder="Add grocery item..."
                      className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-black/45 border border-white/[0.12] text-[14px] text-white placeholder:text-white/40 focus:outline-none focus:border-sky-400/60"
                    />
                    <button
                      type="submit"
                      disabled={!newGroceryName.trim() || busyAction === 'add-grocery'}
                      className="min-h-[44px] px-4 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-45 text-slate-950 font-semibold text-[13.5px] flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add</span>
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newGroceryQty}
                      onChange={(e) => setNewGroceryQty(e.target.value)}
                      placeholder="Qty"
                      className="w-28 min-h-[40px] px-3 rounded-xl bg-black/40 border border-white/[0.10] text-[13px] text-white placeholder:text-white/40 focus:outline-none focus:border-sky-400/60"
                    />
                    <select
                      value={newGroceryAisle}
                      onChange={(e) => setNewGroceryAisle(e.target.value as GroceryAisle)}
                      className="flex-1 min-h-[40px] px-3 rounded-xl bg-black/40 border border-white/[0.10] text-[13px] text-white focus:outline-none focus:border-sky-400/60"
                    >
                      {GROCERY_AISLES.map((a) => (
                        <option key={a.key} value={a.key} className="bg-slate-950">
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </form>

                {groceries.length === 0 ? (
                  <p className="py-6 text-center text-[13.5px] text-white/50">
                    Your grocery list is empty.
                  </p>
                ) : (
                  <div className="divide-y divide-white/[0.07] border-t border-white/[0.07] max-h-[360px] overflow-y-auto agenda-scroll">
                    {groceries.map((item) => (
                      <div key={item.id} className="min-h-[50px] py-1.5 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleGrocery(item.id, !item.checked)}
                          className="flex-1 min-w-0 min-h-[44px] flex items-center gap-3 text-left cursor-pointer"
                        >
                          <span
                            className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                              item.checked
                                ? 'bg-sky-400 border-sky-400 text-slate-950'
                                : 'border-white/30 bg-white/[0.04]'
                            }`}
                          >
                            {item.checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </span>
                          <div className="min-w-0">
                            <div
                              className={`text-[14px] truncate ${
                                item.checked ? 'line-through text-white/40' : 'text-white font-medium'
                              }`}
                            >
                              {item.name}
                            </div>
                            <div className="text-[11.5px] text-white/45">
                              {AISLE_LABELS[item.aisle]}
                              {item.quantity ? ` · ${item.quantity}` : ''}
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteGrocery(item.id)}
                          className="min-h-[44px] min-w-[44px] rounded-full text-white/40 hover:text-rose-300 flex items-center justify-center cursor-pointer shrink-0"
                          aria-label={`Delete ${item.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Kitchen Timers */}
              <section className="hig-content-surface p-5 space-y-4">
                <div>
                  <h2 className="text-[16px] font-semibold text-white">Kitchen Timers</h2>
                  <p className="text-[12.5px] text-white/50 mt-0.5">
                    Start timers remotely — alerts chime on the wall display
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {QUICK_TIMER_PRESETS.map((preset) => (
                    <button
                      key={preset.seconds}
                      type="button"
                      onClick={() => handleStartPresetTimer(preset.defaultTitle, preset.seconds)}
                      disabled={busyAction !== null}
                      className="min-h-[48px] rounded-xl bg-white/[0.05] hover:bg-white/[0.10] border border-white/[0.08] px-2.5 py-2 flex flex-col items-center justify-center cursor-pointer active:scale-[0.98]"
                    >
                      <span className="text-[14px] font-semibold text-white hig-tabular">
                        {preset.label}
                      </span>
                      <span className="text-[11px] text-white/50 truncate max-w-full">
                        {preset.defaultTitle}
                      </span>
                    </button>
                  ))}
                </div>

                {(kitchen.timers || []).length > 0 && (
                  <div className="space-y-2.5 pt-1">
                    {kitchen.timers.map((timer) => {
                      const remaining = getTimerRemainingSeconds(timer, nowMs);
                      const done = isTimerComplete(timer, nowMs);
                      return (
                        <div
                          key={timer.id}
                          className={`rounded-2xl px-3.5 py-3 border flex items-center justify-between gap-2 ${
                            done
                              ? 'bg-amber-400/15 border-amber-300/40'
                              : 'bg-white/[0.03] border-white/[0.08]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {done ? (
                              <BellRing className="w-4 h-4 text-amber-300 shrink-0" />
                            ) : (
                              <Timer className="w-4 h-4 text-sky-300 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div className="text-[13.5px] font-medium text-white truncate">
                                {timer.label}
                              </div>
                              <div className="text-[18px] font-semibold hig-tabular text-white">
                                {done ? 'Done' : formatDurationClock(remaining)}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {!done && (
                              <button
                                type="button"
                                onClick={() => handleTimerAction(timer.id, 'add', 60)}
                                className="min-h-[40px] px-2.5 rounded-full bg-white/[0.07] text-[12px] font-medium hig-tabular text-white cursor-pointer"
                              >
                                +1m
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                handleTimerAction(
                                  timer.id,
                                  done ? 'reset' : timer.status === 'running' ? 'pause' : 'resume'
                                )
                              }
                              className="min-h-[40px] min-w-[40px] rounded-full bg-sky-400 text-slate-950 flex items-center justify-center cursor-pointer"
                              aria-label={done ? 'Reset' : timer.status === 'running' ? 'Pause' : 'Start'}
                            >
                              {done ? (
                                <RotateCcw className="w-4 h-4" />
                              ) : timer.status === 'running' ? (
                                <Pause className="w-4 h-4" />
                              ) : (
                                <Play className="w-4 h-4 ml-0.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTimer(timer.id)}
                              className="min-h-[40px] min-w-[40px] rounded-full text-white/50 hover:text-rose-300 flex items-center justify-center cursor-pointer"
                              aria-label="Delete timer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            {/* Right Column: Weekly Meal Editor + Quick Calendar Event + Home Checklist */}
            <div className="lg:col-span-6 space-y-5">
              {/* Weekly Meal Planner Editor */}
              <section className="hig-content-surface p-5 space-y-4">
                <div>
                  <h2 className="text-[16px] font-semibold text-white">Weekly Meal Planner</h2>
                  <p className="text-[12.5px] text-white/50 mt-0.5">
                    Pick a day and update meals live on the wall display
                  </p>
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {MEAL_DAYS.map((day) => (
                    <button
                      key={day.key}
                      type="button"
                      onClick={() => setSelectedMealDay(day.key)}
                      className={`min-h-[40px] rounded-xl text-[12.5px] font-medium transition-colors cursor-pointer ${
                        selectedMealDay === day.key
                          ? 'bg-sky-400/22 text-white border border-sky-300/35'
                          : 'bg-white/[0.03] hover:bg-white/[0.07] text-white/60 border border-white/[0.06]'
                      }`}
                    >
                      {day.short}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSaveMealPlan} className="space-y-3">
                  <div>
                    <label className="block text-[12px] text-white/55 mb-1">Breakfast</label>
                    <input
                      type="text"
                      value={mealDraft.breakfast}
                      onChange={(e) => setMealDraft({ ...mealDraft, breakfast: e.target.value })}
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-black/45 border border-white/[0.12] text-[14px] text-white focus:outline-none focus:border-sky-400/60"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] text-white/55 mb-1">Lunch</label>
                    <input
                      type="text"
                      value={mealDraft.lunch}
                      onChange={(e) => setMealDraft({ ...mealDraft, lunch: e.target.value })}
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-black/45 border border-white/[0.12] text-[14px] text-white focus:outline-none focus:border-sky-400/60"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] text-white/55 mb-1">Dinner</label>
                    <input
                      type="text"
                      value={mealDraft.dinner}
                      onChange={(e) => setMealDraft({ ...mealDraft, dinner: e.target.value })}
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-black/45 border border-white/[0.12] text-[14px] text-white focus:outline-none focus:border-sky-400/60"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] text-white/55 mb-1">Prep Note</label>
                    <input
                      type="text"
                      value={mealDraft.notes || ''}
                      onChange={(e) => setMealDraft({ ...mealDraft, notes: e.target.value })}
                      placeholder="Optional note..."
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-black/45 border border-white/[0.12] text-[13.5px] text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busyAction === 'save-meal'}
                    className="w-full min-h-[44px] rounded-full bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-[13.5px] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save {MEAL_DAYS.find((d) => d.key === selectedMealDay)?.label} Meals</span>
                  </button>
                </form>
              </section>

              {/* Quick Calendar Event Creator */}
              <section className="hig-content-surface p-5 space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${JEWEL_TONES.rose.badge}`}>
                    <CalendarPlus className="w-3.5 h-3.5" />
                  </span>
                  <h2 className="text-[16px] font-semibold text-white">Add Calendar Event</h2>
                </div>

                <form onSubmit={handleCreateCalendarEvent} className="space-y-3">
                  <input
                    type="text"
                    value={eventTitle}
                    onChange={(e) => setEventTitle(e.target.value)}
                    placeholder="Event title (e.g. Dentist, Football Practice)"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/45 border border-white/[0.12] text-[14px] text-white placeholder:text-white/40 focus:outline-none focus:border-sky-400/60"
                  />

                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="date"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="min-h-[44px] px-3 rounded-xl bg-black/45 border border-white/[0.12] text-[13.5px] hig-tabular text-white focus:outline-none focus:border-sky-400/60"
                    />
                    <label className="min-h-[44px] px-3.5 rounded-xl bg-white/[0.04] border border-white/[0.09] flex items-center justify-between gap-2 text-[13px] text-white/80 cursor-pointer">
                      <span>All Day</span>
                      <input
                        type="checkbox"
                        checked={eventAllDay}
                        onChange={(e) => setEventAllDay(e.target.checked)}
                        className="accent-sky-400 w-4 h-4"
                      />
                    </label>
                  </div>

                  {!eventAllDay && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="time"
                        value={eventStartTime}
                        onChange={(e) => setEventStartTime(e.target.value)}
                        aria-label="Start time"
                        className="min-h-[42px] px-3 rounded-xl bg-black/45 border border-white/[0.12] text-[13.5px] hig-tabular text-white"
                      />
                      <input
                        type="time"
                        value={eventEndTime}
                        onChange={(e) => setEventEndTime(e.target.value)}
                        aria-label="End time"
                        className="min-h-[42px] px-3 rounded-xl bg-black/45 border border-white/[0.12] text-[13.5px] hig-tabular text-white"
                      />
                    </div>
                  )}

                  <input
                    type="text"
                    value={eventLocation}
                    onChange={(e) => setEventLocation(e.target.value)}
                    placeholder="Location (optional)"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-black/45 border border-white/[0.12] text-[13.5px] text-white placeholder:text-white/40 focus:outline-none focus:border-sky-400/60"
                  />

                  <button
                    type="submit"
                    disabled={!eventTitle.trim() || busyAction === 'add-event'}
                    className="w-full min-h-[44px] rounded-full bg-white/[0.10] hover:bg-white/[0.16] disabled:opacity-45 text-white font-semibold text-[13.5px] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-sky-300" />
                    <span>Add to Wall Calendar</span>
                  </button>
                </form>
              </section>

              {/* Home Dashboard Checklist Editor */}
              {config && (
                <section className="hig-content-surface p-5 space-y-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${JEWEL_TONES.emerald.badge}`}>
                      <ListChecks className="w-3.5 h-3.5" />
                    </span>
                    <h2 className="text-[16px] font-semibold text-white">Home Reminders</h2>
                  </div>

                  <form onSubmit={handleAddChecklistItem} className="flex gap-2">
                    <input
                      type="text"
                      value={newChecklistText}
                      onChange={(e) => setNewChecklistText(e.target.value)}
                      placeholder="Add reminder to Home screen..."
                      className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-black/45 border border-white/[0.12] text-[14px] text-white placeholder:text-white/40 focus:outline-none focus:border-sky-400/60"
                    />
                    <button
                      type="submit"
                      disabled={!newChecklistText.trim()}
                      className="min-h-[44px] px-4 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-45 text-slate-950 font-semibold text-[13.5px] cursor-pointer"
                    >
                      Add
                    </button>
                  </form>

                  <div className="divide-y divide-white/[0.07] border-t border-white/[0.07]">
                    {(config.notes?.checklist || []).map((item) => (
                      <div key={item.id} className="min-h-[48px] py-1 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleChecklistItem(item.id)}
                          className="flex-1 min-w-0 min-h-[44px] flex items-center gap-3 text-left cursor-pointer"
                        >
                          <span
                            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                              item.completed
                                ? 'bg-sky-400 border-sky-400 text-slate-950'
                                : 'border-white/30'
                            }`}
                          >
                            {item.completed && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                          <span
                            className={`text-[14px] truncate ${
                              item.completed ? 'line-through text-white/40' : 'text-white'
                            }`}
                          >
                            {item.text}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteChecklistItem(item.id)}
                          className="min-h-[40px] min-w-[40px] rounded-full text-white/40 hover:text-rose-300 flex items-center justify-center cursor-pointer"
                          aria-label={`Remove ${item.text}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 3: CONTROLS (HOME BAR + AUTO-DIMMING + SCREENSAVER)           */}
        {/* ================================================================= */}
        {activeTab === 'controls' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {!config ? (
              <div className="lg:col-span-12 hig-content-surface p-10 flex items-center justify-center gap-2.5 text-[14px] text-white/60">
                <Loader2 className="w-4 h-4 animate-spin text-sky-300" />
                <span>Loading wall configuration...</span>
              </div>
            ) : (
              <>
                {/* Home Bar Visibility Toggles */}
                <section className="lg:col-span-6 hig-content-surface overflow-hidden">
                  <div className="p-5 border-b border-white/[0.08]">
                    <h2 className="text-[16px] font-semibold text-white">Home Bar Screens</h2>
                    <p className="text-[12.5px] text-white/50 mt-0.5">
                      Toggle which screens appear in the floating dock on the wall display
                    </p>
                  </div>
                  <div className="divide-y divide-white/[0.07]">
                    {(
                      [
                        { key: 'showCalendar', label: 'Calendar', desc: 'Monthly grid and family agenda' },
                        { key: 'showWeather', label: 'Weather', desc: 'Forecasts, radar, and wind maps' },
                        { key: 'showKitchen', label: 'Kitchen', desc: 'Meal planner, groceries, and timers' },
                        { key: 'showRewards', label: 'Rewards', desc: 'Star bank and children habit chart' },
                        { key: 'showAdvent', label: 'Advent Calendar', desc: 'Seasonal 24-door winter countdown' },
                        { key: 'showHomeAssistant', label: 'Home Assistant', desc: 'Embedded smart home dashboard' },
                        { key: 'showMusicAssistant', label: 'Music Assistant', desc: 'Full-screen music library & speakers' },
                        { key: 'showParty', label: 'Party Mode Button', desc: 'Quick launch in right utility capsule' },
                        { key: 'showScreensaver', label: 'Screen Saver Button', desc: 'Quick launch in right utility capsule' },
                      ] as Array<{ key: keyof NavigationConfig; label: string; desc: string }>
                    ).map((row) => {
                      const checked = Boolean(navCfg[row.key]);
                      return (
                        <div
                          key={row.key}
                          className="min-h-[60px] px-5 py-3 flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <div className="text-[14px] font-medium text-white">{row.label}</div>
                            <div className="text-[12px] text-white/50 truncate">{row.desc}</div>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer shrink-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => updateNavigationToggle(row.key, e.target.checked, row.label)}
                              className="sr-only peer"
                            />
                            <div className="w-12 h-7 bg-white/[0.14] rounded-full peer peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-transform peer-checked:bg-sky-400" />
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Auto-Dimming & Screen Saver */}
                <div className="lg:col-span-6 space-y-5">
                  <section className="hig-content-surface p-5 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h2 className="text-[16px] font-semibold text-white">Auto-Dimming Schedule</h2>
                        <p className="text-[12.5px] text-white/50 mt-0.5">
                          Smoothly adjusts brightness across Day, Evening, and Night
                        </p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={ambientCfg.enabled}
                          onChange={(e) =>
                            updateAmbientDimming(
                              { enabled: e.target.checked, manualOverrideDim: null },
                              true,
                              e.target.checked ? 'Auto-dimming enabled' : 'Auto-dimming disabled'
                            )
                          }
                          className="sr-only peer"
                        />
                        <div className="w-12 h-7 bg-white/[0.14] rounded-full peer peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-transform peer-checked:bg-sky-400" />
                      </label>
                    </div>

                    {ambientCfg.enabled && (
                      <div className="space-y-3 pt-2 border-t border-white/[0.08]">
                        {[
                          {
                            label: 'Day Start',
                            icon: Sun,
                            time: ambientCfg.dayStartTime,
                            dim: ambientCfg.dayDim,
                            onTime: (v: string) => updateAmbientDimming({ dayStartTime: v }),
                            onDim: (v: number) => updateAmbientDimming({ dayDim: v }),
                          },
                          {
                            label: 'Evening Start',
                            icon: Sunset,
                            time: ambientCfg.eveningStartTime,
                            dim: ambientCfg.eveningDim,
                            onTime: (v: string) => updateAmbientDimming({ eveningStartTime: v }),
                            onDim: (v: number) => updateAmbientDimming({ eveningDim: v }),
                          },
                          {
                            label: 'Night Start',
                            icon: Moon,
                            time: ambientCfg.nightStartTime,
                            dim: ambientCfg.nightDim,
                            onTime: (v: string) => updateAmbientDimming({ nightStartTime: v }),
                            onDim: (v: number) => updateAmbientDimming({ nightDim: v }),
                          },
                        ].map((slot) => {
                          const SlotIcon = slot.icon;
                          return (
                            <div key={slot.label} className="py-2 space-y-2 border-b border-white/[0.06] last:border-b-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[13px] font-medium text-white flex items-center gap-2">
                                  <SlotIcon className="w-4 h-4 text-sky-300" />
                                  <span>{slot.label}</span>
                                </span>
                                <input
                                  type="time"
                                  value={slot.time}
                                  onChange={(e) => slot.onTime(e.target.value)}
                                  className="min-h-[36px] px-2.5 rounded-lg bg-black/45 border border-white/[0.12] text-[13px] hig-tabular text-white"
                                />
                              </div>
                              <div className="flex items-center gap-3 text-[12.5px] text-white/55">
                                <span className="w-20 shrink-0">Brightness</span>
                                <input
                                  type="range"
                                  min={15}
                                  max={100}
                                  step={5}
                                  value={100 - slot.dim}
                                  onChange={(e) => slot.onDim(100 - Number(e.target.value))}
                                  className="flex-1 accent-sky-400"
                                />
                                <span className="hig-tabular text-white font-medium w-10 text-right">
                                  {100 - slot.dim}%
                                </span>
                              </div>
                            </div>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() =>
                            saveUpdatedConfig(
                              { ...config, ambientDimming: { ...ambientCfg, manualOverrideDim: null } },
                              'Saved brightness schedule'
                            )
                          }
                          disabled={savingSettings}
                          className="w-full min-h-[44px] rounded-full bg-sky-400 hover:bg-sky-300 disabled:opacity-60 text-slate-950 font-semibold text-[13.5px] flex items-center justify-center gap-2 cursor-pointer"
                        >
                          {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                          <span>Save Schedule</span>
                        </button>
                      </div>
                    )}
                  </section>

                  <section className="hig-content-surface p-5 space-y-4">
                    <h2 className="text-[16px] font-semibold text-white">Screen Saver Timeout</h2>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {[
                        { label: 'Off', mins: 0 },
                        { label: '1m', mins: 1 },
                        { label: '3m', mins: 3 },
                        { label: '5m', mins: 5 },
                        { label: '10m', mins: 10 },
                        { label: '15m', mins: 15 },
                      ].map((opt) => {
                        const active =
                          (opt.mins === 0 && (!config.screensaver?.enabled || config.screensaver.idleTimeoutMinutes === 0)) ||
                          (opt.mins > 0 && config.screensaver?.enabled && config.screensaver.idleTimeoutMinutes === opt.mins);
                        return (
                          <button
                            key={opt.mins}
                            type="button"
                            onClick={() =>
                              saveUpdatedConfig(
                                {
                                  ...config,
                                  screensaver: {
                                    ...config.screensaver,
                                    enabled: opt.mins > 0,
                                    idleTimeoutMinutes: opt.mins,
                                  },
                                },
                                opt.mins === 0
                                  ? 'Screen Saver disabled'
                                  : `Screen Saver timeout set to ${opt.mins} min`
                              )
                            }
                            className={`min-h-[44px] rounded-xl text-[13px] font-medium hig-tabular border transition-colors cursor-pointer ${
                              active
                                ? 'bg-sky-400 text-slate-950 border-sky-300 font-semibold'
                                : 'bg-white/[0.04] hover:bg-white/[0.09] text-white/75 border-white/[0.08]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-4">
                      <div>
                        <div className="text-[14px] font-medium text-white">Floating Now Playing Bar</div>
                        <div className="text-[12px] text-white/50">Show on Home while music is playing</div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={config.homeAssistant?.showNowPlayingBar !== false}
                          onChange={(e) =>
                            saveUpdatedConfig(
                              {
                                ...config,
                                homeAssistant: {
                                  ...(config.homeAssistant || { enabled: false, url: 'http://homeassistant.local:8123' }),
                                  showNowPlayingBar: e.target.checked,
                                },
                              },
                              e.target.checked ? 'Now Playing bar enabled' : 'Now Playing bar hidden'
                            )
                          }
                          className="sr-only peer"
                        />
                        <div className="w-12 h-7 bg-white/[0.14] rounded-full peer peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-transform peer-checked:bg-sky-400" />
                      </label>
                    </div>
                  </section>
                </div>
              </>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 4: RASPBERRY PI REMOTE KEYBOARD                               */}
        {/* ================================================================= */}
        {activeTab === 'keyboard' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              {/* Quick Sign-In Sender */}
              <section className="hig-content-surface p-5 space-y-4">
                <div>
                  <h2 className="text-[16px] font-semibold text-white">Quick Sign-In Helper</h2>
                  <p className="text-[12.5px] text-white/50 mt-0.5">
                    Tap the input field on the wall display first, then send credentials from your phone
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-[12px] text-white/55 mb-1">Username or Email</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Enter username"
                        autoCapitalize="none"
                        autoCorrect="off"
                        className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-black/45 border border-white/[0.12] text-[14px] text-white placeholder:text-white/40 focus:outline-none focus:border-sky-400/60"
                      />
                      <button
                        type="button"
                        onClick={() => sendText(username, 'Tab', 'username', () => setUsername(''))}
                        disabled={!username || busyAction !== null}
                        className="min-h-[44px] px-4 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-45 text-slate-950 font-semibold text-[13px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Send + Tab</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] text-white/55 mb-1">Password</label>
                    <div className="flex gap-2">
                      <div className="relative flex-1 min-w-0">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter password"
                          className="w-full min-h-[44px] pl-3.5 pr-11 rounded-xl bg-black/45 border border-white/[0.12] text-[14px] text-white placeholder:text-white/40 focus:outline-none focus:border-sky-400/60"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] rounded-lg text-white/55 hover:text-white flex items-center justify-center cursor-pointer"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => sendText(password, 'Return', 'password', () => setPassword(''))}
                        disabled={!password || busyAction !== null}
                        className="min-h-[44px] px-4 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-45 text-slate-950 font-semibold text-[13px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Send + Enter</span>
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* Free Text Typer */}
              <section className="hig-content-surface p-5 space-y-3">
                <h2 className="text-[16px] font-semibold text-white">Send Text to Wall</h2>
                <textarea
                  rows={3}
                  value={freeText}
                  onChange={(e) => setFreeText(e.target.value)}
                  placeholder="Type a URL, Wi-Fi password, or note to inject into the active wall input..."
                  className="w-full p-3.5 rounded-xl bg-black/45 border border-white/[0.12] text-[14px] text-white placeholder:text-white/40 focus:outline-none focus:border-sky-400/60 resize-none"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setFreeText('')}
                    disabled={!freeText}
                    className="min-h-[42px] px-4 rounded-full bg-white/[0.06] hover:bg-white/[0.11] disabled:opacity-40 text-white/80 text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => sendText(freeText, undefined, 'freetext', () => setFreeText(''))}
                    disabled={!freeText || busyAction !== null}
                    className="min-h-[42px] px-5 rounded-full bg-sky-400 hover:bg-sky-300 disabled:opacity-45 text-slate-950 font-semibold text-[13.5px] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Type on Wall</span>
                  </button>
                </div>
              </section>
            </div>

            <div className="lg:col-span-5 space-y-5">
              {/* Special Keys & Navigation */}
              <section className="hig-content-surface p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[16px] font-semibold text-white">Navigation &amp; Keys</h2>
                  <button
                    type="button"
                    onClick={handleToggleOsk}
                    disabled={busyAction !== null}
                    className="min-h-[38px] px-3.5 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.10] text-[12.5px] font-medium text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Keyboard className="w-3.5 h-3.5 text-sky-300" />
                    <span>Toggle Pi OSK</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => sendKey('Tab', 'Tab')}
                    className="min-h-[44px] rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.08] text-[13px] font-medium text-white cursor-pointer"
                  >
                    Tab
                  </button>
                  <button
                    type="button"
                    onClick={() => sendKey('Up', 'Up')}
                    className="min-h-[44px] rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.08] text-white flex items-center justify-center cursor-pointer"
                    aria-label="Up arrow"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => sendKey('BackSpace', 'Backspace')}
                    className="min-h-[44px] rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.08] text-white flex items-center justify-center cursor-pointer"
                    aria-label="Backspace"
                  >
                    <Delete className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => sendKey('Left', 'Left')}
                    className="min-h-[44px] rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.08] text-white flex items-center justify-center cursor-pointer"
                    aria-label="Left arrow"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => sendKey('Down', 'Down')}
                    className="min-h-[44px] rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.08] text-white flex items-center justify-center cursor-pointer"
                    aria-label="Down arrow"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => sendKey('Right', 'Right')}
                    className="min-h-[44px] rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.08] text-white flex items-center justify-center cursor-pointer"
                    aria-label="Right arrow"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => sendKey('Escape', 'Escape')}
                    className="min-h-[44px] rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.08] text-[13px] font-medium text-white cursor-pointer"
                  >
                    Escape
                  </button>
                  <button
                    type="button"
                    onClick={() => sendKey('Return', 'Enter')}
                    className="min-h-[44px] rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-[13px] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CornerDownLeft className="w-4 h-4" />
                    <span>Enter</span>
                  </button>
                </div>
              </section>

              {/* Host Input Tools Setup (only when needed on Linux Pi) */}
              {!loadingStatus && needsPiKeyTools && (
                <section className="hig-content-surface p-5 space-y-3 border-amber-300/30">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-[14px] font-semibold text-white">Pi Input Tools Needed</h3>
                      <p className="text-[12.5px] text-white/60 mt-0.5">
                        Install {status.displayServer === 'wayland' ? 'wtype / squeekboard' : 'xdotool / onboard'} to inject keystrokes into embedded login frames.
                      </p>
                    </div>
                  </div>
                  {status.canAutoInstall && (
                    <button
                      type="button"
                      onClick={handleInstallTools}
                      disabled={busyAction === 'install'}
                      className="w-full min-h-[44px] rounded-full bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-[13px] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {busyAction === 'install' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                      <span>Install Input Tools Automatically</span>
                    </button>
                  )}
                  {status.installCommand && (
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-black/45 border border-white/[0.08]">
                      <code className="flex-1 text-[11.5px] font-mono text-white/75 truncate">
                        {status.installCommand}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyCommand}
                        className="min-h-[34px] min-w-[34px] rounded-lg bg-white/[0.08] text-white flex items-center justify-center cursor-pointer"
                        aria-label="Copy install command"
                      >
                        {copiedInstall ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  )}
                </section>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Mobile Fixed Apple Liquid Glass Bottom Tab Bar (<= 15% mobile viewport height) */}
      <nav
        aria-label="Companion Navigation"
        className="md:hidden fixed bottom-3 left-3 right-3 z-40"
      >
        <div className="hig-liquid-glass rounded-full p-1.5 grid grid-cols-4 gap-1">
          {(
            [
              { id: 'remote', label: 'Remote', icon: Monitor, tone: 'sky' as JewelTone },
              { id: 'household', label: 'Household', icon: UtensilsCrossed, tone: 'emerald' as JewelTone },
              { id: 'controls', label: 'Controls', icon: Sliders, tone: 'indigo' as JewelTone },
              { id: 'keyboard', label: 'Keyboard', icon: Keyboard, tone: 'amber' as JewelTone },
            ] as Array<{
              id: CompanionTab;
              label: string;
              icon: React.ComponentType<{ className?: string }>;
              tone: JewelTone;
            }>
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const toneStyles = JEWEL_TONES[item.tone];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[48px] rounded-full flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer border ${
                  active
                    ? toneStyles.activeSurface
                    : 'text-white/65 hover:text-white border-transparent'
                }`}
              >
                <Icon className={`w-[18px] h-[18px] ${active ? toneStyles.icon : toneStyles.iconRest}`} />
                <span className="text-[10.5px] font-medium leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
