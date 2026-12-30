import React, { useState, useEffect, useMemo } from 'react';
import { CalendarEvent, AppConfig } from '../../types/config';
import { Calendar as CalendarIcon, Clock, MapPin, ChevronRight, Plus, Edit3 } from 'lucide-react';
import { CreateEventModal } from '../modals/CreateEventModal';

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

  const renderAgendaList = () => {
    const totalCount =
      groupedEvents.today.length + groupedEvents.tomorrow.length + groupedEvents.upcoming.length;

    if (totalCount === 0) {
      return (
        <div className="hig-content-surface py-8 px-4 text-center text-white/55 text-[14px]">
          No upcoming events scheduled
        </div>
      );
    }

    return (
      <div className="space-y-4 agenda-scroll max-h-[320px] md:max-h-[380px] lg:max-h-[460px] xl:max-h-[520px] overflow-y-auto pr-1.5">
        {/* Today Section */}
        {groupedEvents.today.length > 0 && (
          <div>
            <div className="text-[13px] font-semibold text-sky-300 mb-2 flex items-center justify-between px-1">
              <span>Today</span>
              <span className="text-[12px] font-medium text-white/55 hig-tabular">
                {groupedEvents.today.length}{' '}
                {groupedEvents.today.length === 1 ? 'event' : 'events'}
              </span>
            </div>
            <div className="hig-content-surface p-1.5 divide-y divide-white/[0.07]">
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
            <div className="text-[13px] font-semibold text-white/85 mb-2 flex items-center justify-between px-1">
              <span>Tomorrow</span>
              <span className="text-[12px] font-medium text-white/50 hig-tabular">
                {groupedEvents.tomorrow.length}{' '}
                {groupedEvents.tomorrow.length === 1 ? 'event' : 'events'}
              </span>
            </div>
            <div className="hig-content-surface p-1.5 divide-y divide-white/[0.07]">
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
            <div className="text-[13px] font-semibold text-white/65 mb-2 px-1">
              Upcoming
            </div>
            <div className="hig-content-surface p-1.5 divide-y divide-white/[0.07]">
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
      <div className="hig-content-surface p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[15px] font-semibold text-white tracking-[-0.01em]">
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
        <div className="grid grid-cols-7 gap-1 text-center hig-tabular">
          {blanks.map((_, i) => (
            <div key={`blank-${i}`} className="h-9 w-full" />
          ))}

          {dayNumbers.map((day) => {
            const isToday = day === monthData.currentDay;
            const isPassed = day < monthData.currentDay;

            const handleDayClick = () => {
              if (config.allowTouchCreation !== false) {
                const padMonth = String(monthData.currentMonth + 1).padStart(2, '0');
                const padDay = String(day).padStart(2, '0');
                const targetDate = `${monthData.currentYear}-${padMonth}-${padDay}`;
                setSelectedDateForModal(targetDate);
                setEditingEvent(null);
                setShowCreateModal(true);
              }
            };

            return (
              <button
                type="button"
                key={day}
                onClick={handleDayClick}
                className={`h-9 w-full rounded-full flex items-center justify-center text-[13px] transition-[background-color,color,transform] duration-150 active:scale-[0.94] cursor-pointer ${
                  isToday
                    ? 'bg-sky-400 font-semibold text-slate-950 shadow-sm'
                    : isPassed
                    ? 'text-white/35 hover:text-white/75 hover:bg-white/[0.06]'
                    : 'text-white/85 hover:text-white hover:bg-white/[0.10]'
                }`}
                title="Tap to add event on this day"
              >
                <span className="leading-none">{day}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col text-white select-none text-kiosk-shadow">
      {/* Widget Header with 44px Touch Add Event Trigger */}
      <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <CalendarIcon className="w-[18px] h-[18px] text-sky-300 shrink-0" />
          <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-white">
            Schedule &amp; Events
          </h2>
        </div>

        <div className="flex items-center gap-3">
          {config.showLegend && (
            <div className="hidden sm:flex items-center gap-3 text-[12px] text-white/70">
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

          {config.allowTouchCreation !== false && (
            <button
              type="button"
              onClick={() => {
                setEditingEvent(null);
                setSelectedDateForModal(new Date().toISOString().slice(0, 10));
                setShowCreateModal(true);
              }}
              className="min-h-[40px] px-3.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-sky-300 hover:text-sky-200 border border-white/12 flex items-center gap-1.5 text-[13px] font-medium active:scale-[0.97] transition-[background-color,color,transform] duration-150 cursor-pointer whitespace-nowrap"
              title="Add Event"
            >
              <Plus className="w-4 h-4" />
              <span>New Event</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content according to view */}
      {view === 'agenda' && renderAgendaList()}
      {view === 'month' && renderMonthGrid()}
      {view === 'split' && (
        <div className="flex flex-col md:flex-row gap-4 items-start">
          <div className="w-full md:w-[258px] lg:w-[272px] shrink-0">
            {renderMonthGrid()}
          </div>
          <div className="flex-1 min-w-0 w-full">{renderAgendaList()}</div>
        </div>
      )}

      {/* Interactive Create / Edit Event Sheet */}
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
