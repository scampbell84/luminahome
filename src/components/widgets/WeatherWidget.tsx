import React, { useState, useEffect } from 'react';
import { WeatherData, AppConfig, WeatherAlert } from '../../types/config';
import { WeatherIcon } from './WeatherIcon';
import { Wind, Droplets, AlertTriangle, ChevronRight, X } from 'lucide-react';
import { WeatherDetailsModal } from '../modals/WeatherDetailsModal';

interface WeatherWidgetProps {
  config: AppConfig['weather'];
}

export const WeatherWidget: React.FC<WeatherWidgetProps> = ({ config }) => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [showAlertModal, setShowAlertModal] = useState<boolean>(false);
  const [showDetailsModal, setShowDetailsModal] = useState<boolean>(false);
  const [selectedDetailDayIndex, setSelectedDetailDayIndex] = useState<number>(0);

  const fetchWeather = async () => {
    try {
      const query = new URLSearchParams({
        lat: String(config.latitude),
        lon: String(config.longitude),
        units: config.units,
        city: config.cityName,
      });
      if (config.model) {
        query.set('model', config.model);
      }
      if (config.testAlert) {
        query.set('testAlert', 'true');
      }
      const res = await fetch(`/api/weather?${query.toString()}`, {
        headers: { Accept: 'application/json' },
      });
      const contentType = res.headers.get('content-type');
      if (!res.ok || !contentType || !contentType.includes('application/json')) {
        throw new Error('Weather fetch returned non-JSON response');
      }
      const data: WeatherData = await res.json();
      setWeather(data);
    } catch (err: any) {
      console.warn('Weather error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather();
    const intervalMinutes = Math.max(5, config.refreshIntervalMinutes || 30);
    const interval = setInterval(fetchWeather, intervalMinutes * 60 * 1000);
    return () => clearInterval(interval);
  }, [
    config.latitude,
    config.longitude,
    config.units,
    config.cityName,
    config.model,
    config.refreshIntervalMinutes,
    config.testAlert,
  ]);

  // Escape dismissal for Weather Alert sheet
  useEffect(() => {
    if (!showAlertModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAlertModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAlertModal]);

  if (loading && !weather) {
    return (
      <div className="flex items-center gap-3 text-white/60 text-kiosk-shadow">
        <div className="w-12 h-12 rounded-2xl bg-white/10" />
        <div className="space-y-2">
          <div className="w-16 h-6 bg-white/15 rounded-lg" />
          <div className="w-24 h-4 bg-white/10 rounded-lg" />
        </div>
      </div>
    );
  }

  if (!weather) {
    return (
      <div className="text-white/60 text-sm text-kiosk-shadow">
        Weather unavailable ({config.cityName})
      </div>
    );
  }

  const activeAlert: WeatherAlert | null =
    weather.activeAlert || (weather.alerts && weather.alerts.length > 0 ? weather.alerts[0] : null);

  return (
    <div className="h-full flex flex-col justify-center text-white select-none relative">
      {/* Compact Single-Line High-Contrast Weather Alert Banner */}
      {activeAlert && (
        <div className="mb-2.5">
          <button
            type="button"
            onClick={() => setShowAlertModal(true)}
            className="w-full min-h-[38px] group flex items-center justify-between gap-2.5 px-3 py-1.5 rounded-xl bg-amber-400/95 hover:bg-amber-300 text-slate-950 transition-[background-color,transform] duration-150 active:scale-[0.98] text-left cursor-pointer shadow-md"
            title="Active Weather Alert — tap for details"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 shrink-0 text-slate-950" />
              <div className="flex items-center gap-1.5 min-w-0 text-[12.5px] leading-tight">
                <span className="font-bold text-slate-950 shrink-0">Weather Alert</span>
                <span className="text-slate-900/45 shrink-0" aria-hidden="true">·</span>
                <span className="font-medium text-slate-950 truncate">
                  {activeAlert.event}
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-900/75 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </button>
        </div>
      )}

      {/* Current Conditions Block — aligned flush with 5-day strip & lower cards */}
      <button
        type="button"
        onClick={() => {
          setSelectedDetailDayIndex(0);
          setShowDetailsModal(true);
        }}
        className="w-full text-left flex items-center justify-between gap-4 cursor-pointer group rounded-2xl px-1.5 py-1 transition-[background-color,transform] duration-150 hover:bg-white/[0.07] active:scale-[0.99] min-h-[44px]"
        title="Tap to view hourly forecast and details"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <WeatherIcon
            icon={weather.icon}
            className="w-12 h-12 lg:w-14 lg:h-14 drop-shadow-md group-hover:scale-[1.03] transition-transform duration-150 shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-baseline gap-1 hig-tabular text-kiosk-shadow leading-none">
              <span className="text-[clamp(2.25rem,3.6vw,3.25rem)] font-light tracking-[-0.03em] text-white">
                {weather.temp}
              </span>
              <span className="text-[clamp(1.25rem,1.9vw,1.75rem)] font-light text-white/70">
                {weather.tempUnit}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="text-[14px] font-medium text-white/90 text-kiosk-shadow">
                {weather.condition}
              </span>
              <span className="text-white/30 text-[12px]" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 text-[12px] text-white/60 group-hover:text-sky-300 transition-colors">
                <span>Hourly</span>
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </div>
          </div>
        </div>

        <div className="text-right text-[12.5px] text-white/80 space-y-0.5 text-kiosk-shadow max-w-[50%] hig-tabular shrink-0">
          <div className="font-semibold text-[13.5px] text-white leading-tight truncate">
            {weather.city}
          </div>
          <div className="flex items-center justify-end gap-3 text-white/75">
            <span className="inline-flex items-center gap-1">
              <Droplets className="w-3.5 h-3.5 text-sky-300/90" />
              <span>{weather.humidity}%</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Wind className="w-3.5 h-3.5 text-white/60" />
              <span>
                {weather.windSpeed} {weather.windUnit}
              </span>
            </span>
          </div>
          {weather.modelSource && (
            <div
              className="text-[11px] text-white/45 truncate"
              title={`Forecast model: ${weather.modelSource}`}
            >
              {weather.modelSource.replace(' (Fallback)', '')}
            </div>
          )}
        </div>
      </button>

      {/* 5-Day Forecast Strip — Balanced equal-height tiles */}
      {config.show5Day && weather.daily && weather.daily.length > 0 && (
        <div className="mt-2.5 pt-2.5 border-t border-white/12 grid grid-cols-5 gap-2 text-center text-kiosk-shadow">
          {weather.daily.slice(0, 5).map((day, idx) => (
            <button
              key={day.date || idx}
              type="button"
              onClick={() => {
                setSelectedDetailDayIndex(idx);
                setShowDetailsModal(true);
              }}
              className="min-h-[68px] flex flex-col items-center justify-center bg-white/[0.06] hover:bg-white/[0.14] active:scale-[0.97] transition-[background-color,transform] duration-150 rounded-xl py-1.5 px-1 border border-white/10 cursor-pointer text-center group"
              title={`Tap for hourly conditions on ${day.dayName}`}
            >
              <span className="text-[11.5px] font-medium text-white/85 group-hover:text-white transition-colors">
                {day.dayName}
              </span>
              <div className="my-1">
                <WeatherIcon icon={day.icon} className="w-5 h-5" />
              </div>
              <div className="text-[11.5px] font-medium text-white flex items-center justify-center gap-1 hig-tabular">
                <span>{day.maxTemp}°</span>
                <span className="text-white/50">{day.minTemp}°</span>
              </div>
              <span className="text-[10.5px] text-sky-300 font-medium mt-0.5 hig-tabular min-h-[14px]">
                {day.precipitationProb > 15 ? `${day.precipitationProb}%` : ''}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Detailed Hourly Weather Sheet */}
      {showDetailsModal && (
        <WeatherDetailsModal
          isOpen={showDetailsModal}
          onClose={() => setShowDetailsModal(false)}
          weather={weather}
          initialDayIndex={selectedDetailDayIndex}
        />
      )}

      {/* Unified Apple Sheet: Weather Alert Details */}
      {showAlertModal && activeAlert && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md select-text"
          onClick={() => setShowAlertModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeAlert.event}
            onClick={(e) => e.stopPropagation()}
            className="hig-sheet-surface hig-sheet-enter relative max-w-lg w-full p-6 text-white"
          >
            {/* Sheet Header */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[12px] font-medium text-amber-300 flex items-center gap-1.5">
                    <span>Weather Alert</span>
                    <span className="text-white/30" aria-hidden="true">·</span>
                    <span className="text-white/60">{activeAlert.source || 'Met Office'}</span>
                  </div>
                  <h3 className="text-lg font-semibold tracking-[-0.015em] text-white mt-0.5 leading-snug">
                    {activeAlert.event}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAlertModal(false)}
                className="min-w-[44px] min-h-[44px] rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-white/75 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                aria-label="Close alert details"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sheet Body — Hairline-separated groups instead of nested boxes */}
            <div className="divide-y divide-white/10">
              {activeAlert.headline && (
                <div className="py-4 text-[14px] text-amber-200 font-medium leading-relaxed">
                  {activeAlert.headline}
                </div>
              )}

              {activeAlert.description && (
                <div className="py-4 space-y-1.5">
                  <h4 className="text-[12px] font-semibold text-white/55">
                    Warning Details
                  </h4>
                  <p className="text-[13px] text-white/85 leading-relaxed">
                    {activeAlert.description}
                  </p>
                </div>
              )}

              {activeAlert.instruction && (
                <div className="py-4 space-y-1.5">
                  <h4 className="text-[12px] font-semibold text-emerald-300/90">
                    Recommended Action
                  </h4>
                  <p className="text-[13px] text-white/85 leading-relaxed">
                    {activeAlert.instruction}
                  </p>
                </div>
              )}

              <div className="py-4 grid grid-cols-2 gap-4 text-[13px] hig-tabular">
                <div>
                  <span className="text-white/50 block text-[12px]">Effective</span>
                  <span className="font-medium text-white mt-0.5 block">
                    {activeAlert.effective || 'Active Now'}
                  </span>
                </div>
                <div>
                  <span className="text-white/50 block text-[12px]">Expires</span>
                  <span className="font-medium text-white mt-0.5 block">
                    {activeAlert.expires || 'Until lifted'}
                  </span>
                </div>
              </div>
            </div>

            {/* Sheet Footer */}
            <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
              <span className="text-[12px] text-white/50">Region · {weather.city}</span>
              <button
                type="button"
                onClick={() => setShowAlertModal(false)}
                className="min-h-[44px] px-5 rounded-full bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-[13px] transition-[background-color,transform] duration-150 active:scale-[0.97] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
