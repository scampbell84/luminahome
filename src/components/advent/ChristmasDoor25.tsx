import React from 'react';
import { Sparkles, LayoutGrid } from 'lucide-react';

interface ChristmasDoor25Props {
  onOpen: () => void;
  onViewDoorsGrid: () => void;
  isOpening: boolean;
  enableAnimations: boolean;
}

const DOOR_LIGHT_COLORS = [
  { color: '#FB7185', glow: 'rgba(251, 113, 133, 0.95)' }, // Festive Red
  { color: '#FDE047', glow: 'rgba(253, 224, 71, 0.95)' },  // Warm Gold
  { color: '#34D399', glow: 'rgba(52, 211, 153, 0.95)' },  // Holly Emerald
  { color: '#38BDF8', glow: 'rgba(56, 189, 248, 0.95)' },  // Frost Sky
  { color: '#F472B6', glow: 'rgba(244, 114, 182, 0.95)' }, // Berry Pink
  { color: '#FBBF24', glow: 'rgba(251, 191, 36, 0.95)' },  // Candle Amber
];

// Perimeter bulb coordinates around an arched storybook door (percentages of outer frame)
const PERIMETER_BULBS: Array<{ left: number; top: number }> = [
  // Left edge going up
  { left: 3.5, top: 89 },
  { left: 3.5, top: 76 },
  { left: 3.5, top: 63 },
  { left: 3.5, top: 50 },
  { left: 3.8, top: 37 },
  // Left arch curve
  { left: 6.5, top: 24 },
  { left: 13.5, top: 13.5 },
  { left: 24, top: 6.2 },
  { left: 37, top: 2.5 },
  // Top crown
  { left: 50, top: 1.5 },
  // Right arch curve
  { left: 63, top: 2.5 },
  { left: 76, top: 6.2 },
  { left: 86.5, top: 13.5 },
  { left: 93.5, top: 24 },
  // Right edge going down
  { left: 96.2, top: 37 },
  { left: 96.5, top: 50 },
  { left: 96.5, top: 63 },
  { left: 96.5, top: 76 },
  { left: 96.5, top: 89 },
];

/**
 * Reusable glossy SVG holly cluster (spiky evergreen leaves + bright red berries)
 */
const HollyCluster: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 110 64"
    className={className}
    fill="none"
    aria-hidden="true"
  >
    {/* Left Holly Leaf */}
    <path
      d="M52 36 C42 26, 34 14, 14 14 C18 22, 16 28, 7 32 C17 37, 20 43, 16 52 C32 48, 43 44, 52 36 Z"
      fill="#15803D"
      stroke="#86EFAC"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path
      d="M50 36 C36 33, 24 31, 13 31"
      stroke="#A7F3D0"
      strokeWidth="1.2"
      strokeLinecap="round"
      opacity="0.7"
    />
    {/* Right Holly Leaf */}
    <path
      d="M58 36 C68 26, 76 14, 96 14 C92 22, 94 28, 103 32 C93 37, 90 43, 94 52 C78 48, 67 44, 58 36 Z"
      fill="#166534"
      stroke="#86EFAC"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path
      d="M60 36 C74 33, 86 31, 97 31"
      stroke="#A7F3D0"
      strokeWidth="1.2"
      strokeLinecap="round"
      opacity="0.7"
    />
    {/* Top Center Small Leaf */}
    <path
      d="M55 33 C50 22, 46 13, 55 4 C64 13, 60 22, 55 33 Z"
      fill="#16A34A"
      stroke="#BBF7D0"
      strokeWidth="1.2"
    />
    {/* Glossy Red Holly Berries */}
    <circle cx="48.5" cy="39" r="6.2" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1" />
    <circle cx="46.5" cy="37" r="1.9" fill="#FCA5A5" opacity="0.9" />
    <circle cx="61.5" cy="39" r="6.2" fill="#EF4444" stroke="#7F1D1D" strokeWidth="1" />
    <circle cx="59.5" cy="37" r="1.9" fill="#FCA5A5" opacity="0.9" />
    <circle cx="55" cy="31.5" r="6.5" fill="#E11D48" stroke="#881337" strokeWidth="1" />
    <circle cx="53" cy="29.5" r="2.1" fill="#FECDD3" opacity="0.95" />
  </svg>
);

export const ChristmasDoor25: React.FC<ChristmasDoor25Props> = ({
  onOpen,
  onViewDoorsGrid,
  isOpening,
  enableAnimations,
}) => {
  return (
    <div className="relative z-20 flex-1 min-h-0 flex flex-col items-center justify-center px-4 py-2 overflow-y-auto">
      {/* Magical Centerpiece Stage */}
      <div className="relative flex flex-col items-center justify-center max-w-md w-full">
        {/* Soft Radiant Frost-and-Gold Aura Behind Door 25 */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-10 rounded-full blur-3xl ${
            enableAnimations ? 'advent-door25-halo' : ''
          }`}
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(253, 224, 71, 0.36) 0%, rgba(56, 189, 248, 0.30) 42%, rgba(244, 63, 94, 0.16) 68%, transparent 82%)',
          }}
        />

        {/* Interactive Magical Frosted Christmas Door 25 */}
        <div className={`relative p-5 sm:p-6 ${enableAnimations && !isOpening ? 'advent-door25-float' : ''}`}>
          {/* Perimeter Wire & Twinkling Christmas Lights Surrounding the Door */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
            <svg viewBox="0 0 260 360" className="w-full h-full overflow-visible">
              <path
                d="M 10 326 L 10 132 A 120 120 0 0 1 250 132 L 250 326"
                fill="none"
                stroke="rgba(226, 232, 240, 0.45)"
                strokeWidth="2.2"
                strokeDasharray="6 4"
              />
            </svg>
            {PERIMETER_BULBS.map((pos, index) => {
              const bulb = DOOR_LIGHT_COLORS[index % DOOR_LIGHT_COLORS.length];
              return (
                <span
                  key={index}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border border-white/60 ${
                    enableAnimations ? 'advent-bulb' : ''
                  }`}
                  style={
                    {
                      left: `${pos.left}%`,
                      top: `${pos.top}%`,
                      backgroundColor: bulb.color,
                      boxShadow: `0 0 14px 4px ${bulb.glow}`,
                      '--bulb-duration': `${1.5 + (index % 5) * 0.35}s`,
                      '--bulb-delay': `${(index % 7) * 0.22}s`,
                    } as React.CSSProperties
                  }
                />
              );
            })}
          </div>

          {/* Outer Frosted Stone & Snow Doorway Arch */}
          <div className="relative rounded-t-[135px] rounded-b-2xl p-2.5 sm:p-3 bg-gradient-to-b from-sky-100/95 via-sky-200/80 to-indigo-200/85 shadow-[0_24px_65px_rgba(0,0,0,0.65),0_0_45px_rgba(186,230,253,0.45)] border-2 border-white/80">
            {/* Fluffy Snow Cap & Glistening Icicles Draped Across Top Arch */}
            <svg
              aria-hidden="true"
              viewBox="0 0 240 62"
              className="pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2 w-[92%] z-20 drop-shadow-[0_4px_8px_rgba(14,116,144,0.35)]"
            >
              {/* Layered snowdrift pillow */}
              <path
                d="M16 42 C24 18, 62 4, 120 4 C178 4, 216 18, 224 42 C215 48, 203 38, 192 44 C180 51, 165 36, 150 42 C136 48, 126 36, 114 43 C98 52, 85 37, 70 43 C54 50, 38 38, 28 45 C22 48, 18 46, 16 42 Z"
                fill="#FFFFFF"
              />
              {/* Soft icy shadow tint along underside of snow */}
              <path
                d="M24 38 C46 28, 86 24, 120 24 C154 24, 194 28, 216 38 C205 44, 196 36, 186 41 C172 47, 160 35, 146 40 C134 44, 124 35, 112 41 C98 47, 84 36, 70 41 C54 46, 38 37, 24 38 Z"
                fill="#E0F2FE"
                opacity="0.85"
              />
              {/* Translucent glistening icicles */}
              <path d="M46 42 L50 58 L54 42 Z" fill="#BAE6FD" opacity="0.9" />
              <path d="M88 43 L91 54 L94 42 Z" fill="#E0F2FE" opacity="0.92" />
              <path d="M150 41 L154 59 L158 41 Z" fill="#BAE6FD" opacity="0.9" />
              <path d="M192 43 L195 55 L198 42 Z" fill="#E0F2FE" opacity="0.9" />
            </svg>

            {/* Crown Holly & Berries Garland Centered at Top of Door */}
            <HollyCluster className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 w-28 h-16 z-30 drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]" />

            {/* Side Corner Holly Sprigs */}
            <HollyCluster className="pointer-events-none absolute bottom-5 -left-6 w-16 h-10 -rotate-24 z-30 drop-shadow-md" />
            <HollyCluster className="pointer-events-none absolute bottom-5 -right-6 w-16 h-10 rotate-24 z-30 drop-shadow-md" />

            {/* Clickable Frosted Christmas Door Leaf */}
            <button
              type="button"
              onClick={onOpen}
              disabled={isOpening}
              aria-label="Open Magical Door 25 for a Christmas Day surprise"
              className={`group relative w-[240px] sm:w-[272px] h-[325px] sm:h-[360px] rounded-t-[124px] rounded-b-xl overflow-hidden border-[3px] border-amber-200/80 bg-gradient-to-b from-rose-700 via-red-800 to-red-950 shadow-[inset_0_4px_24px_rgba(255,255,255,0.35),inset_0_-18px_32px_rgba(0,0,0,0.45)] flex flex-col items-center justify-between pt-11 pb-7 px-5 cursor-pointer transition-transform duration-200 hover:scale-[1.025] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 ${
                isOpening ? 'animate-advent-door25-open' : ''
              }`}
            >
              {/* Subtle Vertical Wood Plank Grooves */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, transparent 0px, transparent 42px, rgba(0,0,0,0.45) 42px, rgba(0,0,0,0.45) 44px)',
                }}
              />

              {/* Recessed Storybook Upper & Lower Door Moldings */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-3.5 rounded-t-[112px] rounded-b-lg border-2 border-amber-200/35 shadow-[inset_0_0_24px_rgba(186,230,253,0.28)]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-12 inset-x-7 h-20 rounded-lg border border-amber-100/25 bg-black/15"
              />

              {/* Crystalline Frost Glaze & Snow Dusting Overlay */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(110% 55% at 50% 0%, rgba(240, 249, 255, 0.52) 0%, rgba(186, 230, 253, 0.16) 46%, transparent 72%), radial-gradient(90% 40% at 50% 100%, rgba(240, 249, 255, 0.45) 0%, rgba(186, 230, 253, 0.12) 55%, transparent 80%)',
                }}
              />

              {/* Delicate Frost Crystal Corner Filigree */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-14 left-5 text-sky-100/70 text-lg select-none"
              >
                ❄
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-16 right-5 text-sky-100/75 text-base select-none"
              >
                ❄
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-14 left-6 text-sky-100/65 text-sm select-none"
              >
                ✦
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-20 right-6 text-amber-100/75 text-base select-none"
              >
                ❄
              </span>

              {/* Sweeping Crystalline Frost Shimmer Highlight */}
              {enableAnimations && (
                <div
                  aria-hidden="true"
                  className="advent-frost-shimmer pointer-events-none absolute -inset-y-12 w-24 bg-gradient-to-r from-transparent via-white/35 to-transparent blur-md"
                />
              )}

              {/* Traditional Brass-Framed Door Number Plaque: "25" */}
              <div className="relative z-10 mt-1 flex flex-col items-center">
                <div className="relative px-7 py-3 rounded-2xl bg-gradient-to-b from-amber-200 via-yellow-300 to-amber-500 p-[3px] shadow-[0_10px_28px_rgba(0,0,0,0.45),0_0_24px_rgba(253,224,71,0.5)] group-hover:scale-105 transition-transform duration-200">
                  <div className="relative px-6 py-2.5 rounded-[13px] bg-gradient-to-b from-[#0C2042] via-[#102A54] to-[#08152D] border border-amber-100/50 flex items-center justify-center">
                    {/* Tiny Brass Mounting Rivets */}
                    <span
                      aria-hidden="true"
                      className="absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-amber-300 shadow-sm"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-amber-300 shadow-sm"
                    />
                    <span className="font-party-rounded text-6xl sm:text-7xl font-extrabold tabular-nums leading-none text-transparent bg-clip-text bg-gradient-to-b from-white via-amber-100 to-amber-300 drop-shadow-[0_3px_10px_rgba(251,191,36,0.55)]">
                      25
                    </span>
                  </div>
                </div>
              </div>

              {/* Gleaming Brass Door Handle on Right Side */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-5 top-[58%] -translate-y-1/2 z-10 flex flex-col items-center"
              >
                <div className="w-5 h-5 rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-700 border border-yellow-100 shadow-[0_3px_10px_rgba(0,0,0,0.55)]" />
                <div className="w-2.5 h-4 -mt-1 rounded-b-full bg-gradient-to-b from-amber-300 to-amber-700 border-x border-b border-yellow-100/50" />
              </div>

              {/* Magical Golden Keyhole Glow & Action Prompt at Bottom of Door */}
              <div className="relative z-10 flex flex-col items-center gap-2">
                <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 font-party-rounded text-sm sm:text-base font-extrabold shadow-[0_6px_20px_rgba(251,191,36,0.55)] group-hover:brightness-110 transition-all whitespace-nowrap">
                  <Sparkles className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
                  <span>Tap to Open!</span>
                </div>
                <span className="text-xs font-semibold text-sky-100/90 drop-shadow">
                  Christmas Day Surprise
                </span>
              </div>

              {/* Snowdrift Piled Along Bottom Doorstep Sill */}
              <svg
                aria-hidden="true"
                viewBox="0 0 240 28"
                preserveAspectRatio="none"
                className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-6 z-20"
              >
                <path
                  d="M0 16 C28 4, 62 20, 98 10 C132 1, 166 18, 202 8 C218 4, 232 10, 240 14 L240 28 L0 28 Z"
                  fill="#F8FAFC"
                />
                <path
                  d="M0 22 C44 12, 92 22, 140 16 C182 11, 214 18, 240 18 L240 28 L0 28 Z"
                  fill="#E0F2FE"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Clean Action to Revisit Doors 1–24 Behind Door 25 */}
        <div className="mt-2 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={onViewDoorsGrid}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/12 hover:bg-white/22 border border-white/25 text-sm font-semibold text-white shadow-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <LayoutGrid className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
            <span>View Doors 1–24</span>
          </button>
        </div>
      </div>
    </div>
  );
};
