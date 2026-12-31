import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { AppConfig, CalendarEvent, CalendarFeed } from '../../types/config';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  X,
  CalendarRange,
  LayoutGrid,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Plus,
  CheckSquare,
  Edit3,
  Search,
  Filter,
  Sparkles,
  FileText,
} from 'lucide-react';
import { CreateEventModal } from '../modals/CreateEventModal';
import { JEWEL_TONES } from '../../utils/iconTones';

interface BigCalendarViewProps {
  events: CalendarEvent[];
  feeds: CalendarFeed[];
  config?: AppConfig['calendar'];
  onRefresh?: () => void;
}

interface MonthCalendarDay {
  date: Date;
  dayNumber: number;
  month: number;
  year: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isPassed: boolean;
  dayIndexInWeek: number; // 0..6
  dateKey: string;
}

interface WeekEventSegment {
  event: CalendarEvent;
  startCol: number; // 0..6
  endCol: number;   // 0..6
  span: number;     // 1..7
  isStart: boolean;
  isEnd: boolean;
  track: number;
}

interface MonthCalendarWeek {
  weekIndex: number;
  startDate: Date;
  endDate: Date;
  days: MonthCalendarDay[];
  allDaySegments: WeekEventSegment[];
  maxTracks: number;
  timedEventsByDay: Record<number, CalendarEvent[]>;
}

interface MonthBlockData {
  key: string; // YYYY-MM
  year: number;
  month: number;
  monthName: string;
  monthTitle: string;
  isCurrentCalendarMonth: boolean;
  eventCount: number;
  weeks: MonthCalendarWeek[];
}

function getContrastColor(hexColor?: string): { text: string; isLight: boolean } {
  if (!hexColor) return { text: '#ffffff', isLight: false };
  let hex = hexColor.replace('#', '');
  if (hex.length === 3) {
    hex = hex.split('').map((c) => c + c).join('');
  }
  const r = parseInt(hex.substring(0, 2), 16) || 0;
  const g = parseInt(hex.substring(2, 4), 16) || 0;
  const b = parseInt(hex.substring(4, 6), 16) || 0;
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 155
    ? { text: '#0f172a', isLight: true }
    : { text: '#ffffff', isLight: false };
}

function parseLocalDate(dateStr: string, isEnd = false): Date {
  if (!dateStr) return new Date();
  const m = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}):(\d{2}))?/);
  if (m) {
    const year = parseInt(m[1], 10);
    const month = parseInt(m[2], 10) - 1;
    const day = parseInt(m[3], 10);
    if (m[4] !== undefined) {
      const hour = parseInt(m[4], 10);
      const min = parseInt(m[5], 10);
      const sec = parseInt(m[6], 10);
      return new Date(year, month, day, hour, min, sec);
    }
    return new Date(year, month, day, isEnd ? 23 : 0, isEnd ? 59 : 0, isEnd ? 59 : 0);
  }
  return new Date(dateStr);
}

function normalizeEventDates(ev: CalendarEvent) {
  let s: Date;
  let e: Date;

  if (ev.allDay) {
    s = parseLocalDate(ev.start, false);
    e = ev.end ? parseLocalDate(ev.end, true) : s;

    if (e.getTime() > s.getTime() && e.getHours() === 0 && e.getMinutes() === 0 && e.getSeconds() === 0) {
      e = new Date(e.getTime() - 1000);
    }
  } else {
    s = new Date(ev.start);
    e = ev.end ? new Date(ev.end) : new Date(s.getTime() + 60 * 60 * 1000);
  }

  const sMidnight = new Date(s.getFullYear(), s.getMonth(), s.getDate(), 0, 0, 0);
  const eMidnight = new Date(e.getFullYear(), e.getMonth(), e.getDate(), 0, 0, 0);
  const isMultiDay = eMidnight.getTime() > sMidnight.getTime();
  const isAllDayOrMultiDay = ev.allDay || isMultiDay;

  return {
    startDate: sMidnight,
    endDate: eMidnight,
    realStart: s,
    realEnd: e,
    isAllDayOrMultiDay,
    isMultiDay,
  };
}

function formatMonthKey(year: number, month: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

function toLocalISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function buildMonthBlock(
  year: number,
  month: number,
  activeEvents: CalendarEvent[],
  today: Date,
  startOfToday: Date,
  startOfWeekPreference: 'monday' | 'sunday'
): MonthBlockData {
  const firstDay = new Date(year, month, 1);
  const monthName = firstDay.toLocaleDateString(undefined, { month: 'long' });
  const monthTitle = `${monthName} ${year}`;
  const isCurrentCalendarMonth =
    year === today.getFullYear() && month === today.getMonth();

  const dayOfWeek = firstDay.getDay();
  const firstDayOfWeekIndex =
    startOfWeekPreference === 'monday' ? (dayOfWeek + 6) % 7 : dayOfWeek;
  const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();

  const calendarStartDate = new Date(year, month, 1 - firstDayOfWeekIndex);
  calendarStartDate.setHours(0, 0, 0, 0);

  const totalDaysNeeded = firstDayOfWeekIndex + daysInCurrentMonth;
  const numWeeks = Math.ceil(totalDaysNeeded / 7);

  const monthStartTime = new Date(year, month, 1, 0, 0, 0).getTime();
  const monthEndTime = new Date(year, month, daysInCurrentMonth, 23, 59, 59, 999).getTime();
  const uniqueMonthEventIds = new Set<string>();

  const weeks: MonthCalendarWeek[] = [];

  for (let w = 0; w < numWeeks; w++) {
    const days: MonthCalendarDay[] = [];
    for (let d = 0; d < 7; d++) {
      const dayDate = new Date(calendarStartDate);
      dayDate.setDate(calendarStartDate.getDate() + (w * 7 + d));
      dayDate.setHours(0, 0, 0, 0);

      const isCurrentMonth = dayDate.getMonth() === month;
      const isToday = dayDate.toDateString() === today.toDateString();
      const isPassed = dayDate.getTime() < startOfToday.getTime();
      const dateKey = toLocalISODate(dayDate);

      days.push({
        date: dayDate,
        dayNumber: dayDate.getDate(),
        month: dayDate.getMonth(),
        year: dayDate.getFullYear(),
        isCurrentMonth,
        isToday,
        isPassed,
        dayIndexInWeek: d,
        dateKey,
      });
    }

    const weekStartDate = days[0].date;
    const weekEndDate = days[6].date;

    const rawSegments: WeekEventSegment[] = [];
    const timedEventsByDay: Record<number, CalendarEvent[]> = {
      0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [],
    };

    for (const ev of activeEvents) {
      const { startDate, endDate, isAllDayOrMultiDay } = normalizeEventDates(ev);

      if (endDate.getTime() >= monthStartTime && startDate.getTime() <= monthEndTime) {
        uniqueMonthEventIds.add(ev.id);
      }

      if (endDate.getTime() >= weekStartDate.getTime() && startDate.getTime() <= weekEndDate.getTime()) {
        if (isAllDayOrMultiDay) {
          let startCol = 0;
          let endCol = 6;

          for (let i = 0; i < 7; i++) {
            if (startDate.getTime() <= days[i].date.getTime()) {
              startCol = i;
              break;
            }
          }
          if (startDate.getTime() < days[0].date.getTime()) {
            startCol = 0;
          }

          for (let i = 6; i >= 0; i--) {
            if (endDate.getTime() >= days[i].date.getTime()) {
              endCol = i;
              break;
            }
          }
          if (endDate.getTime() > days[6].date.getTime()) {
            endCol = 6;
          }

          const isStart = startDate.getTime() === days[startCol].date.getTime();
          const isEnd = endDate.getTime() === days[endCol].date.getTime();

          rawSegments.push({
            event: ev,
            startCol,
            endCol,
            span: endCol - startCol + 1,
            isStart,
            isEnd,
            track: 0,
          });
        } else {
          for (let i = 0; i < 7; i++) {
            if (startDate.getTime() === days[i].date.getTime()) {
              timedEventsByDay[i].push(ev);
              break;
            }
          }
        }
      }
    }

    for (let i = 0; i < 7; i++) {
      timedEventsByDay[i].sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
    }

    rawSegments.sort((a, b) => {
      if (a.startCol !== b.startCol) return a.startCol - b.startCol;
      return b.span - a.span;
    });

    const trackAssignments: boolean[][] = [];
    const packedSegments: WeekEventSegment[] = [];

    for (const seg of rawSegments) {
      let assignedTrack = -1;
      for (let t = 0; t < trackAssignments.length; t++) {
        let conflict = false;
        for (let col = seg.startCol; col <= seg.endCol; col++) {
          if (trackAssignments[t][col]) {
            conflict = true;
            break;
          }
        }
        if (!conflict) {
          assignedTrack = t;
          break;
        }
      }

      if (assignedTrack === -1) {
        assignedTrack = trackAssignments.length;
        trackAssignments.push(new Array(7).fill(false));
      }

      for (let col = seg.startCol; col <= seg.endCol; col++) {
        trackAssignments[assignedTrack][col] = true;
      }

      packedSegments.push({
        ...seg,
        track: assignedTrack,
      });
    }

    weeks.push({
      weekIndex: w,
      startDate: weekStartDate,
      endDate: weekEndDate,
      days,
      allDaySegments: packedSegments,
      maxTracks: Math.max(trackAssignments.length, 1),
      timedEventsByDay,
    });
  }

  return {
    key: formatMonthKey(year, month),
    year,
    month,
    monthName,
    monthTitle,
    isCurrentCalendarMonth,
    eventCount: uniqueMonthEventIds.size,
    weeks,
  };
}

export const BigCalendarView: React.FC<BigCalendarViewProps> = ({
  events,
  feeds,
  config,
  onRefresh,
}) => {
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month' | 'year'>('month');
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [selectedDayEvents, setSelectedDayEvents] = useState<{ dayDate: Date; events: CalendarEvent[] } | null>(null);
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [createModalDate, setCreateModalDate] = useState<string>('');
  const [createModalInitialMode, setCreateModalInitialMode] = useState<'event' | 'reminder'>('event');
  const [editingCalendarEvent, setEditingCalendarEvent] = useState<CalendarEvent | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeFeedIds, setActiveFeedIds] = useState<Set<string>>(
    () => new Set(feeds.map((f) => f.id))
  );
  const [isCalendarsOpen, setIsCalendarsOpen] = useState<boolean>(true);

  // Continuous scrollable month window relative to today (default: -3 months to +12 months)
  const [monthRangeOffsets, setMonthRangeOffsets] = useState<{ start: number; end: number }>({
    start: -3,
    end: 12,
  });

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const monthSectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const hasScrolledInitialMonthRef = useRef<boolean>(false);
  const isProgrammaticScrollRef = useRef<boolean>(false);
  const scrollResetTimerRef = useRef<number | null>(null);

  // Sync active feeds when feed list updates
  useEffect(() => {
    setActiveFeedIds((prev) => {
      if (prev.size === 0) return new Set(feeds.map((f) => f.id));
      const feedIdSet = new Set(feeds.map((f) => f.id));
      const next = new Set<string>();
      for (const id of prev) {
        if (feedIdSet.has(id)) next.add(id);
      }
      // Include any newly added feeds automatically
      for (const f of feeds) {
        if (!prev.has(f.id) && next.size === prev.size) {
          next.add(f.id);
        }
      }
      return next.size > 0 ? next : new Set(feeds.map((f) => f.id));
    });
  }, [feeds]);

  useEffect(() => {
    if (showCreateModal || (!selectedEvent && !selectedDayEvents)) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedEvent) setSelectedEvent(null);
        else if (selectedDayEvents) setSelectedDayEvents(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedEvent, selectedDayEvents, showCreateModal]);

  // Today reference with 1-second midnight listener
  const [nowDate, setNowDate] = useState<Date>(() => new Date());

  useEffect(() => {
    const checkMidnight = () => {
      const now = new Date();
      setNowDate((prev) => {
        if (prev.toDateString() !== now.toDateString()) {
          if (onRefresh) onRefresh();
          return now;
        }
        return prev;
      });
    };

    const interval = setInterval(checkMidnight, 1000);
    return () => clearInterval(interval);
  }, [onRefresh]);

  const today = nowDate;
  const startOfToday = useMemo(() => {
    const d = new Date(nowDate);
    d.setHours(0, 0, 0, 0);
    return d;
  }, [nowDate]);

  useEffect(() => {
    setCurrentDate((prev) => {
      const prevMidnight = new Date(prev.getFullYear(), prev.getMonth(), prev.getDate(), 0, 0, 0);
      const yesterdayMidnight = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() - 1, 0, 0, 0);
      if (prevMidnight.getTime() === yesterdayMidnight.getTime()) {
        return new Date(nowDate);
      }
      return prev;
    });
  }, [nowDate]);

  const startOfWeekPreference = config?.startOfWeek || 'monday';

  const daysOfWeek = useMemo(() => {
    if (startOfWeekPreference === 'sunday') {
      return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    }
    return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  }, [startOfWeekPreference]);

  // Filter events by active feeds AND search query
  const activeEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (!activeFeedIds.has(ev.calendarId)) return false;
      if (!q) return true;
      const haystack = `${ev.title} ${ev.location || ''} ${ev.description || ''} ${ev.calendarName || ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [events, activeFeedIds, searchQuery]);

  // Keep selectedDayEvents in sync when activeEvents change
  useEffect(() => {
    if (selectedDayEvents) {
      const dayMidnight = new Date(
        selectedDayEvents.dayDate.getFullYear(),
        selectedDayEvents.dayDate.getMonth(),
        selectedDayEvents.dayDate.getDate(),
        0,
        0,
        0
      );
      const dayEvents = activeEvents.filter((ev) => {
        const { startDate, endDate } = normalizeEventDates(ev);
        return dayMidnight.getTime() >= startDate.getTime() && dayMidnight.getTime() <= endDate.getTime();
      });
      setSelectedDayEvents({
        dayDate: selectedDayEvents.dayDate,
        events: dayEvents,
      });
    }
  }, [activeEvents]);

  // Theme styling harmonized with Apple Liquid Glass + Jewel-Tone Craft
  const themeClasses = useMemo(() => {
    const t = config?.theme || 'default';
    switch (t) {
      case 'minimal':
        return {
          backdrop: 'bg-[#070a10]',
          aside: 'bg-[#0b0e15]/95 backdrop-blur-2xl border border-white/[0.08]',
          main: 'bg-[#090c12]/95 backdrop-blur-2xl border border-white/[0.08]',
          header: 'bg-[#0d1119]/95 border-white/[0.08] text-white/60',
          todayBadge: 'bg-sky-400 text-slate-950 font-semibold shadow-[0_0_16px_rgba(56,189,248,0.45)]',
        };
      case 'vibrant':
        return {
          backdrop: 'bg-[#060916]',
          aside: 'hig-content-surface border-sky-300/15',
          main: 'hig-content-surface border-sky-300/15',
          header: 'bg-[#0e1629]/90 backdrop-blur-xl border-white/[0.1] text-sky-200/80',
          todayBadge: 'bg-sky-400 text-slate-950 font-semibold shadow-[0_0_16px_rgba(56,189,248,0.5)]',
        };
      case 'monochrome':
        return {
          backdrop: 'bg-black',
          aside: 'bg-neutral-950/95 border border-white/[0.1] text-neutral-100',
          main: 'bg-[#050505] border border-white/[0.1] text-neutral-100',
          header: 'bg-neutral-950/95 border-white/[0.08] text-neutral-400',
          todayBadge: 'bg-white text-black font-semibold',
        };
      case 'warm':
        return {
          backdrop: 'bg-[#0d0a08]',
          aside: 'bg-[#17120f]/90 backdrop-blur-2xl border border-amber-200/12 text-amber-50',
          main: 'bg-[#130f0d]/90 backdrop-blur-2xl border border-amber-200/12 text-amber-50',
          header: 'bg-[#1c1511]/95 border-amber-200/10 text-amber-200/75',
          todayBadge: 'bg-amber-400 text-slate-950 font-semibold shadow-[0_0_14px_rgba(251,191,36,0.4)]',
        };
      case 'nordic':
        return {
          backdrop: 'bg-[#050a14]',
          aside: 'bg-[#0b1324]/88 backdrop-blur-2xl border border-sky-200/12 text-sky-50',
          main: 'bg-[#080f1d]/88 backdrop-blur-2xl border border-sky-200/12 text-sky-50',
          header: 'bg-[#0d172b]/95 border-sky-200/10 text-sky-200/75',
          todayBadge: 'bg-sky-400 text-slate-950 font-semibold shadow-[0_0_16px_rgba(56,189,248,0.45)]',
        };
      case 'forest':
        return {
          backdrop: 'bg-[#040d09]',
          aside: 'bg-[#081711]/90 backdrop-blur-2xl border border-emerald-200/12 text-emerald-50',
          main: 'bg-[#06120d]/90 backdrop-blur-2xl border border-emerald-200/12 text-emerald-50',
          header: 'bg-[#0a1c15]/95 border-emerald-200/10 text-emerald-200/75',
          todayBadge: 'bg-emerald-400 text-slate-950 font-semibold shadow-[0_0_14px_rgba(52,211,153,0.4)]',
        };
      case 'glass':
      case 'default':
      default:
        return {
          backdrop: 'bg-[radial-gradient(ellipse_at_top_left,_rgba(56,189,248,0.12),_transparent_45%),radial-gradient(ellipse_at_bottom_right,_rgba(244,63,94,0.09),_transparent_45%),#060911]',
          aside: 'hig-content-surface',
          main: 'hig-content-surface',
          header: 'bg-[#0d1322]/90 backdrop-blur-xl border-white/[0.09] text-white/65',
          todayBadge: 'bg-sky-400 text-slate-950 font-semibold shadow-[0_0_18px_rgba(56,189,248,0.48)]',
        };
    }
  }, [config?.theme]);

  // Build scrollable list of month blocks centered around today's month
  const scrollableMonths = useMemo<MonthBlockData[]>(() => {
    const baseYear = today.getFullYear();
    const baseMonth = today.getMonth();
    const list: MonthBlockData[] = [];
    for (let offset = monthRangeOffsets.start; offset <= monthRangeOffsets.end; offset++) {
      const target = new Date(baseYear, baseMonth + offset, 1);
      list.push(
        buildMonthBlock(
          target.getFullYear(),
          target.getMonth(),
          activeEvents,
          today,
          startOfToday,
          startOfWeekPreference
        )
      );
    }
    return list;
  }, [today, startOfToday, monthRangeOffsets.start, monthRangeOffsets.end, activeEvents, startOfWeekPreference]);

  const scrollToMonthKey = useCallback((targetKey: string, behavior: ScrollBehavior = 'smooth') => {
    const container = scrollContainerRef.current;
    const el = monthSectionRefs.current[targetKey];
    if (!container || !el) return;

    isProgrammaticScrollRef.current = true;
    if (scrollResetTimerRef.current) {
      window.clearTimeout(scrollResetTimerRef.current);
    }

    const containerTop = container.getBoundingClientRect().top;
    const elTop = el.getBoundingClientRect().top;
    const nextScrollTop = container.scrollTop + (elTop - containerTop);

    container.scrollTo({
      top: Math.max(0, nextScrollTop),
      behavior,
    });

    scrollResetTimerRef.current = window.setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, behavior === 'smooth' ? 520 : 80);
  }, []);

  // Ensure a target year/month is inside the rendered scrollable window, expanding if needed
  const jumpToMonthDate = useCallback(
    (targetDate: Date, behavior: ScrollBehavior = 'smooth') => {
      const baseIndex = today.getFullYear() * 12 + today.getMonth();
      const targetIndex = targetDate.getFullYear() * 12 + targetDate.getMonth();
      const diff = targetIndex - baseIndex;

      setCurrentDate(new Date(targetDate.getFullYear(), targetDate.getMonth(), Math.min(targetDate.getDate(), 28)));

      const needsExpand = diff < monthRangeOffsets.start || diff > monthRangeOffsets.end;
      const targetKey = formatMonthKey(targetDate.getFullYear(), targetDate.getMonth());

      if (needsExpand) {
        setMonthRangeOffsets((prev) => ({
          start: Math.min(prev.start, diff - 2),
          end: Math.max(prev.end, diff + 4),
        }));
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            scrollToMonthKey(targetKey, behavior);
          });
        });
      } else {
        window.requestAnimationFrame(() => {
          scrollToMonthKey(targetKey, behavior);
        });
      }
    },
    [today, monthRangeOffsets.start, monthRangeOffsets.end, scrollToMonthKey]
  );

  // Always default Month view directly onto the current month on first render (and when switching back to Month view)
  useEffect(() => {
    if (viewMode !== 'month') return;
    const targetKey = hasScrolledInitialMonthRef.current
      ? formatMonthKey(currentDate.getFullYear(), currentDate.getMonth())
      : formatMonthKey(today.getFullYear(), today.getMonth());

    const raf = window.requestAnimationFrame(() => {
      scrollToMonthKey(targetKey, 'auto');
      hasScrolledInitialMonthRef.current = true;
    });
    return () => window.cancelAnimationFrame(raf);
  }, [viewMode]); // Intentionally triggers on mount & viewMode switch into month

  // Track which month is most visible while user scrolls vertically so sidebar header stays in sync
  const handleMonthScroll = useCallback(() => {
    if (isProgrammaticScrollRef.current) return;
    const container = scrollContainerRef.current;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    const probeY = containerRect.top + Math.min(140, containerRect.height * 0.25);

    let closestBlock: MonthBlockData | null = null;
    let closestDist = Infinity;

    for (const block of scrollableMonths) {
      const el = monthSectionRefs.current[block.key];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom >= probeY) {
        closestBlock = block;
        break;
      }
      const dist = Math.abs(rect.top - probeY);
      if (dist < closestDist) {
        closestDist = dist;
        closestBlock = block;
      }
    }

    if (closestBlock) {
      setCurrentDate((prev) => {
        if (prev.getFullYear() === closestBlock!.year && prev.getMonth() === closestBlock!.month) {
          return prev;
        }
        return new Date(closestBlock!.year, closestBlock!.month, 1);
      });
    }
  }, [scrollableMonths]);

  // Compute Week View data
  const weekInfo = useMemo(() => {
    const startOfWeekDate = new Date(currentDate);
    const day = startOfWeekDate.getDay();
    const dayOffset = startOfWeekPreference === 'monday' ? (day + 6) % 7 : day;
    startOfWeekDate.setDate(startOfWeekDate.getDate() - dayOffset);
    startOfWeekDate.setHours(0, 0, 0, 0);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeekDate);
      d.setDate(d.getDate() + i);
      const isPassed = d.getTime() < startOfToday.getTime();
      days.push({
        date: d,
        dayName: d.toLocaleDateString(undefined, { weekday: 'short' }),
        dayNum: d.getDate(),
        isToday: d.toDateString() === today.toDateString(),
        isPassed,
      });
    }

    const weekStartDate = days[0].date;
    const weekEndDate = days[6].date;

    const rawSegments: WeekEventSegment[] = [];
    const timedEventsByDay: Record<number, CalendarEvent[]> = {
      0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [],
    };

    for (const ev of activeEvents) {
      const { startDate, endDate, isAllDayOrMultiDay } = normalizeEventDates(ev);

      if (endDate.getTime() >= weekStartDate.getTime() && startDate.getTime() <= weekEndDate.getTime()) {
        if (isAllDayOrMultiDay) {
          let startCol = 0;
          let endCol = 6;
          for (let i = 0; i < 7; i++) {
            if (startDate.getTime() <= days[i].date.getTime()) {
              startCol = i;
              break;
            }
          }
          if (startDate.getTime() < days[0].date.getTime()) startCol = 0;

          for (let i = 6; i >= 0; i--) {
            if (endDate.getTime() >= days[i].date.getTime()) {
              endCol = i;
              break;
            }
          }
          if (endDate.getTime() > days[6].date.getTime()) endCol = 6;

          const isStart = startDate.getTime() === days[startCol].date.getTime();
          const isEnd = endDate.getTime() === days[endCol].date.getTime();

          rawSegments.push({
            event: ev,
            startCol,
            endCol,
            span: endCol - startCol + 1,
            isStart,
            isEnd,
            track: 0,
          });
        } else {
          for (let i = 0; i < 7; i++) {
            if (startDate.getTime() === days[i].date.getTime()) {
              timedEventsByDay[i].push(ev);
              break;
            }
          }
        }
      }
    }

    for (let i = 0; i < 7; i++) {
      timedEventsByDay[i].sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
    }

    rawSegments.sort((a, b) => {
      if (a.startCol !== b.startCol) return a.startCol - b.startCol;
      return b.span - a.span;
    });

    const trackAssignments: boolean[][] = [];
    const packedSegments: WeekEventSegment[] = [];

    for (const seg of rawSegments) {
      let assignedTrack = -1;
      for (let t = 0; t < trackAssignments.length; t++) {
        let conflict = false;
        for (let col = seg.startCol; col <= seg.endCol; col++) {
          if (trackAssignments[t][col]) {
            conflict = true;
            break;
          }
        }
        if (!conflict) {
          assignedTrack = t;
          break;
        }
      }

      if (assignedTrack === -1) {
        assignedTrack = trackAssignments.length;
        trackAssignments.push(new Array(7).fill(false));
      }

      for (let col = seg.startCol; col <= seg.endCol; col++) {
        trackAssignments[assignedTrack][col] = true;
      }

      packedSegments.push({
        ...seg,
        track: assignedTrack,
      });
    }

    const weekTitle = `${weekStartDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${weekEndDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;

    return {
      days,
      weekTitle,
      allDaySegments: packedSegments,
      maxTracks: Math.max(trackAssignments.length, 1),
      timedEventsByDay,
    };
  }, [currentDate, activeEvents, today, startOfToday, startOfWeekPreference]);

  // Compute Day View Events
  const dayInfo = useMemo(() => {
    const dayStart = new Date(currentDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(currentDate);
    dayEnd.setHours(23, 59, 59, 999);

    const isToday = dayStart.toDateString() === today.toDateString();
    const isPassed = dayStart.getTime() < startOfToday.getTime();

    const allDayEvents: CalendarEvent[] = [];
    const timedEvents: CalendarEvent[] = [];

    for (const ev of activeEvents) {
      const { startDate, endDate, isAllDayOrMultiDay } = normalizeEventDates(ev);
      if (endDate.getTime() >= dayStart.getTime() && startDate.getTime() <= dayEnd.getTime()) {
        if (isAllDayOrMultiDay) allDayEvents.push(ev);
        else timedEvents.push(ev);
      }
    }

    timedEvents.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

    return {
      dayStart,
      isToday,
      isPassed,
      allDayEvents,
      timedEvents,
      totalEvents: allDayEvents.length + timedEvents.length,
    };
  }, [currentDate, activeEvents, today, startOfToday]);

  // Compute Year View Data
  const yearData = useMemo(() => {
    const year = currentDate.getFullYear();
    const months = [];

    const eventsByDateKey = new Map<string, CalendarEvent[]>();
    for (const ev of activeEvents) {
      const { startDate, endDate } = normalizeEventDates(ev);
      const curr = new Date(startDate);
      while (curr.getTime() <= endDate.getTime()) {
        const k = toLocalISODate(curr);
        if (!eventsByDateKey.has(k)) eventsByDateKey.set(k, []);
        eventsByDateKey.get(k)!.push(ev);
        curr.setDate(curr.getDate() + 1);
      }
    }

    for (let m = 0; m < 12; m++) {
      const firstDay = new Date(year, m, 1);
      const dayOfWeek = firstDay.getDay();
      const firstDayIndex = startOfWeekPreference === 'monday' ? (dayOfWeek + 6) % 7 : dayOfWeek;
      const daysInMonth = new Date(year, m + 1, 0).getDate();
      const monthName = firstDay.toLocaleDateString(undefined, { month: 'long' });

      const dayCells = [];
      for (let b = 0; b < firstDayIndex; b++) {
        dayCells.push({ blank: true, key: `b-${m}-${b}` });
      }

      for (let d = 1; d <= daysInMonth; d++) {
        const dDate = new Date(year, m, d, 0, 0, 0);
        const dateKey = toLocalISODate(dDate);
        const isToday = dDate.toDateString() === today.toDateString();
        const isPassed = dDate.getTime() < startOfToday.getTime();
        const dayEvents = eventsByDateKey.get(dateKey) || [];

        dayCells.push({
          blank: false,
          dayNum: d,
          date: dDate,
          dateKey,
          isToday,
          isPassed,
          events: dayEvents,
          hasEvents: dayEvents.length > 0,
          key: dateKey,
        });
      }

      months.push({
        monthIndex: m,
        monthName,
        isCurrentMonth: year === today.getFullYear() && m === today.getMonth(),
        dayCells,
      });
    }

    return { year, months };
  }, [currentDate, activeEvents, today, startOfToday, startOfWeekPreference]);

  const toggleFeed = (feedId: string) => {
    setActiveFeedIds((prev) => {
      const next = new Set(prev);
      if (next.has(feedId)) {
        if (next.size > 1) next.delete(feedId);
      } else {
        next.add(feedId);
      }
      return next;
    });
  };

  const selectAllFeeds = () => {
    setActiveFeedIds(new Set(feeds.map((f) => f.id)));
  };

  const nextPeriod = () => {
    const next = new Date(currentDate);
    if (viewMode === 'day') {
      next.setDate(next.getDate() + 1);
      setCurrentDate(next);
    } else if (viewMode === 'week') {
      next.setDate(next.getDate() + 7);
      setCurrentDate(next);
    } else if (viewMode === 'month') {
      const target = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
      jumpToMonthDate(target, 'smooth');
    } else if (viewMode === 'year') {
      next.setFullYear(next.getFullYear() + 1);
      setCurrentDate(next);
    }
  };

  const prevPeriod = () => {
    const prev = new Date(currentDate);
    if (viewMode === 'day') {
      prev.setDate(prev.getDate() - 1);
      setCurrentDate(prev);
    } else if (viewMode === 'week') {
      prev.setDate(prev.getDate() - 7);
      setCurrentDate(prev);
    } else if (viewMode === 'month') {
      const target = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
      jumpToMonthDate(target, 'smooth');
    } else if (viewMode === 'year') {
      prev.setFullYear(prev.getFullYear() - 1);
      setCurrentDate(prev);
    }
  };

  const goToToday = () => {
    const freshToday = new Date();
    if (viewMode === 'month') {
      jumpToMonthDate(freshToday, 'smooth');
    } else {
      setCurrentDate(freshToday);
    }
  };

  const formatTime = (isoString: string, allDay: boolean) => {
    if (allDay) return 'All Day';
    return new Date(isoString).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  };

  const formatTimeOnly = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  };

  const todayEventsCount = useMemo(() => {
    return activeEvents.filter((ev) => {
      const { startDate, endDate } = normalizeEventDates(ev);
      return startOfToday.getTime() >= startDate.getTime() && startOfToday.getTime() <= endDate.getTime();
    }).length;
  }, [activeEvents, startOfToday]);

  const handleOpenDayModal = (dayDate: Date) => {
    const dayMidnight = new Date(dayDate.getFullYear(), dayDate.getMonth(), dayDate.getDate(), 0, 0, 0);
    const dayEvents = activeEvents.filter((ev) => {
      const { startDate, endDate } = normalizeEventDates(ev);
      return dayMidnight.getTime() >= startDate.getTime() && dayMidnight.getTime() <= endDate.getTime();
    });
    setSelectedDayEvents({
      dayDate,
      events: dayEvents,
    });
  };

  const isFiltered = searchQuery.trim().length > 0 || activeFeedIds.size < feeds.length;
  const activeMonthName = currentDate.toLocaleDateString(undefined, { month: 'long' });

  const viewModes = [
    { id: 'month' as const, label: 'Month', icon: CalendarIcon, tone: JEWEL_TONES.rose },
    { id: 'week' as const, label: 'Week', icon: CalendarRange, tone: JEWEL_TONES.sky },
    { id: 'day' as const, label: 'Day', icon: Clock, tone: JEWEL_TONES.amber },
    { id: 'year' as const, label: 'Year', icon: LayoutGrid, tone: JEWEL_TONES.violet },
  ];

  return (
    <div className={`flex h-full w-full ${themeClasses.backdrop} p-3 md:p-4 gap-3 md:gap-4 overflow-hidden select-none font-sans text-white`}>
      {/* ============================================================ */}
      {/* LEFT-HAND LIQUID GLASS SIDEBAR CONTROLS                      */}
      {/* ============================================================ */}
      <aside className={`w-64 md:w-72 lg:w-[296px] shrink-0 h-full flex flex-col ${themeClasses.aside} rounded-[22px] p-4 overflow-hidden select-none`}>
        <div className="shrink-0 space-y-3.5">
          {/* Calendar Header Identity */}
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${JEWEL_TONES.rose.badge}`}>
                <CalendarIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="hig-tabular text-xs font-medium text-white/55 block">
                  {currentDate.getFullYear()}
                </span>
                <h1 className="text-lg md:text-xl font-semibold tracking-tight text-white leading-tight truncate">
                  {viewMode === 'month' && activeMonthName}
                  {viewMode === 'day' && currentDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  {viewMode === 'week' && 'Week Schedule'}
                  {viewMode === 'year' && `${yearData.year}`}
                </h1>
              </div>
            </div>

            {viewMode === 'day' && (
              <p className="text-xs text-white/60 font-medium mb-1">
                {currentDate.toLocaleDateString(undefined, { weekday: 'long' })}
              </p>
            )}

            {viewMode === 'week' && (
              <p className="hig-tabular text-xs text-white/60 font-medium mb-1">
                {weekInfo.weekTitle}
              </p>
            )}

            {/* Previous / Today / Next Navigation */}
            <div className="grid grid-cols-4 gap-1.5 mt-3 pt-3 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={prevPeriod}
                className="col-span-1 min-h-[44px] bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-white/80 hover:text-white rounded-xl transition-colors flex items-center justify-center active:scale-95 cursor-pointer"
                title="Previous period"
                aria-label="Previous period"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={goToToday}
                className="col-span-2 min-h-[44px] bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-sm font-semibold text-sky-300 hover:text-sky-200 rounded-xl transition-colors flex items-center justify-center active:scale-95 cursor-pointer"
              >
                Today
              </button>

              <button
                type="button"
                onClick={nextPeriod}
                className="col-span-1 min-h-[44px] bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-white/80 hover:text-white rounded-xl transition-colors flex items-center justify-center active:scale-95 cursor-pointer"
                title="Next period"
                aria-label="Next period"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Add Event Button */}
            <button
              type="button"
              onClick={() => {
                setCreateModalDate(toLocalISODate(currentDate));
                setCreateModalInitialMode('event');
                setEditingCalendarEvent(null);
                setShowCreateModal(true);
              }}
              className="w-full mt-2.5 min-h-[44px] px-4 rounded-full bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer shadow-[0_6px_20px_rgba(56,189,248,0.28)]"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>New Event</span>
            </button>
          </div>

          {/* Search Filter Input */}
          <div className="pt-3 border-t border-white/[0.08]">
            <div className="relative">
              <Search className="w-4 h-4 text-white/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search events…"
                aria-label="Search calendar events"
                className="w-full min-h-[40px] pl-9 pr-8 rounded-xl bg-white/[0.06] border border-white/[0.1] text-sm text-white placeholder-white/40 focus:outline-none focus:border-sky-400/60 focus:ring-2 focus:ring-sky-400/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-white/[0.12] flex items-center justify-center text-white/60 hover:text-white cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* View Mode Switcher (2x2 compact grid for spacious calendar filter list) */}
          <div className="pt-3 border-t border-white/[0.08]">
            <div className="grid grid-cols-2 gap-1.5">
              {viewModes.map((item) => {
                const Icon = item.icon;
                const active = viewMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setViewMode(item.id)}
                    className={`min-h-[40px] flex items-center gap-2 px-2.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      active
                        ? `${item.tone.activeSurface} font-semibold`
                        : 'text-white/70 hover:text-white hover:bg-white/[0.06] border-transparent'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                        active ? item.tone.badge : 'bg-white/[0.05] border border-white/[0.07]'
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 ${active ? item.tone.icon : item.tone.iconRest}`} />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hairline Summary Counts */}
          <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between text-xs px-1">
            <div>
              <span className="text-white/50 block text-[11px]">Today</span>
              <span className="hig-tabular font-semibold text-sky-300 text-sm">
                {todayEventsCount} event{todayEventsCount === 1 ? '' : 's'}
              </span>
            </div>
            <div className="text-right">
              <span className="text-white/50 block text-[11px]">
                {isFiltered ? 'Matching' : 'Synced'}
              </span>
              <span className="hig-tabular font-semibold text-white/90 text-sm">
                {activeEvents.length}
              </span>
            </div>
          </div>
        </div>

        {/* Calendars Filter Section */}
        <div className="pt-3 mt-3 border-t border-white/[0.08] flex-1 min-h-0 flex flex-col overflow-hidden">
          <button
            type="button"
            onClick={() => setIsCalendarsOpen(!isCalendarsOpen)}
            className="w-full min-h-[42px] shrink-0 flex items-center justify-between px-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] transition-colors group cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${JEWEL_TONES.indigo.badge}`}>
                <Filter className="w-3.5 h-3.5" />
              </span>
              <span className="text-sm font-medium text-white truncate">Calendars</span>
              <span className="hig-tabular text-xs text-white/45 shrink-0">
                {activeFeedIds.size}/{feeds.length}
              </span>
            </div>
            <div className="text-white/50 group-hover:text-white transition-colors">
              {isCalendarsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </button>

          {isCalendarsOpen && (
            <div className="mt-2.5 flex-1 min-h-0 flex flex-col overflow-hidden">
              {activeFeedIds.size < feeds.length && (
                <div className="flex items-center justify-between px-1 mb-1.5 shrink-0">
                  <span className="text-[11px] font-medium text-amber-300/90">Filter active</span>
                  <button
                    type="button"
                    onClick={selectAllFeeds}
                    className="text-xs text-sky-300 hover:text-sky-200 font-medium cursor-pointer"
                  >
                    Show all
                  </button>
                </div>
              )}

              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-thin divide-y divide-white/[0.06] pr-0.5">
                {feeds.map((feed) => {
                  const active = activeFeedIds.has(feed.id);
                  const count = events.filter((e) => e.calendarId === feed.id).length;
                  return (
                    <button
                      key={feed.id}
                      type="button"
                      onClick={() => toggleFeed(feed.id)}
                      className={`w-full min-h-[40px] flex items-center justify-between px-2 py-1.5 text-xs font-medium transition-all cursor-pointer rounded-lg ${
                        active
                          ? 'text-white hover:bg-white/[0.05]'
                          : 'text-white/40 opacity-55 hover:opacity-85'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <span
                          className={`w-3 h-3 rounded-full shrink-0 transition-transform ${
                            active ? 'scale-100 ring-2 ring-white/20' : 'scale-75 opacity-50'
                          }`}
                          style={{ backgroundColor: feed.color }}
                        />
                        <span className="truncate">{feed.name}</span>
                      </div>

                      <span className="hig-tabular text-xs text-white/45 shrink-0 ml-2">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* ============================================================ */}
      {/* MAIN LIQUID GLASS CALENDAR DISPLAY AREA                      */}
      {/* ============================================================ */}
      <main className={`flex-1 h-full min-w-0 flex flex-col ${themeClasses.main} rounded-[22px] overflow-hidden`}>
        {/* ============================================================ */}
        {/* VIEW 1: SCROLLABLE CONTINUOUS MONTH CALENDAR                 */}
        {/* ============================================================ */}
        {viewMode === 'month' && (
          <div className="flex-1 h-full flex flex-col min-h-0">
            {/* Sticky Weekday Header Bar */}
            <div className={`grid grid-cols-7 border-b ${themeClasses.header} text-center py-2.5 shrink-0 font-medium text-xs md:text-sm z-20`}>
              {daysOfWeek.map((d, i) => (
                <div
                  key={i}
                  className={
                    (startOfWeekPreference === 'monday' && (i === 5 || i === 6)) ||
                    (startOfWeekPreference === 'sunday' && (i === 0 || i === 6))
                      ? 'text-white/45'
                      : 'text-white/75'
                  }
                >
                  {d}
                </div>
              ))}
            </div>

            {/* Active Filter Indicator Bar (only shown when searching or filtering feeds) */}
            {isFiltered && (
              <div className="px-4 py-2 bg-sky-500/[0.08] border-b border-sky-400/20 flex items-center justify-between gap-3 text-xs shrink-0">
                <div className="flex items-center gap-2 text-sky-200 min-w-0">
                  <Sparkles className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span className="truncate">
                    Showing <strong className="hig-tabular font-semibold">{activeEvents.length}</strong> filtered event{activeEvents.length === 1 ? '' : 's'}
                    {searchQuery.trim() ? ` matching “${searchQuery.trim()}”` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    selectAllFeeds();
                  }}
                  className="text-sky-300 hover:text-sky-200 font-semibold shrink-0 cursor-pointer"
                >
                  Reset filters
                </button>
              </div>
            )}

            {/* Continuously Scrollable Month Timeline */}
            <div
              ref={scrollContainerRef}
              onScroll={handleMonthScroll}
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-thin scroll-smooth"
            >
              {/* Load Earlier Months Trigger */}
              <div className="py-3 flex justify-center border-b border-white/[0.06] bg-white/[0.015]">
                <button
                  type="button"
                  onClick={() =>
                    setMonthRangeOffsets((prev) => ({
                      ...prev,
                      start: prev.start - 6,
                    }))
                  }
                  className="min-h-[38px] px-4 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-white/75 hover:text-white transition-colors cursor-pointer"
                >
                  Load 6 earlier months
                </button>
              </div>

              {/* Rendered Month Sections */}
              {scrollableMonths.map((monthBlock) => (
                <section
                  key={monthBlock.key}
                  ref={(el) => {
                    monthSectionRefs.current[monthBlock.key] = el;
                  }}
                  data-month-key={monthBlock.key}
                  className="flex flex-col min-h-full border-b-2 border-white/[0.1]"
                >
                  {/* Sticky-feel Month Section Divider Header */}
                  <div className="px-4 py-2.5 bg-white/[0.035] border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          monthBlock.isCurrentCalendarMonth
                            ? JEWEL_TONES.sky.badge
                            : JEWEL_TONES.rose.badge
                        }`}
                      >
                        <CalendarDays className="w-3.5 h-3.5" />
                      </span>
                      <h2 className="text-base md:text-lg font-semibold tracking-tight text-white truncate">
                        {monthBlock.monthName}{' '}
                        <span className="hig-tabular text-white/50 font-normal">
                          {monthBlock.year}
                        </span>
                      </h2>
                      {monthBlock.isCurrentCalendarMonth && (
                        <span className="text-[11px] font-semibold text-sky-300">
                          · Current Month
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="hig-tabular text-xs text-white/50">
                        {monthBlock.eventCount} event{monthBlock.eventCount === 1 ? '' : 's'}
                      </span>
                      {!monthBlock.isCurrentCalendarMonth && (
                        <button
                          type="button"
                          onClick={goToToday}
                          className="text-xs font-medium text-sky-300 hover:text-sky-200 cursor-pointer"
                        >
                          Back to today
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Weeks Grid (fills full height naturally for current month, generous min height per week) */}
                  <div className="flex-1 flex flex-col divide-y divide-white/[0.07]">
                    {monthBlock.weeks.map((week) => (
                      <div
                        key={`${monthBlock.key}-w-${week.weekIndex}`}
                        className="flex-1 min-h-[108px] lg:min-h-[122px] flex flex-col relative group"
                      >
                        {/* 7-Column Grid Background */}
                        <div className="absolute inset-0 grid grid-cols-7 divide-x divide-white/[0.07] pointer-events-none">
                          {week.days.map((day, dIdx) => (
                            <div
                              key={dIdx}
                              className={`h-full transition-colors ${
                                day.isToday
                                  ? 'bg-sky-400/[0.11]'
                                  : !day.isCurrentMonth
                                  ? 'bg-black/25'
                                  : day.isPassed
                                  ? 'bg-black/15'
                                  : 'bg-transparent'
                              }`}
                            />
                          ))}
                        </div>

                        {/* Foreground Day Numbers + Events */}
                        <div className="relative z-10 flex flex-col h-full min-h-0">
                          {/* Day Numbers Row */}
                          <div className="grid grid-cols-7 shrink-0 px-1 pt-1.5 pb-0.5">
                            {week.days.map((day, dIdx) => {
                              const timedEvents = week.timedEventsByDay[dIdx] || [];
                              const hasEvents = timedEvents.length > 0;
                              return (
                                <div
                                  key={dIdx}
                                  className={`flex items-center justify-between px-1.5 py-0.5 cursor-pointer transition-opacity ${
                                    !day.isCurrentMonth
                                      ? 'opacity-35 hover:opacity-75'
                                      : day.isPassed && !day.isToday
                                      ? 'opacity-55 hover:opacity-100'
                                      : ''
                                  }`}
                                  onClick={() => handleOpenDayModal(day.date)}
                                >
                                  <span
                                    className={`hig-tabular text-xs sm:text-sm font-semibold flex items-center justify-center rounded-full transition-transform ${
                                      day.isToday
                                        ? `${themeClasses.todayBadge} w-7 h-7`
                                        : day.isCurrentMonth
                                        ? 'text-white/90 w-6 h-6 hover:bg-white/[0.1]'
                                        : 'text-white/40 w-6 h-6 font-normal'
                                    }`}
                                  >
                                    {day.dayNumber}
                                  </span>

                                  {hasEvents && day.isCurrentMonth && (
                                    <span
                                      className={`hig-tabular text-[10px] hidden md:inline ${
                                        day.isToday ? 'text-sky-300 font-semibold' : 'text-white/40'
                                      }`}
                                    >
                                      {timedEvents.length}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* All-Day & Multi-Day Spanning Bars */}
                          {week.allDaySegments.length > 0 && (
                            <div
                              className="grid grid-cols-7 gap-y-1 px-1 my-0.5 shrink-0"
                              style={{
                                gridTemplateRows: `repeat(${week.maxTracks}, minmax(19px, auto))`,
                              }}
                            >
                              {week.allDaySegments.map((seg, sIdx) => {
                                const contrast = getContrastColor(seg.event.color);
                                const isPastSegment =
                                  week.days[seg.endCol]?.isPassed && !week.days[seg.startCol]?.isToday;
                                return (
                                  <div
                                    key={`${seg.event.id}-${monthBlock.key}-${week.weekIndex}-${sIdx}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedEvent(seg.event);
                                    }}
                                    style={{
                                      gridColumnStart: seg.startCol + 1,
                                      gridColumnEnd: seg.endCol + 2,
                                      gridRowStart: seg.track + 1,
                                      backgroundColor: seg.event.color || '#38bdf8',
                                      color: contrast.text,
                                    }}
                                    className={`
                                      relative h-[19px] lg:h-[21px] flex items-center px-1.5 z-10 cursor-pointer
                                      hover:brightness-110 active:scale-[0.99] transition-all select-none
                                      ${seg.isStart ? 'rounded-l-md' : 'rounded-l-none border-l border-dashed border-white/50'}
                                      ${seg.isEnd ? 'rounded-r-md' : 'rounded-r-none border-r border-dashed border-white/50'}
                                      ${isPastSegment ? 'opacity-45 saturate-50 hover:opacity-100 hover:saturate-100' : ''}
                                    `}
                                    title={seg.event.title}
                                  >
                                    <span className="text-[10px] lg:text-[11px] font-semibold truncate leading-none">
                                      {seg.event.title}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Timed Events List */}
                          <div className="flex-1 min-h-0 grid grid-cols-7 gap-1 px-1 pb-1 overflow-hidden">
                            {week.days.map((day, dIdx) => {
                              const dayTimedEvents = week.timedEventsByDay[dIdx] || [];
                              const isDimmed = (!day.isCurrentMonth || day.isPassed) && !day.isToday;
                              return (
                                <div
                                  key={dIdx}
                                  className={`flex flex-col gap-1 min-h-0 overflow-y-auto scrollbar-none pb-0.5 ${
                                    isDimmed ? 'opacity-50 hover:opacity-100 transition-opacity' : ''
                                  }`}
                                  onClick={() => handleOpenDayModal(day.date)}
                                >
                                  {dayTimedEvents.map((ev) => (
                                    <div
                                      key={ev.id}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedEvent(ev);
                                      }}
                                      className="flex items-center gap-1.5 px-1.5 py-0.5 rounded-md text-[10.5px] leading-tight truncate transition-colors cursor-pointer bg-white/[0.06] hover:bg-white/[0.13] border border-white/[0.06]"
                                      title={`${formatTime(ev.start, false)} - ${ev.title}`}
                                    >
                                      <span
                                        className="w-1 h-3 rounded-full shrink-0"
                                        style={{ backgroundColor: ev.color || '#38bdf8' }}
                                      />
                                      <span className="hig-tabular text-[9.5px] text-white/55 hidden lg:inline shrink-0">
                                        {formatTimeOnly(ev.start)}
                                      </span>
                                      <span className="font-medium text-white/95 truncate">{ev.title}</span>
                                    </div>
                                  ))}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}

              {/* Load More Future Months Trigger */}
              <div className="py-4 flex justify-center bg-white/[0.015]">
                <button
                  type="button"
                  onClick={() =>
                    setMonthRangeOffsets((prev) => ({
                      ...prev,
                      end: prev.end + 6,
                    }))
                  }
                  className="min-h-[40px] px-5 rounded-full bg-white/[0.07] hover:bg-white/[0.14] border border-white/[0.1] text-xs font-medium text-white/80 hover:text-white transition-colors cursor-pointer"
                >
                  Load 6 more months
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* VIEW 2: WEEK VIEW                                            */}
        {/* ============================================================ */}
        {viewMode === 'week' && (
          <div className="flex-1 h-full min-h-0 flex flex-col">
            <div className={`grid grid-cols-7 border-b ${themeClasses.header} text-center py-2.5 shrink-0 divide-x divide-white/[0.07]`}>
              {weekInfo.days.map((day, idx) => (
                <div
                  key={idx}
                  className={`px-1 sm:px-2 flex flex-col items-center justify-center transition-opacity ${
                    day.isToday
                      ? 'bg-sky-400/[0.09]'
                      : day.isPassed && !day.isToday
                      ? 'opacity-45'
                      : ''
                  }`}
                >
                  <span className={`text-xs font-medium block ${day.isToday ? 'text-sky-300' : 'text-white/55'}`}>
                    {day.dayName}
                  </span>
                  <div className="flex items-center justify-center mt-1">
                    <span
                      className={`hig-tabular inline-flex items-center justify-center rounded-full transition-all ${
                        day.isToday
                          ? `${themeClasses.todayBadge} w-8 h-8 text-sm sm:text-base`
                          : 'text-lg md:text-xl font-semibold text-white/90 w-8 h-8'
                      }`}
                    >
                      {day.dayNum}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {weekInfo.allDaySegments.length > 0 && (
              <div className="border-b border-white/[0.08] bg-white/[0.025] p-2.5 shrink-0">
                <div className="text-xs font-medium text-white/45 mb-1.5 px-1">All-day</div>
                <div
                  className="grid grid-cols-7 gap-y-1.5 gap-x-1"
                  style={{ gridTemplateRows: `repeat(${weekInfo.maxTracks}, minmax(22px, auto))` }}
                >
                  {weekInfo.allDaySegments.map((seg, sIdx) => {
                    const contrast = getContrastColor(seg.event.color);
                    const isPastSegment = weekInfo.days[seg.endCol]?.isPassed && !weekInfo.days[seg.startCol]?.isToday;
                    return (
                      <div
                        key={`${seg.event.id}-week-${sIdx}`}
                        onClick={() => setSelectedEvent(seg.event)}
                        style={{
                          gridColumnStart: seg.startCol + 1,
                          gridColumnEnd: seg.endCol + 2,
                          gridRowStart: seg.track + 1,
                          backgroundColor: seg.event.color || '#38bdf8',
                          color: contrast.text,
                        }}
                        className={`
                          relative h-[22px] lg:h-[24px] flex items-center px-2 z-10 cursor-pointer
                          hover:brightness-110 active:scale-[0.99] transition-all select-none
                          ${seg.isStart ? 'rounded-l-lg' : 'rounded-l-none border-l border-dashed border-white/50 pl-1.5'}
                          ${seg.isEnd ? 'rounded-r-lg' : 'rounded-r-none border-r border-dashed border-white/50 pr-1.5'}
                          ${isPastSegment ? 'opacity-45 saturate-50 hover:opacity-100 hover:saturate-100' : ''}
                        `}
                        title={seg.event.title}
                      >
                        <span className="text-[11px] font-semibold truncate leading-none flex-1">
                          {seg.event.title}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex-1 h-full min-h-0 grid grid-cols-7 divide-x divide-white/[0.07]">
              {weekInfo.days.map((day, idx) => {
                const dayEvents = weekInfo.timedEventsByDay[idx] || [];
                const isDimmed = day.isPassed && !day.isToday;
                return (
                  <div
                    key={idx}
                    className={`flex flex-col h-full min-h-0 p-2 overflow-hidden transition-opacity ${
                      day.isToday
                        ? 'bg-sky-400/[0.06]'
                        : isDimmed
                        ? 'bg-black/20 opacity-55 hover:opacity-100'
                        : 'bg-transparent'
                    }`}
                  >
                    <div className="space-y-1.5 flex-1 overflow-y-auto agenda-scroll pr-0.5 min-h-0">
                      {dayEvents.length === 0 ? (
                        <div className="text-xs text-white/30 text-center pt-8">No events</div>
                      ) : (
                        dayEvents.map((ev) => (
                          <div
                            key={ev.id}
                            onClick={() => setSelectedEvent(ev)}
                            className="p-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.08] transition-colors cursor-pointer flex items-stretch gap-2"
                          >
                            <span
                              className="w-1 rounded-full shrink-0"
                              style={{ backgroundColor: ev.color || '#38bdf8' }}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="hig-tabular text-[11px] text-sky-300/90 font-medium">
                                {formatTimeOnly(ev.start)}
                              </div>
                              <h4 className="text-xs font-semibold text-white mt-0.5 break-words whitespace-normal leading-snug">
                                {ev.title}
                              </h4>
                              {ev.location && (
                                <div className="flex items-center gap-1 text-[11px] text-white/50 mt-0.5 truncate">
                                  <MapPin className="w-3 h-3 shrink-0 text-rose-300/80" />
                                  <span className="truncate">{ev.location}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* VIEW 3: DAY VIEW                                             */}
        {/* ============================================================ */}
        {viewMode === 'day' && (
          <div className="flex-1 h-full min-h-0 flex flex-col p-5 md:p-6 overflow-y-auto agenda-scroll">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-white/[0.08]">
              <div className="flex items-center gap-3.5">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${JEWEL_TONES.amber.badge}`}>
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-sky-300">
                    {dayInfo.isToday ? 'Today' : dayInfo.isPassed ? 'Past day' : 'Upcoming'}
                  </p>
                  <h2 className="text-xl md:text-2xl font-semibold text-white tracking-tight mt-0.5">
                    {currentDate.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  </h2>
                </div>
              </div>

              <div className="hig-tabular text-xs text-white/55 font-medium">
                {dayInfo.totalEvents} event{dayInfo.totalEvents === 1 ? '' : 's'}
              </div>
            </div>

            {dayInfo.allDayEvents.length > 0 && (
              <div className="mb-6 space-y-2">
                <span className="text-xs font-medium text-white/55 block px-1">All-day</span>
                <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] divide-y divide-white/[0.07]">
                  {dayInfo.allDayEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      className="w-full min-h-[56px] px-4 py-3 hover:bg-white/[0.05] transition-colors cursor-pointer flex items-stretch gap-3.5 text-left"
                    >
                      <span
                        className="w-1 rounded-full shrink-0 my-0.5"
                        style={{ backgroundColor: ev.color || '#38bdf8' }}
                      />
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-semibold text-white leading-snug">{ev.title}</h4>
                        <p className="text-xs text-white/50 mt-0.5 truncate">
                          {ev.calendarName}
                          {ev.location ? ` · ${ev.location}` : ''}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <span className="text-xs font-medium text-white/55 block px-1">Schedule</span>

              {dayInfo.timedEvents.length === 0 ? (
                <div className="p-10 text-center bg-white/[0.025] rounded-2xl border border-white/[0.07] space-y-2">
                  <div className={`w-11 h-11 rounded-2xl mx-auto flex items-center justify-center ${JEWEL_TONES.slate.badge}`}>
                    <Clock className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-medium text-white/85">No timed events scheduled</h4>
                  <p className="text-xs text-white/45">Your day is clear.</p>
                </div>
              ) : (
                <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] divide-y divide-white/[0.07]">
                  {dayInfo.timedEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      className="w-full min-h-[60px] px-4 py-3.5 hover:bg-white/[0.05] transition-colors cursor-pointer flex items-stretch justify-between gap-4 text-left"
                    >
                      <div className="flex items-stretch gap-3.5 min-w-0 flex-1">
                        <span
                          className="w-1 rounded-full shrink-0 my-0.5"
                          style={{ backgroundColor: ev.color || '#38bdf8' }}
                        />
                        <div className="hig-tabular w-20 shrink-0 flex flex-col justify-center">
                          <span className="text-xs font-semibold text-sky-300">
                            {formatTimeOnly(ev.start)}
                          </span>
                          {ev.end && (
                            <span className="text-xs text-white/45">{formatTimeOnly(ev.end)}</span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1 flex flex-col justify-center">
                          <h4 className="text-sm font-semibold text-white truncate">{ev.title}</h4>
                          {ev.location && (
                            <div className="flex items-center gap-1.5 text-xs text-white/50 mt-0.5">
                              <MapPin className="w-3.5 h-3.5 shrink-0 text-rose-300/80" />
                              <span className="truncate">{ev.location}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 text-xs text-white/50">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: ev.color || '#38bdf8' }}
                        />
                        <span className="hidden sm:inline">{ev.calendarName}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* VIEW 4: YEAR VIEW                                            */}
        {/* ============================================================ */}
        {viewMode === 'year' && (
          <div className="flex-1 h-full min-h-0 p-5 md:p-6 overflow-y-auto agenda-scroll">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-white/[0.08]">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${JEWEL_TONES.violet.badge}`}>
                  <LayoutGrid className="w-5 h-5" />
                </div>
                <h2 className="hig-tabular text-xl md:text-2xl font-semibold text-white tracking-tight">
                  {yearData.year}
                </h2>
              </div>
              <span className="text-xs text-white/50">Select a month or day to jump in</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {yearData.months.map((m) => (
                <div
                  key={m.monthIndex}
                  className={`rounded-2xl border p-3.5 transition-colors flex flex-col ${
                    m.isCurrentMonth
                      ? 'bg-sky-500/[0.06] border-sky-400/30'
                      : 'bg-white/[0.03] border-white/[0.08] hover:border-white/[0.16]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date(yearData.year, m.monthIndex, 1);
                      setViewMode('month');
                      window.requestAnimationFrame(() => jumpToMonthDate(d, 'auto'));
                    }}
                    className="text-left font-semibold text-sm text-sky-300 hover:text-sky-200 pb-2 mb-2 border-b border-white/[0.07] flex items-center justify-between group cursor-pointer"
                  >
                    <span>{m.monthName}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-white/35 group-hover:text-sky-300 transition-colors" />
                  </button>

                  <div className="grid grid-cols-7 text-center text-[10px] font-medium text-white/40 mb-1.5">
                    {daysOfWeek.map((d, i) => (
                      <span key={i}>{d.slice(0, 1)}</span>
                    ))}
                  </div>

                  <div className="hig-tabular grid grid-cols-7 gap-y-1 gap-x-0.5 text-center text-[11px]">
                    {m.dayCells.map((cell) => {
                      if (cell.blank) {
                        return <div key={cell.key} className="h-7" />;
                      }

                      return (
                        <button
                          key={cell.key}
                          type="button"
                          onClick={() => {
                            if (cell.date) {
                              setCurrentDate(cell.date);
                              setViewMode('day');
                            }
                          }}
                          className={`h-7 rounded-full flex flex-col items-center justify-center relative cursor-pointer transition-colors ${
                            cell.isToday
                              ? 'bg-sky-400 text-slate-950 font-semibold z-10'
                              : cell.isPassed
                              ? 'text-white/30 font-normal hover:text-white/70'
                              : 'text-white/85 hover:bg-white/[0.1] font-medium'
                          }`}
                          title={`${cell.dateKey}${cell.hasEvents ? ` (${cell.events.length} events)` : ''}`}
                        >
                          <span className="leading-none">{cell.dayNum}</span>
                          {cell.hasEvents && (
                            <span
                              className={`w-1 h-1 rounded-full mt-0.5 ${
                                cell.isToday ? 'bg-slate-950' : 'bg-sky-400'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* ============================================================ */}
      {/* MODAL: DAY EVENTS LIST SHEET                                 */}
      {/* ============================================================ */}
      {selectedDayEvents && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Events for selected day"
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setSelectedDayEvents(null)}
        >
          <div
            className="hig-sheet-surface hig-sheet-enter rounded-[24px] max-w-lg w-full overflow-hidden max-h-[85vh] flex flex-col text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${JEWEL_TONES.rose.badge}`}>
                  <CalendarDays className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-medium text-sky-300 block">
                    {selectedDayEvents.dayDate.toLocaleDateString(undefined, { weekday: 'long' })}
                  </span>
                  <h3 className="text-lg font-semibold text-white tracking-tight truncate">
                    {selectedDayEvents.dayDate.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                  </h3>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const dateStr = toLocalISODate(selectedDayEvents.dayDate);
                    setCreateModalDate(dateStr);
                    setCreateModalInitialMode('event');
                    setEditingCalendarEvent(null);
                    setShowCreateModal(true);
                  }}
                  className="min-h-[44px] px-4 rounded-full bg-sky-400 hover:bg-sky-300 text-slate-950 flex items-center gap-1.5 text-sm font-semibold transition-all active:scale-95 cursor-pointer"
                  title="New event on this date"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Add</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDayEvents(null)}
                  className="min-w-[44px] min-h-[44px] rounded-full bg-white/[0.08] hover:bg-white/[0.16] flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 agenda-scroll">
              {selectedDayEvents.events.length === 0 ? (
                <div className="text-center py-8 space-y-5">
                  <p className="text-sm text-white/55">No events scheduled for this date.</p>
                  <div className="flex items-center justify-center gap-2.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        const dateStr = toLocalISODate(selectedDayEvents.dayDate);
                        setCreateModalDate(dateStr);
                        setCreateModalInitialMode('event');
                        setEditingCalendarEvent(null);
                        setShowCreateModal(true);
                      }}
                      className="min-h-[44px] px-5 rounded-full bg-sky-400 hover:bg-sky-300 text-slate-950 text-sm font-semibold flex items-center gap-2 active:scale-95 transition-all cursor-pointer"
                    >
                      <Plus className="w-4 h-4 stroke-[2.5]" />
                      <span>New Event</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const dateStr = toLocalISODate(selectedDayEvents.dayDate);
                        setCreateModalDate(dateStr);
                        setCreateModalInitialMode('reminder');
                        setEditingCalendarEvent(null);
                        setShowCreateModal(true);
                      }}
                      className="min-h-[44px] px-5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white text-sm font-medium flex items-center gap-2 active:scale-95 transition-all cursor-pointer"
                    >
                      <CheckSquare className={`w-4 h-4 ${JEWEL_TONES.violet.icon}`} />
                      <span>New Reminder</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] divide-y divide-white/[0.07]">
                  {selectedDayEvents.events.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => {
                        if (ev.isLocal) {
                          setCreateModalDate(toLocalISODate(new Date(ev.start)));
                          setEditingCalendarEvent(ev);
                          setShowCreateModal(true);
                        } else {
                          setSelectedDayEvents(null);
                          setSelectedEvent(ev);
                        }
                      }}
                      className="w-full min-h-[56px] px-4 py-3 hover:bg-white/[0.06] cursor-pointer transition-colors flex items-stretch justify-between gap-3 text-left group"
                      title={ev.isLocal ? 'Tap to edit or delete local event' : undefined}
                    >
                      <div className="flex items-stretch gap-3 min-w-0 flex-1">
                        <span
                          className="w-1 rounded-full shrink-0 my-0.5"
                          style={{ backgroundColor: ev.color || '#38bdf8' }}
                        />
                        <div className="min-w-0 flex-1">
                          <span className="hig-tabular text-xs text-sky-300 font-medium block">
                            {formatTime(ev.start, ev.allDay)}
                            {ev.calendarName ? ` · ${ev.calendarName}` : ''}
                          </span>
                          <h4 className="text-sm font-semibold text-white break-words whitespace-normal mt-0.5 leading-snug">
                            {ev.title}
                          </h4>
                          {ev.location && (
                            <span className="text-xs text-white/50 block truncate mt-0.5">{ev.location}</span>
                          )}
                        </div>
                      </div>
                      {ev.isLocal && (
                        <div className="flex items-center gap-1 text-xs text-sky-300 opacity-75 group-hover:opacity-100 transition-opacity shrink-0">
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {selectedDayEvents.events.length > 0 && (
              <div className="px-6 py-4 border-t border-white/[0.08] flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const dateStr = toLocalISODate(selectedDayEvents.dayDate);
                    setCreateModalDate(dateStr);
                    setCreateModalInitialMode('event');
                    setEditingCalendarEvent(null);
                    setShowCreateModal(true);
                  }}
                  className="flex-1 min-h-[44px] px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white text-sm font-medium flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-sky-300" />
                  <span>New Event</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const dateStr = toLocalISODate(selectedDayEvents.dayDate);
                    setCreateModalDate(dateStr);
                    setCreateModalInitialMode('reminder');
                    setEditingCalendarEvent(null);
                    setShowCreateModal(true);
                  }}
                  className="flex-1 min-h-[44px] px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white text-sm font-medium flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
                >
                  <CheckSquare className={`w-4 h-4 ${JEWEL_TONES.violet.icon}`} />
                  <span>New Reminder</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL: EVENT DETAILS SHEET                                   */}
      {/* ============================================================ */}
      {selectedEvent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedEvent.title}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            className="hig-sheet-surface hig-sheet-enter rounded-[24px] max-w-md w-full overflow-hidden text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-3 h-3 rounded-full shrink-0 ring-2 ring-white/20"
                  style={{ backgroundColor: selectedEvent.color || '#38bdf8' }}
                />
                <span className="text-xs font-medium text-white/65 truncate">
                  {selectedEvent.calendarName}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="min-w-[44px] min-h-[44px] rounded-full bg-white/[0.08] hover:bg-white/[0.16] flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer shrink-0"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <h3 className="text-xl font-semibold text-white tracking-tight break-words whitespace-normal">
                {selectedEvent.title}
              </h3>

              <div className="space-y-3 text-sm text-white/85 pt-3 border-t border-white/[0.08]">
                <div className="flex items-start gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${JEWEL_TONES.sky.badge}`}>
                    <Clock className="w-4 h-4" />
                  </div>
                  <span className="hig-tabular pt-0.5">
                    {selectedEvent.allDay ? (
                      (() => {
                        const { startDate, endDate, isMultiDay } = normalizeEventDates(selectedEvent);
                        if (isMultiDay) {
                          return (
                            <>
                              <span className="font-medium text-white block">
                                {startDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                                {' – '}
                                {endDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                              </span>
                              <span className="text-xs text-sky-300">All day · Multi-day</span>
                            </>
                          );
                        }
                        return (
                          <>
                            <span className="font-medium text-white block">
                              {startDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                            </span>
                            <span className="text-xs text-sky-300">All day</span>
                          </>
                        );
                      })()
                    ) : (
                      <>
                        <span className="font-medium text-white block">
                          {new Date(selectedEvent.start).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                        </span>
                        <span className="text-xs text-sky-300">
                          {formatTime(selectedEvent.start, false)}
                          {selectedEvent.end && ` – ${formatTime(selectedEvent.end, false)}`}
                        </span>
                      </>
                    )}
                  </span>
                </div>

                {selectedEvent.location && (
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${JEWEL_TONES.rose.badge}`}>
                      <MapPin className="w-4 h-4" />
                    </div>
                    <span className="text-white/85 pt-1">{selectedEvent.location}</span>
                  </div>
                )}

                {selectedEvent.description && (
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${JEWEL_TONES.indigo.badge}`}>
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="flex-1 p-3.5 bg-white/[0.04] rounded-xl border border-white/[0.08] text-xs text-white/75 leading-relaxed max-h-40 overflow-y-auto">
                      {selectedEvent.description}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-white/[0.08] flex items-center justify-between gap-3">
              {selectedEvent.isLocal ? (
                <button
                  type="button"
                  onClick={() => {
                    const ev = selectedEvent;
                    setSelectedEvent(null);
                    setCreateModalDate(toLocalISODate(new Date(ev.start)));
                    setEditingCalendarEvent(ev);
                    setShowCreateModal(true);
                  }}
                  className="min-h-[44px] px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Edit3 className="w-4 h-4 text-sky-300" />
                  <span>Edit Event</span>
                </button>
              ) : (
                <span />
              )}

              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="min-h-[44px] px-6 rounded-full bg-sky-400 hover:bg-sky-300 text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Event & Reminder Modal */}
      <CreateEventModal
        isOpen={showCreateModal}
        initialDate={createModalDate}
        initialMode={createModalInitialMode}
        editingEvent={editingCalendarEvent}
        onClose={() => {
          setShowCreateModal(false);
          setEditingCalendarEvent(null);
        }}
        onSaved={() => {
          setShowCreateModal(false);
          setEditingCalendarEvent(null);
          if (onRefresh) onRefresh();
        }}
      />
    </div>
  );
};
