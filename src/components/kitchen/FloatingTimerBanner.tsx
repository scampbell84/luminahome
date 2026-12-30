import React, { useState, useEffect, useRef } from 'react';
import { KitchenTimer } from '../../types/config';
import {
  formatDurationClock,
  getTimerRemainingSeconds,
  isTimerComplete,
  playKitchenTimerChime,
} from '../../utils/kitchenHelpers';
import { BellRing, Timer, X } from 'lucide-react';

interface FloatingTimerBannerProps {
  timers: KitchenTimer[];
  soundEnabled?: boolean;
  hideOnKitchenTab?: boolean;
  onOpenKitchen: () => void;
  onDismissTimer: (id: string) => void;
}

export const FloatingTimerBanner: React.FC<FloatingTimerBannerProps> = ({
  timers,
  soundEnabled = true,
  hideOnKitchenTab = false,
  onOpenKitchen,
  onDismissTimer,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const chimedIdsRef = useRef<Set<string>>(new Set());

  const activeTimers = timers.filter(
    (t) => t.status === 'running' || isTimerComplete(t, nowMs)
  );

  useEffect(() => {
    if (activeTimers.length === 0) return;
    setNowMs(Date.now());
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => window.clearInterval(interval);
  }, [activeTimers.length]);

  // Trigger a gentle chime once when a running timer reaches 0
  useEffect(() => {
    if (!soundEnabled) return;
    for (const timer of timers) {
      if (isTimerComplete(timer, nowMs) && !chimedIdsRef.current.has(timer.id)) {
        chimedIdsRef.current.add(timer.id);
        playKitchenTimerChime();
      } else if (!isTimerComplete(timer, nowMs) && chimedIdsRef.current.has(timer.id)) {
        chimedIdsRef.current.delete(timer.id);
      }
    }
  }, [timers, nowMs, soundEnabled]);

  if (activeTimers.length === 0) return null;

  // Pick the most urgent timer (ringing first, then soonest to finish)
  const sorted = [...activeTimers].sort((a, b) => {
    const aDone = isTimerComplete(a, nowMs) ? 0 : 1;
    const bDone = isTimerComplete(b, nowMs) ? 0 : 1;
    if (aDone !== bDone) return aDone - bDone;
    return getTimerRemainingSeconds(a, nowMs) - getTimerRemainingSeconds(b, nowMs);
  });

  const primary = sorted[0];
  const primaryDone = isTimerComplete(primary, nowMs);

  // When already viewing Kitchen tab, only show if a timer has completed so the user can dismiss it cleanly
  if (hideOnKitchenTab && !primaryDone) return null;

  const remaining = getTimerRemainingSeconds(primary, nowMs);
  const extraCount = sorted.length - 1;

  return (
    <div className="fixed top-4 right-5 z-50 flex items-center gap-2 hig-sheet-enter">
      <div
        className={`hig-liquid-glass rounded-full pl-3.5 pr-2 py-1.5 flex items-center gap-2.5 border ${
          primaryDone ? 'border-amber-300/50 bg-amber-950/75' : 'border-sky-300/30'
        }`}
      >
        <button
          type="button"
          onClick={onOpenKitchen}
          className="flex items-center gap-2.5 min-h-[36px] cursor-pointer text-left"
          title="Open Kitchen Timers"
        >
          {primaryDone ? (
            <BellRing className="w-4 h-4 text-amber-300 shrink-0" />
          ) : (
            <Timer className="w-4 h-4 text-sky-300 shrink-0" />
          )}
          <span className="text-[13px] font-medium text-white/90 max-w-[140px] truncate">
            {primary.label}
          </span>
          <span
            className={`text-[14px] font-semibold hig-tabular ${
              primaryDone ? 'text-amber-200' : 'text-sky-200'
            }`}
          >
            {primaryDone ? 'Done' : formatDurationClock(remaining)}
          </span>
          {extraCount > 0 && (
            <span className="text-[12px] text-white/55 hig-tabular">
              +{extraCount}
            </span>
          )}
        </button>

        {primaryDone && (
          <button
            type="button"
            onClick={() => onDismissTimer(primary.id)}
            className="min-h-[36px] min-w-[36px] rounded-full bg-amber-400/20 hover:bg-amber-400/35 text-amber-200 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Dismiss finished timer"
            title="Dismiss timer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
