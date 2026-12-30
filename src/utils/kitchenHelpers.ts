import { GroceryAisle, KitchenTimer, MealDayKey } from '../types/config';

export const MEAL_DAYS: Array<{ key: MealDayKey; short: string; label: string }> = [
  { key: 'mon', short: 'Mon', label: 'Monday' },
  { key: 'tue', short: 'Tue', label: 'Tuesday' },
  { key: 'wed', short: 'Wed', label: 'Wednesday' },
  { key: 'thu', short: 'Thu', label: 'Thursday' },
  { key: 'fri', short: 'Fri', label: 'Friday' },
  { key: 'sat', short: 'Sat', label: 'Saturday' },
  { key: 'sun', short: 'Sun', label: 'Sunday' },
];

export const GROCERY_AISLES: Array<{ key: GroceryAisle; label: string }> = [
  { key: 'produce', label: 'Produce' },
  { key: 'dairy', label: 'Dairy & Eggs' },
  { key: 'bakery', label: 'Bakery' },
  { key: 'meat', label: 'Meat & Fish' },
  { key: 'pantry', label: 'Pantry' },
  { key: 'frozen', label: 'Frozen' },
  { key: 'household', label: 'Household' },
];

export const AISLE_LABELS: Record<GroceryAisle, string> = {
  produce: 'Produce',
  dairy: 'Dairy & Eggs',
  bakery: 'Bakery',
  meat: 'Meat & Fish',
  pantry: 'Pantry',
  frozen: 'Frozen',
  household: 'Household',
};

export const QUICK_TIMER_PRESETS: Array<{ label: string; seconds: number; defaultTitle: string }> = [
  { label: '3 min', seconds: 180, defaultTitle: 'Soft Eggs' },
  { label: '5 min', seconds: 300, defaultTitle: 'Tea Brew' },
  { label: '10 min', seconds: 600, defaultTitle: 'Pasta' },
  { label: '15 min', seconds: 900, defaultTitle: 'Oven Check' },
  { label: '25 min', seconds: 1500, defaultTitle: 'Roast Veg' },
  { label: '45 min', seconds: 2700, defaultTitle: 'Bake' },
];

export function getTodayMealKey(date: Date = new Date()): MealDayKey {
  const jsDay = date.getDay(); // 0 = Sun, 1 = Mon, ... 6 = Sat
  const map: MealDayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[jsDay] || 'mon';
}

export function getTimerRemainingSeconds(timer: KitchenTimer, nowMs: number = Date.now()): number {
  if (timer.status === 'running' && timer.endAt) {
    return Math.max(0, Math.ceil((timer.endAt - nowMs) / 1000));
  }
  if (timer.status === 'done') {
    return 0;
  }
  return Math.max(0, timer.remainingSeconds);
}

export function isTimerComplete(timer: KitchenTimer, nowMs: number = Date.now()): boolean {
  if (timer.status === 'done') return true;
  if (timer.status === 'running' && timer.endAt) {
    return timer.endAt <= nowMs;
  }
  return false;
}

export function formatDurationClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function playKitchenTimerChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [880, 1108.73, 1318.51]; // Gentle A-major Apple-like marimba triad
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.16);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + idx * 0.16 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.16 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.16);
      osc.stop(ctx.currentTime + idx * 0.16 + 0.6);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1400);
  } catch {
    // Audio playback may be blocked prior to user interaction
  }
}
