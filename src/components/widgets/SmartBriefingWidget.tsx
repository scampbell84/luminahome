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
} from 'lucide-react';
import { CreateEventModal } from '../modals/CreateEventModal';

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
  cachedAt: string;
  isAiGenerated: boolean;
}

interface SmartBriefingWidgetProps {
  onEventCreated?: () => void;
  className?: string;
}

export const SmartBriefingWidget: React.FC<SmartBriefingWidgetProps> = ({ 
  onEventCreated,
  className = '' 
}) => {
  const [data, setData] = useState<BriefingData | null>(null);
  const [loading, setLoading] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const speechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const getFallbackBriefing = (): BriefingData => {
    const hour = new Date().getHours();
    const period: 'morning' | 'afternoon' | 'evening' | 'night' =
      hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 17 ? 'afternoon' : hour >= 17 && hour < 22 ? 'evening' : 'night';
    const greeting =
      period === 'morning' ? 'Good morning' : period === 'afternoon' ? 'Good afternoon' : period === 'evening' ? 'Good evening' : 'Good night';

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
      console.warn('[SmartBriefing] Failed to load briefing, using local circadian summary:', err);
      setData((prev) => prev || getFallbackBriefing());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBriefing();
    // Auto refresh every 20 minutes
    const interval = setInterval(() => {
      fetchBriefing();
    }, 20 * 60 * 1000);

    return () => {
      clearInterval(interval);
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggleVoice = () => {
    if (!('speechSynthesis' in window) || !data?.briefing) return;

    if (isPlayingAudio) {
      window.speechSynthesis.cancel();
      setIsPlayingAudio(false);
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(data.briefing);
    utterance.rate = 0.95; // Friendly, clear pacing
    utterance.pitch = 1.0;

    // Pick a natural English voice if available
    const voices = window.speechSynthesis.getVoices();
    const naturalVoice = voices.find(v => 
      v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Daniel'))
    ) || voices.find(v => v.lang.startsWith('en'));

    if (naturalVoice) {
      utterance.voice = naturalVoice;
    }

    utterance.onstart = () => setIsPlayingAudio(true);
    utterance.onend = () => setIsPlayingAudio(false);
    utterance.onerror = () => setIsPlayingAudio(false);

    speechUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const getPeriodIcon = (period?: string) => {
    switch (period) {
      case 'morning':
        return <Sunrise className="w-5 h-5 text-amber-300" />;
      case 'afternoon':
        return <Sun className="w-5 h-5 text-amber-300" />;
      case 'evening':
        return <Sunset className="w-5 h-5 text-sky-300" />;
      case 'night':
      default:
        return <Moon className="w-5 h-5 text-sky-300" />;
    }
  };

  return (
    <>
      <div
        className={`hig-content-surface relative p-4 md:p-5 text-white select-none transition-all ${className}`}
      >
        {/* Header row */}
        <div className="flex items-center justify-between gap-3 mb-3 pb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/[0.08] border border-white/[0.1] flex items-center justify-center shrink-0">
              {getPeriodIcon(data?.period)}
            </div>
            <div className="min-w-0">
              <h3 className="text-base md:text-lg font-semibold tracking-tight text-white truncate">
                {data?.greeting || 'Daily Briefing'}
              </h3>
              <p className="text-xs text-white/55 truncate">
                {data?.period === 'morning' && 'Morning household overview'}
                {data?.period === 'afternoon' && 'Afternoon household update'}
                {data?.period === 'evening' && 'Evening wind-down'}
                {data?.period === 'night' && 'Night overview'}
                {data?.isAiGenerated ? ' · Smart summary' : ''}
              </p>
            </div>
          </div>

          {/* Quick Touch Action Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleVoice}
              disabled={!data?.briefing}
              className={`min-h-[44px] min-w-[44px] px-3.5 rounded-full flex items-center justify-center gap-2 text-xs font-medium transition-all active:scale-95 cursor-pointer disabled:opacity-40 ${
                isPlayingAudio
                  ? 'bg-sky-400 text-slate-950 font-semibold'
                  : 'bg-white/[0.08] hover:bg-white/[0.15] text-white'
              }`}
              title={isPlayingAudio ? 'Stop Reading' : 'Listen to Briefing'}
            >
              {isPlayingAudio ? (
                <>
                  <VolumeX className="w-4 h-4 shrink-0" />
                  <span className="hidden md:inline">Stop</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 shrink-0 text-sky-300" />
                  <span className="hidden md:inline">Listen</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="min-h-[44px] min-w-[44px] px-3.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-sky-300 flex items-center justify-center gap-1.5 text-xs font-medium active:scale-95 transition-all cursor-pointer"
              title="New Event"
            >
              <CalendarPlus className="w-4 h-4" />
              <span className="hidden sm:inline">New Event</span>
            </button>

            <button
              type="button"
              onClick={() => fetchBriefing(true)}
              disabled={loading}
              className="min-w-[44px] min-h-[44px] rounded-full bg-white/[0.08] hover:bg-white/[0.15] active:scale-95 flex items-center justify-center text-white/75 hover:text-white transition-all disabled:opacity-45 cursor-pointer"
              title="Refresh Briefing"
              aria-label="Refresh Briefing"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-sky-300' : ''}`} />
            </button>
          </div>
        </div>

        {/* Briefing Narrative Block */}
        <div className="py-1">
          {loading && !data ? (
            <div className="flex items-center gap-2 py-2 text-white/60 text-sm">
              <Sparkles className="w-4 h-4 text-sky-300 animate-spin" />
              <span>Preparing today&apos;s household briefing…</span>
            </div>
          ) : (
            <p className="text-sm md:text-[15px] leading-relaxed text-white/90 font-normal">
              {data?.briefing || 'Loading household briefing…'}
            </p>
          )}
        </div>

        {/* Calm Unboxed Highlights Row */}
        {data && data.highlights && data.highlights.length > 0 && (
          <div className="flex items-center gap-x-2.5 gap-y-1 flex-wrap mt-3 pt-3 border-t border-white/[0.08] text-xs text-white/65">
            {data.highlights.map((highlight, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <span className="text-white/30" aria-hidden="true">·</span>}
                <span>{highlight}</span>
              </React.Fragment>
            ))}
          </div>
        )}
      </div>

      {/* Direct Quick Add Event Modal */}
      <CreateEventModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSaved={() => {
          fetchBriefing(true);
          onEventCreated?.();
        }}
      />
    </>
  );
};
