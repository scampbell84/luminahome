import React, { useState, useEffect } from 'react';
import { AppConfig } from '../../types/config';

interface ClockWidgetProps {
  config: AppConfig['clock'];
  orientation?: 'landscape' | 'portrait';
}

export const ClockWidget: React.FC<ClockWidgetProps> = ({ config }) => {
  const [time, setTime] = useState<Date>(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  let hours = time.getHours();
  const minutes = time.getMinutes().toString().padStart(2, '0');
  const seconds = time.getSeconds().toString().padStart(2, '0');
  let ampm = '';

  if (!config.format24) {
    ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
  }
  const hoursStr = config.format24 ? hours.toString().padStart(2, '0') : hours.toString();

  const dayName = time.toLocaleDateString(undefined, { weekday: 'long' });
  const monthName = time.toLocaleDateString(undefined, { month: 'long' });
  const dayNum = time.getDate();
  const year = time.getFullYear();

  return (
    <div className="flex flex-col text-white select-none">
      {/* Calm Apple Optical Time Display with Tabular Numerals */}
      <div className="flex items-baseline hig-tabular text-kiosk-shadow leading-none">
        <span className="text-6xl md:text-7xl lg:text-[84px] font-medium tracking-[-0.04em] text-white">
          {hoursStr}
        </span>
        <span className="text-5xl md:text-6xl lg:text-[72px] font-light mx-1 text-white/55">
          :
        </span>
        <span className="text-6xl md:text-7xl lg:text-[84px] font-medium tracking-[-0.04em] text-white">
          {minutes}
        </span>

        {config.showSeconds && (
          <span className="text-2xl md:text-3xl lg:text-4xl font-normal text-white/55 ml-2.5 tracking-tight">
            {seconds}
          </span>
        )}

        {!config.format24 && (
          <span className="text-xl md:text-2xl lg:text-3xl font-medium ml-3 text-white/65 tracking-normal">
            {ampm}
          </span>
        )}
      </div>

      {/* Natural Sentence-Case Date Line */}
      {config.showDate && (
        <div className="mt-2 md:mt-2.5 text-lg md:text-xl lg:text-[22px] font-normal tracking-[-0.01em] text-white/85 text-kiosk-shadow flex items-center gap-2 hig-tabular">
          <span className="text-white font-semibold">{dayName}</span>
          <span className="text-white/35" aria-hidden="true">·</span>
          <span className="text-white/80">
            {monthName} {dayNum}, {year}
          </span>
        </div>
      )}
    </div>
  );
};
