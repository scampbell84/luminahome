import React, { useState, useEffect, useMemo } from 'react';
import { CalendarEvent, AppConfig } from '../../types/config';
import { Calendar as CalendarIcon, MapPin, Edit3 } from 'lucide-react';
import { CreateEventModal } from '../modals/CreateEventModal';
import { JEWEL_TONES } from '../../utils/iconTones';

interface CalendarWidgetProps {
  config: AppConfig['calendar'];
}

export const CalendarWidget: React.FC<CalendarWidgetProps> = ({ config }) => {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [view, setView] = useState<'split' | 'agenda' | 'month'>(config.view || 'split');
  const [todayDate, setTodayDate] = useState<Date>(() => new Date());
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [selectedDateForModal, setSelectedDateForModal] = useState<string | undefined>(undefined);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  useEffect(() => {
    setView(config.view || 'split');
  }, [config.view]);

  const fetchCalendar = async () => {
    try {
      const res = await fetch('/api/calendar', {
        headers: { Accept: 'application/json' },
      });
      const contentType = res.headers.get('content-type');
      if (res.ok && contentType && contentType.includes('application/json')) {
        const data = await res.json();
        setEvents(data.events || []);
      }
    } catch (err) {
      console.warn('Failed to fetch calendar:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalendar();
    const intervalMinutes = Math.max(5, config.refreshIntervalMinutes || 15);
    const interval = setInterval(fetchCalendar, intervalMinutes * 60 * 1000);
    return () => clearInterval(interval);
  }, [config.refreshIntervalMinutes, config.feeds]);

  // Synchronize calendar precisely across midnight so the highlight moves immediately
  useEffect(() => {
    const checkMidnight = () => {
      const now = new Date();
      setTodayDate((prev) => {
        if (prev.toDateString() !== now.toDateString()) {
          // Midnight has arrived! Fetch fresh calendar data and advance date state
          fetchCalendar();
          return now;
        }
        return prev;
      });
    };

    // Check every second to switch at 00:00:00 without delay
    const midnightInterval = setInterval(checkMidnight, 1000);
    return () => clearInterval(midnightInterval);
  }, []);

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

  // Group events for agenda view with full multi-day support
  const groupedEvents = useMemo(() => {
    const today = new Date(todayDate);
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayEvents: CalendarEvent[] = [];
    const tomorrowEvents: CalendarEvent[] = [];
    const upcomingEvents: CalendarEvent[] = [];

    for (const ev of events) {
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
        e = ev.end ? new Date(ev.end) : s;
      }
      const sDate = new Date(s.getFullYear(), s.getMonth(), s.getDate(), 0, 0, 0);
      const eDate = new Date(e.getFullYear(), e.getMonth(), e.getDate(), 0, 0, 0);

      if (today.getTime() >= sDate.getTime() && today.getTime() <= eDate.getTime()) {
        todayEvents.push(ev);
      }
      if (tomorrow.getTime() >= sDate.getTime() && tomorrow.getTime() <= eDate.getTime()) {
        tomorrowEvents.push(ev);
      }
      if (sDate.getTime() > tomorrow.getTime()) {
        upcomingEvents.push(ev);
      }
    }

    return {
      today: todayEvents,
      tomorrow: tomorrowEvents,
      upcoming: upcomingEvents.slice(0, Math.max(config.maxAgendaItems || 15, 30)),
    };
  }, [events, todayDate, config.maxAgendaItems]);

  // Generate Month Grid Data including multi-day spanning events
  const monthData = useMemo(() => {
    const now = todayDate;
    const year = now.getFullYear();
    const month = now.getMonth();
    const monthName = now.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

    const startOfWeek = config.startOfWeek || 'monday';
    const rawFirstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday
    const firstDayIndex = startOfWeek === 'monday' 
      ? (rawFirstDayIndex + 6) % 7 
      : rawFirstDayIndex;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Map events by day number
    const eventsByDay: Record<number, CalendarEvent[]> = {};
    for (const ev of events) {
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
        e = ev.end ? new Date(ev.end) : s;
      }
      const sDay = new Date(s.getFullYear(), s.getMonth(), s.getDate(), 0, 0, 0);
      const eDay = new Date(e.getFullYear(), e.getMonth(), e.getDate(), 0, 0, 0);

      for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
        const d = new Date(year, month, dayNum);
        if (d.getTime() >= sDay.getTime() && d.getTime() <= eDay.getTime()) {
          if (!eventsByDay[dayNum]) eventsByDay[dayNum] = [];
          eventsByDay[dayNum].push(ev);
        }
      }
    }

    return {
      monthName,
      firstDayIndex,
      daysInMonth,
      currentDay: now.getDate(),
      currentMonth: month,
      currentYear: year,
      eventsByDay,
    };
  }, [events, todayDate, config.startOfWeek]);

  const formatEventTime = (ev: CalendarEvent) => {
    if (ev.allDay) {
      const s = parseLocalDate(ev.start, false);
      const e = ev.end ? parseLocalDate(ev.end, true) : s;
      const sDate = new Date(s.getFullYear(), s.getMonth(), s.getDate(), 0, 0, 0);
      const eDate = new Date(e.getFullYear(), e.getMonth(), e.getDate(), 0, 0, 0);
      const isMulti = eDate.getTime() > sDate.getTime();
      return isMulti ? 'All Day (Multi-day)' : 'All Day';
    }
    const s = new Date(ev.start);
    return s.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  };

  const formatUpcomingDateHeader = (dateStr: string) => {
    const d = parseLocalDate(dateStr, false);
    return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const monthEventDayCount = Object.keys(monthData.eventsByDay).length;

  const summaryText = useMemo(() => {
    const parts: string[] = [];
    if (groupedEvents.today.length > 0) {
      parts.push(`${groupedEvents.today.length} today`);
    }
    if (groupedEvents.tomorrow.length > 0) {
      parts.push(`${groupedEvents.tomorrow.length} tomorrow`);
    }
    if (parts.length === 0) {
      const total = groupedEvents.upcoming.length;
      return total > 0 ? `${total} upcoming` : 'Clear schedule';
    }
    return parts.join(' · ');
  }, [groupedEvents]);

  const renderAgendaList = () => {
    const totalCount =
      groupedEvents.today.length + groupedEvents.tomorrow.length + groupedEvents.upcoming.length;

    if (totalCount === 0) {
      return (
        <div className="flex-1 min-h-0 rounded-2xl bg-white/[0.035] border border-white/[0.07] py-10 px-4 flex items-center justify-center text-center text-white/50 text-[14px]">
          {loading ? 'Loading schedule…' : 'No upcoming events scheduled'}
        </div>
      );
    }

    return (
      <div className="flex-1 min-h-0 h-full overflow-y-auto agenda-scroll pr-1 space-y-3.5">
        {/* Today Section */}
        {groupedEvents.today.length > 0 && (
          <div>
            <div className="text-[12.5px] font-semibold text-sky-300 mb-1.5 flex items-center justify-between px-1">
              <span>Today</span>
              <span className="text-[11.5px] font-medium text-white/50 hig-tabular">
                {groupedEvents.today.length}{' '}
                {groupedEvents.today.length === 1 ? 'event' : 'events'}
              </span>
            </div>
            <div className="rounded-2xl bg-white/[0.04] border border-white/[0.07] p-1 divide-y divide-white/[0.07]">
              {groupedEvents.today.map((ev) => (
                <AgendaItem
                  key={ev.id}
                  event={ev}
                  formatTime={formatEventTime}
                  onEdit={
                    ev.isLocal
                      ? (target) => {
                          setEditingEvent(target);
                          setSelectedDateForModal(
                            new Date(target.start).toISOString().slice(0, 10)
                          );
                          setShowCreateModal(true);
                        }
                      : undefined
                  }
                />
              ))}
            </div>
          </div>
        )}

        {/* Tomorrow Section */}
        {groupedEvents.tomorrow.length > 0 && (
          <div>
            <div className="text-[12.5px] font-semibold text-white/85 mb-1.5 flex items-center justify-between px-1">
              <span>Tomorrow</span>
              <span className="text-[11.5px] font-medium text-white/45 hig-tabular">
                {groupedEvents.tomorrow.length}{' '}
                {groupedEvents.tomorrow.length === 1 ? 'event' : 'events'}
              </span>
            </div>
            <div className="rounded-2xl bg-white/[0.04] border border-white/[0.07] p-1 divide-y divide-white/[0.07]">
              {groupedEvents.tomorrow.map((ev) => (
                <AgendaItem
                  key={ev.id}
                  event={ev}
                  formatTime={formatEventTime}
                  onEdit={
                    ev.isLocal
                      ? (target) => {
                          setEditingEvent(target);
                          setSelectedDateForModal(
                            new Date(target.start).toISOString().slice(0, 10)
                          );
                          setShowCreateModal(true);
                        }
                      : undefined
                  }
                />
              ))}
            </div>
          </div>
        )}

        {/* Later This Week / Month */}
        {groupedEvents.upcoming.length > 0 && (
          <div>
            <div className="text-[12.5px] font-semibold text-white/65 mb-1.5 px-1">
              Upcoming
            </div>
            <div className="rounded-2xl bg-white/[0.04] border border-white/[0.07] p-1 divide-y divide-white/[0.07]">
              {groupedEvents.upcoming.map((ev) => (
                <AgendaItem
                  key={ev.id}
                  event={ev}
                  formatTime={formatEventTime}
                  dateHeader={formatUpcomingDateHeader(ev.start)}
                  onEdit={
                    ev.isLocal
                      ? (target) => {
                          setEditingEvent(target);
                          setSelectedDateForModal(
                            new Date(target.start).toISOString().slice(0, 10)
                          );
                          setShowCreateModal(true);
                        }
                      : undefined
                  }
                />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderMonthGrid = () => {
    const startOfWeek = config.startOfWeek || 'monday';
    const days =
      startOfWeek === 'sunday'
        ? ['S', 'M', 'T', 'W', 'T', 'F', 'S']
        : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const blanks = Array.from({ length: monthData.firstDayIndex });
    const dayNumbers = Array.from({ length: monthData.daysInMonth }, (_, i) => i + 1);

    return (
      <div className="rounded-2xl bg-white/[0.04] border border-white/[0.07] p-3.5 h-full flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-3 px-0.5">
            <span className="text-[14.5px] font-semibold text-white tracking-[-0.01em]">
              {monthData.monthName}
            </span>
          </div>

          {/* Day of Week Header */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
            {days.map((d, i) => (
              <span key={i} className="text-[11px] font-medium text-white/45">
                {d}
              </span>
            ))}
          </div>

          {/* Month Day Cells */}
          <div className="grid grid-cols-7 gap-y-1 gap-x-0.5 text-center hig-tabular">
            {blanks.map((_, i) => (
              <div key={`blank-${i}`} className="h-8 lg:h-9 w-full" />
            ))}

            {dayNumbers.map((day) => {
              const isToday = day === monthData.currentDay;
              const isPassed = day < monthData.currentDay;
              const dayEvents = monthData.eventsByDay[day] || [];
              const hasEvents = dayEvents.length > 0;

              return (
                <div
                  key={day}
                  className="h-8 lg:h-9 w-full flex flex-col items-center justify-center relative"
                >
                  <span
                    className={`w-7 h-7 lg:w-8 lg:h-8 rounded-full flex items-center justify-center text-[12.5px] leading-none transition-colors ${
                      isToday
                        ? 'bg-sky-400 font-semibold text-slate-950 shadow-sm'
                        : isPassed
                        ? 'text-white/35'
                        : hasEvents
                        ? 'text-white font-medium'
                        : 'text-white/75'
                    }`}
                  >
                    {day}
                  </span>
                  {hasEvents && !isToday && (
                    <span
                      className="w-1 h-1 rounded-full bg-sky-300/80 absolute bottom-0.5"
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Grounded quiet footer summary */}
        <div className="mt-3 pt-2.5 border-t border-white/[0.07] flex items-center justify-between text-[11.5px] text-white/50 hig-tabular px-0.5">
          <span>
            {todayDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
          </span>
          <span>
            {monthEventDayCount} {monthEventDayCount === 1 ? 'busy day' : 'busy days'}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="hig-content-surface p-4 md:p-5 h-full min-h-0 flex flex-col text-white select-none text-kiosk-shadow">
      {/* Unified Widget Header — aligned cleanly with Countdowns & other dashboard cards */}
      <div className="flex items-center justify-between gap-3 pb-3 mb-3.5 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${JEWEL_TONES.rose.badge}`}>
            <CalendarIcon className="w-3.5 h-3.5" />
          </div>
          <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-white truncate">
            Schedule &amp; Events
          </h2>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {config.showLegend && (
            <div className="hidden xl:flex items-center gap-3 text-[12px] text-white/65">
              {config.feeds
                .filter((f) => f.enabled)
                .map((feed) => (
                  <div key={feed.id} className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: feed.color }}
                    />
                    <span className="font-medium">{feed.name}</span>
                  </div>
                ))}
            </div>
          )}

          <span className="text-[12px] text-white/50 hig-tabular whitespace-nowrap">
            {summaryText}
          </span>
        </div>
      </div>

      {/* Main Content — stretches to 100% of available card height */}
      {view === 'agenda' && <div className="flex-1 min-h-0 flex flex-col">{renderAgendaList()}</div>}
      {view === 'month' && <div className="flex-1 min-h-0 flex flex-col">{renderMonthGrid()}</div>}
      {view === 'split' && (
        <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-4 items-stretch">
          <div className="w-full md:w-[244px] lg:w-[264px] xl:w-[280px] shrink-0">
            {renderMonthGrid()}
          </div>
          <div className="flex-1 min-w-0 min-h-0 flex flex-col">{renderAgendaList()}</div>
        </div>
      )}

      {/* Edit Sheet for existing local events only */}
      <CreateEventModal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          setEditingEvent(null);
        }}
        onSaved={fetchCalendar}
        initialDate={selectedDateForModal}
        editingEvent={editingEvent}
      />
    </div>
  );
};

// Sub-component: Individual Agenda Row (Apple Calendar slim capsule accent, 48px touch height)
interface AgendaItemProps {
  event: CalendarEvent;
  formatTime: (e: CalendarEvent) => string;
  dateHeader?: string;
  onEdit?: (event: CalendarEvent) => void;
}

const AgendaItem: React.FC<AgendaItemProps> = ({ event, formatTime, dateHeader, onEdit }) => {
  const isEditable = event.isLocal && Boolean(onEdit);

  const rowContent = (
    <div className="flex items-stretch gap-3 w-full">
      <span
        className="w-1 rounded-full shrink-0 my-0.5"
        style={{ backgroundColor: event.color || '#38bdf8' }}
        aria-hidden="true"
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-3">
          <h4 className="text-[14px] font-medium text-white break-words leading-snug">
            {event.title}
          </h4>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[12px] hig-tabular font-medium text-white/65 whitespace-nowrap">
              {dateHeader ? `${dateHeader} · ` : ''}
              {formatTime(event)}
            </span>
            {isEditable && (
              <Edit3 className="w-3.5 h-3.5 text-sky-300/70 group-hover:text-sky-300 transition-colors" />
            )}
          </div>
        </div>

        {event.location && (
          <div className="flex items-center gap-1 text-[12px] text-white/55 mt-0.5 truncate">
            <MapPin className="w-3 h-3 text-white/45 shrink-0" />
            <span className="truncate">{event.location}</span>
          </div>
        )}
      </div>
    </div>
  );

  if (isEditable) {
    return (
      <button
        type="button"
        onClick={() => onEdit?.(event)}
        className="w-full text-left min-h-[48px] px-3 py-2.5 rounded-xl hover:bg-white/[0.07] active:scale-[0.99] transition-[background-color,transform] duration-150 cursor-pointer group flex items-center"
        title="Tap to edit or delete event"
      >
        {rowContent}
      </button>
    );
  }

  return (
    <div className="w-full min-h-[46px] px-3 py-2.5 rounded-xl flex items-center">
      {rowContent}
    </div>
  );
};
