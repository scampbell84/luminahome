import React, { useState, useEffect, useMemo } from 'react';
import { AppConfig, HomeAssistantConfig } from '../../types/config';
import {
  DEFAULT_HOME_ASSISTANT_URL,
  HA_IFRAME_CONFIG_SNIPPET,
  resolveHomeAssistantIframeUrl,
} from '../../utils/homeAssistantUrl';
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
} from 'lucide-react';

interface HomeAssistantScreenProps {
  config: AppConfig;
  onOpenSettings?: () => void;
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
  const [copiedSnippet, setCopiedSnippet] = useState<boolean>(false);
  const [dismissedMixedBanner, setDismissedMixedBanner] = useState<boolean>(false);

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

  // Escape closes the setup tip popover
  useEffect(() => {
    if (!showSetupTip) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowSetupTip(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showSetupTip]);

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
          <div className="flex items-center gap-1 p-1.5 rounded-2xl bg-slate-950/85 backdrop-blur-md border border-white/15 shadow-2xl max-w-[92vw]">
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
              <div className="flex items-center gap-1 pl-1 ml-0.5 border-l border-white/15 overflow-x-auto scrollbar-none max-w-[46vw]">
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
              onClick={() => setShowSetupTip((prev) => !prev)}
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
                Edit URL & Shortcuts
              </button>
            )}
          </div>
        </div>
      )}

      {/* Subtle Dismissible Notice Only When Viewed Over HTTPS Targeting HTTP Local HA */}
      {resolved.valid && isMixedContentWarning && !dismissedMixedBanner && !showSetupTip && (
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
