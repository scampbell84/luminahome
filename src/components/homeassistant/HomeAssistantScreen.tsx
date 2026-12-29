import React, { useState, useEffect, useMemo } from 'react';
import { AppConfig } from '../../types/config';
import {
  DEFAULT_HOME_ASSISTANT_URL,
  DEFAULT_MUSIC_ASSISTANT_URL,
  deriveMusicAssistantUrl,
  validateHomeAssistantBaseUrl,
} from '../../utils/homeAssistantUrl';
import {
  Settings,
  AlertTriangle,
  X,
  Loader2,
} from 'lucide-react';

interface HomeAssistantScreenProps {
  config: AppConfig;
  mode?: 'home-assistant' | 'music-assistant';
  reloadSignal?: number;
  onOpenSettings?: () => void;
}

export const HomeAssistantScreen: React.FC<HomeAssistantScreenProps> = ({
  config,
  mode = 'home-assistant',
  reloadSignal = 0,
  onOpenSettings,
}) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [dismissedMixedBanner, setDismissedMixedBanner] = useState<boolean>(false);

  const isMusicAssistant = mode === 'music-assistant';
  const title = isMusicAssistant ? 'Music Assistant' : 'Home Assistant';

  const targetUrl = useMemo(() => {
    const haBaseUrl = config.homeAssistant?.url || DEFAULT_HOME_ASSISTANT_URL;
    if (isMusicAssistant) {
      return (
        config.homeAssistant?.musicAssistantUrl?.trim() ||
        deriveMusicAssistantUrl(haBaseUrl) ||
        DEFAULT_MUSIC_ASSISTANT_URL
      );
    }
    return haBaseUrl;
  }, [config.homeAssistant?.url, config.homeAssistant?.musicAssistantUrl, isMusicAssistant]);

  const resolved = useMemo(
    () => validateHomeAssistantBaseUrl(targetUrl),
    [targetUrl]
  );

  const iframeSrc = resolved.valid ? resolved.normalizedUrl : '';

  // Detect mixed-content (HTTPS host embedding HTTP local service)
  const isMixedContentWarning =
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    iframeSrc.startsWith('http://');

  // Show brief loading indicator on URL change or external reload signal, with safe timeout fallback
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
  }, [iframeSrc, reloadSignal]);

  return (
    <div className="relative w-full h-full bg-[#090d16] text-white overflow-hidden select-none">
      {/* Main Full-Bleed Embedded View (no floating overlay bar) */}
      {resolved.valid ? (
        <iframe
          key={`${iframeSrc}::${reloadSignal}`}
          src={iframeSrc}
          title={title}
          referrerPolicy="no-referrer"
          allow="fullscreen; microphone; camera; geolocation; autoplay"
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
            <h2 className="text-lg font-bold text-white">Invalid {title} URL</h2>
            <p className="text-sm text-slate-400 mt-1.5">
              {resolved.error || `Update your ${title} address in Settings to load this view.`}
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

      {/* Subtle Dismissible Notice Only When Viewed Over HTTPS Targeting HTTP Local Service */}
      {resolved.valid && isMixedContentWarning && !dismissedMixedBanner && (
        <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-30 rounded-2xl bg-slate-950/92 backdrop-blur-md border border-amber-400/35 px-4 py-3 shadow-2xl flex items-start justify-between gap-3">
          <div className="text-xs text-slate-200 leading-relaxed">
            <span className="font-semibold text-amber-300">Local HTTP address on an HTTPS preview.</span>{' '}
            Your Raspberry Pi will load <span className="font-mono text-sky-300">{iframeSrc}</span> directly on your local network.
            {onOpenSettings && (
              <>
                {' '}
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="underline text-sky-300 hover:text-sky-200 font-semibold cursor-pointer"
                >
                  Open settings
                </button>
              </>
            )}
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
