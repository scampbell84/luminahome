import React, { useState, useEffect } from 'react';
import { AdventDayContent } from '../../constants/adventContent';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Snowflake,
  Smile,
  HelpCircle,
  Sparkles,
  BookOpen,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { playAdventRevealSparkle, playRemovePop } from '../../utils/soundEffects';

interface AdventDoorModalProps {
  dayContent: AdventDayContent;
  openedDaysSorted: number[];
  enableSoundEffects: boolean;
  onSelectDay: (day: number) => void;
  onTriggerSnowFlurry: () => void;
  onClose: () => void;
}

const MODAL_LIGHT_COLORS = ['#FB7185', '#FCD34D', '#34D399', '#38BDF8', '#F472B6', '#FBBF24'];

export const AdventDoorModal: React.FC<AdventDoorModalProps> = ({
  dayContent,
  openedDaysSorted,
  enableSoundEffects,
  onSelectDay,
  onTriggerSnowFlurry,
  onClose,
}) => {
  const [jokeRevealed, setJokeRevealed] = useState(false);
  const [riddleRevealed, setRiddleRevealed] = useState(false);
  const [selectedTriviaIndex, setSelectedTriviaIndex] = useState<number | null>(null);
  const [wrongAttempts, setWrongAttempts] = useState<number[]>([]);

  // Reset per-day interactive states whenever switching to a different door
  useEffect(() => {
    setJokeRevealed(false);
    setRiddleRevealed(false);
    setSelectedTriviaIndex(null);
    setWrongAttempts([]);
  }, [dayContent.day]);

  // Close cleanly on Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const currentIdx = openedDaysSorted.indexOf(dayContent.day);
  const prevDay = currentIdx > 0 ? openedDaysSorted[currentIdx - 1] : null;
  const nextDay =
    currentIdx >= 0 && currentIdx < openedDaysSorted.length - 1
      ? openedDaysSorted[currentIdx + 1]
      : null;

  const isTriviaCorrect = selectedTriviaIndex === dayContent.trivia.correctIndex;

  const handleRevealJoke = () => {
    if (!jokeRevealed && enableSoundEffects) {
      playAdventRevealSparkle();
    }
    setJokeRevealed(true);
  };

  const handleRevealRiddle = () => {
    if (!riddleRevealed && enableSoundEffects) {
      playAdventRevealSparkle();
    }
    setRiddleRevealed(true);
  };

  const handleTriviaGuess = (idx: number) => {
    if (isTriviaCorrect) return;
    if (idx === dayContent.trivia.correctIndex) {
      setSelectedTriviaIndex(idx);
      if (enableSoundEffects) {
        playAdventRevealSparkle();
      }
      onTriggerSnowFlurry();
    } else {
      if (!wrongAttempts.includes(idx)) {
        setWrongAttempts((prev) => [...prev, idx]);
      }
      if (enableSoundEffects) {
        playRemovePop();
      }
    }
  };

  const sleepsUntilChristmas = Math.max(0, 25 - dayContent.day);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-slate-950/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="advent-door-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-advent-modal relative w-full max-w-5xl max-h-[90vh] flex flex-col rounded-3xl bg-gradient-to-b from-[#131F42] via-[#101B38] to-[#0B152C] border-2 border-amber-300/45 shadow-[0_24px_80px_rgba(0,0,0,0.8)] overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Festive Twinkling Fairy Light Strip Along Modal Top Edge */}
        <div
          aria-hidden="true"
          className="relative z-20 flex items-center justify-around px-6 py-2 bg-gradient-to-r from-rose-600/35 via-amber-500/30 to-emerald-600/35 border-b border-white/10"
        >
          {Array.from({ length: 14 }, (_, idx) => {
            const color = MODAL_LIGHT_COLORS[idx % MODAL_LIGHT_COLORS.length];
            return (
              <span
                key={idx}
                className="advent-bulb w-2.5 h-2.5 rounded-full"
                style={
                  {
                    backgroundColor: color,
                    boxShadow: `0 0 8px 1px ${color}`,
                    '--bulb-duration': `${1.7 + (idx % 3) * 0.45}s`,
                    '--bulb-delay': `${(idx % 5) * 0.22}s`,
                  } as React.CSSProperties
                }
              />
            );
          })}
        </div>

        {/* Modal Header */}
        <div className="relative z-10 flex items-center justify-between gap-4 px-6 py-4 border-b border-white/12">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-500 via-amber-500 to-emerald-500 p-[2px] shadow-lg shrink-0">
              <div className="w-full h-full rounded-[14px] bg-[#142246] flex items-center justify-center text-4xl select-none">
                {dayContent.motif}
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs md:text-sm text-amber-200 font-semibold tabular-nums">
                <span>Day {dayContent.day}</span>
                <span aria-hidden="true">·</span>
                <span>December {dayContent.day}</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-300">
                  {sleepsUntilChristmas === 1
                    ? '1 sleep until Christmas'
                    : `${sleepsUntilChristmas} sleeps until Christmas`}
                </span>
              </div>
              <h2
                id="advent-door-modal-title"
                className="font-party-rounded text-2xl md:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-white to-sky-200 tracking-tight truncate mt-0.5"
              >
                {dayContent.themeTitle}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onTriggerSnowFlurry}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-xs font-bold text-white transition-all active:scale-95 shadow-md cursor-pointer whitespace-nowrap shrink-0"
              title="Trigger festive snow & sparkle flurry"
            >
              <Snowflake className="w-4 h-4 text-sky-100" />
              <span>Magic Snow!</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-11 h-11 rounded-xl bg-white/10 hover:bg-rose-500/30 border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
              aria-label="Close door surprise"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Colourful 2x2 Storybook Spread */}
        <div className="relative z-10 flex-1 overflow-y-auto agenda-scroll p-5 md:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* 1. Christmas Joke Card — Warm Cranberry Red & Gold */}
            <section className="flex flex-col justify-between p-5 md:p-6 rounded-2xl bg-gradient-to-br from-rose-900/75 via-red-950/80 to-rose-950/90 border border-rose-400/40 shadow-lg">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-xs md:text-sm font-bold text-amber-200">
                    <Smile className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>Christmas Joke</span>
                  </div>
                  <span aria-hidden="true" className="text-xl select-none">😂</span>
                </div>
                <p className="font-party-rounded text-lg md:text-xl font-bold text-white leading-snug">
                  {dayContent.joke.setup}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-rose-300/20">
                {jokeRevealed ? (
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-party-rounded text-lg md:text-xl font-extrabold text-amber-300 leading-snug">
                      {dayContent.joke.punchline}
                    </p>
                    <button
                      type="button"
                      onClick={() => setJokeRevealed(false)}
                      className="p-2 rounded-lg text-rose-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                      title="Hide punchline"
                      aria-label="Hide joke punchline"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleRevealJoke}
                    className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 font-extrabold text-sm md:text-base transition-all active:scale-98 cursor-pointer whitespace-nowrap shadow-md"
                  >
                    Reveal Punchline!
                  </button>
                )}
              </div>
            </section>

            {/* 2. Interactive Christmas Trivia Card — Holly Pine Emerald */}
            <section className="flex flex-col justify-between p-5 md:p-6 rounded-2xl bg-gradient-to-br from-emerald-900/75 via-teal-950/80 to-emerald-950/90 border border-emerald-400/40 shadow-lg">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-xs md:text-sm font-bold text-emerald-200">
                    <HelpCircle className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>Christmas Trivia Quiz</span>
                  </div>
                  <span aria-hidden="true" className="text-xl select-none">🧠</span>
                </div>
                <p className="font-party-rounded text-lg md:text-xl font-bold text-white leading-snug">
                  {dayContent.trivia.question}
                </p>

                <div className="mt-4 space-y-2.5">
                  {dayContent.trivia.options.map((option, idx) => {
                    const isCorrectChoice = idx === dayContent.trivia.correctIndex;
                    const wasPickedCorrect = isTriviaCorrect && isCorrectChoice;
                    const wasPickedWrong = wrongAttempts.includes(idx);

                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => handleTriviaGuess(idx)}
                        disabled={isTriviaCorrect}
                        className={`w-full text-left px-4 py-3 rounded-xl border text-sm md:text-base font-semibold transition-all flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${
                          wasPickedCorrect
                            ? 'bg-emerald-400/25 border-emerald-300 text-white font-bold shadow-[0_0_16px_rgba(52,211,153,0.3)]'
                            : wasPickedWrong
                            ? 'bg-rose-500/20 border-rose-400/50 text-rose-200/85 line-through'
                            : 'bg-white/10 hover:bg-white/18 border-white/18 text-white'
                        }`}
                      >
                        <span>{option}</span>
                        {wasPickedCorrect && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
                        )}
                        {wasPickedWrong && !isTriviaCorrect && (
                          <span className="text-xs text-rose-200 font-bold whitespace-nowrap shrink-0">
                            Try again!
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {isTriviaCorrect && (
                <div className="mt-4 pt-3.5 border-t border-emerald-300/30 text-sm text-emerald-50 leading-relaxed">
                  <span className="font-extrabold text-amber-300">Woohoo! Spot on! </span>
                  {dayContent.trivia.explanation}
                </div>
              )}
            </section>

            {/* 3. Christmas Riddle Card — Northern Lights Sugarplum Purple */}
            <section className="flex flex-col justify-between p-5 md:p-6 rounded-2xl bg-gradient-to-br from-purple-900/75 via-indigo-950/80 to-violet-950/90 border border-purple-400/40 shadow-lg">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-xs md:text-sm font-bold text-fuchsia-200">
                    <Sparkles className="w-4 h-4 text-fuchsia-300 shrink-0" />
                    <span>Christmas Riddle</span>
                  </div>
                  <span aria-hidden="true" className="text-xl select-none">🪄</span>
                </div>
                <p className="font-party-modern text-base md:text-lg font-semibold text-white leading-relaxed">
                  {dayContent.riddle.prompt}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-purple-300/20">
                {riddleRevealed ? (
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-party-rounded text-lg md:text-xl font-extrabold text-sky-300 leading-snug">
                      {dayContent.riddle.answer}
                    </p>
                    <button
                      type="button"
                      onClick={() => setRiddleRevealed(false)}
                      className="p-2 rounded-lg text-purple-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                      title="Hide answer"
                      aria-label="Hide riddle answer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleRevealRiddle}
                    className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-fuchsia-500 to-sky-500 hover:from-fuchsia-400 hover:to-sky-400 text-white font-extrabold text-sm md:text-base transition-all active:scale-98 cursor-pointer whitespace-nowrap shadow-md"
                  >
                    Reveal Riddle Answer!
                  </button>
                )}
              </div>
            </section>

            {/* 4. Festive Fun Fact Card — Cozy Gingerbread Gold & Warm Cocoa */}
            <section className="flex flex-col justify-between p-5 md:p-6 rounded-2xl bg-gradient-to-br from-amber-800/70 via-orange-950/80 to-amber-950/90 border border-amber-400/45 shadow-lg">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-xs md:text-sm font-bold text-amber-200">
                    <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>Festive Fun Fact</span>
                  </div>
                  <span aria-hidden="true" className="text-xl select-none">🌟</span>
                </div>
                <h3 className="font-party-rounded text-xl font-extrabold text-amber-200 mb-2">
                  {dayContent.funFact.title}
                </h3>
                <p className="font-party-modern text-base font-medium text-amber-50/95 leading-relaxed">
                  {dayContent.funFact.detail}
                </p>
              </div>
            </section>
          </div>
        </div>

        {/* Footer Navigation Across Opened Days */}
        <div className="relative z-10 flex items-center justify-between gap-4 px-6 py-4 border-t border-white/12 bg-[#091228]/95">
          <button
            type="button"
            onClick={() => prevDay !== null && onSelectDay(prevDay)}
            disabled={prevDay === null}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/18 disabled:opacity-35 disabled:hover:bg-white/10 text-sm font-bold text-white transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{prevDay !== null ? `Day ${prevDay}` : 'Previous Day'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 font-extrabold text-sm transition-all shadow-md cursor-pointer whitespace-nowrap shrink-0"
          >
            Back to Calendar
          </button>

          <button
            type="button"
            onClick={() => nextDay !== null && onSelectDay(nextDay)}
            disabled={nextDay === null}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/18 disabled:opacity-35 disabled:hover:bg-white/10 text-sm font-bold text-white transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <span>{nextDay !== null ? `Day ${nextDay}` : 'Next Day'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
