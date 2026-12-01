import React from 'react';
import { AdventConfig } from '../../types/config';
import {
  Gift,
  Snowflake,
  Volume2,
  Shuffle,
  ListOrdered,
  Eye,
  RotateCcw,
  Calendar,
} from 'lucide-react';

interface AdventSettingsTabProps {
  adventConfig: AdventConfig;
  onUpdateAdventConfig: (updater: (prev: AdventConfig) => AdventConfig) => void;
  onOpenAdvent?: () => void;
}

export const AdventSettingsTab: React.FC<AdventSettingsTabProps> = ({
  adventConfig,
  onUpdateAdventConfig,
  onOpenAdvent,
}) => {
  const openedCount = (adventConfig.openedDoors || []).length;

  const handleResetDoors = () => {
    if (
      confirm(
        'Reset all opened Advent Calendar doors back to closed? You can re-open today and past December doors immediately.'
      )
    ) {
      onUpdateAdventConfig((prev) => ({
        ...prev,
        openedYear: new Date().getFullYear(),
        openedDoors: [],
      }));
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
            <Gift className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Advent Calendar</h2>
            <p className="text-sm text-slate-400 mt-0.5">
              24-door Starlit Winter Village countdown with daily Christmas jokes, trivia, riddles, and fun facts.
            </p>
          </div>
        </div>

        {adventConfig.enabled && onOpenAdvent && (
          <button
            type="button"
            onClick={onOpenAdvent}
            className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Open Advent Calendar
          </button>
        )}
      </div>

      {/* Navigation Visibility (Manual Toggle Only) */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-white">
              Show Advent Calendar in Bottom Menu Bar
            </h3>
            <p className="text-sm text-slate-400 mt-0.5">
              Manually turn the Advent Calendar tab on or off in the kiosk navigation bar. Toggle off after Christmas whenever you are ready.
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={adventConfig.enabled}
              onChange={(e) =>
                onUpdateAdventConfig((prev) => ({
                  ...prev,
                  enabled: e.target.checked,
                }))
              }
              className="sr-only peer"
            />
            <div className="w-12 h-7 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-500" />
          </label>
        </div>

        <div className="border-t border-slate-800 pt-5">
          <h3 className="text-base font-semibold text-white mb-3">Door Number Arrangement</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() =>
                onUpdateAdventConfig((prev) => ({ ...prev, doorOrder: 'shuffled' }))
              }
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                adventConfig.doorOrder !== 'sequential'
                  ? 'bg-sky-500/15 border-sky-400 text-white'
                  : 'bg-slate-800/50 border-slate-700/70 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Shuffle className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-sm">Classic Scrambled Grid</div>
                <p className="text-xs text-slate-400 mt-1">
                  Traditional Advent layout where kids hunt across the board for today’s number.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateAdventConfig((prev) => ({ ...prev, doorOrder: 'sequential' }))
              }
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                adventConfig.doorOrder === 'sequential'
                  ? 'bg-sky-500/15 border-sky-400 text-white'
                  : 'bg-slate-800/50 border-slate-700/70 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <ListOrdered className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-sm">Sequential (1 to 24)</div>
                <p className="text-xs text-slate-400 mt-1">
                  Neatly ordered from December 1 through December 24 for younger readers.
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Atmosphere & Sound Settings */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
        <h3 className="text-base font-semibold text-white">Winter Animations & Audio</h3>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Snowflake className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-white">
                Falling Snow, Aurora & Santa’s Sleigh
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Smooth GPU-accelerated snowfall, twinkling stars, northern lights, and sleigh silhouette.
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={adventConfig.enableAnimations}
              onChange={(e) =>
                onUpdateAdventConfig((prev) => ({
                  ...prev,
                  enableAnimations: e.target.checked,
                }))
              }
              className="sr-only peer"
            />
            <div className="w-12 h-7 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-sky-500" />
          </label>
        </div>

        <div className="border-t border-slate-800 pt-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Volume2 className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-white">
                Festive Bell Chimes & Door Knock Sounds
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Plays synthesized chimes when opening doors or revealing answers, and a gentle knock on locked doors.
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={adventConfig.enableSoundEffects}
              onChange={(e) =>
                onUpdateAdventConfig((prev) => ({
                  ...prev,
                  enableSoundEffects: e.target.checked,
                }))
              }
              className="sr-only peer"
            />
            <div className="w-12 h-7 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-amber-500" />
          </label>
        </div>
      </div>

      {/* Parent Preview Mode & Progress Reset */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Eye className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-white">
                Parent Preview Mode (Unlock All Doors)
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Temporarily bypasses the December date lock so you can inspect any door’s joke, trivia, and riddle. Remember to turn off before handing over to the kids!
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={adventConfig.parentPreviewMode}
              onChange={(e) =>
                onUpdateAdventConfig((prev) => ({
                  ...prev,
                  parentPreviewMode: e.target.checked,
                }))
              }
              className="sr-only peer"
            />
            <div className="w-12 h-7 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-500" />
          </label>
        </div>

        <div className="border-t border-slate-800 pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-slate-300">
            <Calendar className="w-5 h-5 text-slate-400 shrink-0" />
            <span className="tabular-nums">
              {openedCount} of 24 doors opened ({adventConfig.openedYear || new Date().getFullYear()})
            </span>
          </div>

          <button
            type="button"
            onClick={handleResetDoors}
            disabled={openedCount === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 border border-slate-700 hover:border-rose-400/40 text-xs font-semibold text-slate-200 hover:text-rose-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Opened Doors</span>
          </button>
        </div>
      </div>
    </div>
  );
};
