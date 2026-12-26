import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { AppConfig, HomeAssistantConfig } from '../../types/config';
import {
  DEFAULT_HOME_ASSISTANT_URL,
  HA_IFRAME_CONFIG_SNIPPET,
  resolveHomeAssistantIframeUrl,
} from '../../utils/homeAssistantUrl';
import { generateQrDataUrl } from '../../utils/qrCode';
import {
  Home,
  RefreshCw,
  Settings,
  HelpCircle,
  ChevronRight,
  ChevronLeft,
  Copy,
  Check,
  AlertTriangle,
  X,
  Loader2,
  Sliders,
  Keyboard,
  Smartphone,
  Download,
  Monitor,
  CheckCircle2,
} from 'lucide-react';

interface HomeAssistantScreenProps {
  config: AppConfig;
  onOpenSettings?: () => void;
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

export const HomeAssistantScreen: React.FC<HomeAssistantScreenProps> = ({
  config,
  onOpenSettings,
}) => {
  const haConfig: HomeAssistantConfig = useMemo(
    () => ({
      enabled: config.homeAssistant?.enabled !== false,
      url: config.homeAssistant?.url || DEFAULT_HOME_ASSISTANT_URL,
      shortcuts: config.homeAssistant?.shortcuts || [],
    }),
    [config.homeAssistant]
  );

  const [activeShortcutId, setActiveShortcutId] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isBarCollapsed, setIsBarCollapsed] = useState<boolean>(false);
  const [showSetupTip, setShowSetupTip] = useState<boolean>(false);
  const [showKeyboardMenu, setShowKeyboardMenu] = useState<boolean>(false);
  const [copiedSnippet, setCopiedSnippet] = useState<boolean>(false);
  const [copiedRemoteUrl, setCopiedRemoteUrl] = useState<boolean>(false);
  const [copiedInstallCmd, setCopiedInstallCmd] = useState<boolean>(false);
  const [dismissedMixedBanner, setDismissedMixedBanner] = useState<boolean>(false);

  // Pi Keyboard / Local Wi-Fi Typing Popover State
  const [piStatus, setPiStatus] = useState<PiKeyboardStatusResponse | null>(null);
  const [loadingPiStatus, setLoadingPiStatus] = useState<boolean>(false);
  const [remoteQrUrl, setRemoteQrUrl] = useState<string>('');
  const [piActionBusy, setPiActionBusy] = useState<string | null>(null);
  const [piNotice, setPiNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const shortcuts = haConfig.shortcuts || [];

  // Clear active shortcut if it was removed in Settings
  useEffect(() => {
    if (activeShortcutId && !shortcuts.some((s) => s.id === activeShortcutId)) {
      setActiveShortcutId(null);
    }
  }, [activeShortcutId, shortcuts]);

  const activeShortcut = useMemo(
    () => shortcuts.find((s) => s.id === activeShortcutId) || null,
    [shortcuts, activeShortcutId]
  );

  const resolved = useMemo(
    () => resolveHomeAssistantIframeUrl(haConfig.url, activeShortcut?.path),
    [haConfig.url, activeShortcut?.path]
  );

  const iframeSrc = resolved.valid ? resolved.normalizedUrl : '';

  // Detect mixed-content (HTTPS host embedding HTTP local Home Assistant)
  const isMixedContentWarning =
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    iframeSrc.startsWith('http://');

  // Show brief loading indicator on URL or manual reload change, with safe timeout fallback
  useEffect(() => {
    if (!iframeSrc) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    const fallbackTimer = window.setTimeout(() => {
      setIsLoading(false);
    }, 4500);
    return () => window.clearTimeout(fallbackTimer);
  }, [iframeSrc, reloadNonce]);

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
              width: 180,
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

  // Load status & QR whenever Keyboard popover is opened
  useEffect(() => {
    if (showKeyboardMenu) {
      setPiNotice(null);
      fetchPiKeyboardStatus();
    }
  }, [showKeyboardMenu, fetchPiKeyboardStatus]);

  // Escape closes popovers
  useEffect(() => {
    if (!showSetupTip && !showKeyboardMenu) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowSetupTip(false);
        setShowKeyboardMenu(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showSetupTip, showKeyboardMenu]);

  const handleGoHome = () => {
    setActiveShortcutId(null);
    setReloadNonce((n) => n + 1);
  };

  const handleReload = () => {
    setReloadNonce((n) => n + 1);
  };

  const handleSelectShortcut = (shortcutId: string) => {
    if (shortcutId === activeShortcutId) {
      setReloadNonce((n) => n + 1);
    } else {
      setActiveShortcutId(shortcutId);
    }
  };

  const handleCopySnippet = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(HA_IFRAME_CONFIG_SNIPPET);
      }
      setCopiedSnippet(true);
      window.setTimeout(() => setCopiedSnippet(false), 2200);
    } catch {
      setCopiedSnippet(false);
    }
  };

  const effectiveRemoteUrl =
    piStatus?.remoteUrl ||
    (typeof window !== 'undefined' ? `${window.location.origin}/remote` : 'http://localhost:3000/remote');

  const handleCopyText = async (
    value: string,
    setter: React.Dispatch<React.SetStateAction<boolean>>
  ) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value);
      }
      setter(true);
      window.setTimeout(() => setter(false), 2000);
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
    setShowKeyboardMenu(false);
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

  // Prevent tapping keyboard controls from blurring the focused field inside Home Assistant / Music Assistant
  const preserveIframeFocus = (e: React.SyntheticEvent) => {
    e.preventDefault();
  };

  return (
    <div className="relative w-full h-full bg-[#090d16] text-white overflow-hidden select-none">
      {/* Main Full-Bleed Embedded Home Assistant View */}
      {resolved.valid ? (
        <iframe
          key={`${iframeSrc}::${reloadNonce}`}
          src={iframeSrc}
          title="Home Assistant"
          referrerPolicy="no-referrer"
          allow="fullscreen; microphone; camera; geolocation"
          onLoad={() => setIsLoading(false)}
          className="w-full h-full border-0 bg-[#090d16]"
        />
      ) : (
        /* Clear Invalid URL Recovery State */
        <div className="w-full h-full flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-slate-900 border border-slate-800 p-6 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-300 mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-white">Invalid Home Assistant URL</h2>
            <p className="text-sm text-slate-400 mt-1.5">
              {resolved.error || 'Update your Home Assistant address in Settings to load your dashboards.'}
            </p>
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="mt-5 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-4 h-4" />
                <span>Open Home Assistant Settings</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Subtle Non-Blocking Loading Indicator */}
      {resolved.valid && isLoading && (
        <div className="pointer-events-none absolute top-4 left-4 z-20 flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-slate-950/85 backdrop-blur-md border border-white/15 shadow-xl text-xs font-medium text-sky-200">
          <Loader2 className="w-4 h-4 animate-spin text-sky-400 shrink-0" />
          <span className="truncate max-w-[260px]">Connecting to {iframeSrc}</span>
        </div>
      )}

      {/* Slim Collapsible Floating Controls Bar (Top Right) */}
      <div className="absolute top-3 right-3 z-30 flex items-center">
        {isBarCollapsed ? (
          <button
            type="button"
            onClick={() => setIsBarCollapsed(false)}
            aria-label="Expand Home Assistant Controls"
            title="Show Home Assistant Controls"
            className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl bg-slate-950/80 hover:bg-slate-900/95 backdrop-blur-md border border-white/20 text-sky-300 hover:text-white shadow-xl flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <Sliders className="w-4 h-4" />
          </button>
        ) : (
          <div className="flex items-center gap-1 p-1.5 rounded-2xl bg-slate-950/85 backdrop-blur-md border border-white/15 shadow-2xl max-w-[94vw]">
            {/* Back to Home Assistant Root */}
            <button
              type="button"
              onClick={handleGoHome}
              title="Back to Home Assistant Overview"
              aria-label="Back to Home Assistant Overview"
              className={`min-w-[40px] min-h-[40px] px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
                activeShortcutId === null
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/35'
                  : 'text-slate-200 hover:text-white hover:bg-white/10'
              }`}
            >
              <Home className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Home</span>
            </button>

            {/* Optional Custom Dashboard Shortcuts */}
            {shortcuts.length > 0 && (
              <div className="flex items-center gap-1 pl-1 ml-0.5 border-l border-white/15 overflow-x-auto scrollbar-none max-w-[40vw]">
                {shortcuts.map((shortcut) => {
                  const isActive = activeShortcutId === shortcut.id;
                  return (
                    <button
                      key={shortcut.id}
                      type="button"
                      onClick={() => handleSelectShortcut(shortcut.id)}
                      title={`Switch to ${shortcut.label} (${shortcut.path})`}
                      className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-sky-500 text-slate-950 font-bold shadow-sm'
                          : 'text-slate-200 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {shortcut.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="h-5 w-px bg-white/15 mx-0.5 shrink-0" aria-hidden="true" />

            {/* Pi Keyboard & Local Wi-Fi Typing Popover Trigger */}
            <button
              type="button"
              onMouseDown={preserveIframeFocus}
              onPointerDown={preserveIframeFocus}
              onClick={() => {
                setShowSetupTip(false);
                setShowKeyboardMenu((prev) => !prev);
              }}
              title="Pi Keyboard & Type from Phone/PC"
              aria-label="Pi Keyboard and Local Wi-Fi Typing"
              className={`min-w-[40px] min-h-[40px] px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
                showKeyboardMenu
                  ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/45'
                  : 'text-slate-200 hover:text-white hover:bg-white/10'
              }`}
            >
              <Keyboard className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">Type</span>
            </button>

            {/* Reload Frame */}
            <button
              type="button"
              onClick={handleReload}
              title="Reload Home Assistant"
              aria-label="Reload Home Assistant"
              className="min-w-[40px] min-h-[40px] rounded-xl text-slate-200 hover:text-white hover:bg-white/10 flex items-center justify-center transition-all active:scale-95 cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-sky-400' : ''}`} />
            </button>

            {/* Built-in Setup Tip Toggle */}
            <button
              type="button"
              onClick={() => {
                setShowKeyboardMenu(false);
                setShowSetupTip((prev) => !prev);
              }}
              title="Home Assistant Embed Setup Tip"
              aria-label="Home Assistant Embed Setup Tip"
              className={`min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center transition-all active:scale-95 cursor-pointer shrink-0 ${
                showSetupTip
                  ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                  : 'text-slate-200 hover:text-white hover:bg-white/10'
              }`}
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {/* Open Home Assistant Settings */}
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                title="Home Assistant Settings"
                aria-label="Home Assistant Settings"
                className="min-w-[40px] min-h-[40px] rounded-xl text-slate-200 hover:text-white hover:bg-white/10 flex items-center justify-center transition-all active:scale-95 cursor-pointer shrink-0"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}

            {/* Collapse Controls Bar */}
            <button
              type="button"
              onClick={() => {
                setShowSetupTip(false);
                setShowKeyboardMenu(false);
                setIsBarCollapsed(true);
              }}
              title="Minimize Controls Bar"
              aria-label="Minimize Controls Bar"
              className="min-w-[36px] min-h-[40px] rounded-xl text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition-all active:scale-95 cursor-pointer shrink-0"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Pi System Keyboard & Local Wi-Fi Typing Popover */}
      {showKeyboardMenu && (
        <div
          role="dialog"
          aria-label="Pi Keyboard and Local Wi-Fi Typing"
          onMouseDown={preserveIframeFocus}
          className="absolute top-20 right-3 z-40 w-[min(430px,calc(100vw-24px))] max-h-[calc(100vh-140px)] overflow-y-auto rounded-2xl bg-slate-950/95 backdrop-blur-xl border border-slate-700/85 p-5 shadow-2xl text-left"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-emerald-400 shrink-0" />
                <h3 className="text-sm font-bold text-white">Type into Login Fields</h3>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Tap a field first, then use the Pi keyboard or your phone/PC on local Wi-Fi.
              </p>
            </div>
            <button
              type="button"
              onMouseDown={preserveIframeFocus}
              onClick={() => setShowKeyboardMenu(false)}
              aria-label="Close keyboard menu"
              className="min-w-[36px] min-h-[36px] rounded-lg text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Primary On-Pi Typing Actions */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onMouseDown={preserveIframeFocus}
              onPointerDown={preserveIframeFocus}
              onClick={handleTogglePiOsKeyboard}
              disabled={piActionBusy !== null}
              className="min-h-[48px] px-3.5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {piActionBusy === 'toggle' ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Monitor className="w-4 h-4 shrink-0" />
              )}
              <span>
                {piStatus?.oskRunning ? 'Hide Pi OS Keyboard' : 'Show Pi OS Keyboard'}
              </span>
            </button>

            <button
              type="button"
              onMouseDown={preserveIframeFocus}
              onPointerDown={preserveIframeFocus}
              onClick={handleOpenOnScreenSystemKeyboard}
              className="min-h-[48px] px-3.5 py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-100 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Keyboard className="w-4 h-4 text-sky-300 shrink-0" />
              <span>On-Screen System Keys</span>
            </button>
          </div>

          {/* Action Feedback Banner */}
          {piNotice && (
            <div
              className={`mt-3 px-3 py-2 rounded-xl text-xs flex items-center gap-2 border ${
                piNotice.type === 'ok'
                  ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                  : 'bg-amber-500/15 border-amber-400/35 text-amber-200'
              }`}
            >
              {piNotice.type === 'ok' ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-400" />
              )}
              <span>{piNotice.text}</span>
            </div>
          )}

          {/* Local Wi-Fi Phone / Laptop Companion Section */}
          <div className="mt-4 rounded-xl bg-slate-900/90 border border-slate-800 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Smartphone className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Type from Phone or Computer (Local Wi-Fi Only)</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
              Scan this code or open the address below on any device on the same home Wi-Fi to type or paste credentials directly into the Pi.
            </p>

            <div className="mt-3 flex items-center gap-3.5">
              {remoteQrUrl ? (
                <div className="p-1.5 bg-white rounded-xl shrink-0 shadow-md">
                  <img
                    src={remoteQrUrl}
                    alt="QR code for local Pi Remote Keyboard"
                    className="w-24 h-24 block rounded-md"
                  />
                </div>
              ) : (
                <div className="w-24 h-24 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-center shrink-0">
                  <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-2">
                <div className="px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 font-mono text-xs text-sky-300 break-all select-all">
                  {effectiveRemoteUrl}
                </div>
                <button
                  type="button"
                  onMouseDown={preserveIframeFocus}
                  onClick={() => handleCopyText(effectiveRemoteUrl, setCopiedRemoteUrl)}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-100 transition-colors cursor-pointer"
                >
                  {copiedRemoteUrl ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied URL</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-sky-300" />
                      <span>Copy Address</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Detected Pi Display Server & Optional 1-Tap Tool Setup */}
          <div className="mt-3.5 rounded-xl bg-slate-900/60 border border-slate-800/90 p-3">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-slate-400 font-medium">
                Pi Session:{' '}
                <span className="font-mono text-slate-200 uppercase">
                  {loadingPiStatus ? 'Detecting...' : piStatus?.displayServer || 'Unknown'}
                </span>
              </span>
              <span className="font-mono text-slate-400">
                {piStatus?.typerTool
                  ? `Keystroke: ${piStatus.typerTool}`
                  : 'Keystroke tool missing'}
              </span>
            </div>

            {piStatus && (!piStatus.hasTyper || !piStatus.hasOsk) && (
              <div className="mt-2.5 pt-2.5 border-t border-slate-800 space-y-2">
                <p className="text-[11px] text-amber-200/90 leading-relaxed">
                  Install the lightweight Raspberry Pi input tools once so OS keyboard &amp; phone typing work in every frame:
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[11px] text-emerald-300 overflow-x-auto whitespace-nowrap">
                    {piStatus.installCommand}
                  </code>
                  <button
                    type="button"
                    onMouseDown={preserveIframeFocus}
                    onClick={() => handleCopyText(piStatus.installCommand, setCopiedInstallCmd)}
                    title="Copy install command"
                    className="min-w-[34px] min-h-[34px] rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
                  >
                    {copiedInstallCmd ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {piStatus.canAutoInstall && (
                  <button
                    type="button"
                    onMouseDown={preserveIframeFocus}
                    onClick={handleInstallPiTools}
                    disabled={piActionBusy !== null}
                    className="w-full min-h-[38px] px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {piActionBusy === 'install' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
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
      )}

      {/* Built-in Home Assistant Setup & Troubleshooting Tip Popover */}
      {showSetupTip && (
        <div
          role="dialog"
          aria-label="Home Assistant Embed Setup Tip"
          className="absolute top-20 right-3 z-40 w-[min(430px,calc(100vw-24px))] rounded-2xl bg-slate-950/95 backdrop-blur-xl border border-slate-700/80 p-5 shadow-2xl text-left"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white">Home Assistant Tips</h3>
              <p className="text-xs text-slate-400 mt-1">
                Active URL: <span className="font-mono text-sky-300 break-all">{iframeSrc || haConfig.url}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowSetupTip(false)}
              aria-label="Close setup tip"
              className="min-w-[36px] min-h-[36px] rounded-lg text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 space-y-2.5 text-xs text-slate-300 leading-relaxed">
            <p>
              <span className="font-semibold text-white">Allow embedding:</span> In Home Assistant, enable iframe embedding under{' '}
              <span className="text-sky-300 font-medium">Settings → System → Network</span> (older versions used{' '}
              <code className="text-amber-300 font-mono">use_x_frame_options: false</code>).
            </p>
            <p>
              <span className="font-semibold text-white">Music Assistant 401 error?</span> Home Assistant Ingress add-ons use cross-site cookies that browsers block inside frames. Add a{' '}
              <span className="text-emerald-300 font-medium">Music Assistant</span> shortcut in Settings pointing directly to{' '}
              <code className="text-emerald-300 font-mono">:8095</code> (enable the Music Assistant web server port in its add-on settings).
            </p>
          </div>

          <div className="mt-3 rounded-xl bg-slate-900 border border-slate-800 p-3 flex items-start justify-between gap-3">
            <pre className="text-xs font-mono text-emerald-300 leading-relaxed overflow-x-auto">
              {HA_IFRAME_CONFIG_SNIPPET}
            </pre>
            <button
              type="button"
              onClick={handleCopySnippet}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedSnippet ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-sky-300" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          {isMixedContentWarning && (
            <div className="mt-3 rounded-xl bg-amber-500/10 border border-amber-400/30 p-3 text-xs text-amber-200 leading-relaxed">
              This browser preview is using <span className="font-mono">https://</span>, so browsers block embedded{' '}
              <span className="font-mono">http://</span> local addresses here. On your local Raspberry Pi display (or with an HTTPS Home Assistant URL), it loads directly.
            </div>
          )}

          <div className="mt-4 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleReload}
              className="min-h-[40px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Reload Now
            </button>
            {onOpenSettings && (
              <button
                type="button"
                onClick={() => {
                  setShowSetupTip(false);
                  onOpenSettings();
                }}
                className="min-h-[40px] px-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                Edit URL &amp; Shortcuts
              </button>
            )}
          </div>
        </div>
      )}

      {/* Subtle Dismissible Notice Only When Viewed Over HTTPS Targeting HTTP Local HA */}
      {resolved.valid && isMixedContentWarning && !dismissedMixedBanner && !showSetupTip && !showKeyboardMenu && (
        <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-30 rounded-2xl bg-slate-950/92 backdrop-blur-md border border-amber-400/35 px-4 py-3 shadow-2xl flex items-start justify-between gap-3">
          <div className="text-xs text-slate-200 leading-relaxed">
            <span className="font-semibold text-amber-300">Local HTTP address on an HTTPS preview.</span>{' '}
            Your Raspberry Pi will load <span className="font-mono text-sky-300">{haConfig.url}</span> directly on your local network.{' '}
            <button
              type="button"
              onClick={() => setShowSetupTip(true)}
              className="underline text-sky-300 hover:text-sky-200 font-semibold cursor-pointer"
            >
              Setup tip
            </button>
          </div>
          <button
            type="button"
            onClick={() => setDismissedMixedBanner(true)}
            aria-label="Dismiss notice"
            className="min-w-[32px] min-h-[32px] rounded-lg text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

