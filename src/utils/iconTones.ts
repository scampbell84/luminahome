import { NavigationTab } from '../components/navigation/BottomMenuBar';

export type JewelTone =
  | 'sky'
  | 'rose'
  | 'violet'
  | 'amber'
  | 'yellow'
  | 'fuchsia'
  | 'emerald'
  | 'teal'
  | 'cyan'
  | 'indigo'
  | 'orange'
  | 'slate';

export interface IconToneStyles {
  /** Tinted glass badge wrapper classes (background + hairline border + subtle inner sheen + foreground) */
  badge: string;
  /** Slightly stronger active tinted glass pill/button styling */
  activeSurface: string;
  /** Luminous jewel-toned icon foreground color */
  icon: string;
  /** Softer jewel-toned icon color for resting nav items */
  iconRest: string;
  /** Soft colored label/accent text */
  text: string;
}

/**
 * Refined Apple jewel-tone tinted glass token registry.
 * Uses complete static Tailwind utility strings so production builds preserve every class.
 */
export const JEWEL_TONES: Record<JewelTone, IconToneStyles> = {
  sky: {
    badge:
      'bg-sky-500/18 border border-sky-400/28 text-sky-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]',
    activeSurface:
      'bg-sky-400/20 border-sky-300/35 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
    icon: 'text-sky-300',
    iconRest: 'text-sky-300/80',
    text: 'text-sky-300',
  },
  rose: {
    badge:
      'bg-rose-500/18 border border-rose-400/28 text-rose-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]',
    activeSurface:
      'bg-rose-400/20 border-rose-300/35 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
    icon: 'text-rose-300',
    iconRest: 'text-rose-300/80',
    text: 'text-rose-300',
  },
  violet: {
    badge:
      'bg-violet-500/18 border border-violet-400/28 text-violet-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]',
    activeSurface:
      'bg-violet-400/20 border-violet-300/35 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
    icon: 'text-violet-300',
    iconRest: 'text-violet-300/80',
    text: 'text-violet-300',
  },
  amber: {
    badge:
      'bg-amber-500/18 border border-amber-400/30 text-amber-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]',
    activeSurface:
      'bg-amber-400/20 border-amber-300/35 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
    icon: 'text-amber-300',
    iconRest: 'text-amber-300/80',
    text: 'text-amber-300',
  },
  yellow: {
    badge:
      'bg-yellow-500/18 border border-yellow-400/30 text-yellow-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]',
    activeSurface:
      'bg-yellow-400/20 border-yellow-300/35 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
    icon: 'text-yellow-300',
    iconRest: 'text-yellow-300/80',
    text: 'text-yellow-300',
  },
  fuchsia: {
    badge:
      'bg-fuchsia-500/18 border border-fuchsia-400/28 text-fuchsia-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]',
    activeSurface:
      'bg-fuchsia-400/20 border-fuchsia-300/35 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
    icon: 'text-fuchsia-300',
    iconRest: 'text-fuchsia-300/80',
    text: 'text-fuchsia-300',
  },
  emerald: {
    badge:
      'bg-emerald-500/18 border border-emerald-400/28 text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]',
    activeSurface:
      'bg-emerald-400/20 border-emerald-300/35 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
    icon: 'text-emerald-300',
    iconRest: 'text-emerald-300/80',
    text: 'text-emerald-300',
  },
  teal: {
    badge:
      'bg-teal-500/18 border border-teal-400/28 text-teal-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]',
    activeSurface:
      'bg-teal-400/20 border-teal-300/35 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
    icon: 'text-teal-300',
    iconRest: 'text-teal-300/80',
    text: 'text-teal-300',
  },
  cyan: {
    badge:
      'bg-cyan-500/18 border border-cyan-400/28 text-cyan-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]',
    activeSurface:
      'bg-cyan-400/20 border-cyan-300/35 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
    icon: 'text-cyan-300',
    iconRest: 'text-cyan-300/80',
    text: 'text-cyan-300',
  },
  indigo: {
    badge:
      'bg-indigo-500/18 border border-indigo-400/28 text-indigo-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]',
    activeSurface:
      'bg-indigo-400/20 border-indigo-300/35 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
    icon: 'text-indigo-300',
    iconRest: 'text-indigo-300/80',
    text: 'text-indigo-300',
  },
  orange: {
    badge:
      'bg-orange-500/18 border border-orange-400/28 text-orange-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]',
    activeSurface:
      'bg-orange-400/20 border-orange-300/35 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
    icon: 'text-orange-300',
    iconRest: 'text-orange-300/80',
    text: 'text-orange-300',
  },
  slate: {
    badge:
      'bg-slate-400/16 border border-slate-300/25 text-slate-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]',
    activeSurface:
      'bg-slate-400/22 border-slate-300/35 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
    icon: 'text-slate-200',
    iconRest: 'text-slate-300/80',
    text: 'text-slate-300',
  },
};

/**
 * Semantic tone mapping for Countdown item icons.
 */
const COUNTDOWN_ICON_TONE_MAP: Record<string, JewelTone> = {
  plane: 'sky',
  gift: 'violet',
  cake: 'fuchsia',
  party: 'amber',
  sun: 'amber',
  trophy: 'yellow',
  heart: 'rose',
  graduation: 'indigo',
  rocket: 'cyan',
  flame: 'orange',
  sparkles: 'teal',
};

export function getCountdownIconTone(iconName?: string): IconToneStyles {
  const toneKey = (iconName && COUNTDOWN_ICON_TONE_MAP[iconName]) || 'teal';
  return JEWEL_TONES[toneKey];
}

/**
 * Semantic tone mapping for primary app screens (Home Bar & Phone Companion).
 */
const NAV_TAB_TONE_MAP: Record<NavigationTab, JewelTone> = {
  home: 'sky',
  calendar: 'rose',
  weather: 'amber',
  kitchen: 'emerald',
  rewards: 'yellow',
  advent: 'rose',
  'home-assistant': 'cyan',
  'music-assistant': 'fuchsia',
  settings: 'indigo',
};

export function getNavTabTone(tab: NavigationTab): IconToneStyles {
  return JEWEL_TONES[NAV_TAB_TONE_MAP[tab] || 'sky'];
}

/**
 * Semantic tone mapping for Settings sidebar sections.
 */
const SETTINGS_TAB_TONE_MAP: Record<string, JewelTone> = {
  layout: 'sky',
  display: 'violet',
  navigation: 'indigo',
  screensaver: 'cyan',
  calendar: 'rose',
  weather: 'amber',
  widgets: 'teal',
  rewards: 'yellow',
  'home-assistant': 'cyan',
  party: 'fuchsia',
  advent: 'rose',
  network: 'emerald',
  system: 'orange',
  about: 'slate',
};

export function getSettingsTabTone(tabId: string): IconToneStyles {
  return JEWEL_TONES[SETTINGS_TAB_TONE_MAP[tabId] || 'sky'];
}

export function getJewelTone(tone: JewelTone): IconToneStyles {
  return JEWEL_TONES[tone];
}
