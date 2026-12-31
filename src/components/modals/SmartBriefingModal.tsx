import React, { useState, useEffect, useRef } from 'react';
import {
  Sun,
  Sunrise,
  Sunset,
  Moon,
  Volume2,
  VolumeX,
  RefreshCw,
  Sparkles,
  CalendarPlus,
  CheckSquare,
  X,
  Check,
  UtensilsCrossed,
  ShoppingCart,
  CalendarDays,
  AlertTriangle,
} from 'lucide-react';
import { CreateEventModal } from './CreateEventModal';
import { JEWEL_TONES } from '../../utils/iconTones';

interface BriefingMealInfo {
  dayName: string;
  breakfast: string;
  lunch: string;
  dinner: string;
  notes?: string;
}

interface BriefingData {
  briefing: string;
  greeting: string;
  period: 'morning' | 'afternoon' | 'evening' | 'night';
  highlights: string[];
  weatherAlert: string | null;
  weatherSummary: string | null;
  eventCount: number;
  firstEvent: { title: string; time: string; location?: string } | null;
  activeRemindersCount: number;
  nearestCountdown: { title: string; days: number } | null;
  todayMeals?: BriefingMealInfo | null;
  uncheckedGroceriesCount?: number;
  cachedAt: string;
  isAiGenerated: boolean;
}

interface SmartBriefingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEventCreated?: () => void;
  onOpenKitchen?: () => void;
  slotLabel?: string;
}

export const SmartBriefingModal: React.FC<SmartBriefingModalProps> = ({
  isOpen,
  onClose,
  onEventCreated,
  onOpenKitchen,
  slotLabel,
}) => {
  const [data, setData] = useState<BriefingData | null>(null);
  const [loading, setLoading] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addModalMode, setAddModalMode] = useState<'event' | 'reminder'>('event');

  const speechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const getFallbackBriefing = (): BriefingData => {
    const hour = new Date().getHours();
    const period: 'morning' | 'afternoon' | 'evening' | 'night' =
      hour >= 5 && hour < 12
        ? 'morning'
        : hour >= 12 && hour < 17
        ? 'afternoon'
        : hour >= 17 && hour < 22
        ? 'evening'
        : 'night';
    const greeting =
      period === 'morning'
        ? 'Good morning'
        : period === 'afternoon'
        ? 'Good afternoon'
        : period === 'evening'
        ? 'Good evening'
        : 'Good night';

    return {
      briefing: `${greeting}! Welcome to Lumina Home. Household systems, schedule, and ambiance are operating smoothly.`,
      greeting,
      period,
      highlights: ['System operating normally', 'Circadian wall ambiance active'],
      weatherAlert: null,
      weatherSummary: null,
      eventCount: 0,
      firstEvent: null,
      activeRemindersCount: 0,
      nearestCountdown: null,
      todayMeals: null,
      uncheckedGroceriesCount: 0,
      cachedAt: new Date().toISOString(),
      isAiGenerated: false,
    };
  };

  const fetchBriefing = async (force = false) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/briefing${force ? '?force=true' : ''}`, {
        headers: {
          Accept: 'application/json',
        },
      });
      const contentType = res.headers.get('content-type');
      if (res.ok && contentType && contentType.includes('application/json')) {
        const json = await res.json();
        setData(json);
      } else {
        setData((prev) => prev || getFallbackBriefing());
      }
    } catch (err) {
      console.warn('[SmartBriefing] Failed to fetch live briefing, using local circadian summary:', err);
      setData((prev) => prev || getFallbackBriefing());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchBriefing();
    } else {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      setIsPlayingAudio(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || showAddModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, showAddModal, onClose]);

  const handleToggleVoice = () => {
    if (!('speechSynthesis' in window) || !data?.briefing) return;

    if (isPlayingAudio) {
      window.speechSynthesis.cancel();
      setIsPlayingAudio(false);
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(data.briefing);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const naturalVoice =
      voices.find(
        (v) =>
          v.lang.startsWith('en') &&
          (v.name.includes('Natural') ||
            v.name.includes('Google') ||
            v.name.includes('Samantha') ||
            v.name.includes('Daniel'))
      ) || voices.find((v) => v.lang.startsWith('en'));

    if (naturalVoice) {
      utterance.voice = naturalVoice;
    }

    utterance.onstart = () => setIsPlayingAudio(true);
    utterance.onend = () => setIsPlayingAudio(false);
    utterance.onerror = () => setIsPlayingAudio(false);

    speechUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const getPeriodPresentation = (period?: string) => {
    switch (period) {
      case 'morning':
        return { icon: <Sunrise className="w-5 h-5" />, badge: JEWEL_TONES.amber.badge };
      case 'afternoon':
        return { icon: <Sun className="w-5 h-5" />, badge: JEWEL_TONES.yellow.badge };
      case 'evening':
        return { icon: <Sunset className="w-5 h-5" />, badge: JEWEL_TONES.orange.badge };
      case 'night':
      default:
        return { icon: <Moon className="w-5 h-5" />, badge: JEWEL_TONES.indigo.badge };
    }
  };

  if (!isOpen) return null;

  const periodTitle =
    slotLabel ||
    (data?.period === 'morning'
      ? 'Morning Briefing'
      : data?.period === 'afternoon'
      ? 'Afternoon Briefing'
      : data?.period === 'evening'
      ? 'Evening Briefing'
      : 'Daily Briefing');

  const periodUi = getPeriodPresentation(data?.period);
  const meals = data?.todayMeals;
  const hasAnyMeal = Boolean(meals && (meals.dinner || meals.lunch || meals.breakfast));

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={periodTitle}
        className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center p-4 md:p-6"
        onClick={onClose}
      >
        <div
          className="hig-sheet-surface hig-sheet-enter w-full max-w-2xl rounded-[24px] overflow-hidden flex flex-col max-h-[90vh] text-white"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Sheet Header */}
          <div className="px-6 py-5 border-b border-white/[0.08] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${periodUi.badge}`}>
                {periodUi.icon}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-white/55 truncate">
                  {periodTitle}
                  {data?.isAiGenerated ? ' · Smart summary' : ''}
                </p>
                <h2 className="text-xl md:text-2xl font-semibold text-white tracking-tight truncate">
                  {data?.greeting ? `${data.greeting}` : 'Household Summary'}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => fetchBriefing(true)}
                disabled={loading}
                className="min-w-[44px] min-h-[44px] rounded-full bg-white/[0.08] hover:bg-white/[0.16] active:scale-95 flex items-center justify-center text-white/75 hover:text-white transition-all disabled:opacity-45 cursor-pointer"
                title="Refresh briefing"
                aria-label="Refresh briefing"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-sky-300' : ''}`} />
              </button>

              <button
                type="button"
                onClick={onClose}
                className="min-w-[44px] min-h-[44px] rounded-full bg-white/[0.08] hover:bg-white/[0.16] active:scale-95 flex items-center justify-center text-white/80 hover:text-white transition-all cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Narrative Content Body */}
          <div className="p-6 overflow-y-auto space-y-4 flex-1 scrollbar-thin">
            {/* Weather Advisory Banner (only if active) */}
            {data?.weatherAlert && (
              <div className="px-4 py-3 rounded-2xl bg-amber-500/12 border border-amber-400/28 flex items-center gap-3">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${JEWEL_TONES.amber.badge}`}>
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <p className="text-xs sm:text-sm font-medium text-amber-100 leading-snug">
                  {data.weatherAlert}
                </p>
              </div>
            )}

            {/* Spoken Briefing Block */}
            <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
              {loading && !data ? (
                <div className="flex items-center gap-3 py-6 text-white/60 text-sm">
                  <Sparkles className="w-4 h-4 text-amber-300 animate-spin" />
                  <span>Preparing today&apos;s household briefing…</span>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-base md:text-[17px] leading-relaxed text-white/95 font-normal">
                    {data?.briefing || 'Loading household briefing…'}
                  </p>

                  <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handleToggleVoice}
                      disabled={!data?.briefing}
                      className={`min-h-[44px] px-4 rounded-full flex items-center gap-2 text-sm font-medium transition-all active:scale-95 cursor-pointer disabled:opacity-40 ${
                        isPlayingAudio
                          ? 'bg-sky-400 text-slate-950 font-semibold'
                          : 'bg-white/[0.09] hover:bg-white/[0.16] text-white'
                      }`}
                    >
                      {isPlayingAudio ? (
                        <>
                          <VolumeX className="w-4 h-4" />
                          <span>Stop Voice</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-4 h-4 text-sky-300" />
                          <span>Listen</span>
                        </>
                      )}
                    </button>

                    {typeof data?.uncheckedGroceriesCount === 'number' && data.uncheckedGroceriesCount > 0 && (
                      <div className="flex items-center gap-2 text-xs text-white/65">
                        <ShoppingCart className={`w-3.5 h-3.5 ${JEWEL_TONES.teal.icon}`} />
                        <span className="hig-tabular">
                          {data.uncheckedGroceriesCount} grocery item{data.uncheckedGroceriesCount === 1 ? '' : 's'} left
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Tonight's Dinner & Today's Meals Card */}
            {hasAnyMeal && meals && (
              <div className="rounded-2xl bg-white/[0.04] border border-white/[0.08] p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${JEWEL_TONES.emerald.badge}`}>
                      <UtensilsCrossed className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-white truncate">
                        Today&apos;s Meals
                      </h3>
                      <p className="text-[11px] text-white/50 truncate">{meals.dayName}</p>
                    </div>
                  </div>
                  {onOpenKitchen && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenKitchen();
                      }}
                      className="min-h-[34px] px-3 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/25 text-emerald-200 text-xs font-medium transition-colors cursor-pointer shrink-0"
                    >
                      Open Kitchen
                    </button>
                  )}
                </div>

                {meals.dinner && (
                  <div className="px-3.5 py-3 rounded-xl bg-emerald-500/[0.08] border border-emerald-400/20">
                    <span className="text-[11px] font-semibold text-emerald-300 block">
                      Tonight&apos;s Dinner
                    </span>
                    <p className="text-sm sm:text-base font-semibold text-white mt-0.5 leading-snug">
                      {meals.dinner}
                    </p>
                    {meals.notes && (
                      <p className="text-xs text-white/60 mt-1">{meals.notes}</p>
                    )}
                  </div>
                )}

                {(meals.breakfast || meals.lunch) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {meals.breakfast && (
                      <div className="px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                        <span className="text-[11px] font-medium text-amber-300/90 block">
                          Breakfast
                        </span>
                        <span className="text-white/85 mt-0.5 block leading-snug">
                          {meals.breakfast}
                        </span>
                      </div>
                    )}
                    {meals.lunch && (
                      <div className="px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                        <span className="text-[11px] font-medium text-sky-300/90 block">
                          Lunch
                        </span>
                        <span className="text-white/85 mt-0.5 block leading-snug">
                          {meals.lunch}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Highlights List */}
            {data && data.highlights && data.highlights.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-2 px-1">
                  <CalendarDays className={`w-3.5 h-3.5 ${JEWEL_TONES.sky.icon}`} />
                  <h3 className="text-xs font-medium text-white/55">
                    Today&apos;s Highlights
                  </h3>
                </div>
                <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] divide-y divide-white/[0.07]">
                  {data.highlights.map((highlight, idx) => (
                    <div
                      key={idx}
                      className="px-4 py-3 text-sm text-white/90 flex items-center gap-3"
                    >
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          idx === 0
                            ? 'bg-amber-300'
                            : idx === 1
                            ? 'bg-sky-400'
                            : idx === 2
                            ? 'bg-emerald-400'
                            : 'bg-violet-400'
                        }`}
                      />
                      <span>{highlight}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Action Footer */}
          <div className="px-6 py-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setAddModalMode('event');
                  setShowAddModal(true);
                }}
                className="min-h-[44px] px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white/90 flex items-center gap-2 text-sm font-medium active:scale-95 transition-all cursor-pointer"
              >
                <CalendarPlus className={`w-4 h-4 ${JEWEL_TONES.rose.icon}`} />
                <span>New Event</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAddModalMode('reminder');
                  setShowAddModal(true);
                }}
                className="min-h-[44px] px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white/90 flex items-center gap-2 text-sm font-medium active:scale-95 transition-all cursor-pointer"
              >
                <CheckSquare className={`w-4 h-4 ${JEWEL_TONES.violet.icon}`} />
                <span>New Reminder</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-6 rounded-full bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-sm flex items-center gap-2 active:scale-95 transition-all cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>Done</span>
            </button>
          </div>
        </div>
      </div>

      {/* Embedded Quick Add Event or Reminder Modal */}
      <CreateEventModal
        isOpen={showAddModal}
        initialMode={addModalMode}
        onClose={() => setShowAddModal(false)}
        onSaved={() => {
          fetchBriefing(true);
          onEventCreated?.();
        }}
      />
    </>
  );
};
