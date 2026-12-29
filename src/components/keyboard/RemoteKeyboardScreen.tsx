import React, { useState, useEffect, useCallback } from 'react';
import { AppConfig, AmbientDimmingConfig } from '../../types/config';
import { DEFAULT_AMBIENT_DIMMING, resolveAmbientDimming } from '../../utils/ambientDimming';
import { NowPlayingState } from '../widgets/NowPlayingBar';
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
  Smartphone,
  Sliders,
  Home,
  Calendar,
  Star,
  Gift,
  Zap,
  Music,
  Settings,
  Sparkles,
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
  ExternalLink,
  Save,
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

type CompanionTab = 'remote' | 'settings' | 'keyboard';

export const RemoteKeyboardScreen: React.FC<RemoteKeyboardScreenProps> = ({
  onBackToDisplay,
}) => {
  const [activeTab, setActiveTab] = useState<CompanionTab>('remote');

  // Shared live state
  const [wallState, setWallState] = useState<WallDisplayState | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [nowPlaying, setNowPlaying] = useState<NowPlayingState | null>(null);
  const [savingSettings, setSavingSettings] = useState<boolean>(false);

  // Keyboard tab state
  const [status, setStatus] = useState<KeyboardStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState<boolean>(true);
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [freeText, setFreeText] = useState<string>('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedInstall, setCopiedInstall] = useState<boolean>(false);

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3200);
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
      // Ignore transient network errors
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    loadCompanionData();
    loadKeyboardStatus();
    const interval = window.setInterval(() => {
      // Refresh live wall state & Now Playing gently while phone remote is open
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

  // Send live command to the wall display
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

  // Persist config updates from phone directly to the Pi (server auto-broadcasts config_updated to wall)
  const saveUpdatedConfig = async (nextConfig: AppConfig, toastText = 'Updated wall display') => {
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
        showNotice('error', 'Failed to save changes to Raspberry Pi.');
      }
    } catch {
      showNotice('error', 'Network error saving settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const updateAmbientDimming = (
    patch: Partial<AmbientDimmingConfig>,
    persistImmediately = false,
    toastText = 'Updated brightness schedule'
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
            ? 'Sent username and pressed Tab on Pi'
            : followKey === 'Return'
            ? 'Sent password and pressed Enter on Pi'
            : 'Sent text to Pi screen'
        );
      } else {
        showNotice('error', data.message || 'Could not send keystrokes to Raspberry Pi.');
      }
    } catch {
      showNotice('error', 'Network error contacting the Raspberry Pi.');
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
        showNotice('success', `Sent ${label} to Pi`);
      } else {
        showNotice('error', data.message || `Failed to send ${label}.`);
      }
    } catch {
      showNotice('error', 'Network error contacting the Raspberry Pi.');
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
        showNotice('success', data.message || 'Toggled Raspberry Pi OS keyboard');
        loadKeyboardStatus();
      } else {
        showNotice('error', data.message || 'Could not toggle Pi OS keyboard.');
      }
    } catch {
      showNotice('error', 'Network error contacting the Raspberry Pi.');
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
  const needsPiKeyTools = status && !status.hasTyper && !status.hasOsk;

  const wallNavButtons: Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
  }> = [
    { id: 'home', label: 'Home', icon: <Home className="w-5 h-5 text-sky-400" />, visible: true },
    { id: 'calendar', label: 'Calendar', icon: <Calendar className="w-5 h-5 text-indigo-400" />, visible: true },
    { id: 'rewards', label: 'Reward Chart', icon: <Star className="w-5 h-5 text-amber-400" />, visible: true },
    {
      id: 'home-assistant',
      label: 'Home Assistant',
      icon: <Zap className="w-5 h-5 text-sky-400" />,
      visible: config?.homeAssistant?.enabled !== false,
    },
    {
      id: 'music-assistant',
      label: 'Music Assistant',
      icon: <Music className="w-5 h-5 text-emerald-400" />,
      visible: config?.homeAssistant?.musicAssistantEnabled !== false,
    },
    {
      id: 'advent',
      label: 'Advent',
      icon: <Gift className="w-5 h-5 text-emerald-400" />,
      visible: config?.advent?.enabled === true,
    },
    { id: 'settings', label: 'Wall Settings', icon: <Settings className="w-5 h-5 text-slate-300" />, visible: true },
  ];

  return (
    <div className="min-h-screen w-full bg-[#090d16] text-white overflow-y-auto px-4 pt-5 pb-24">
      <div className="max-w-xl mx-auto space-y-5">
        {/* Compact Header */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-sky-400 shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white truncate">
                Lumina Home Remote
              </h1>
              <p className="text-xs text-slate-400 truncate">
                Local Wi-Fi Companion ·{' '}
                {wallState?.isScreensaverActive
                  ? 'Wall: Screen Saver'
                  : wallState?.isPartyActive
                  ? 'Wall: Party Mode'
                  : `Wall: ${(wallState?.activeTab || 'home').replace('-', ' ')}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToDisplay}
            className="min-h-[40px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <Monitor className="w-4 h-4 text-sky-400" />
            <span>Display</span>
          </button>
        </header>

        {/* Segmented Companion Tab Switcher */}
        <div
          role="tablist"
          aria-label="Remote Companion Sections"
          className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-slate-900 border border-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'remote'}
            onClick={() => setActiveTab('remote')}
            className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'remote'
                ? 'bg-sky-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            <Monitor className="w-4 h-4 shrink-0" />
            <span>Remote</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'settings'}
            onClick={() => setActiveTab('settings')}
            className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-sky-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            <Sliders className="w-4 h-4 shrink-0" />
            <span>Quick Settings</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'keyboard'}
            onClick={() => setActiveTab('keyboard')}
            className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'keyboard'
                ? 'bg-sky-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            <Keyboard className="w-4 h-4 shrink-0" />
            <span>Keyboard</span>
          </button>
        </div>

        {/* Live Feedback Toast */}
        {feedback && (
          <div
            className={`px-4 py-3 rounded-2xl border text-xs sm:text-sm font-medium flex items-center gap-2.5 ${
              feedback.type === 'success'
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 1: LIVE WALL SCREEN REMOTE                                    */}
        {/* ================================================================= */}
        {activeTab === 'remote' && (
          <div className="space-y-4">
            {/* Live Now Playing Controller (when Music Assistant has active media) */}
            {nowPlaying?.available && nowPlaying.title && (
              <section className="rounded-2xl bg-slate-900 border border-emerald-500/30 p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-emerald-500/15 border border-white/10 shrink-0 flex items-center justify-center">
                    {nowPlaying.artworkUrl ? (
                      <img
                        src={nowPlaying.artworkUrl}
                        alt={nowPlaying.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Music className="w-5 h-5 text-emerald-300" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                      {nowPlaying.isPlaying ? 'Now Playing' : 'Paused'} · {nowPlaying.playerName || 'Music Assistant'}
                    </p>
                    <p className="text-sm font-bold text-white truncate mt-0.5">{nowPlaying.title}</p>
                    {nowPlaying.artist && (
                      <p className="text-xs text-slate-400 truncate">{nowPlaying.artist}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  <button
                    type="button"
                    onClick={() => sendMusicCommand('volume_down')}
                    disabled={busyAction !== null}
                    className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer active:scale-95"
                    aria-label="Volume down"
                  >
                    <Volume1 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => sendMusicCommand('previous')}
                    disabled={busyAction !== null}
                    className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer active:scale-95"
                    aria-label="Previous track"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => sendMusicCommand('play_pause')}
                    disabled={busyAction !== null}
                    className="min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center justify-center cursor-pointer active:scale-95"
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
                    className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer active:scale-95"
                    aria-label="Next track"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => sendMusicCommand('volume_up')}
                    disabled={busyAction !== null}
                    className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer active:scale-95"
                    aria-label="Volume up"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              </section>
            )}

            {/* Switch Wall Display Screen */}
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-white">Switch Wall Screen</h2>
                <button
                  type="button"
                  onClick={() => sendWallCommand({ type: 'refresh' }, 'Refreshed wall display', 'refresh')}
                  disabled={busyAction !== null}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${busyAction === 'refresh' ? 'animate-spin text-sky-400' : ''}`} />
                  <span>Refresh Wall</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {wallNavButtons
                  .filter((btn) => btn.visible)
                  .map((btn) => {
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
                        className={`min-h-[54px] px-3.5 py-2.5 rounded-xl border text-left flex items-center gap-3 transition-all active:scale-95 cursor-pointer ${
                          isCurrent
                            ? 'bg-sky-500/20 border-sky-400/60 text-white shadow-sm'
                            : 'bg-slate-950/70 hover:bg-slate-800 border-slate-800 text-slate-200'
                        }`}
                      >
                        <span className="shrink-0">{btn.icon}</span>
                        <span className="text-sm font-semibold truncate">{btn.label}</span>
                      </button>
                    );
                  })}
              </div>
            </section>

            {/* Instant Display Modes */}
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
              <h2 className="text-sm font-bold text-white">Display Modes</h2>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    sendWallCommand(
                      { type: 'screensaver', active: !wallState?.isScreensaverActive },
                      wallState?.isScreensaverActive ? 'Woke wall from Screen Saver' : 'Started Screen Saver',
                      'screensaver'
                    )
                  }
                  disabled={busyAction !== null}
                  className={`min-h-[52px] px-3.5 rounded-xl border font-semibold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer ${
                    wallState?.isScreensaverActive
                      ? 'bg-amber-500 text-slate-950 border-amber-300 font-bold'
                      : 'bg-slate-950/70 hover:bg-slate-800 border-slate-800 text-slate-200'
                  }`}
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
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
                  className={`min-h-[52px] px-3.5 rounded-xl border font-semibold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer ${
                    wallState?.isPartyActive
                      ? 'bg-pink-500 text-white border-pink-300 font-bold'
                      : 'bg-slate-950/70 hover:bg-slate-800 border-slate-800 text-slate-200'
                  }`}
                >
                  <PartyPopper className="w-4 h-4 shrink-0" />
                  <span>{wallState?.isPartyActive ? 'Exit Party' : 'Party Mode'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => sendWallCommand({ type: 'briefing' }, 'Opened Daily Briefing on wall', 'briefing')}
                  disabled={busyAction !== null}
                  className="min-h-[52px] px-3.5 rounded-xl bg-slate-950/70 hover:bg-slate-800 border border-slate-800 text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
                >
                  <Sun className="w-4 h-4 text-amber-300 shrink-0" />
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
                    className={`min-h-[52px] px-3.5 rounded-xl border font-semibold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer ${
                      config.screensaver?.nightMode
                        ? 'bg-rose-500/25 border-rose-400/60 text-rose-200 font-bold'
                        : 'bg-slate-950/70 hover:bg-slate-800 border-slate-800 text-slate-200'
                    }`}
                  >
                    <Moon className="w-4 h-4 shrink-0" />
                    <span>{config.screensaver?.nightMode ? 'Night Mode On' : 'Night Mode'}</span>
                  </button>
                )}
              </div>
            </section>

            {/* Live Ambient Brightness / Dimming Control */}
            {config && (
              <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-white">Wall Screen Brightness</h2>
                    <p className="text-xs text-slate-400 mt-0.5">{resolvedDim.label}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateAmbientDimming(
                        { manualOverrideDim: null },
                        true,
                        'Switched wall back to Auto schedule'
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      ambientCfg.manualOverrideDim == null
                        ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                        : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
                    }`}
                  >
                    Auto Schedule
                  </button>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <Moon className="w-4 h-4 text-slate-400 shrink-0" />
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
                        `Wall brightness set to ${brightness}%`
                      );
                    }}
                    onTouchEnd={(e) => {
                      const brightness = Number((e.target as HTMLInputElement).value);
                      updateAmbientDimming(
                        { manualOverrideDim: 100 - brightness },
                        true,
                        `Wall brightness set to ${brightness}%`
                      );
                    }}
                    aria-label="Wall screen brightness"
                    className="flex-1 accent-sky-400 h-2 cursor-pointer"
                  />
                  <Sun className="w-4 h-4 text-amber-300 shrink-0" />
                  <span className="text-xs font-mono text-sky-300 w-10 text-right shrink-0">
                    {100 - resolvedDim.dimPercent}%
                  </span>
                </div>
              </section>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2: QUICK SETTINGS (NO MORE FIDDLY WALL EDITING)               */}
        {/* ================================================================= */}
        {activeTab === 'settings' && (
          <div className="space-y-4">
            {!config ? (
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 flex items-center justify-center gap-2 text-sm text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
                <span>Loading Lumina Home settings...</span>
              </div>
            ) : (
              <>
                {/* Smarter Day / Evening / Night Auto-Dimming Schedule */}
                <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold text-white">Auto-Dimming Schedule</h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Automatically softens wall brightness across Day, Evening, and Night.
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
                            e.target.checked ? 'Auto-dimming schedule enabled' : 'Auto-dimming disabled'
                          )
                        }
                        className="sr-only peer"
                      />
                      <div className="w-12 h-7 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-sky-500" />
                    </label>
                  </div>

                  {ambientCfg.enabled && (
                    <div className="space-y-3 pt-2 border-t border-slate-800">
                      {/* Day Row */}
                      <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                            <Sun className="w-3.5 h-3.5 text-amber-300" />
                            <span>Day Start</span>
                          </span>
                          <input
                            type="time"
                            value={ambientCfg.dayStartTime}
                            onChange={(e) => updateAmbientDimming({ dayStartTime: e.target.value })}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                          />
                        </div>
                        <div className="flex items-center gap-2.5 text-xs text-slate-400">
                          <span className="w-20 shrink-0">Brightness</span>
                          <input
                            type="range"
                            min={20}
                            max={100}
                            step={5}
                            value={100 - ambientCfg.dayDim}
                            onChange={(e) => updateAmbientDimming({ dayDim: 100 - Number(e.target.value) })}
                            className="flex-1 accent-amber-400"
                          />
                          <span className="font-mono text-slate-200 w-10 text-right">
                            {100 - ambientCfg.dayDim}%
                          </span>
                        </div>
                      </div>

                      {/* Evening Row */}
                      <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-orange-200 flex items-center gap-1.5">
                            <Sunset className="w-3.5 h-3.5 text-orange-400" />
                            <span>Evening Start</span>
                          </span>
                          <input
                            type="time"
                            value={ambientCfg.eveningStartTime}
                            onChange={(e) => updateAmbientDimming({ eveningStartTime: e.target.value })}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                          />
                        </div>
                        <div className="flex items-center gap-2.5 text-xs text-slate-400">
                          <span className="w-20 shrink-0">Brightness</span>
                          <input
                            type="range"
                            min={20}
                            max={100}
                            step={5}
                            value={100 - ambientCfg.eveningDim}
                            onChange={(e) => updateAmbientDimming({ eveningDim: 100 - Number(e.target.value) })}
                            className="flex-1 accent-orange-400"
                          />
                          <span className="font-mono text-slate-200 w-10 text-right">
                            {100 - ambientCfg.eveningDim}%
                          </span>
                        </div>
                      </div>

                      {/* Night Row */}
                      <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-indigo-200 flex items-center gap-1.5">
                            <Moon className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Night Start</span>
                          </span>
                          <input
                            type="time"
                            value={ambientCfg.nightStartTime}
                            onChange={(e) => updateAmbientDimming({ nightStartTime: e.target.value })}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                          />
                        </div>
                        <div className="flex items-center gap-2.5 text-xs text-slate-400">
                          <span className="w-20 shrink-0">Brightness</span>
                          <input
                            type="range"
                            min={15}
                            max={100}
                            step={5}
                            value={100 - ambientCfg.nightDim}
                            onChange={(e) => updateAmbientDimming({ nightDim: 100 - Number(e.target.value) })}
                            className="flex-1 accent-indigo-400"
                          />
                          <span className="font-mono text-slate-200 w-10 text-right">
                            {100 - ambientCfg.nightDim}%
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          saveUpdatedConfig(
                            { ...config, ambientDimming: { ...ambientCfg, manualOverrideDim: null } },
                            'Saved auto-dimming schedule to wall display'
                          )
                        }
                        disabled={savingSettings}
                        className="w-full min-h-[44px] rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {savingSettings ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Save className="w-4 h-4" />
                        )}
                        <span>Save Brightness Schedule</span>
                      </button>
                    </div>
                  )}
                </section>

                {/* Screen Saver & Home Display Toggles */}
                <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-5 space-y-4">
                  <h2 className="text-sm font-bold text-white">Home &amp; Navigation Quick Toggles</h2>

                  {/* Idle Timeout Chips */}
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-slate-300 block">
                      Screen Saver Idle Timeout
                    </span>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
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
                                  : `Screen Saver set to ${opt.mins} min`
                              )
                            }
                            className={`min-h-[40px] rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                              active
                                ? 'bg-sky-500 text-slate-950 border-sky-300'
                                : 'bg-slate-950/70 hover:bg-slate-800 text-slate-300 border-slate-800'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick Switch Rows */}
                  <div className="divide-y divide-slate-800 pt-1">
                    {[
                      {
                        label: 'Floating Now Playing Bar on Home',
                        desc: 'Appears only while Music Assistant is playing',
                        checked: config.homeAssistant?.showNowPlayingBar !== false,
                        onToggle: (val: boolean) =>
                          saveUpdatedConfig(
                            {
                              ...config,
                              homeAssistant: {
                                ...(config.homeAssistant || { enabled: true, url: 'http://homeassistant.local:8123' }),
                                showNowPlayingBar: val,
                              },
                            },
                            val ? 'Live Now Playing bar enabled' : 'Live Now Playing bar hidden'
                          ),
                      },
                      {
                        label: 'Home Assistant Tab',
                        desc: 'Show in bottom navigation bar',
                        checked: config.homeAssistant?.enabled !== false,
                        onToggle: (val: boolean) =>
                          saveUpdatedConfig(
                            {
                              ...config,
                              homeAssistant: {
                                ...(config.homeAssistant || { enabled: true, url: 'http://homeassistant.local:8123' }),
                                enabled: val,
                              },
                            },
                            val ? 'Home Assistant tab shown' : 'Home Assistant tab hidden'
                          ),
                      },
                      {
                        label: 'Music Assistant Tab',
                        desc: 'Show in bottom navigation bar',
                        checked: config.homeAssistant?.musicAssistantEnabled !== false,
                        onToggle: (val: boolean) =>
                          saveUpdatedConfig(
                            {
                              ...config,
                              homeAssistant: {
                                ...(config.homeAssistant || { enabled: true, url: 'http://homeassistant.local:8123' }),
                                musicAssistantEnabled: val,
                              },
                            },
                            val ? 'Music Assistant tab shown' : 'Music Assistant tab hidden'
                          ),
                      },
                      {
                        label: 'Advent Calendar Tab',
                        desc: 'Show seasonal Advent screen',
                        checked: config.advent?.enabled === true,
                        onToggle: (val: boolean) =>
                          saveUpdatedConfig(
                            {
                              ...config,
                              advent: {
                                ...(config.advent || {
                                  enabled: false,
                                  doorOrder: 'shuffled',
                                  enableAnimations: true,
                                  enableSoundEffects: true,
                                  parentPreviewMode: false,
                                  openedYear: new Date().getFullYear(),
                                  openedDoors: [],
                                }),
                                enabled: val,
                              },
                            },
                            val ? 'Advent tab shown' : 'Advent tab hidden'
                          ),
                      },
                    ].map((row) => (
                      <div key={row.label} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-white">{row.label}</p>
                          <p className="text-xs text-slate-400">{row.desc}</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={row.checked}
                            onChange={(e) => row.onToggle(e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-500" />
                        </label>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Open Full Settings Right on Phone */}
                <a
                  href="/admin"
                  className="w-full min-h-[52px] px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open Full Lumina Settings on This Phone</span>
                </a>
              </>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 3: RASPBERRY PI LOCAL KEYBOARD                                */}
        {/* ================================================================= */}
        {activeTab === 'keyboard' && (
          <div className="space-y-4">
            {/* Pi Display Server & OS Keyboard Status */}
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 font-mono text-slate-200 uppercase">
                    {loadingStatus ? 'Checking...' : status?.displayServer || 'Unknown'}
                  </span>
                  {status?.hasTyper ? (
                    <span className="text-emerald-300 font-medium">
                      Keystroke ready ({status.typerTool})
                    </span>
                  ) : (
                    <span className="text-amber-300 font-medium">Pi input tools needed</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleToggleOsk}
                  disabled={busyAction !== null}
                  className="min-h-[40px] px-3.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {busyAction === 'osk' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Monitor className="w-3.5 h-3.5" />
                  )}
                  <span>{status?.oskRunning ? 'Hide Pi OS Keyboard' : 'Show Pi OS Keyboard'}</span>
                </button>
              </div>

              {needsPiKeyTools && status && (
                <div className="pt-3 border-t border-slate-800 space-y-2.5">
                  <p className="text-xs text-amber-200/90 leading-relaxed">
                    Install the Raspberry Pi input tools once so typing from your phone reaches every login box:
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-emerald-300 overflow-x-auto whitespace-nowrap">
                      {status.installCommand}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyCommand}
                      className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
                      title="Copy command"
                    >
                      {copiedInstall ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {status.canAutoInstall && (
                    <button
                      type="button"
                      onClick={handleInstallTools}
                      disabled={busyAction !== null}
                      className="w-full min-h-[42px] px-4 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {busyAction === 'install' ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      <span>1-Tap Install Pi Input Tools</span>
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* Quick Login Helper */}
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-5 space-y-4">
              <div>
                <h2 className="text-sm font-bold text-white">Quick Login Helper</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Tap the username box on the Pi screen, send your username (+ Tab), then send your password (+ Enter). Cleared immediately after sending.
                </p>
              </div>

              {/* Username Row */}
              <div className="space-y-1.5">
                <label htmlFor="remote-username" className="text-xs font-semibold text-slate-300">
                  Username / Email
                </label>
                <div className="flex gap-2">
                  <input
                    id="remote-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter or paste username"
                    autoComplete="off"
                    autoCapitalize="none"
                    className="flex-1 min-h-[46px] px-3.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
                  />
                  <button
                    type="button"
                    disabled={!username || busyAction !== null}
                    onClick={() => sendText(username, 'Tab', 'user', () => setUsername(''))}
                    className="min-h-[46px] px-4 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send + Tab</span>
                  </button>
                </div>
              </div>

              {/* Password Row */}
              <div className="space-y-1.5">
                <label htmlFor="remote-password" className="text-xs font-semibold text-slate-300">
                  Password
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      id="remote-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter or paste password"
                      autoComplete="off"
                      className="w-full min-h-[46px] pl-3.5 pr-11 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={!password || busyAction !== null}
                    onClick={() => sendText(password, 'Return', 'pass', () => setPassword(''))}
                    className="min-h-[46px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <CornerDownLeft className="w-3.5 h-3.5" />
                    <span>Send + Enter</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Free Text & Tactile Control Keys */}
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-5 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="remote-free-text" className="text-xs font-semibold text-slate-300">
                  Type Any Text
                </label>
                <div className="flex gap-2">
                  <input
                    id="remote-free-text"
                    type="text"
                    value={freeText}
                    onChange={(e) => setFreeText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && freeText) {
                        e.preventDefault();
                        void sendText(freeText, undefined, 'free', () => setFreeText(''));
                      }
                    }}
                    placeholder="Type text to send directly to Pi..."
                    className="flex-1 min-h-[46px] px-3.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
                  />
                  <button
                    type="button"
                    disabled={!freeText || busyAction !== null}
                    onClick={() => sendText(freeText, undefined, 'free', () => setFreeText(''))}
                    className="min-h-[46px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-40 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Send className="w-3.5 h-3.5 text-sky-400" />
                    <span>Type</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => sendKey('Tab', 'Tab')}
                  disabled={busyAction !== null}
                  className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white cursor-pointer"
                >
                  Tab
                </button>
                <button
                  type="button"
                  onClick={() => sendKey('Shift_Tab', 'Shift+Tab')}
                  disabled={busyAction !== null}
                  className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white cursor-pointer"
                >
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => sendKey('BackSpace', 'Backspace')}
                  disabled={busyAction !== null}
                  className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-rose-200 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Delete className="w-4 h-4" />
                  <span>Del</span>
                </button>
                <button
                  type="button"
                  onClick={() => sendKey('clear_field', 'Clear Field')}
                  disabled={busyAction !== null}
                  className="min-h-[44px] rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs font-bold text-rose-200 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
                <button
                  type="button"
                  onClick={() => sendKey('Escape', 'Escape')}
                  disabled={busyAction !== null}
                  className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  Esc
                </button>
                <button
                  type="button"
                  onClick={() => sendKey('Return', 'Enter')}
                  disabled={busyAction !== null}
                  className="min-h-[44px] rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <CornerDownLeft className="w-3.5 h-3.5" />
                  <span>Enter</span>
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => sendKey('Left', 'Left')}
                  disabled={busyAction !== null}
                  aria-label="Left arrow"
                  className="min-h-[42px] rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 flex items-center justify-center text-slate-200 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => sendKey('Up', 'Up')}
                  disabled={busyAction !== null}
                  aria-label="Up arrow"
                  className="min-h-[42px] rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 flex items-center justify-center text-slate-200 cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => sendKey('Down', 'Down')}
                  disabled={busyAction !== null}
                  aria-label="Down arrow"
                  className="min-h-[42px] rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 flex items-center justify-center text-slate-200 cursor-pointer"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => sendKey('Right', 'Right')}
                  disabled={busyAction !== null}
                  aria-label="Right arrow"
                  className="min-h-[42px] rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 flex items-center justify-center text-slate-200 cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
