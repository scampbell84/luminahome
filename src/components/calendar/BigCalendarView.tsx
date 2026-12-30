import React, { useState, useMemo, useEffect } from 'react';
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
} from 'lucide-react';
import { CreateEventModal } from '../modals/CreateEventModal';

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

interface MonthCalendarWeek {
  weekIndex: number;
  startDate: Date;
  endDate: Date;
  days: MonthCalendarDay[];
  allDaySegments: WeekEventSegment[];
  maxTracks: number;
  timedEventsByDay: Record<number, CalendarEvent[]>;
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

export const BigCalendarView: React.FC<BigCalendarViewProps> = ({
  events,
  feeds,
  config,
  onRefresh,
}) => {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month' | 'year'>('month');
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [selectedDayEvents, setSelectedDayEvents] = useState<{ dayDate: Date; events: CalendarEvent[] } | null>(null);
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [createModalDate, setCreateModalDate] = useState<string>('');
  const [createModalInitialMode, setCreateModalInitialMode] = useState<'event' | 'reminder'>('event');
  const [editingCalendarEvent, setEditingCalendarEvent] = useState<CalendarEvent | null>(null);
  const [activeFeedIds, setActiveFeedIds] = useState<Set<string>>(
    new Set(feeds.map((f) => f.id))
  );

  // Collapsible feeds list in sidebar: default is FALSE (hidden/collapsed)
  const [isCalendarsOpen, setIsCalendarsOpen] = useState<boolean>(false);

  useEffect(() => {
    setActiveFeedIds(new Set(feeds.map((f) => f.id)));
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


  // Today reference with 1-second midnight listener for instant refresh when the day changes
  const [nowDate, setNowDate] = useState<Date>(() => new Date());

  useEffect(() => {
    const checkMidnight = () => {
      const now = new Date();
      setNowDate((prev) => {
        if (prev.toDateString() !== now.toDateString()) {
          if (onRefresh) {
            onRefresh();
          }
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

  // If the view was showing yesterday before midnight, automatically advance currentDate to the new today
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

  // Day headers according to startOfWeek preference (Monday default)
  const daysOfWeek = useMemo(() => {
    if (startOfWeekPreference === 'sunday') {
      return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    }
    return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  }, [startOfWeekPreference]);

  // Filter events by active feeds
  const activeEvents = useMemo(() => {
    return events.filter((ev) => activeFeedIds.has(ev.calendarId));
  }, [events, activeFeedIds]);

  // Keep selectedDayEvents in sync when activeEvents change (after create/edit/delete)
  useEffect(() => {
    if (selectedDayEvents) {
      const dayMidnight = new Date(selectedDayEvents.dayDate.getFullYear(), selectedDayEvents.dayDate.getMonth(), selectedDayEvents.dayDate.getDate(), 0, 0, 0);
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

  // Theme styling based on config.theme (refined with Apple HIG surface restraint)
  const themeClasses = useMemo(() => {
    const t = config?.theme || 'default';
    switch (t) {
      case 'glass':
        return {
          aside: 'hig-content-surface',
          main: 'hig-content-surface',
          header: 'bg-white/[0.03] border-white/[0.08] text-white/60',
          activeButton: 'bg-sky-400/20 text-white border border-sky-300/30 font-semibold',
          todayBadge: 'bg-sky-400 text-slate-950 font-semibold',
        };
      case 'minimal':
        return {
          aside: 'bg-[#0b0e14] border border-white/[0.08]',
          main: 'bg-[#090c11] border border-white/[0.08]',
          header: 'bg-white/[0.02] border-white/[0.08] text-white/55',
          activeButton: 'bg-white/[0.12] text-white border border-white/[0.14] font-semibold',
          todayBadge: 'bg-sky-400 text-slate-950 font-semibold',
        };
      case 'vibrant':
        return {
          aside: 'bg-slate-900/90 backdrop-blur-xl border border-sky-400/20',
          main: 'bg-slate-900/80 backdrop-blur-xl border border-sky-400/20',
          header: 'bg-sky-950/40 border-white/[0.08] text-sky-200/80',
          activeButton: 'bg-sky-400/20 text-white border border-sky-300/35 font-semibold',
          todayBadge: 'bg-sky-400 text-slate-950 font-semibold',
        };
      case 'monochrome':
        return {
          aside: 'bg-neutral-950 border border-white/[0.1] text-neutral-200',
          main: 'bg-black border border-white/[0.1] text-neutral-200',
          header: 'bg-neutral-950 border-white/[0.08] text-neutral-400',
          activeButton: 'bg-white text-black font-semibold',
          todayBadge: 'bg-white text-black font-semibold',
        };
      case 'warm':
        return {
          aside: 'bg-[#15110f]/95 border border-amber-200/10 text-amber-50',
          main: 'bg-[#120f0d]/95 border border-amber-200/10 text-amber-50',
          header: 'bg-amber-950/20 border-amber-200/10 text-amber-200/70',
          activeButton: 'bg-amber-400/20 text-amber-100 border border-amber-300/30 font-semibold',
          todayBadge: 'bg-amber-400 text-slate-950 font-semibold',
        };
      case 'nordic':
        return {
          aside: 'bg-[#080e1a]/95 border border-sky-200/10 text-sky-50',
          main: 'bg-[#060b14]/95 border border-sky-200/10 text-sky-50',
          header: 'bg-sky-950/25 border-sky-200/10 text-sky-200/70',
          activeButton: 'bg-sky-400/20 text-white border border-sky-300/30 font-semibold',
          todayBadge: 'bg-sky-400 text-slate-950 font-semibold',
        };
      case 'forest':
        return {
          aside: 'bg-[#06140e]/95 border border-emerald-200/10 text-emerald-50',
          main: 'bg-[#040f0a]/95 border border-emerald-200/10 text-emerald-50',
          header: 'bg-emerald-950/25 border-emerald-200/10 text-emerald-200/70',
          activeButton: 'bg-emerald-400/20 text-emerald-100 border border-emerald-300/30 font-semibold',
          todayBadge: 'bg-emerald-400 text-slate-950 font-semibold',
        };
      case 'default':
      default:
        return {
          aside: 'hig-content-surface',
          main: 'hig-content-surface',
          header: 'bg-white/[0.03] border-white/[0.08] text-white/60',
          activeButton: 'bg-sky-400/20 text-white border border-sky-300/30 font-semibold',
          todayBadge: 'bg-sky-400 text-slate-950 font-semibold',
        };
    }
  }, [config?.theme]);

  // Compute Month Structure with Weeks and Spanning All-Day / Multi-Day Bars
  const monthData = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const monthName = currentDate.toLocaleDateString(undefined, { month: 'long' });
    const monthTitle = `${monthName} ${year}`;

    // First day of this month
    const firstDay = new Date(year, month, 1);
    const dayOfWeek = firstDay.getDay(); // 0 is Sunday
    const firstDayOfWeekIndex =
      startOfWeekPreference === 'monday' ? (dayOfWeek + 6) % 7 : dayOfWeek;
    const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();

    // Start date of the first week
    const calendarStartDate = new Date(year, month, 1 - firstDayOfWeekIndex);
    calendarStartDate.setHours(0, 0, 0, 0);

    // Calculate total weeks
    const totalDaysNeeded = firstDayOfWeekIndex + daysInCurrentMonth;
    const numWeeks = Math.ceil(totalDaysNeeded / 7);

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
        const dateKey = `${dayDate.getFullYear()}-${String(dayDate.getMonth() + 1).padStart(2, '0')}-${String(dayDate.getDate()).padStart(2, '0')}`;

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

      // Extract all-day & multi-day segments intersecting this week
      const rawSegments: WeekEventSegment[] = [];
      const timedEventsByDay: Record<number, CalendarEvent[]> = {
        0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: []
      };

      for (const ev of activeEvents) {
        const { startDate, endDate, isAllDayOrMultiDay } = normalizeEventDates(ev);

        // Check if event intersects this week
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
            // Single-day timed event: assign to corresponding day column
            for (let i = 0; i < 7; i++) {
              if (startDate.getTime() === days[i].date.getTime()) {
                timedEventsByDay[i].push(ev);
                break;
              }
            }
          }
        }
      }

      // Sort timed events chronologically
      for (let i = 0; i < 7; i++) {
        timedEventsByDay[i].sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
      }

      // Track-packing algorithm for multi-day segments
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
      year,
      month,
      monthName,
      monthTitle,
      weeks,
    };
  }, [currentDate, activeEvents, today, startOfToday, startOfWeekPreference]);

  // Compute Week View data with All-Day Spanning Bar area and Daily Timed columns
  const weekInfo = useMemo(() => {
    const startOfWeekDate = new Date(currentDate);
    const day = startOfWeekDate.getDay();
    const dayOffset =
      startOfWeekPreference === 'monday' ? (day + 6) % 7 : day;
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
      0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: []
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

    // Sort timed events
    for (let i = 0; i < 7; i++) {
      timedEventsByDay[i].sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
    }

    // Pack tracks for week view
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
      const { startDate, endDate, realStart, realEnd, isAllDayOrMultiDay } = normalizeEventDates(ev);
      if (endDate.getTime() >= dayStart.getTime() && startDate.getTime() <= dayEnd.getTime()) {
        if (isAllDayOrMultiDay) {
          allDayEvents.push(ev);
        } else {
          timedEvents.push(ev);
        }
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

  // Compute Year View Data (12 Mini Month Grids)
  const yearData = useMemo(() => {
    const year = currentDate.getFullYear();
    const months = [];

    // Map all active events to date keys for fast year-dot lookups
    const eventsByDateKey = new Map<string, CalendarEvent[]>();
    for (const ev of activeEvents) {
      const { startDate, endDate } = normalizeEventDates(ev);
      const curr = new Date(startDate);
      while (curr.getTime() <= endDate.getTime()) {
        const k = `${curr.getFullYear()}-${String(curr.getMonth() + 1).padStart(2, '0')}-${String(curr.getDate()).padStart(2, '0')}`;
        if (!eventsByDateKey.has(k)) eventsByDateKey.set(k, []);
        eventsByDateKey.get(k)!.push(ev);
        curr.setDate(curr.getDate() + 1);
      }
    }

    for (let m = 0; m < 12; m++) {
      const firstDay = new Date(year, m, 1);
      const dayOfWeek = firstDay.getDay();
      const firstDayIndex =
        startOfWeekPreference === 'monday' ? (dayOfWeek + 6) % 7 : dayOfWeek;
      const daysInMonth = new Date(year, m + 1, 0).getDate();
      const monthName = firstDay.toLocaleDateString(undefined, { month: 'long' });

      const dayCells = [];
      // Empty blanks
      for (let b = 0; b < firstDayIndex; b++) {
        dayCells.push({ blank: true, key: `b-${m}-${b}` });
      }

      // Actual days
      for (let d = 1; d <= daysInMonth; d++) {
        const dDate = new Date(year, m, d, 0, 0, 0);
        const dateKey = `${year}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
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
        dayCells,
      });
    }

    return {
      year,
      months,
    };
  }, [currentDate, activeEvents, today, startOfToday, startOfWeekPreference]);

  // Feed selection toggle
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

  // Period navigation according to active view mode
  const nextPeriod = () => {
    const next = new Date(currentDate);
    if (viewMode === 'day') {
      next.setDate(next.getDate() + 1);
    } else if (viewMode === 'week') {
      next.setDate(next.getDate() + 7);
    } else if (viewMode === 'month') {
      next.setMonth(next.getMonth() + 1);
    } else if (viewMode === 'year') {
      next.setFullYear(next.getFullYear() + 1);
    }
    setCurrentDate(next);
  };

  const prevPeriod = () => {
    const prev = new Date(currentDate);
    if (viewMode === 'day') {
      prev.setDate(prev.getDate() - 1);
    } else if (viewMode === 'week') {
      prev.setDate(prev.getDate() - 7);
    } else if (viewMode === 'month') {
      prev.setMonth(prev.getMonth() - 1);
    } else if (viewMode === 'year') {
      prev.setFullYear(prev.getFullYear() - 1);
    }
    setCurrentDate(prev);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const formatTime = (isoString: string, allDay: boolean) => {
    if (allDay) return 'All Day';
    return new Date(isoString).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  };

  const formatTimeOnly = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  };

  // Count events today
  const todayEventsCount = useMemo(() => {
    return activeEvents.filter((ev) => {
      const { startDate, endDate } = normalizeEventDates(ev);
      return today.getTime() >= startDate.getTime() && today.getTime() <= endDate.getTime();
    }).length;
  }, [activeEvents, today]);

  // Open day events list modal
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

  return (
    <div className="flex h-full w-full bg-[#070a10] p-3 md:p-4 gap-3 md:gap-4 overflow-hidden select-none font-sans text-white">
      {/* ============================================================ */}
      {/* LEFT-HAND SIDEBAR CONTROLS                                    */}
      {/* ============================================================ */}
      <aside className={`w-64 md:w-72 lg:w-[290px] shrink-0 h-full flex flex-col ${themeClasses.aside} rounded-[20px] p-4 overflow-hidden select-none`}>
        {/* Top Fixed Area */}
        <div className="shrink-0 space-y-4">
          {/* Calendar Month & Navigation */}
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-2xl bg-sky-400/15 border border-sky-300/20 flex items-center justify-center text-sky-300 shrink-0">
                <CalendarIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="hig-tabular text-xs font-medium text-white/55 block">
                  {currentDate.getFullYear()}
                </span>
                <h1 className="text-lg md:text-xl font-semibold tracking-tight text-white leading-tight truncate">
                  {viewMode === 'month' && monthData.monthName}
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
                className="col-span-1 min-h-[44px] bg-white/[0.06] hover:bg-white/[0.12] text-white/75 hover:text-white rounded-xl transition-colors flex items-center justify-center active:scale-95 cursor-pointer"
                title="Previous period"
                aria-label="Previous period"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={goToToday}
                className="col-span-2 min-h-[44px] bg-white/[0.06] hover:bg-white/[0.12] text-sm font-medium text-sky-300 hover:text-sky-200 rounded-xl transition-colors flex items-center justify-center active:scale-95 cursor-pointer"
              >
                Today
              </button>

              <button
                type="button"
                onClick={nextPeriod}
                className="col-span-1 min-h-[44px] bg-white/[0.06] hover:bg-white/[0.12] text-white/75 hover:text-white rounded-xl transition-colors flex items-center justify-center active:scale-95 cursor-pointer"
                title="Next period"
                aria-label="Next period"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Add Event / Reminder Button */}
            <button
              type="button"
              onClick={() => {
                setCreateModalDate(currentDate.toISOString().slice(0, 10));
                setCreateModalInitialMode('event');
                setEditingCalendarEvent(null);
                setShowCreateModal(true);
              }}
              className="w-full mt-2.5 min-h-[44px] px-4 rounded-full bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>New Event</span>
            </button>
          </div>

          {/* View Mode Switcher: Day, Week, Month, Year */}
          <div className="space-y-1.5 pt-3 border-t border-white/[0.08]">
            <span className="text-xs font-medium text-white/50 block px-1">
              View
            </span>
            <div className="flex flex-col gap-1">
              {[
                { id: 'day' as const, label: 'Day', icon: Clock },
                { id: 'week' as const, label: 'Week', icon: CalendarRange },
                { id: 'month' as const, label: 'Month', icon: CalendarIcon },
                { id: 'year' as const, label: 'Year', icon: LayoutGrid },
              ].map((item) => {
                const Icon = item.icon;
                const active = viewMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setViewMode(item.id)}
                    className={`w-full min-h-[40px] flex items-center gap-2.5 px-3 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                      active
                        ? themeClasses.activeButton
                        : 'text-white/70 hover:text-white hover:bg-white/[0.06] border border-transparent'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Summary Counts (Hairline Divided, Unboxed) */}
          <div className="pt-3 border-t border-white/[0.08] divide-y divide-white/[0.07] text-xs px-1">
            <div className="flex items-center justify-between pb-2">
              <span className="text-white/60">Events today</span>
              <span className="hig-tabular font-semibold text-sky-300 text-sm">
                {todayEventsCount}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2">
              <span className="text-white/60">Total synced</span>
              <span className="hig-tabular font-medium text-white/85">
                {events.length}
              </span>
            </div>
          </div>
        </div>

        {/* Collapsible Calendars Section - Only Visible Feeds list scrolls */}
        <div className="pt-3 mt-3 border-t border-white/[0.08] flex-1 min-h-0 flex flex-col overflow-hidden">
          <button
            type="button"
            onClick={() => setIsCalendarsOpen(!isCalendarsOpen)}
            className="w-full min-h-[44px] shrink-0 flex items-center justify-between px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] transition-colors group cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <CalendarDays className="w-4 h-4 text-sky-300 shrink-0" />
              <span className="text-sm font-medium text-white truncate">
                Calendars
              </span>
              <span className="hig-tabular text-xs text-white/45 shrink-0">
                {activeFeedIds.size}/{feeds.length}
              </span>
            </div>
            <div className="text-white/50 group-hover:text-white transition-colors">
              {isCalendarsOpen ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </div>
          </button>

          {isCalendarsOpen && (
            <div className="mt-2.5 flex-1 min-h-0 flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-1 mb-1.5 shrink-0">
                <span className="text-xs font-medium text-white/50">
                  Visible calendars
                </span>
                <button
                  type="button"
                  onClick={selectAllFeeds}
                  className="text-xs text-sky-300 hover:text-sky-200 font-medium cursor-pointer"
                >
                  Show all
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-thin divide-y divide-white/[0.06] pr-0.5">
                {feeds.map((feed) => {
                  const active = activeFeedIds.has(feed.id);
                  const count = events.filter((e) => e.calendarId === feed.id).length;
                  return (
                    <button
                      key={feed.id}
                      type="button"
                      onClick={() => toggleFeed(feed.id)}
                      className={`w-full min-h-[40px] flex items-center justify-between px-2 py-1.5 text-xs font-medium transition-opacity cursor-pointer ${
                        active
                          ? 'text-white hover:bg-white/[0.04]'
                          : 'text-white/40 opacity-60 hover:opacity-85'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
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
      {/* MAIN CALENDAR DISPLAY AREA (Responsive, fills all space)     */}
      {/* ============================================================ */}
      <main className={`flex-1 h-full min-w-0 flex flex-col ${themeClasses.main} rounded-[20px] overflow-hidden`}>
        {/* ============================================================ */}
        {/* VIEW 1: MONTH GRID (Dim passed dates & multi-day bars)       */}
        {/* ============================================================ */}
        {viewMode === 'month' && (
          <div className="flex-1 h-full flex flex-col min-h-0">
            {/* Weekday Headers */}
            <div className={`grid grid-cols-7 border-b ${themeClasses.header} text-center py-2.5 shrink-0 font-medium text-xs md:text-sm`}>
              {daysOfWeek.map((d, i) => (
                <div key={i} className={i === 5 || i === 6 ? 'text-white/40' : ''}>
                  {d}
                </div>
              ))}
            </div>

            {/* Weeks Container */}
            <div className="flex-1 h-full flex flex-col min-h-0 divide-y divide-white/[0.07]">
              {monthData.weeks.map((week) => (
                <div
                  key={week.weekIndex}
                  className="flex-1 min-h-0 flex flex-col relative group"
                >
                  {/* Background Columns & Grid Borders (7 columns) */}
                  <div className="absolute inset-0 grid grid-cols-7 divide-x divide-white/[0.07] pointer-events-none">
                    {week.days.map((day, dIdx) => (
                      <div
                        key={dIdx}
                        className={`h-full transition-opacity ${
                          day.isToday
                            ? 'bg-sky-400/[0.08]'
                            : day.isPassed
                            ? 'bg-black/25'
                            : !day.isCurrentMonth
                            ? 'bg-black/15'
                            : 'bg-transparent'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Foreground Content for the Week */}
                  <div className="relative z-10 flex flex-col h-full min-h-0">
                    {/* 1. Day Numbers Header Row */}
                    <div className="grid grid-cols-7 shrink-0 px-1 pt-1 pb-0.5">
                      {week.days.map((day, dIdx) => {
                        const timedEvents = week.timedEventsByDay[dIdx] || [];
                        const hasEvents = timedEvents.length > 0;
                        return (
                          <div
                            key={dIdx}
                            className={`flex items-center justify-between px-1.5 py-0.5 cursor-pointer transition-opacity ${
                              day.isPassed && !day.isToday
                                ? 'opacity-50 hover:opacity-100'
                                : ''
                            }`}
                            onClick={() => handleOpenDayModal(day.date)}
                          >
                            <div className="flex items-center gap-1 min-w-0">
                              <span
                                className={`hig-tabular text-xs sm:text-sm font-semibold flex items-center justify-center rounded-full transition-transform ${
                                  day.isToday
                                    ? `${themeClasses.todayBadge} w-6 h-6 lg:w-7 lg:h-7`
                                    : day.isPassed
                                    ? 'text-white/40 font-normal w-6 h-6'
                                    : day.isCurrentMonth
                                    ? 'text-white/90 w-6 h-6'
                                    : 'text-white/30 w-6 h-6'
                                }`}
                              >
                                {day.dayNumber}
                              </span>
                            </div>

                            {hasEvents && (
                              <span className={`hig-tabular text-[10px] hidden md:inline ${day.isToday ? 'text-sky-300 font-semibold' : 'text-white/40'}`}>
                                {timedEvents.length}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* 2. All-Day & Multi-Day Spanning Bars Area */}
                    {week.allDaySegments.length > 0 && (
                      <div
                        className="grid grid-cols-7 gap-y-1 px-1 my-0.5 shrink-0"
                        style={{
                          gridTemplateRows: `repeat(${week.maxTracks}, minmax(18px, auto))`,
                        }}
                      >
                        {week.allDaySegments.map((seg, sIdx) => {
                          const contrast = getContrastColor(seg.event.color);
                          const isPastSegment = week.days[seg.endCol]?.isPassed && !week.days[seg.startCol]?.isToday;
                          return (
                            <div
                              key={`${seg.event.id}-${week.weekIndex}-${sIdx}`}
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
                                relative h-[18px] lg:h-[20px] flex items-center px-1.5 z-10 cursor-pointer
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

                    {/* 3. Timed Events Section */}
                    <div className="flex-1 min-h-0 grid grid-cols-7 gap-1 px-1 overflow-hidden">
                      {week.days.map((day, dIdx) => {
                        const dayTimedEvents = week.timedEventsByDay[dIdx] || [];
                        const isDimmed = day.isPassed && !day.isToday;
                        return (
                          <div
                            key={dIdx}
                            className={`flex flex-col gap-1 min-h-0 overflow-y-auto scrollbar-none pb-1 ${
                              isDimmed ? 'opacity-55 hover:opacity-100 transition-opacity' : ''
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
                                className="flex items-center gap-1.5 px-1.5 py-0.5 rounded-md text-[10px] leading-tight truncate transition-colors cursor-pointer bg-white/[0.06] hover:bg-white/[0.12]"
                                title={`${formatTime(ev.start, false)} - ${ev.title}`}
                              >
                                <span
                                  className="w-1 h-3 rounded-full shrink-0"
                                  style={{ backgroundColor: ev.color || '#38bdf8' }}
                                />
                                <span className="hig-tabular text-[9px] text-white/55 hidden lg:inline shrink-0">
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
          </div>
        )}

        {/* ============================================================ */}
        {/* VIEW 2: WEEK VIEW (Dimmed passed day columns)                 */}
        {/* ============================================================ */}
        {viewMode === 'week' && (
          <div className="flex-1 h-full min-h-0 flex flex-col">
            {/* Weekday & Date Header */}
            <div className={`grid grid-cols-7 border-b ${themeClasses.header} text-center py-2.5 shrink-0 divide-x divide-white/[0.07]`}>
              {weekInfo.days.map((day, idx) => (
                <div
                  key={idx}
                  className={`px-1 sm:px-2 flex flex-col items-center justify-center transition-opacity ${
                    day.isToday
                      ? 'bg-sky-400/[0.08]'
                      : day.isPassed && !day.isToday
                      ? 'opacity-45'
                      : ''
                  }`}
                >
                  <span
                    className={`text-xs font-medium block ${
                      day.isToday ? 'text-sky-300' : 'text-white/55'
                    }`}
                  >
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

            {/* All-Day Spanning Bars Section for Week View */}
            {weekInfo.allDaySegments.length > 0 && (
              <div className="border-b border-white/[0.08] bg-white/[0.02] p-2.5 shrink-0">
                <div className="text-xs font-medium text-white/45 mb-1.5 px-1">
                  All-day
                </div>
                <div
                  className="grid grid-cols-7 gap-y-1.5 gap-x-1"
                  style={{
                    gridTemplateRows: `repeat(${weekInfo.maxTracks}, minmax(22px, auto))`,
                  }}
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
                        {!seg.isStart && <span className="text-[9px] opacity-75 mr-1">◀</span>}
                        <span className="text-[11px] font-semibold truncate leading-none flex-1">
                          {seg.event.title}
                        </span>
                        {!seg.isEnd && <span className="text-[9px] opacity-75 ml-1">▶</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 7 Daily Columns for Timed Events */}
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
                        <div className="text-xs text-white/30 text-center pt-8">
                          No events
                        </div>
                      ) : (
                        dayEvents.map((ev) => (
                          <div
                            key={ev.id}
                            onClick={() => setSelectedEvent(ev)}
                            className="p-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.07] transition-colors cursor-pointer flex items-stretch gap-2"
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
                                  <MapPin className="w-3 h-3 shrink-0" />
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
        {/* VIEW 3: DAY VIEW (Hourly Schedule & Day Overview)            */}
        {/* ============================================================ */}
        {viewMode === 'day' && (
          <div className="flex-1 h-full min-h-0 flex flex-col p-5 md:p-6 overflow-y-auto agenda-scroll">
            {/* Day Header */}
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 mb-5 border-b border-white/[0.08]">
              <div>
                <p className="text-xs font-medium text-sky-300">
                  {dayInfo.isToday ? 'Today' : dayInfo.isPassed ? 'Past day' : 'Upcoming'}
                </p>
                <h2 className="text-xl md:text-2xl font-semibold text-white tracking-tight mt-0.5">
                  {currentDate.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                </h2>
              </div>

              <div className="hig-tabular text-xs text-white/55 font-medium">
                {dayInfo.totalEvents} event{dayInfo.totalEvents === 1 ? '' : 's'}
              </div>
            </div>

            {/* All-Day Events */}
            {dayInfo.allDayEvents.length > 0 && (
              <div className="mb-6 space-y-2">
                <span className="text-xs font-medium text-white/55 block px-1">
                  All-day
                </span>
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
                        <h4 className="text-sm font-semibold text-white leading-snug">
                          {ev.title}
                        </h4>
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

            {/* Timed Events Schedule */}
            <div className="space-y-2.5">
              <span className="text-xs font-medium text-white/55 block px-1">
                Schedule
              </span>

              {dayInfo.timedEvents.length === 0 ? (
                <div className="p-10 text-center bg-white/[0.02] rounded-2xl border border-white/[0.07] space-y-1.5">
                  <Clock className="w-7 h-7 text-white/30 mx-auto" />
                  <h4 className="text-sm font-medium text-white/80">No timed events scheduled</h4>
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
                            <span className="text-xs text-white/45">
                              {formatTimeOnly(ev.end)}
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1 flex flex-col justify-center">
                          <h4 className="text-sm font-semibold text-white truncate">
                            {ev.title}
                          </h4>
                          {ev.location && (
                            <div className="flex items-center gap-1.5 text-xs text-white/50 mt-0.5">
                              <MapPin className="w-3.5 h-3.5 shrink-0" />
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
        {/* VIEW 4: YEAR VIEW (12 Month Grid Cards, Dimmed Past Days)     */}
        {/* ============================================================ */}
        {viewMode === 'year' && (
          <div className="flex-1 h-full min-h-0 p-5 md:p-6 overflow-y-auto agenda-scroll">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 mb-5 border-b border-white/[0.08]">
              <h2 className="hig-tabular text-xl md:text-2xl font-semibold text-white tracking-tight">
                {yearData.year}
              </h2>
              <span className="text-xs text-white/50">
                Select a month or day to jump in
              </span>
            </div>

            {/* 12 Months Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {yearData.months.map((m) => (
                <div
                  key={m.monthIndex}
                  className="bg-white/[0.03] rounded-2xl border border-white/[0.08] p-3.5 hover:border-white/[0.15] transition-colors flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date(yearData.year, m.monthIndex, 1);
                      setCurrentDate(d);
                      setViewMode('month');
                    }}
                    className="text-left font-semibold text-sm text-sky-300 hover:text-sky-200 pb-2 mb-2 border-b border-white/[0.07] flex items-center justify-between group cursor-pointer"
                  >
                    <span>{m.monthName}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-white/35 group-hover:text-sky-300 transition-colors" />
                  </button>

                  {/* Day of Week Headers */}
                  <div className="grid grid-cols-7 text-center text-[10px] font-medium text-white/40 mb-1.5">
                    {daysOfWeek.map((d, i) => (
                      <span key={i}>{d.slice(0, 1)}</span>
                    ))}
                  </div>

                  {/* Days */}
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
              <div className="min-w-0">
                <span className="text-xs font-medium text-sky-300 block">
                  {selectedDayEvents.dayDate.toLocaleDateString(undefined, { weekday: 'long' })}
                </span>
                <h3 className="text-lg font-semibold text-white tracking-tight truncate">
                  {selectedDayEvents.dayDate.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const dateStr = selectedDayEvents.dayDate.toISOString().slice(0, 10);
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
                        const dateStr = selectedDayEvents.dayDate.toISOString().slice(0, 10);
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
                        const dateStr = selectedDayEvents.dayDate.toISOString().slice(0, 10);
                        setCreateModalDate(dateStr);
                        setCreateModalInitialMode('reminder');
                        setEditingCalendarEvent(null);
                        setShowCreateModal(true);
                      }}
                      className="min-h-[44px] px-5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white text-sm font-medium flex items-center gap-2 active:scale-95 transition-all cursor-pointer"
                    >
                      <CheckSquare className="w-4 h-4 text-sky-300" />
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
                          setCreateModalDate(new Date(ev.start).toISOString().slice(0, 10));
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
                    const dateStr = selectedDayEvents.dayDate.toISOString().slice(0, 10);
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
                    const dateStr = selectedDayEvents.dayDate.toISOString().slice(0, 10);
                    setCreateModalDate(dateStr);
                    setCreateModalInitialMode('reminder');
                    setEditingCalendarEvent(null);
                    setShowCreateModal(true);
                  }}
                  className="flex-1 min-h-[44px] px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white text-sm font-medium flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
                >
                  <CheckSquare className="w-4 h-4 text-sky-300" />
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
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: selectedEvent.color || '#38bdf8' }}
                />
                <span className="text-xs font-medium text-white/60 truncate">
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
                  <Clock className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                  <span className="hig-tabular">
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
                              <span className="text-xs text-sky-300">
                                All day · Multi-day
                              </span>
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
                    <MapPin className="w-4 h-4 text-white/50 shrink-0 mt-0.5" />
                    <span className="text-white/80">{selectedEvent.location}</span>
                  </div>
                )}

                {selectedEvent.description && (
                  <div className="mt-2 p-3.5 bg-white/[0.04] rounded-xl border border-white/[0.08] text-xs text-white/70 leading-relaxed max-h-40 overflow-y-auto">
                    {selectedEvent.description}
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-white/[0.08] flex justify-end">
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

      {/* Interactive Create / Edit Event & Reminder Modal */}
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
          if (onRefresh) {
            onRefresh();
          }
        }}
      />
    </div>
  );
};
