import React, { useState, useEffect, useMemo, useRef } from 'react';
import { AppConfig, CountdownItem } from '../../types/config';
import { 
  Plane, 
  Gift, 
  Sun, 
  Trophy, 
  PartyPopper, 
  Heart, 
  Sparkles, 
  Repeat, 
  Clock, 
  Calendar,
  Cake,
  GraduationCap,
  Rocket,
  Flame,
  CheckCircle2
} from 'lucide-react';
import { getCountdownIconTone, JEWEL_TONES } from '../../utils/iconTones';

interface CountdownWidgetProps {
  config: AppConfig['countdown'];
  onUpdateItems?: (items: CountdownItem[]) => void;
}

interface CalculatedCountdown {
  item: CountdownItem;
  effectiveTarget: Date;
  days: number;
  daysRemaining: number;
  hours: number;
  minutes: number;
  seconds: number;
  isToday: boolean;
  isExpiredPast: boolean;
  needsAnnualRollOver: boolean;
  nextYearDateStr?: string;
}

function parseEventDate(dateStr: string) {
  if (!dateStr) {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth(), day: d.getDate(), hour: 0, minute: 0, hasTime: false };
  }
  // Matches YYYY-MM-DD or YYYY-MM-DDTHH:mm or ISO
  const m = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
  if (m) {
    return {
      year: parseInt(m[1], 10),
      month: parseInt(m[2], 10) - 1, // 0-indexed
      day: parseInt(m[3], 10),
      hour: m[4] !== undefined ? parseInt(m[4], 10) : 0,
      minute: m[5] !== undefined ? parseInt(m[5], 10) : 0,
      hasTime: m[4] !== undefined,
    };
  }
  const d = new Date(dateStr);
  return {
    year: d.getFullYear(),
    month: d.getMonth(),
    day: d.getDate(),
    hour: d.getHours(),
    minute: d.getMinutes(),
    hasTime: false,
  };
}

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '';
  const parsed = parseEventDate(dateStr);
  const d = new Date(parsed.year, parsed.month, parsed.day);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export const CountdownWidget: React.FC<CountdownWidgetProps> = ({ config, onUpdateItems }) => {
  // Normalize items from config (backwards compatibility with single countdown config)
  const normalizedItems = useMemo<CountdownItem[]>(() => {
    if (config.items && Array.isArray(config.items) && config.items.length > 0) {
      return config.items;
    }
    if (config.title && config.targetDate) {
      return [
        {
          id: 'countdown-primary',
          title: config.title,
          targetDate: config.targetDate,
          icon: config.icon || 'plane',
          annual: config.annual || false,
        },
      ];
    }
    return [];
  }, [config.items, config.title, config.targetDate, config.icon, config.annual]);

  const [activeItems, setActiveItems] = useState<CountdownItem[]>(normalizedItems);
  const lastSavedRef = useRef<string>('');

  useEffect(() => {
    setActiveItems(normalizedItems);
  }, [normalizedItems]);

  const [now, setNow] = useState<Date>(new Date());

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Compute countdown calculations for each item
  const calculations = useMemo<CalculatedCountdown[]>(() => {
    return activeItems.map((item) => {
      const parsed = parseEventDate(item.targetDate);
      let effectiveTarget: Date;
      let isToday = false;
      let isExpiredPast = false;
      let needsAnnualRollOver = false;
      let nextYearDateStr: string | undefined;

      const pad = (n: number) => String(n).padStart(2, '0');

      if (item.annual) {
        // Annual recurring event
        const thisYearTarget = new Date(now.getFullYear(), parsed.month, parsed.day, parsed.hour, parsed.minute, 0);
        const endOfThisYearTargetDay = new Date(now.getFullYear(), parsed.month, parsed.day, 23, 59, 59, 999);

        if (now.getTime() > endOfThisYearTargetDay.getTime()) {
          // This year's event has passed! Roll over to next year
          const nextYear = now.getFullYear() + 1;
          effectiveTarget = new Date(nextYear, parsed.month, parsed.day, parsed.hour, parsed.minute, 0);
          needsAnnualRollOver = true;
          // Format date string pointing to next year (date-only)
          nextYearDateStr = `${nextYear}-${pad(parsed.month + 1)}-${pad(parsed.day)}`;
        } else if (
          now.getFullYear() === thisYearTarget.getFullYear() &&
          now.getMonth() === thisYearTarget.getMonth() &&
          now.getDate() === thisYearTarget.getDate()
        ) {
          // It's the event day! Entire day is treated as Today
          effectiveTarget = thisYearTarget;
          isToday = true;
        } else {
          // Upcoming later this year
          effectiveTarget = thisYearTarget;
        }
      } else {
        // Non-annual one-time countdown
        const target = new Date(parsed.year, parsed.month, parsed.day, parsed.hour, parsed.minute, 0);
        const endOfTargetDay = new Date(parsed.year, parsed.month, parsed.day, 23, 59, 59, 999);

        if (now.getTime() > endOfTargetDay.getTime()) {
          // Once that day passes, item should be removed
          isExpiredPast = true;
          effectiveTarget = target;
        } else if (
          now.getFullYear() === target.getFullYear() &&
          now.getMonth() === target.getMonth() &&
          now.getDate() === target.getDate()
        ) {
          // Event day is today!
          effectiveTarget = target;
          isToday = true;
        } else {
          // Future event
          effectiveTarget = target;
        }
      }

      // Calculate time remaining (exact breakdown for full mode)
      const difference = effectiveTarget.getTime() - now.getTime();
      let days = 0;
      let hours = 0;
      let minutes = 0;
      let seconds = 0;

      if (difference > 0 && !isToday) {
        days = Math.floor(difference / (1000 * 60 * 60 * 24));
        hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        seconds = Math.floor((difference % (1000 * 60)) / 1000);
      }

      // Calculate rounded-up full calendar days remaining for 'days' display mode.
      // Always round up to the closest number of full days remaining so if an event is tomorrow,
      // it cleanly shows 1 day remaining (rather than 0 days).
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      const targetDayStart = new Date(effectiveTarget.getFullYear(), effectiveTarget.getMonth(), effectiveTarget.getDate(), 0, 0, 0, 0);
      const calendarDiffDays = Math.round((targetDayStart.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24));
      const daysRemaining = isToday ? 0 : Math.max(1, calendarDiffDays);

      return {
        item,
        effectiveTarget,
        days,
        daysRemaining,
        hours,
        minutes,
        seconds,
        isToday,
        isExpiredPast,
        needsAnnualRollOver,
        nextYearDateStr,
      };
    });
  }, [activeItems, now]);

  // Synchronize expired items and annual roll-overs
  useEffect(() => {
    const expiredCount = calculations.filter((c) => c.isExpiredPast).length;
    const rolloverCount = calculations.filter((c) => c.needsAnnualRollOver).length;

    if (expiredCount === 0 && rolloverCount === 0) {
      return;
    }

    // Build updated items list:
    // 1. Remove expired non-annual items
    // 2. Advance annual items that passed to their next year date
    const updated: CountdownItem[] = [];
    for (const c of calculations) {
      if (c.isExpiredPast && !c.item.annual) {
        // Skip expired non-annual item (it is removed)
        continue;
      }
      if (c.needsAnnualRollOver && c.nextYearDateStr) {
        updated.push({
          ...c.item,
          targetDate: c.nextYearDateStr,
        });
      } else {
        updated.push(c.item);
      }
    }

    const jsonKey = JSON.stringify(updated);
    if (jsonKey === lastSavedRef.current) {
      return;
    }
    lastSavedRef.current = jsonKey;
    setActiveItems(updated);

    if (onUpdateItems) {
      onUpdateItems(updated);
    } else {
      // Save directly to backend
      fetch('/api/config')
        .then((res) => res.json())
        .then((currentConfig) => {
          if (currentConfig && currentConfig.countdown) {
            const newConfig = {
              ...currentConfig,
              countdown: {
                ...currentConfig.countdown,
                items: updated,
              },
            };
            fetch('/api/config', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(newConfig),
            }).catch(() => {});
          }
        })
        .catch(() => {});
    }
  }, [calculations, onUpdateItems]);

  const renderIcon = (iconName?: string, className = 'w-4 h-4') => {
    switch (iconName) {
      case 'plane':
        return <Plane className={className} />;
      case 'gift':
        return <Gift className={className} />;
      case 'cake':
        return <Cake className={className} />;
      case 'party':
        return <PartyPopper className={className} />;
      case 'sun':
        return <Sun className={className} />;
      case 'trophy':
        return <Trophy className={className} />;
      case 'heart':
        return <Heart className={className} />;
      case 'graduation':
        return <GraduationCap className={className} />;
      case 'rocket':
        return <Rocket className={className} />;
      case 'flame':
        return <Flame className={className} />;
      default:
        return <Sparkles className={className} />;
    }
  };

  const pad = (n: number) => String(n).padStart(2, '0');

  // Filter out expired items for render
  const visibleCalculations = calculations.filter((c) => !c.isExpiredPast);

  // Sort countdown events chronologically from closest to furthest away from today
  const sortedCalculations = useMemo(() => {
    return [...visibleCalculations].sort((a, b) => {
      // 1. Events happening Today always come first
      if (a.isToday && !b.isToday) return -1;
      if (!a.isToday && b.isToday) return 1;

      // 2. Sort by effective target timestamp (closest to furthest)
      const diff = a.effectiveTarget.getTime() - b.effectiveTarget.getTime();
      if (diff !== 0) return diff;

      // 3. Tie-breaker by remaining days
      if (a.daysRemaining !== b.daysRemaining) return a.daysRemaining - b.daysRemaining;

      // 4. Stable tie-breaker by title
      return (a.item.title || '').localeCompare(b.item.title || '');
    });
  }, [visibleCalculations]);

  if (sortedCalculations.length === 0) {
    return (
      <div className="hig-content-surface p-4 md:p-5 h-full min-h-0 flex flex-col text-white select-none text-kiosk-shadow">
        <div className="flex items-center gap-2.5 pb-3 mb-3 border-b border-white/10 shrink-0">
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${JEWEL_TONES.violet.badge}`}>
            <Clock className="w-3.5 h-3.5" />
          </div>
          <span className="text-[15px] font-semibold tracking-[-0.015em]">
            Countdowns
          </span>
        </div>
        <div className="flex-1 flex items-center justify-center text-center text-[13px] text-white/50">
          No active countdowns. Add milestones in Settings.
        </div>
      </div>
    );
  }

  // Single featured countdown card
  if (sortedCalculations.length === 1) {
    const single = sortedCalculations[0];
    const singleTone = single.isToday ? JEWEL_TONES.amber : getCountdownIconTone(single.item.icon);
    return (
      <div className="hig-content-surface p-4 md:p-5 h-full min-h-0 flex flex-col justify-between text-white select-none text-kiosk-shadow">
        <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${singleTone.badge}`}>
              {renderIcon(single.item.icon, 'w-[18px] h-[18px]')}
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-semibold tracking-[-0.015em] truncate block text-white">
                {single.item.title || 'Event Countdown'}
              </span>
              <span className="text-[12px] text-white/50 block">
                {formatDisplayDate(single.item.targetDate)}
                {single.item.annual ? ' · Annual' : ''}
              </span>
            </div>
          </div>
        </div>

        <div className="flex-1 flex flex-col justify-center">
          {single.isToday ? (
            <div className="py-4 px-4 rounded-xl bg-amber-400/15 border border-amber-400/35 text-center space-y-0.5">
              <div className="text-[16px] font-semibold text-amber-300">Today is the day</div>
              <p className="text-[12px] text-white/75">Enjoy every moment!</p>
            </div>
          ) : config.displayMode === 'full' ? (
            <div className="grid grid-cols-4 gap-2 text-center hig-tabular">
              <div className="bg-white/[0.06] rounded-xl py-2.5 px-1">
                <span className="text-xl md:text-2xl font-semibold tracking-tight text-white block">
                  {single.days}
                </span>
                <span className="text-[11px] text-white/55">Days</span>
              </div>

              <div className="bg-white/[0.06] rounded-xl py-2.5 px-1">
                <span className="text-xl md:text-2xl font-semibold tracking-tight text-white block">
                  {pad(single.hours)}
                </span>
                <span className="text-[11px] text-white/55">Hours</span>
              </div>

              <div className="bg-white/[0.06] rounded-xl py-2.5 px-1">
                <span className="text-xl md:text-2xl font-semibold tracking-tight text-white block">
                  {pad(single.minutes)}
                </span>
                <span className="text-[11px] text-white/55">Mins</span>
              </div>

              <div className="bg-white/[0.06] rounded-xl py-2.5 px-1">
                <span className="text-xl md:text-2xl font-semibold tracking-tight text-white/80 block">
                  {pad(single.seconds)}
                </span>
                <span className="text-[11px] text-white/55">Secs</span>
              </div>
            </div>
          ) : (
            <div className="flex items-baseline justify-between px-4 py-3.5 rounded-xl bg-white/[0.06] hig-tabular">
              <span className="text-[13px] text-white/65">Time remaining</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-semibold tracking-tight text-white">
                  {single.daysRemaining}
                </span>
                <span className="text-[13px] font-medium text-sky-300">
                  {single.daysRemaining === 1 ? 'day' : 'days'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Multiple items view: Calm hairline-divided list filling full cell height
  const todayItemsCount = sortedCalculations.filter((c) => c.isToday).length;

  return (
    <div className="hig-content-surface p-4 md:p-5 h-full min-h-0 text-white select-none text-kiosk-shadow flex flex-col">
      {/* Widget Header — matches Schedule & Events baseline */}
      <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${JEWEL_TONES.violet.badge}`}>
            <Clock className="w-3.5 h-3.5" />
          </div>
          <h3 className="text-[15px] font-semibold tracking-[-0.015em] text-white truncate">
            Countdowns
          </h3>
        </div>

        <span className="text-[12px] text-white/50 hig-tabular whitespace-nowrap shrink-0">
          {todayItemsCount > 0
            ? `${todayItemsCount} today · ${sortedCalculations.length} total`
            : `${sortedCalculations.length} upcoming`}
        </span>
      </div>

      {/* Scrollable Countdown List — expands smoothly to fill full card height */}
      <div className="flex-1 min-h-0 overflow-y-auto agenda-scroll pr-1 divide-y divide-white/[0.07]">
        {sortedCalculations.map((calc) => {
          const { item, days, daysRemaining, hours, minutes, seconds, isToday } = calc;
          const itemTone = getCountdownIconTone(item.icon);

          if (isToday) {
            return (
              <div
                key={item.id}
                className="py-2.5 px-2 rounded-xl bg-amber-400/12 border border-amber-400/20 flex items-center justify-between gap-3 my-1"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${JEWEL_TONES.amber.badge}`}>
                    {renderIcon(item.icon, 'w-[18px] h-[18px]')}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-[14px] font-semibold text-white truncate">
                      {item.title}
                    </h4>
                    <div className="text-[12px] text-amber-200/80 truncate">
                      {formatDisplayDate(item.targetDate)}
                      {item.annual ? ' · Annual' : ''}
                    </div>
                  </div>
                </div>

                <span className="text-[13px] font-semibold text-amber-300 shrink-0 pr-1">
                  Today
                </span>
              </div>
            );
          }

          return (
            <div
              key={item.id}
              className="py-2.5 px-1.5 flex items-center justify-between gap-3"
            >
              {/* Event Icon & Title */}
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${itemTone.badge}`}>
                  {renderIcon(item.icon, 'w-[18px] h-[18px]')}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-[14px] font-medium text-white truncate">
                    {item.title}
                  </h4>
                  <div className="text-[12px] text-white/50 truncate">
                    {formatDisplayDate(item.targetDate)}
                    {item.annual ? ' · Annual' : ''}
                  </div>
                </div>
              </div>

              {/* Tabular Countdown Readout */}
              {config.displayMode === 'full' ? (
                <div className="flex items-center gap-2 shrink-0 text-[12px] hig-tabular text-white/85">
                  <span className="font-semibold text-white">{days}d</span>
                  <span>{pad(hours)}h</span>
                  <span>{pad(minutes)}m</span>
                  <span className="text-white/55">{pad(seconds)}s</span>
                </div>
              ) : (
                <div className="text-right shrink-0 hig-tabular">
                  <span className="text-[16px] font-semibold text-white leading-none block">
                    {daysRemaining}
                  </span>
                  <span className="text-[11px] text-white/55 mt-0.5 block">
                    {daysRemaining === 1 ? 'day' : 'days'}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
