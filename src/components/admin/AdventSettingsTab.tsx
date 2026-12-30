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
    <div className="space-y-5 max-w-4xl">
      {/* Header Banner */}
      <div className="hig-content-surface rounded-[20px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-400/15 border border-emerald-300/25 flex items-center justify-center text-emerald-300 shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white tracking-tight">Starlit Winter Village</h3>
            <p className="text-sm text-white/55 mt-0.5">
              24-door countdown with daily Christmas jokes, trivia, riddles, and fun facts.
            </p>
          </div>
        </div>

        {adventConfig.enabled && onOpenAdvent && (
          <button
            type="button"
            onClick={onOpenAdvent}
            className="min-h-[44px] px-5 rounded-full bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Open Advent Calendar
          </button>
        )}
      </div>

      {/* Navigation Visibility & Arrangement */}
      <div className="hig-content-surface rounded-[20px] p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm sm:text-base font-semibold text-white">
              Show in Bottom Dock
            </h3>
            <p className="text-xs sm:text-sm text-white/55 mt-0.5">
              Manually turn the Advent Calendar tab on or off in the floating dock whenever you like.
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
            <div className="w-12 h-7 bg-white/15 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-sky-400" />
          </label>
        </div>

        <div className="border-t border-white/[0.08] pt-5">
          <h3 className="text-sm sm:text-base font-semibold text-white mb-3">Door Number Arrangement</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() =>
                onUpdateAdventConfig((prev) => ({ ...prev, doorOrder: 'shuffled' }))
              }
              className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer flex items-start gap-3 ${
                adventConfig.doorOrder !== 'sequential'
                  ? 'bg-sky-400/15 border-sky-300/35 text-white'
                  : 'bg-white/[0.03] border-white/[0.08] text-white/75 hover:bg-white/[0.06]'
              }`}
            >
              <Shuffle className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-sm">Classic Scrambled Grid</div>
                <p className="text-xs text-white/55 mt-1">
                  Traditional Advent layout where kids hunt across the board for today&apos;s number.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateAdventConfig((prev) => ({ ...prev, doorOrder: 'sequential' }))
              }
              className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer flex items-start gap-3 ${
                adventConfig.doorOrder === 'sequential'
                  ? 'bg-sky-400/15 border-sky-300/35 text-white'
                  : 'bg-white/[0.03] border-white/[0.08] text-white/75 hover:bg-white/[0.06]'
              }`}
            >
              <ListOrdered className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-sm">Sequential (1 to 24)</div>
                <p className="text-xs text-white/55 mt-1">
                  Neatly ordered from December 1 through December 24 for younger readers.
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Atmosphere & Sound Settings */}
      <div className="hig-content-surface rounded-[20px] p-5 sm:p-6 divide-y divide-white/[0.08]">
        <div className="flex items-center justify-between gap-4 pb-5">
          <div className="flex items-start gap-3">
            <Snowflake className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-white">
                Falling Snow, Aurora &amp; Santa&apos;s Sleigh
              </div>
              <p className="text-xs text-white/55 mt-0.5">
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
            <div className="w-12 h-7 bg-white/15 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-sky-400" />
          </label>
        </div>

        <div className="pt-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Volume2 className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-white">
                Festive Bell Chimes &amp; Door Knock Sounds
              </div>
              <p className="text-xs text-white/55 mt-0.5">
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
            <div className="w-12 h-7 bg-white/15 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-sky-400" />
          </label>
        </div>
      </div>

      {/* Parent Preview Mode & Progress Reset */}
      <div className="hig-content-surface rounded-[20px] p-5 sm:p-6 divide-y divide-white/[0.08]">
        <div className="flex items-center justify-between gap-4 pb-5">
          <div className="flex items-start gap-3">
            <Eye className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-white">
                Parent Preview Mode (Unlock All Doors)
              </div>
              <p className="text-xs text-white/55 mt-0.5">
                Temporarily bypasses the December date lock so you can inspect any door&apos;s joke, trivia, and riddle.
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
            <div className="w-12 h-7 bg-white/15 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-sky-400" />
          </label>
        </div>

        <div className="pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-white/75 hig-tabular">
            <Calendar className="w-4 h-4 text-white/45 shrink-0" />
            <span>
              {openedCount} of 24 doors opened ({adventConfig.openedYear || new Date().getFullYear()})
            </span>
          </div>

          <button
            type="button"
            onClick={handleResetDoors}
            disabled={openedCount === 0}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-full bg-white/[0.07] hover:bg-rose-500/20 border border-white/[0.1] hover:border-rose-400/35 text-sm font-medium text-white/85 hover:text-rose-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Opened Doors</span>
          </button>
        </div>
      </div>
    </div>
  );
};
