import React, { useState, useEffect } from 'react';
import { CalendarEvent } from '../../types/config';
import {
  X,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Tag,
  Check,
  Trash2,
  Sparkles,
  CheckSquare,
  CalendarPlus,
  Bell,
  UtensilsCrossed,
  GraduationCap,
  HeartPulse,
  Recycle,
  Briefcase,
  PartyPopper,
  Dumbbell,
  Home,
  Droplets,
  ShoppingCart,
  Pill,
  Phone,
  Package,
  CreditCard,
} from 'lucide-react';
import { JEWEL_TONES, JewelTone } from '../../utils/iconTones';

export interface CreateEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  initialDate?: string; // YYYY-MM-DD
  initialMode?: 'event' | 'reminder';
  editingEvent?: CalendarEvent | null;
}

const EVENT_PRESET_CATEGORIES: Array<{
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: JewelTone;
  color: string;
}> = [
  { label: 'Family Dinner', icon: UtensilsCrossed, tone: 'emerald', color: '#34d399' },
  { label: 'School Run', icon: GraduationCap, tone: 'amber', color: '#fbbf24' },
  { label: 'Doctor / Dentist', icon: HeartPulse, tone: 'rose', color: '#f87171' },
  { label: 'Trash & Recycling', icon: Recycle, tone: 'teal', color: '#2dd4bf' },
  { label: 'Work Meeting', icon: Briefcase, tone: 'violet', color: '#a855f7' },
  { label: 'Birthday / Party', icon: PartyPopper, tone: 'fuchsia', color: '#ec4899' },
  { label: 'Workout / Sports', icon: Dumbbell, tone: 'orange', color: '#f97316' },
  { label: 'Home Chores', icon: Home, tone: 'sky', color: '#38bdf8' },
];

const REMINDER_PRESET_CATEGORIES: Array<{
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: JewelTone;
}> = [
  { label: 'Take out bins & recycling', icon: Recycle, tone: 'teal' },
  { label: 'Water indoor plants', icon: Droplets, tone: 'emerald' },
  { label: 'Pick up groceries & milk', icon: ShoppingCart, tone: 'sky' },
  { label: 'Take medicine / vitamins', icon: Pill, tone: 'rose' },
  { label: 'Call school / doctor', icon: Phone, tone: 'indigo' },
  { label: 'Tidy living room & kitchen', icon: Home, tone: 'amber' },
  { label: 'Collect parcel / delivery', icon: Package, tone: 'orange' },
  { label: 'Pay monthly bills', icon: CreditCard, tone: 'violet' },
];

const COLOR_OPTIONS = [
  '#38bdf8', // Sky
  '#34d399', // Emerald
  '#a855f7', // Purple
  '#fbbf24', // Amber
  '#f87171', // Rose
  '#ec4899', // Pink
  '#f97316', // Orange
  '#64748b', // Slate
];

export const CreateEventModal: React.FC<CreateEventModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  initialDate,
  initialMode = 'event',
  editingEvent,
}) => {
  const [mode, setMode] = useState<'event' | 'reminder'>('event');

  // Event State
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [allDay, setAllDay] = useState(false);
  const [location, setLocation] = useState('');
  const [color, setColor] = useState('#38bdf8');

  // Reminder State
  const [reminderText, setReminderText] = useState('');
  const [pinToCalendar, setPinToCalendar] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editingEvent) {
      setMode('event');
      setTitle(editingEvent.title);
      const startD = new Date(editingEvent.start);
      setDate(startD.toISOString().slice(0, 10));
      setAllDay(Boolean(editingEvent.allDay));
      setStartTime(startD.toTimeString().slice(0, 5));
      const endD = new Date(editingEvent.end);
      setEndTime(endD.toTimeString().slice(0, 5));
      setLocation(editingEvent.location || '');
      setColor(editingEvent.color || '#38bdf8');
    } else {
      setMode(initialMode);
      const today = initialDate || new Date().toISOString().slice(0, 10);
      setDate(today);
      setTitle('');
      setReminderText('');
      setAllDay(false);
      setStartTime('09:00');
      setEndTime('10:00');
      setLocation('');
      setColor('#38bdf8');
      setPinToCalendar(true);
    }
    setError(null);
  }, [isOpen, initialDate, initialMode, editingEvent]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      if (mode === 'event') {
        if (!title.trim()) {
          throw new Error('Please enter an event title');
        }
        if (!date) {
          throw new Error('Please choose a date');
        }

        const startIso = allDay
          ? `${date}T00:00:00.000Z`
          : new Date(`${date}T${startTime}:00`).toISOString();
        const endIso = allDay
          ? `${date}T23:59:59.000Z`
          : new Date(`${date}T${endTime}:00`).toISOString();

        const payload = {
          title: title.trim(),
          start: startIso,
          end: endIso,
          allDay,
          location: location.trim() || undefined,
          color,
        };

        const url = editingEvent
          ? `/api/calendar/events/${editingEvent.id}`
          : '/api/calendar/events';
        const method = editingEvent ? 'PUT' : 'POST';

        const res = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Failed to save event');
        }
      } else {
        if (!reminderText.trim()) {
          throw new Error('Please enter a reminder description');
        }

        const notesRes = await fetch('/api/notes/add', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: date
              ? `${reminderText.trim()} (${new Date(date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })})`
              : reminderText.trim(),
          }),
        });

        const notesData = await notesRes.json();
        if (!notesRes.ok || !notesData.ok) {
          throw new Error(notesData.error || 'Failed to add reminder');
        }

        if (pinToCalendar && date) {
          await fetch('/api/calendar/events', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: `Reminder: ${reminderText.trim()}`,
              start: `${date}T00:00:00.000Z`,
              end: `${date}T23:59:59.000Z`,
              allDay: true,
              color: '#a855f7',
            }),
          });
        }
      }

      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error saving item');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingEvent) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/calendar/events/${editingEvent.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to delete event');
      }
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error deleting event');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formattedDisplayDate = date
    ? new Date(date + 'T12:00:00').toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  const headerTone = mode === 'reminder' ? JEWEL_TONES.violet : JEWEL_TONES.rose;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingEvent ? 'Edit Event' : mode === 'reminder' ? 'New Reminder' : 'New Event'}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-black/65 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="hig-sheet-surface hig-sheet-enter w-full max-w-lg rounded-[24px] overflow-hidden flex flex-col max-h-[90vh] text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sheet Header */}
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${headerTone.badge}`}>
              {mode === 'reminder' ? <CheckSquare className="w-5 h-5" /> : <CalendarIcon className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-white tracking-tight truncate">
                {editingEvent ? 'Edit Event' : mode === 'reminder' ? 'New Reminder' : 'New Event'}
              </h3>
              <p className="text-xs text-white/55 truncate">
                {formattedDisplayDate || 'Schedule entry'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="min-w-[44px] min-h-[44px] rounded-full bg-white/[0.08] hover:bg-white/[0.16] active:scale-95 flex items-center justify-center text-white/80 hover:text-white transition-all cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Apple Segmented Mode Control */}
        {!editingEvent && (
          <div className="px-6 pt-3.5 pb-1">
            <div className="p-1 rounded-full bg-white/[0.07] border border-white/[0.08] flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMode('event')}
                className={`flex-1 min-h-[40px] px-3 rounded-full text-sm font-medium transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  mode === 'event'
                    ? 'bg-white text-slate-950 font-semibold shadow-sm'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                <CalendarPlus className="w-4 h-4" />
                <span>Event</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('reminder')}
                className={`flex-1 min-h-[40px] px-3 rounded-full text-sm font-medium transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  mode === 'reminder'
                    ? 'bg-white text-slate-950 font-semibold shadow-sm'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                <CheckSquare className="w-4 h-4" />
                <span>Reminder</span>
              </button>
            </div>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="px-6 py-4 overflow-y-auto space-y-4 flex-1 scrollbar-thin">
          {error && (
            <div className="px-4 py-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs font-medium">
              {error}
            </div>
          )}

          {/* ===================== EVENT MODE ===================== */}
          {mode === 'event' && (
            <>
              <div>
                <label className="text-xs font-medium text-white/60 mb-2 flex items-center gap-1.5">
                  <Sparkles className={`w-3.5 h-3.5 ${JEWEL_TONES.amber.icon}`} />
                  <span>Quick Presets</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {EVENT_PRESET_CATEGORIES.map((preset) => {
                    const isSelected = title === preset.label;
                    const Icon = preset.icon;
                    const tone = JEWEL_TONES[preset.tone];
                    return (
                      <button
                        type="button"
                        key={preset.label}
                        onClick={() => {
                          setTitle(preset.label);
                          setColor(preset.color);
                        }}
                        className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs text-left font-medium transition-all active:scale-95 flex items-center gap-2 truncate cursor-pointer ${
                          isSelected
                            ? `${tone.activeSurface}`
                            : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.08] text-white/85'
                        }`}
                      >
                        <span className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${tone.badge}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="truncate">{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-white/70 mb-1.5">
                  Event Title <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Parent Teacher Conference"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/[0.12] text-white placeholder-white/35 focus:outline-none focus:border-sky-400/70 focus:ring-2 focus:ring-sky-400/25 text-sm font-normal"
                  required
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-white/70 mb-1.5">Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="hig-tabular w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/[0.12] text-white text-sm focus:outline-none focus:border-sky-400/70 focus:ring-2 focus:ring-sky-400/25"
                    required
                  />
                </div>
                <div className="flex flex-col justify-end">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={allDay}
                    onClick={() => setAllDay(!allDay)}
                    className={`min-h-[44px] px-3.5 rounded-xl border flex items-center justify-between gap-2 text-xs font-medium transition-all active:scale-95 cursor-pointer ${
                      allDay
                        ? 'bg-sky-400/15 border-sky-300/35 text-white'
                        : 'bg-white/[0.05] border-white/[0.1] text-white/75 hover:text-white'
                    }`}
                  >
                    <span>All Day</span>
                    <span
                      className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                        allDay ? 'bg-sky-400 justify-end' : 'bg-white/20 justify-start'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                    </span>
                  </button>
                </div>
              </div>

              {!allDay && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-white/70 mb-1.5 flex items-center gap-1.5">
                      <Clock className={`w-3.5 h-3.5 ${JEWEL_TONES.sky.icon}`} />
                      <span>Start Time</span>
                    </label>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="hig-tabular w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/[0.12] text-white text-sm focus:outline-none focus:border-sky-400/70 focus:ring-2 focus:ring-sky-400/25"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-white/70 mb-1.5 flex items-center gap-1.5">
                      <Clock className={`w-3.5 h-3.5 ${JEWEL_TONES.sky.icon}`} />
                      <span>End Time</span>
                    </label>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="hig-tabular w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/[0.12] text-white text-sm focus:outline-none focus:border-sky-400/70 focus:ring-2 focus:ring-sky-400/25"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-medium text-white/70 mb-1.5 flex items-center gap-1.5">
                  <MapPin className={`w-3.5 h-3.5 ${JEWEL_TONES.rose.icon}`} />
                  <span>Location (Optional)</span>
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Community Hall, Living Room"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/[0.12] text-white placeholder-white/35 text-sm focus:outline-none focus:border-sky-400/70 focus:ring-2 focus:ring-sky-400/25"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-white/70 mb-1.5 flex items-center gap-1.5">
                  <Tag className={`w-3.5 h-3.5 ${JEWEL_TONES.violet.icon}`} />
                  <span>Calendar Color</span>
                </label>
                <div className="flex items-center gap-1 flex-wrap">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setColor(c)}
                      className="w-11 h-11 rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
                      aria-label={`Select color ${c}`}
                    >
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                          color === c
                            ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110'
                            : 'opacity-80 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: c }}
                      >
                        {color === c && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ===================== REMINDER MODE ===================== */}
          {mode === 'reminder' && (
            <>
              <div>
                <label className="text-xs font-medium text-white/60 mb-2 flex items-center gap-1.5">
                  <Bell className={`w-3.5 h-3.5 ${JEWEL_TONES.violet.icon}`} />
                  <span>Quick Presets</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {REMINDER_PRESET_CATEGORIES.map((preset) => {
                    const isSelected = reminderText === preset.label;
                    const Icon = preset.icon;
                    const tone = JEWEL_TONES[preset.tone];
                    return (
                      <button
                        type="button"
                        key={preset.label}
                        onClick={() => setReminderText(preset.label)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs text-left font-medium transition-all active:scale-95 flex items-center gap-2.5 truncate cursor-pointer ${
                          isSelected
                            ? `${tone.activeSurface}`
                            : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.08] text-white/85'
                        }`}
                      >
                        <span className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${tone.badge}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="truncate">{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-white/70 mb-1.5">
                  Reminder <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  value={reminderText}
                  onChange={(e) => setReminderText(e.target.value)}
                  placeholder="e.g., Take out recycling bins before 8am"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/[0.12] text-white placeholder-white/35 focus:outline-none focus:border-sky-400/70 focus:ring-2 focus:ring-sky-400/25 text-sm font-normal"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-white/70 mb-1.5">Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="hig-tabular w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/[0.12] text-white text-sm focus:outline-none focus:border-sky-400/70 focus:ring-2 focus:ring-sky-400/25"
                  required
                />
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={pinToCalendar}
                onClick={() => setPinToCalendar(!pinToCalendar)}
                className="w-full min-h-[56px] px-4 py-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.08] flex items-center justify-between gap-4 text-left transition-colors cursor-pointer"
              >
                <div>
                  <span className="text-sm font-medium text-white block">Pin to Calendar</span>
                  <span className="text-xs text-white/55 block mt-0.5">
                    Show an all-day reminder marker in the calendar and agenda
                  </span>
                </div>
                <span
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                    pinToCalendar ? 'bg-sky-400 justify-end' : 'bg-white/20 justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                </span>
              </button>
            </>
          )}

          {/* Action Buttons */}
          <div className="pt-4 flex items-center justify-between gap-3 border-t border-white/[0.08]">
            {editingEvent ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isSubmitting}
                className="min-h-[44px] px-4 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/25 text-rose-300 text-sm font-medium flex items-center gap-2 active:scale-95 transition-all disabled:opacity-45 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white/85 text-sm font-medium active:scale-95 transition-all cursor-pointer"
              >
                Cancel
              </button>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[44px] px-6 rounded-full bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-45 ml-auto cursor-pointer"
            >
              {isSubmitting ? (
                <span>Saving…</span>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>
                    {editingEvent
                      ? 'Save Changes'
                      : mode === 'reminder'
                      ? 'Add Reminder'
                      : 'Add Event'}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
