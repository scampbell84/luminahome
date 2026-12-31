import React, { useState, useEffect, useMemo } from 'react';
import {
  AppConfig,
  DayMealPlan,
  GroceryAisle,
  KitchenConfig,
  KitchenTimer,
  MealDayKey,
} from '../../types/config';
import { DEFAULT_KITCHEN_CONFIG } from '../../constants/defaultConfig';
import {
  AISLE_LABELS,
  GROCERY_AISLES,
  MEAL_DAYS,
  QUICK_TIMER_PRESETS,
  formatDurationClock,
  getTodayMealKey,
  getTimerRemainingSeconds,
  isTimerComplete,
} from '../../utils/kitchenHelpers';
import {
  UtensilsCrossed,
  ShoppingBasket,
  Timer,
  Plus,
  Check,
  Trash2,
  Play,
  Pause,
  RotateCcw,
  Pencil,
  X,
  BellRing,
  CheckCheck,
  Coffee,
  Sun,
  Moon,
} from 'lucide-react';
import { JEWEL_TONES, JewelTone } from '../../utils/iconTones';

interface KitchenScreenProps {
  config: AppConfig;
  onRefreshConfig: () => Promise<void>;
}

type KitchenViewMode = 'overview' | 'meals' | 'groceries' | 'timers';
type GroceryFilter = 'remaining' | 'all' | 'checked';

export const KitchenScreen: React.FC<KitchenScreenProps> = ({
  config,
  onRefreshConfig,
}) => {
  const kitchen: KitchenConfig = config.kitchen || DEFAULT_KITCHEN_CONFIG;
  const todayKey = useMemo(() => getTodayMealKey(), []);

  const [viewMode, setViewMode] = useState<KitchenViewMode>('overview');
  const [selectedDay, setSelectedDay] = useState<MealDayKey>(todayKey);
  const [groceryFilter, setGroceryFilter] = useState<GroceryFilter>('remaining');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [busyId, setBusyId] = useState<string | null>(null);

  // Quick-add grocery form
  const [newItemName, setNewItemName] = useState<string>('');
  const [newItemQty, setNewItemQty] = useState<string>('');
  const [newItemAisle, setNewItemAisle] = useState<GroceryAisle>('produce');

  // Custom timer modal
  const [showCustomTimer, setShowCustomTimer] = useState<boolean>(false);
  const [customTimerLabel, setCustomTimerLabel] = useState<string>('');
  const [customMinutes, setCustomMinutes] = useState<number>(10);
  const [customSeconds, setCustomSeconds] = useState<number>(0);

  // Edit meal sheet modal
  const [editingDay, setEditingDay] = useState<MealDayKey | null>(null);
  const [draftMeal, setDraftMeal] = useState<DayMealPlan>({
    breakfast: '',
    lunch: '',
    dinner: '',
    notes: '',
  });

  // Live 1-second tick whenever any timer is running
  const hasRunningTimer = useMemo(
    () => (kitchen.timers || []).some((t) => t.status === 'running'),
    [kitchen.timers]
  );

  useEffect(() => {
    if (!hasRunningTimer) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [hasRunningTimer]);

  const openMealEditor = (day: MealDayKey) => {
    const existing = kitchen.meals?.[day] || DEFAULT_KITCHEN_CONFIG.meals[day];
    setDraftMeal({
      breakfast: existing.breakfast || '',
      lunch: existing.lunch || '',
      dinner: existing.dinner || '',
      notes: existing.notes || '',
    });
    setEditingDay(day);
  };

  const handleSaveMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDay) return;
    setBusyId('save-meal');
    try {
      const res = await fetch('/api/kitchen/meals', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          day: editingDay,
          ...draftMeal,
        }),
      });
      if (res.ok) {
        setEditingDay(null);
        await onRefreshConfig();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleAddGrocery = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newItemName.trim();
    if (!clean) return;
    setBusyId('add-grocery');
    try {
      const res = await fetch('/api/kitchen/groceries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: clean,
          quantity: newItemQty.trim() || undefined,
          aisle: newItemAisle,
        }),
      });
      if (res.ok) {
        setNewItemName('');
        setNewItemQty('');
        await onRefreshConfig();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleGrocery = async (id: string, checked: boolean) => {
    setBusyId(id);
    try {
      await fetch(`/api/kitchen/groceries/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checked }),
      });
      await onRefreshConfig();
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteGrocery = async (id: string) => {
    setBusyId(id);
    try {
      await fetch(`/api/kitchen/groceries/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      await onRefreshConfig();
    } finally {
      setBusyId(null);
    }
  };

  const handleClearChecked = async () => {
    setBusyId('clear-checked');
    try {
      await fetch('/api/kitchen/groceries/clear-checked', { method: 'POST' });
      await onRefreshConfig();
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateTimer = async (label: string, durationSeconds: number) => {
    if (durationSeconds < 5) return;
    setBusyId('new-timer');
    try {
      const res = await fetch('/api/kitchen/timers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: label.trim() || 'Kitchen Timer',
          durationSeconds,
          autoStart: true,
        }),
      });
      if (res.ok) {
        setShowCustomTimer(false);
        setCustomTimerLabel('');
        await onRefreshConfig();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleTimerAction = async (
    id: string,
    action: 'pause' | 'resume' | 'reset' | 'add' | 'complete',
    addSeconds?: number
  ) => {
    setBusyId(id);
    try {
      await fetch(`/api/kitchen/timers/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, addSeconds }),
      });
      await onRefreshConfig();
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteTimer = async (id: string) => {
    setBusyId(id);
    try {
      await fetch(`/api/kitchen/timers/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      await onRefreshConfig();
    } finally {
      setBusyId(null);
    }
  };

  const groceries = kitchen.groceries || [];
  const remainingCount = groceries.filter((g) => !g.checked).length;
  const checkedCount = groceries.filter((g) => g.checked).length;

  const filteredGroceries = useMemo(() => {
    if (groceryFilter === 'remaining') return groceries.filter((g) => !g.checked);
    if (groceryFilter === 'checked') return groceries.filter((g) => g.checked);
    return groceries;
  }, [groceries, groceryFilter]);

  const groupedGroceries = useMemo(() => {
    const map = new Map<GroceryAisle, typeof filteredGroceries>();
    for (const aisle of GROCERY_AISLES) {
      const items = filteredGroceries.filter((item) => item.aisle === aisle.key);
      if (items.length > 0) {
        map.set(aisle.key, items);
      }
    }
    return Array.from(map.entries());
  }, [filteredGroceries]);

  const timers = kitchen.timers || [];
  const activeTimersCount = timers.filter(
    (t) => t.status === 'running' || isTimerComplete(t, nowMs)
  ).length;

  const selectedDayMeta = MEAL_DAYS.find((d) => d.key === selectedDay) || MEAL_DAYS[0];
  const selectedMealPlan = kitchen.meals?.[selectedDay] || DEFAULT_KITCHEN_CONFIG.meals[selectedDay];

  const renderTimerCard = (timer: KitchenTimer) => {
    const remaining = getTimerRemainingSeconds(timer, nowMs);
    const done = isTimerComplete(timer, nowMs);
    const progress =
      timer.durationSeconds > 0
        ? Math.max(0, Math.min(1, remaining / timer.durationSeconds))
        : 0;
    const radius = 26;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference * (1 - progress);

    return (
      <div
        key={timer.id}
        className={`rounded-[18px] px-4 py-3.5 border transition-colors flex items-center justify-between gap-3 ${
          done
            ? 'bg-amber-400/15 border-amber-300/45'
            : timer.status === 'running'
            ? 'bg-sky-400/[0.08] border-sky-300/25'
            : 'bg-white/[0.03] border-white/[0.08]'
        }`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
            <svg className="w-14 h-14 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.10)"
                strokeWidth="4"
              />
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke={done ? '#fbbf24' : timer.status === 'running' ? '#38bdf8' : 'rgba(255,255,255,0.4)'}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              {done ? (
                <BellRing className="w-5 h-5 text-amber-300" />
              ) : (
                <Timer className="w-4 h-4 text-white/65" />
              )}
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-[14px] font-medium text-white truncate">
              {timer.label}
            </div>
            <div
              className={`text-[24px] leading-tight font-semibold hig-tabular tracking-[-0.02em] ${
                done ? 'text-amber-200' : 'text-white'
              }`}
            >
              {done ? 'Done' : formatDurationClock(remaining)}
            </div>
            <div className="text-[11.5px] text-white/50 hig-tabular">
              {done
                ? 'Time is up'
                : timer.status === 'running'
                ? 'Running'
                : timer.status === 'paused'
                ? 'Paused'
                : 'Ready'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!done && (
            <button
              type="button"
              onClick={() => handleTimerAction(timer.id, 'add', 60)}
              disabled={busyId === timer.id}
              className="min-h-[40px] px-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-white/80 text-[12px] font-medium hig-tabular transition-colors cursor-pointer whitespace-nowrap"
              title="Add 1 minute"
            >
              +1m
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              handleTimerAction(
                timer.id,
                done ? 'reset' : timer.status === 'running' ? 'pause' : 'resume'
              )
            }
            disabled={busyId === timer.id}
            className={`min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              done
                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                : timer.status === 'running'
                ? 'bg-white/[0.12] hover:bg-white/[0.18] text-white'
                : 'bg-sky-400 text-slate-950 hover:bg-sky-300'
            }`}
            aria-label={done ? 'Reset timer' : timer.status === 'running' ? 'Pause timer' : 'Start timer'}
          >
            {done ? (
              <RotateCcw className="w-4 h-4" />
            ) : timer.status === 'running' ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 ml-0.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => handleDeleteTimer(timer.id)}
            disabled={busyId === timer.id}
            className="min-h-[44px] min-w-[44px] rounded-full bg-white/[0.05] hover:bg-rose-500/20 text-white/60 hover:text-rose-300 flex items-center justify-center transition-colors cursor-pointer"
            aria-label={`Remove ${timer.label} timer`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full h-full bg-[#090d16] text-white flex flex-col overflow-hidden select-none">
      {/* Calm Ambient Gradient Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 45% at 20% 0%, rgba(56, 189, 248, 0.11), transparent 65%), radial-gradient(ellipse 60% 40% at 85% 10%, rgba(251, 191, 36, 0.06), transparent 65%)',
        }}
      />

      {/* Top Header Bar */}
      <header className="relative z-10 px-5 md:px-7 pt-5 pb-3.5 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] shrink-0">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${JEWEL_TONES.emerald.badge}`}>
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-[20px] md:text-[22px] font-semibold tracking-[-0.02em] text-white truncate">
              Kitchen &amp; Household
            </h1>
            <p className="text-[12.5px] text-white/55 truncate">
              {selectedDayMeta.label} · {remainingCount} to buy ·{' '}
              {activeTimersCount > 0 ? `${activeTimersCount} active timer${activeTimersCount > 1 ? 's' : ''}` : 'No active timers'}
            </p>
          </div>
        </div>

        {/* Segmented Control */}
        <div
          role="tablist"
          aria-label="Kitchen sections"
          className="hig-liquid-glass rounded-full p-1 flex items-center gap-1 overflow-x-auto scrollbar-none max-w-full"
        >
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'meals', label: 'Meal Plan' },
              { id: 'groceries', label: 'Groceries' },
              { id: 'timers', label: 'Timers' },
            ] as Array<{ id: KitchenViewMode; label: string }>
          ).map((tab) => {
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setViewMode(tab.id)}
                className={`min-h-[40px] px-4 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-sky-400/22 text-white border border-sky-300/30'
                    : 'text-white/65 hover:text-white hover:bg-white/[0.06] border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Scrollable Content */}
      <div className="relative z-10 flex-1 overflow-y-auto agenda-scroll px-5 md:px-7 py-5">
        <div className="max-w-[1400px] mx-auto">
          {/* OVERVIEW MODE: 12-Col Bento Grid */}
          {viewMode === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left 7 columns: Meal Plan + Kitchen Timers */}
              <div className="lg:col-span-7 space-y-5">
                {/* Meal Plan Card */}
                <section className="hig-content-surface p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[16px] font-semibold text-white tracking-[-0.015em]">
                        Meal Plan
                      </h2>
                      <p className="text-[12.5px] text-white/50 mt-0.5">
                        {selectedDay === todayKey ? `Today (${selectedDayMeta.label})` : selectedDayMeta.label}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openMealEditor(selectedDay)}
                      className="min-h-[40px] px-3.5 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.10] text-white/90 text-[13px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5 text-sky-300" />
                      <span>Edit {selectedDayMeta.short}</span>
                    </button>
                  </div>

                  {/* Mon-Sun Selector */}
                  <div className="grid grid-cols-7 gap-1.5">
                    {MEAL_DAYS.map((day) => {
                      const isSelected = selectedDay === day.key;
                      const isToday = day.key === todayKey;
                      return (
                        <button
                          key={day.key}
                          type="button"
                          onClick={() => setSelectedDay(day.key)}
                          className={`min-h-[44px] rounded-2xl text-[13px] font-medium flex flex-col items-center justify-center transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-sky-400/22 text-white border border-sky-300/35'
                              : 'bg-white/[0.03] hover:bg-white/[0.07] text-white/65 border border-white/[0.06]'
                          }`}
                        >
                          <span>{day.short}</span>
                          {isToday && (
                            <span className="text-[10px] text-sky-300 leading-none mt-0.5">
                              Today
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Day Meals */}
                  <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
                    {[
                      { label: 'Breakfast', value: selectedMealPlan.breakfast, icon: Coffee, tone: 'amber' as JewelTone },
                      { label: 'Lunch', value: selectedMealPlan.lunch, icon: Sun, tone: 'sky' as JewelTone },
                      { label: 'Dinner', value: selectedMealPlan.dinner, icon: Moon, tone: 'indigo' as JewelTone },
                    ].map((slot) => {
                      const SlotIcon = slot.icon;
                      return (
                        <button
                          key={slot.label}
                          type="button"
                          onClick={() => openMealEditor(selectedDay)}
                          className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${JEWEL_TONES[slot.tone].badge}`}>
                              <SlotIcon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-[12px] font-medium text-white/50">
                                {slot.label}
                              </div>
                              <div className="text-[15px] font-medium text-white truncate">
                                {slot.value || 'Not planned yet'}
                              </div>
                            </div>
                          </div>
                          <Pencil className="w-4 h-4 text-white/30 shrink-0" />
                        </button>
                      );
                    })}
                  </div>

                  {selectedMealPlan.notes && (
                    <div className="pt-2 border-t border-white/[0.08] text-[13px] text-white/65">
                      <span className="text-white/45 mr-1.5">Prep note:</span>
                      {selectedMealPlan.notes}
                    </div>
                  )}
                </section>

                {/* Kitchen Timers Card */}
                <section className="hig-content-surface p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${JEWEL_TONES.orange.badge}`}>
                        <Timer className="w-4 h-4" />
                      </div>
                      <div>
                        <h2 className="text-[16px] font-semibold text-white tracking-[-0.015em]">
                          Kitchen Timers
                        </h2>
                        <p className="text-[12.5px] text-white/50 mt-0.5">
                          Synced across wall display and Phone Companion
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowCustomTimer(true)}
                      className="min-h-[40px] px-3.5 rounded-full bg-sky-400 hover:bg-sky-300 text-slate-950 text-[13px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Custom Timer</span>
                    </button>
                  </div>

                  {/* Quick Preset Bar */}
                  <div className="flex flex-wrap gap-2">
                    {QUICK_TIMER_PRESETS.map((preset) => (
                      <button
                        key={preset.seconds}
                        type="button"
                        onClick={() => handleCreateTimer(preset.defaultTitle, preset.seconds)}
                        disabled={busyId === 'new-timer'}
                        className="min-h-[44px] px-4 rounded-full bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.09] text-white text-[13px] font-medium hig-tabular flex items-center gap-2 transition-colors cursor-pointer active:scale-[0.98] whitespace-nowrap"
                      >
                        <Timer className="w-3.5 h-3.5 text-sky-300" />
                        <span>{preset.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Running / Saved Timers */}
                  {timers.length === 0 ? (
                    <div className="py-7 text-center text-[13.5px] text-white/50 border-t border-white/[0.07]">
                      Tap a quick preset above or create a custom timer for baking, pasta, or tea.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                      {timers.map(renderTimerCard)}
                    </div>
                  )}
                </section>
              </div>

              {/* Right 5 columns: Shared Grocery List */}
              <section className="lg:col-span-5 hig-content-surface p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${JEWEL_TONES.emerald.badge}`}>
                      <ShoppingBasket className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-[16px] font-semibold text-white tracking-[-0.015em]">
                        Grocery List
                      </h2>
                      <p className="text-[12.5px] text-white/50 mt-0.5 hig-tabular">
                        {remainingCount} remaining · {checkedCount} in basket
                      </p>
                    </div>
                  </div>
                  {checkedCount > 0 && (
                    <button
                      type="button"
                      onClick={handleClearChecked}
                      disabled={busyId === 'clear-checked'}
                      className="min-h-[40px] px-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] text-white/80 text-[12.5px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <CheckCheck className="w-3.5 h-3.5 text-sky-300" />
                      <span>Clear Checked</span>
                    </button>
                  )}
                </div>

                {/* Quick Add Grocery Form */}
                <form onSubmit={handleAddGrocery} className="space-y-2.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newItemName}
                      onChange={(e) => setNewItemName(e.target.value)}
                      placeholder="Add grocery item..."
                      className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-black/40 border border-white/[0.12] text-[14px] text-white placeholder:text-white/40 focus:outline-none focus:border-sky-400/60"
                    />
                    <button
                      type="submit"
                      disabled={!newItemName.trim() || busyId === 'add-grocery'}
                      className="min-h-[44px] px-4 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-45 text-slate-950 font-semibold text-[13.5px] flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add</span>
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newItemQty}
                      onChange={(e) => setNewItemQty(e.target.value)}
                      placeholder="Qty (optional)"
                      className="w-32 min-h-[40px] px-3 rounded-xl bg-black/35 border border-white/[0.10] text-[13px] text-white placeholder:text-white/40 focus:outline-none focus:border-sky-400/60"
                    />
                    <select
                      value={newItemAisle}
                      onChange={(e) => setNewItemAisle(e.target.value as GroceryAisle)}
                      aria-label="Grocery aisle"
                      className="flex-1 min-h-[40px] px-3 rounded-xl bg-black/35 border border-white/[0.10] text-[13px] text-white focus:outline-none focus:border-sky-400/60"
                    >
                      {GROCERY_AISLES.map((a) => (
                        <option key={a.key} value={a.key} className="bg-slate-950">
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </form>

                {/* Filter Segmented Bar */}
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/30 border border-white/[0.06]">
                  {(
                    [
                      { id: 'remaining', label: `To Buy (${remainingCount})` },
                      { id: 'all', label: `All (${groceries.length})` },
                      { id: 'checked', label: `Done (${checkedCount})` },
                    ] as Array<{ id: GroceryFilter; label: string }>
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setGroceryFilter(f.id)}
                      className={`min-h-[38px] rounded-lg text-[12.5px] font-medium hig-tabular transition-colors cursor-pointer whitespace-nowrap ${
                        groceryFilter === f.id
                          ? 'bg-white/[0.12] text-white'
                          : 'text-white/55 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {/* Grouped Grocery Rows */}
                {groupedGroceries.length === 0 ? (
                  <div className="py-10 text-center space-y-2">
                    <ShoppingBasket className="w-8 h-8 text-white/25 mx-auto" />
                    <p className="text-[13.5px] text-white/55">
                      {groceryFilter === 'remaining'
                        ? 'All caught up — nothing left to buy.'
                        : 'No items in this view yet.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {groupedGroceries.map(([aisleKey, items]) => (
                      <div key={aisleKey} className="space-y-1">
                        <div className="px-1 text-[12px] font-medium text-white/45">
                          {AISLE_LABELS[aisleKey]}
                        </div>
                        <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
                          {items.map((item) => (
                            <div
                              key={item.id}
                              className="min-h-[50px] py-2 flex items-center justify-between gap-3"
                            >
                              <button
                                type="button"
                                onClick={() => handleToggleGrocery(item.id, !item.checked)}
                                disabled={busyId === item.id}
                                className="flex-1 min-w-0 min-h-[44px] flex items-center gap-3 text-left cursor-pointer"
                              >
                                <span
                                  className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                                    item.checked
                                      ? 'bg-sky-400 border-sky-400 text-slate-950'
                                      : 'border-white/30 bg-white/[0.04]'
                                  }`}
                                >
                                  {item.checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                </span>
                                <span
                                  className={`text-[14.5px] truncate transition-colors ${
                                    item.checked ? 'line-through text-white/40' : 'text-white font-medium'
                                  }`}
                                >
                                  {item.name}
                                </span>
                                {item.quantity && (
                                  <span className="text-[12.5px] text-white/45 shrink-0 hig-tabular">
                                    · {item.quantity}
                                  </span>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteGrocery(item.id)}
                                disabled={busyId === item.id}
                                className="min-h-[44px] min-w-[44px] rounded-full text-white/35 hover:text-rose-300 hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                                aria-label={`Delete ${item.name}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* FULL WEEK MEAL PLAN MODE */}
          {viewMode === 'meals' && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {MEAL_DAYS.map((day) => {
                const plan = kitchen.meals?.[day.key] || DEFAULT_KITCHEN_CONFIG.meals[day.key];
                const isToday = day.key === todayKey;
                return (
                  <div
                    key={day.key}
                    className={`hig-content-surface p-5 flex flex-col justify-between gap-4 ${
                      isToday ? 'ring-1 ring-sky-400/45' : ''
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="text-[16px] font-semibold text-white">
                            {day.label}
                          </h3>
                          {isToday && (
                            <span className="text-[12px] text-sky-300 font-medium">Today</span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => openMealEditor(day.key)}
                          className="min-h-[40px] min-w-[40px] rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-white/75 flex items-center justify-center transition-colors cursor-pointer"
                          aria-label={`Edit ${day.label} meals`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="divide-y divide-white/[0.07] border-t border-white/[0.07]">
                        {[
                          { label: 'Breakfast', value: plan.breakfast },
                          { label: 'Lunch', value: plan.lunch },
                          { label: 'Dinner', value: plan.dinner },
                        ].map((m) => (
                          <div key={m.label} className="py-2.5">
                            <div className="text-[11.5px] text-white/45">{m.label}</div>
                            <div className="text-[14px] text-white/95 font-medium mt-0.5 leading-snug">
                              {m.value || '—'}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {plan.notes && (
                      <p className="text-[12.5px] text-white/55 pt-2 border-t border-white/[0.07]">
                        {plan.notes}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* DEDICATED GROCERIES MODE */}
          {viewMode === 'groceries' && (
            <div className="max-w-3xl mx-auto hig-content-surface p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[18px] font-semibold text-white">Family Grocery List</h2>
                  <p className="text-[13px] text-white/55 mt-0.5 hig-tabular">
                    {remainingCount} items remaining · synced live with Phone Companion
                  </p>
                </div>
                {checkedCount > 0 && (
                  <button
                    type="button"
                    onClick={handleClearChecked}
                    className="min-h-[44px] px-4 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.10] text-[13px] font-medium text-white flex items-center gap-2 cursor-pointer"
                  >
                    <CheckCheck className="w-4 h-4 text-sky-300" />
                    <span>Clear {checkedCount} Checked</span>
                  </button>
                )}
              </div>

              <form onSubmit={handleAddGrocery} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder="Add item to grocery list..."
                  className="sm:col-span-5 min-h-[46px] px-4 rounded-xl bg-black/40 border border-white/[0.12] text-[14.5px] text-white placeholder:text-white/40 focus:outline-none focus:border-sky-400/60"
                />
                <input
                  type="text"
                  value={newItemQty}
                  onChange={(e) => setNewItemQty(e.target.value)}
                  placeholder="Quantity"
                  className="sm:col-span-2 min-h-[46px] px-3.5 rounded-xl bg-black/40 border border-white/[0.12] text-[14px] text-white placeholder:text-white/40 focus:outline-none focus:border-sky-400/60"
                />
                <select
                  value={newItemAisle}
                  onChange={(e) => setNewItemAisle(e.target.value as GroceryAisle)}
                  className="sm:col-span-3 min-h-[46px] px-3.5 rounded-xl bg-black/40 border border-white/[0.12] text-[14px] text-white focus:outline-none focus:border-sky-400/60"
                >
                  {GROCERY_AISLES.map((a) => (
                    <option key={a.key} value={a.key} className="bg-slate-950">
                      {a.label}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={!newItemName.trim()}
                  className="sm:col-span-2 min-h-[46px] rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-45 text-slate-950 font-semibold text-[14px] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add</span>
                </button>
              </form>

              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/30 border border-white/[0.06]">
                {(
                  [
                    { id: 'remaining', label: `To Buy (${remainingCount})` },
                    { id: 'all', label: `All (${groceries.length})` },
                    { id: 'checked', label: `In Basket (${checkedCount})` },
                  ] as Array<{ id: GroceryFilter; label: string }>
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setGroceryFilter(f.id)}
                    className={`min-h-[40px] rounded-lg text-[13px] font-medium hig-tabular cursor-pointer ${
                      groceryFilter === f.id
                        ? 'bg-white/[0.12] text-white'
                        : 'text-white/55 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {groupedGroceries.length === 0 ? (
                <div className="py-12 text-center text-[14px] text-white/50">
                  No grocery items here right now.
                </div>
              ) : (
                <div className="space-y-5">
                  {groupedGroceries.map(([aisleKey, items]) => (
                    <div key={aisleKey} className="space-y-1.5">
                      <h3 className="text-[12.5px] font-medium text-white/50 px-1">
                        {AISLE_LABELS[aisleKey]}
                      </h3>
                      <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
                        {items.map((item) => (
                          <div
                            key={item.id}
                            className="min-h-[54px] py-2 flex items-center justify-between gap-3"
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleGrocery(item.id, !item.checked)}
                              className="flex-1 min-w-0 min-h-[44px] flex items-center gap-3.5 text-left cursor-pointer"
                            >
                              <span
                                className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                                  item.checked
                                    ? 'bg-sky-400 border-sky-400 text-slate-950'
                                    : 'border-white/30 bg-white/[0.04]'
                                }`}
                              >
                                {item.checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                              </span>
                              <span
                                className={`text-[15px] truncate ${
                                  item.checked ? 'line-through text-white/40' : 'text-white font-medium'
                                }`}
                              >
                                {item.name}
                              </span>
                              {item.quantity && (
                                <span className="text-[13px] text-white/50 hig-tabular shrink-0">
                                  · {item.quantity}
                                </span>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteGrocery(item.id)}
                              className="min-h-[44px] min-w-[44px] rounded-full text-white/40 hover:text-rose-300 hover:bg-white/[0.06] flex items-center justify-center cursor-pointer shrink-0"
                              aria-label={`Delete ${item.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* DEDICATED TIMERS MODE */}
          {viewMode === 'timers' && (
            <div className="max-w-4xl mx-auto hig-content-surface p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[18px] font-semibold text-white">Kitchen Timers</h2>
                  <p className="text-[13px] text-white/55 mt-0.5">
                    Run multiple cooking timers simultaneously across wall and phone
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCustomTimer(true)}
                  className="min-h-[44px] px-4 rounded-full bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-[13.5px] flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Custom Timer</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                {QUICK_TIMER_PRESETS.map((preset) => (
                  <button
                    key={preset.seconds}
                    type="button"
                    onClick={() => handleCreateTimer(preset.defaultTitle, preset.seconds)}
                    className="min-h-[60px] rounded-2xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.09] px-3 py-2.5 flex flex-col items-center justify-center transition-colors cursor-pointer active:scale-[0.98]"
                  >
                    <span className="text-[16px] font-semibold text-white hig-tabular">
                      {preset.label}
                    </span>
                    <span className="text-[11.5px] text-white/50 truncate max-w-full">
                      {preset.defaultTitle}
                    </span>
                  </button>
                ))}
              </div>

              {timers.length === 0 ? (
                <div className="py-12 text-center text-[14px] text-white/50 border-t border-white/[0.07]">
                  No timers running. Choose a quick preset above to start immediately.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2">
                  {timers.map(renderTimerCard)}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Edit Meal Apple Sheet Modal */}
      {editingDay && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setEditingDay(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Edit day meal plan"
        >
          <form
            onSubmit={handleSaveMeal}
            onClick={(e) => e.stopPropagation()}
            className="hig-sheet-surface hig-sheet-enter w-full max-w-lg p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-semibold text-white">
                {MEAL_DAYS.find((d) => d.key === editingDay)?.label} Meals
              </h3>
              <button
                type="button"
                onClick={() => setEditingDay(null)}
                className="min-h-[40px] min-w-[40px] rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-white/80 flex items-center justify-center cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[12.5px] font-medium text-white/60 mb-1.5">
                  Breakfast
                </label>
                <input
                  type="text"
                  value={draftMeal.breakfast}
                  onChange={(e) => setDraftMeal({ ...draftMeal, breakfast: e.target.value })}
                  placeholder="e.g. Porridge with berries"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/45 border border-white/[0.12] text-[14.5px] text-white focus:outline-none focus:border-sky-400/60"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-white/60 mb-1.5">
                  Lunch
                </label>
                <input
                  type="text"
                  value={draftMeal.lunch}
                  onChange={(e) => setDraftMeal({ ...draftMeal, lunch: e.target.value })}
                  placeholder="e.g. Tomato soup & sourdough"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/45 border border-white/[0.12] text-[14.5px] text-white focus:outline-none focus:border-sky-400/60"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-white/60 mb-1.5">
                  Dinner
                </label>
                <input
                  type="text"
                  value={draftMeal.dinner}
                  onChange={(e) => setDraftMeal({ ...draftMeal, dinner: e.target.value })}
                  placeholder="e.g. Roast chicken & greens"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/45 border border-white/[0.12] text-[14.5px] text-white focus:outline-none focus:border-sky-400/60"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-white/60 mb-1.5">
                  Prep Notes (Optional)
                </label>
                <input
                  type="text"
                  value={draftMeal.notes || ''}
                  onChange={(e) => setDraftMeal({ ...draftMeal, notes: e.target.value })}
                  placeholder="e.g. Defrost meat in the morning"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/45 border border-white/[0.12] text-[14px] text-white focus:outline-none focus:border-sky-400/60"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingDay(null)}
                className="min-h-[44px] px-5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-white text-[13.5px] font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === 'save-meal'}
                className="min-h-[44px] px-6 rounded-full bg-sky-400 hover:bg-sky-300 text-slate-950 text-[13.5px] font-semibold cursor-pointer"
              >
                Save Meals
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Custom Timer Apple Sheet Modal */}
      {showCustomTimer && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setShowCustomTimer(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Create custom kitchen timer"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const total = Math.max(5, customMinutes * 60 + customSeconds);
              void handleCreateTimer(customTimerLabel || 'Kitchen Timer', total);
            }}
            onClick={(e) => e.stopPropagation()}
            className="hig-sheet-surface hig-sheet-enter w-full max-w-md p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-semibold text-white">New Kitchen Timer</h3>
              <button
                type="button"
                onClick={() => setShowCustomTimer(false)}
                className="min-h-[40px] min-w-[40px] rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-white/80 flex items-center justify-center cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[12.5px] font-medium text-white/60 mb-1.5">
                  Timer Label
                </label>
                <input
                  type="text"
                  value={customTimerLabel}
                  onChange={(e) => setCustomTimerLabel(e.target.value)}
                  placeholder="e.g. Sourdough Proof, Roast Potatoes"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/45 border border-white/[0.12] text-[14.5px] text-white focus:outline-none focus:border-sky-400/60"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12.5px] font-medium text-white/60 mb-1.5">
                    Minutes
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={360}
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full min-h-[48px] px-3.5 rounded-xl bg-black/45 border border-white/[0.12] text-[18px] font-semibold hig-tabular text-white focus:outline-none focus:border-sky-400/60"
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-medium text-white/60 mb-1.5">
                    Seconds
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={customSeconds}
                    onChange={(e) => setCustomSeconds(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
                    className="w-full min-h-[48px] px-3.5 rounded-xl bg-black/45 border border-white/[0.12] text-[18px] font-semibold hig-tabular text-white focus:outline-none focus:border-sky-400/60"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowCustomTimer(false)}
                className="min-h-[44px] px-5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-white text-[13.5px] font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={customMinutes * 60 + customSeconds < 5}
                className="min-h-[44px] px-6 rounded-full bg-sky-400 hover:bg-sky-300 disabled:opacity-45 text-slate-950 text-[13.5px] font-semibold cursor-pointer"
              >
                Start Timer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
