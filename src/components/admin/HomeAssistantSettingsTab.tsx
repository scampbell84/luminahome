import React, { useState, useEffect, useCallback } from 'react';
import { HomeAssistantConfig } from '../../types/config';
import {
  DEFAULT_HOME_ASSISTANT_URL,
  DEFAULT_MUSIC_ASSISTANT_URL,
  HA_IFRAME_CONFIG_SNIPPET,
  validateHomeAssistantBaseUrl,
  deriveMusicAssistantUrl,
} from '../../utils/homeAssistantUrl';
import { generateQrDataUrl } from '../../utils/qrCode';
import {
  Home,
  Music,
  Globe,
  RotateCcw,
  Copy,
  Check,
  AlertCircle,
  CheckCircle2,
  Info,
  Keyboard,
  Smartphone,
  Monitor,
  Download,
  Loader2,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  Key,
  Radio,
} from 'lucide-react';

interface HomeAssistantSettingsTabProps {
  homeAssistantConfig: HomeAssistantConfig;
  onUpdateHomeAssistantConfig: (
    updater: (prev: HomeAssistantConfig) => HomeAssistantConfig
  ) => void;
  onOpenHomeAssistant?: () => void;
  onOpenMusicAssistant?: () => void;
}

interface PiKeyboardStatusResponse {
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

export const HomeAssistantSettingsTab: React.FC<HomeAssistantSettingsTabProps> = ({
  homeAssistantConfig,
  onUpdateHomeAssistantConfig,
  onOpenHomeAssistant,
  onOpenMusicAssistant,
}) => {
  const [copiedSnippet, setCopiedSnippet] = useState<boolean>(false);
  const [copiedRemoteUrl, setCopiedRemoteUrl] = useState<boolean>(false);
  const [copiedInstallCmd, setCopiedInstallCmd] = useState<boolean>(false);

  // Moved "Type" (Pi Keyboard & Local Wi-Fi Typing) State
  const [piStatus, setPiStatus] = useState<PiKeyboardStatusResponse | null>(null);
  const [loadingPiStatus, setLoadingPiStatus] = useState<boolean>(true);
  const [remoteQrUrl, setRemoteQrUrl] = useState<string>('');
  const [piActionBusy, setPiActionBusy] = useState<string | null>(null);
  const [piNotice, setPiNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [testingNowPlaying, setTestingNowPlaying] = useState<boolean>(false);
  const [nowPlayingTestResult, setNowPlayingTestResult] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const musicAssistantEnabled = homeAssistantConfig.musicAssistantEnabled !== false;
  const showNowPlayingBar = homeAssistantConfig.showNowPlayingBar !== false;
  const musicAssistantUrl =
    homeAssistantConfig.musicAssistantUrl ||
    deriveMusicAssistantUrl(homeAssistantConfig.url) ||
    DEFAULT_MUSIC_ASSISTANT_URL;

  const urlValidation = validateHomeAssistantBaseUrl(homeAssistantConfig.url);
  const maUrlValidation = validateHomeAssistantBaseUrl(musicAssistantUrl);

  const fetchPiKeyboardStatus = useCallback(async () => {
    setLoadingPiStatus(true);
    try {
      const res = await fetch('/api/system/keyboard/status');
      if (res.ok) {
        const data = await res.json();
        if (data.ok) {
          setPiStatus(data);
          const urlToEncode =
            data.remoteUrl ||
            (typeof window !== 'undefined' ? `${window.location.origin}/remote` : '');
          if (urlToEncode) {
            const qr = await generateQrDataUrl(urlToEncode, {
              width: 200,
              margin: 2,
              darkColor: '#0f172a',
              lightColor: '#ffffff',
            });
            setRemoteQrUrl(qr);
          }
        }
      }
    } catch {
      // Non-fatal fallback
    } finally {
      setLoadingPiStatus(false);
    }
  }, []);

  useEffect(() => {
    fetchPiKeyboardStatus();
  }, [fetchPiKeyboardStatus]);

  const effectiveRemoteUrl =
    piStatus?.remoteUrl ||
    (typeof window !== 'undefined'
      ? `${window.location.origin}/remote`
      : 'http://localhost:3000/remote');

  const handleCopyText = async (
    value: string,
    setter: React.Dispatch<React.SetStateAction<boolean>>
  ) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value);
      }
      setter(true);
      window.setTimeout(() => setter(false), 2200);
    } catch {
      setter(false);
    }
  };

  const handleTogglePiOsKeyboard = async () => {
    setPiActionBusy('toggle');
    setPiNotice(null);
    try {
      const res = await fetch('/api/system/keyboard/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle' }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setPiNotice({
          type: 'err',
          text: data.error || 'Could not toggle Pi OS keyboard.',
        });
      } else {
        setPiNotice({
          type: 'ok',
          text: data.visible
            ? `OS keyboard opened (${data.tool || 'system'}).`
            : 'OS keyboard hidden.',
        });
        fetchPiKeyboardStatus();
      }
    } catch {
      setPiNotice({ type: 'err', text: 'Could not reach Pi keyboard service.' });
    } finally {
      setPiActionBusy(null);
    }
  };

  const handleOpenOnScreenSystemKeyboard = () => {
    window.dispatchEvent(new CustomEvent('lumina:open-system-keyboard'));
  };

  const handleInstallPiTools = async () => {
    setPiActionBusy('install');
    setPiNotice(null);
    try {
      const res = await fetch('/api/system/keyboard/install', {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setPiNotice({
          type: 'err',
          text: data.error || 'Auto-install needs SSH — copy the command below.',
        });
      } else {
        setPiNotice({
          type: 'ok',
          text: data.message || 'Pi keyboard tools installed!',
        });
        fetchPiKeyboardStatus();
      }
    } catch {
      setPiNotice({ type: 'err', text: 'Install failed — run the SSH command below.' });
    } finally {
      setPiActionBusy(null);
    }
  };

  const handleTestMusicAssistantNowPlaying = async () => {
    setTestingNowPlaying(true);
    setNowPlayingTestResult(null);
    try {
      const res = await fetch('/api/music-assistant/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          url: homeAssistantConfig.musicAssistantUrl || musicAssistantUrl,
          token: homeAssistantConfig.musicAssistantToken || '',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.available) {
        if (data.authRequired) {
          setNowPlayingTestResult({
            type: 'err',
            text: 'Music Assistant requires an Access Token (401). Open Music Assistant → Settings → Profile → Security, create a Long-Lived Access Token, paste it above, and click Save Changes.',
          });
        } else {
          setNowPlayingTestResult({
            type: 'err',
            text: data.error || 'Could not reach Music Assistant on port 8095. Check the URL and ensure Music Assistant is running on the same network.',
          });
        }
      } else if (data.isPlaying) {
        setNowPlayingTestResult({
          type: 'ok',
          text: `Connected · Playing "${data.title || 'Active Stream'}"${data.artist ? ` — ${data.artist}` : ''} on ${data.playerName || 'Music Assistant'}.`,
        });
      } else if (data.state === 'paused' && data.title) {
        setNowPlayingTestResult({
          type: 'ok',
          text: `Connected (${data.playerCount ?? 1} players) · "${data.title}" is currently paused — press Play to see the floating bar on Home.`,
        });
      } else {
        setNowPlayingTestResult({
          type: 'ok',
          text: `Connected to Music Assistant (${data.playerCount ?? 0} players found). Nothing is playing right now — start music to show the floating bar.`,
        });
      }
    } catch {
      setNowPlayingTestResult({
        type: 'err',
        text: 'Could not query the local Music Assistant bridge.',
      });
    } finally {
      setTestingNowPlaying(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Header Banner */}
      <div className="hig-content-surface rounded-[20px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-sky-400/15 border border-sky-300/25 flex items-center justify-center text-sky-300 shrink-0">
            <Home className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white tracking-tight">Home Assistant &amp; Music Assistant</h3>
            <p className="text-sm text-white/55 mt-0.5">
              Full-screen access to your Home Assistant dashboards and Music Assistant directly from the dock.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {homeAssistantConfig.enabled && onOpenHomeAssistant && (
            <button
              type="button"
              onClick={onOpenHomeAssistant}
              className="min-h-[44px] px-4 rounded-full bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Open Home Assistant
            </button>
          )}
          {musicAssistantEnabled && onOpenMusicAssistant && (
            <button
              type="button"
              onClick={onOpenMusicAssistant}
              className="min-h-[44px] px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/[0.1] text-white font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Open Music Assistant
            </button>
          )}
        </div>
      </div>

      {/* Home Assistant Configuration */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-white">
              Show Home Assistant in Bottom Menu Bar
            </h3>
            <p className="text-sm text-slate-400 mt-0.5">
              Enabled by default. Tap the active tab again (or the bottom tray Refresh icon) anytime to reload Home Assistant.
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={homeAssistantConfig.enabled}
              onChange={(e) =>
                onUpdateHomeAssistantConfig((prev) => ({
                  ...prev,
                  enabled: e.target.checked,
                }))
              }
              className="sr-only peer"
            />
            <div className="w-12 h-7 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-sky-500" />
          </label>
        </div>

        <div className="border-t border-slate-800 pt-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="ha-base-url" className="text-base font-semibold text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-sky-400" />
              <span>Home Assistant URL</span>
            </label>
            <button
              type="button"
              onClick={() =>
                onUpdateHomeAssistantConfig((prev) => ({
                  ...prev,
                  url: DEFAULT_HOME_ASSISTANT_URL,
                }))
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Default</span>
            </button>
          </div>

          <input
            id="ha-base-url"
            type="url"
            value={homeAssistantConfig.url}
            onChange={(e) =>
              onUpdateHomeAssistantConfig((prev) => ({
                ...prev,
                url: e.target.value,
              }))
            }
            placeholder={DEFAULT_HOME_ASSISTANT_URL}
            className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-950 border text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition-colors ${
              urlValidation.valid
                ? 'border-slate-700 focus:border-sky-400 focus:ring-sky-500/25'
                : 'border-rose-500/70 focus:border-rose-400 focus:ring-rose-500/25'
            }`}
          />

          {urlValidation.valid ? (
            <div className="flex items-center gap-2 text-xs text-emerald-400">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Valid address · Loads <span className="font-mono text-emerald-300">{urlValidation.normalizedUrl}</span>
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-rose-400">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{urlValidation.error}</span>
            </div>
          )}

          <p className="text-xs text-slate-400">
            Examples: <code className="text-slate-300 font-mono">http://homeassistant.local:8123</code>,{' '}
            <code className="text-slate-300 font-mono">http://192.168.1.50:8123</code>, or your HTTPS Nabu Casa / reverse proxy URL. Remember to click <strong>Save Changes</strong> at the top when finished.
          </p>
        </div>
      </div>

      {/* Music Assistant Bottom Bar Tab & URL */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
              <Music className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">
                Show Music Assistant in Bottom Menu Bar
              </h3>
              <p className="text-sm text-slate-400 mt-0.5">
                Dedicated full-screen Music Assistant tab in the bottom navigation bar connecting directly to port 8095 to avoid Home Assistant Ingress 401 errors.
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={musicAssistantEnabled}
              onChange={(e) =>
                onUpdateHomeAssistantConfig((prev) => ({
                  ...prev,
                  musicAssistantEnabled: e.target.checked,
                }))
              }
              className="sr-only peer"
            />
            <div className="w-12 h-7 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-500" />
          </label>
        </div>

        <div className="border-t border-slate-800 pt-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="ma-base-url" className="text-base font-semibold text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-400" />
              <span>Music Assistant URL</span>
            </label>
            <button
              type="button"
              onClick={() =>
                onUpdateHomeAssistantConfig((prev) => ({
                  ...prev,
                  musicAssistantUrl: deriveMusicAssistantUrl(prev.url || DEFAULT_HOME_ASSISTANT_URL),
                }))
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Match HA Host (:8095)</span>
            </button>
          </div>

          <input
            id="ma-base-url"
            type="url"
            value={homeAssistantConfig.musicAssistantUrl ?? musicAssistantUrl}
            onChange={(e) =>
              onUpdateHomeAssistantConfig((prev) => ({
                ...prev,
                musicAssistantUrl: e.target.value,
              }))
            }
            placeholder={DEFAULT_MUSIC_ASSISTANT_URL}
            className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-950 border text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition-colors ${
              maUrlValidation.valid
                ? 'border-slate-700 focus:border-emerald-400 focus:ring-emerald-500/25'
                : 'border-rose-500/70 focus:border-rose-400 focus:ring-rose-500/25'
            }`}
          />

          {maUrlValidation.valid ? (
            <div className="flex items-center gap-2 text-xs text-emerald-400">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Valid address · Loads <span className="font-mono text-emerald-300">{maUrlValidation.normalizedUrl}</span>
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-rose-400">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{maUrlValidation.error}</span>
            </div>
          )}
        </div>

        {/* Floating Live Now Playing Bar on Home Dashboard */}
        <div className="border-t border-slate-800 pt-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
                <Radio className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">
                  Show Floating Live Now Playing Bar on Home Screen
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Appears gently at the bottom of the Home dashboard only while music is actively playing in Music Assistant, with album art and quick playback controls.
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={showNowPlayingBar}
                onChange={(e) =>
                  onUpdateHomeAssistantConfig((prev) => ({
                    ...prev,
                    showNowPlayingBar: e.target.checked,
                  }))
                }
                className="sr-only peer"
              />
              <div className="w-12 h-7 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-500" />
            </label>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="ma-api-token" className="text-sm font-semibold text-white flex items-center gap-2">
                <Key className="w-4 h-4 text-emerald-400" />
                <span>Music Assistant Access Token (Optional)</span>
              </label>
              <button
                type="button"
                onClick={handleTestMusicAssistantNowPlaying}
                disabled={testingNowPlaying}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-emerald-200 transition-colors cursor-pointer disabled:opacity-60"
              >
                {testingNowPlaying ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Radio className="w-3.5 h-3.5 text-emerald-400" />
                )}
                <span>Test Live Now Playing</span>
              </button>
            </div>

            <input
              id="ma-api-token"
              type="password"
              value={homeAssistantConfig.musicAssistantToken || ''}
              onChange={(e) =>
                onUpdateHomeAssistantConfig((prev) => ({
                  ...prev,
                  musicAssistantToken: e.target.value,
                }))
              }
              placeholder="Leave blank if Music Assistant allows local LAN API access"
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/25 text-sm font-mono text-white placeholder-slate-500 focus:outline-none transition-colors"
            />
            <p className="text-xs text-slate-400">
              Required on Music Assistant v2.7+ (which shows a Sign In screen): open Music Assistant → <strong className="text-slate-300">Settings → Profile → Security</strong>, create a <strong className="text-slate-300">Long-Lived Access Token</strong>, paste it here, and click <strong className="text-slate-300">Save Changes</strong>.
            </p>

            {nowPlayingTestResult && (
              <div
                className={`px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-2 border ${
                  nowPlayingTestResult.type === 'ok'
                    ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                    : 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                }`}
              >
                {nowPlayingTestResult.type === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                )}
                <span>{nowPlayingTestResult.text}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Moved "Type" Section: Pi Keyboard & Local Wi-Fi Typing Companion */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">
                Type into Login Fields (Pi OS Keyboard &amp; Local Wi-Fi Typing)
              </h3>
              <p className="text-sm text-slate-400 mt-0.5">
                Use the bottom system tray keyboard icon right inside Home Assistant or Music Assistant, toggle the native Raspberry Pi OS keyboard, or type/paste credentials from any phone or computer on your local Wi-Fi.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchPiKeyboardStatus}
            disabled={loadingPiStatus}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingPiStatus ? 'animate-spin text-sky-400' : ''}`} />
            <span>Refresh Status</span>
          </button>
        </div>

        {/* Primary On-Pi Keyboard Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleTogglePiOsKeyboard}
            disabled={piActionBusy !== null}
            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {piActionBusy === 'toggle' ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Monitor className="w-4 h-4 shrink-0" />
            )}
            <span>
              {piStatus?.oskRunning ? 'Hide Pi OS Keyboard Overlay' : 'Show Pi OS Keyboard Overlay'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleOpenOnScreenSystemKeyboard}
            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-100 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Keyboard className="w-4 h-4 text-sky-300 shrink-0" />
            <span>Open On-Screen System Keyboard</span>
          </button>
        </div>

        {/* Action Feedback Banner */}
        {piNotice && (
          <div
            className={`px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-2 border ${
              piNotice.type === 'ok'
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                : 'bg-amber-500/15 border-amber-400/35 text-amber-200'
            }`}
          >
            {piNotice.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
            )}
            <span>{piNotice.text}</span>
          </div>
        )}

        {/* Local Wi-Fi Phone / Laptop Companion Card */}
        <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Smartphone className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Local Wi-Fi Phone Companion (Remote, Quick Settings &amp; Keyboard)</span>
          </div>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Scan this QR code or open the address below on your phone or laptop on the same home Wi-Fi to switch wall views, trigger Screen Saver or Party Mode, adjust auto-dimming and quick settings, or type into login boxes without touching the wall screen.
          </p>

          <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
            {remoteQrUrl ? (
              <div className="p-2 bg-white rounded-xl shrink-0 shadow-md">
                <img
                  src={remoteQrUrl}
                  alt="QR code for local Wi-Fi Phone Companion"
                  className="w-28 h-28 block rounded-md"
                />
              </div>
            ) : (
              <div className="w-28 h-28 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-center shrink-0">
                <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
              </div>
            )}

            <div className="min-w-0 flex-1 space-y-3 w-full">
              <div className="px-3 py-2.5 rounded-lg bg-slate-900 border border-slate-800 font-mono text-sm text-sky-300 break-all select-all">
                {effectiveRemoteUrl}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyText(effectiveRemoteUrl, setCopiedRemoteUrl)}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-100 transition-colors cursor-pointer"
                >
                  {copiedRemoteUrl ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied Address</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-sky-300" />
                      <span>Copy Address</span>
                    </>
                  )}
                </button>

                <a
                  href="/remote"
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-xs font-semibold text-emerald-200 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Phone Companion</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Detected Pi Display Server & 1-Tap Tool Setup */}
        <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-400 font-medium">
              Detected Pi Session:{' '}
              <span className="font-mono text-slate-100 uppercase font-semibold">
                {loadingPiStatus ? 'Detecting...' : piStatus?.displayServer || 'Unknown'}
              </span>
            </span>
            <span className="font-mono text-slate-400">
              {piStatus?.typerTool
                ? `Keystroke tool: ${piStatus.typerTool}`
                : 'Keystroke tool not installed yet'}
              {piStatus?.oskTool ? ` · OSK: ${piStatus.oskTool}` : ''}
            </span>
          </div>

          {piStatus && (!piStatus.hasTyper || !piStatus.hasOsk) && (
            <div className="pt-3 border-t border-slate-800 space-y-2.5">
              <p className="text-xs text-amber-200/90 leading-relaxed">
                Install the lightweight Raspberry Pi input tools once so OS keyboard &amp; phone typing work inside every embedded frame:
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 font-mono text-xs text-emerald-300 overflow-x-auto whitespace-nowrap">
                  {piStatus.installCommand}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopyText(piStatus.installCommand, setCopiedInstallCmd)}
                  title="Copy install command"
                  className="min-w-[38px] min-h-[38px] rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
                >
                  {copiedInstallCmd ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              {piStatus.canAutoInstall && (
                <button
                  type="button"
                  onClick={handleInstallPiTools}
                  disabled={piActionBusy !== null}
                  className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {piActionBusy === 'install' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>
                    {piActionBusy === 'install'
                      ? 'Installing Pi Tools...'
                      : '1-Tap Install Pi Input Tools'}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Built-in Home Assistant Setup & Music Assistant Guide */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-white">
              Setup Tips (Embedding &amp; Music Assistant)
            </h3>
            <p className="text-sm text-slate-400">
              <strong className="text-slate-200">Allowing iframes:</strong> In current versions of Home Assistant, toggle iframe embedding under{' '}
              <span className="text-sky-300 font-medium">Settings → System → Network</span> (older installations used the{' '}
              <code className="text-amber-300 font-mono">configuration.yaml</code> snippet below).
            </p>
            <p className="text-sm text-slate-400">
              <strong className="text-slate-200">Music Assistant port 8095:</strong> Connecting directly to port <code className="text-emerald-300 font-mono">8095</code> avoids Home Assistant Ingress 401 cookie blocks. Make sure the web server port is exposed in Music Assistant’s add-on Network settings.
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 flex items-start justify-between gap-4">
          <pre className="text-sm font-mono text-emerald-300 leading-relaxed overflow-x-auto">
            {HA_IFRAME_CONFIG_SNIPPET}
          </pre>
          <button
            type="button"
            onClick={() => handleCopyText(HA_IFRAME_CONFIG_SNIPPET, setCopiedSnippet)}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedSnippet ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-sky-300" />
                <span>Copy YAML</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
