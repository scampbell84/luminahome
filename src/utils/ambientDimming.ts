import { AmbientDimmingConfig } from '../types/config';

export interface ResolvedAmbientDimming {
  dimPercent: number; // 0 to 85
  phase: 'day' | 'evening' | 'night' | 'manual' | 'off';
  label: string;
}

export const DEFAULT_AMBIENT_DIMMING: AmbientDimmingConfig = {
  enabled: true,
  dayStartTime: '07:00',
  dayDim: 0,
  eveningStartTime: '18:30',
  eveningDim: 22,
  nightStartTime: '22:00',
  nightDim: 55,
  manualOverrideDim: null,
};

function parseMinutes(hhmm: string, fallbackMinutes: number): number {
  const parts = (hhmm || '').split(':');
  if (parts.length !== 2) return fallbackMinutes;
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return fallbackMinutes;
  }
  return h * 60 + m;
}

/**
 * Evaluates the current wall-display dimming level based on manual override or
 * the smarter Day / Evening / Night ambient schedule.
 */
export function resolveAmbientDimming(
  config?: AmbientDimmingConfig,
  now: Date = new Date()
): ResolvedAmbientDimming {
  const cfg = { ...DEFAULT_AMBIENT_DIMMING, ...(config || {}) };

  if (typeof cfg.manualOverrideDim === 'number') {
    const clamped = Math.max(0, Math.min(85, Math.round(cfg.manualOverrideDim)));
    return {
      dimPercent: clamped,
      phase: 'manual',
      label: `Manual (${100 - clamped}% brightness)`,
    };
  }

  if (!cfg.enabled) {
    return {
      dimPercent: 0,
      phase: 'off',
      label: 'Full Brightness',
    };
  }

  const currentMin = now.getHours() * 60 + now.getMinutes();
  const dayStart = parseMinutes(cfg.dayStartTime, 7 * 60);
  const eveningStart = parseMinutes(cfg.eveningStartTime, 18 * 60 + 30);
  const nightStart = parseMinutes(cfg.nightStartTime, 22 * 60);

  // Order milestones along the 24-hour clock so custom schedules always wrap cleanly
  const points: Array<{ minute: number; phase: 'day' | 'evening' | 'night'; dim: number; label: string }> = [
    { minute: dayStart, phase: 'day', dim: Math.max(0, Math.min(80, cfg.dayDim)), label: 'Day' },
    { minute: eveningStart, phase: 'evening', dim: Math.max(0, Math.min(80, cfg.eveningDim)), label: 'Evening' },
    { minute: nightStart, phase: 'night', dim: Math.max(0, Math.min(85, cfg.nightDim)), label: 'Night' },
  ];
  points.sort((a, b) => a.minute - b.minute);

  // Pick the latest milestone at or before currentMin; otherwise wrap to the last milestone of yesterday
  let active = points[points.length - 1];
  for (const pt of points) {
    if (currentMin >= pt.minute) {
      active = pt;
    }
  }

  return {
    dimPercent: active.dim,
    phase: active.phase,
    label: `${active.label} (${100 - active.dim}% brightness)`,
  };
}
