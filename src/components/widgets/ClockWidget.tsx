import React, { useState, useEffect } from 'react';
import { AppConfig } from '../../types/config';

interface ClockWidgetProps {
  config: AppConfig['clock'];
  orientation?: 'landscape' | 'portrait';
  footerSlot?: React.ReactNode;
}

export const ClockWidget: React.FC<ClockWidgetProps> = ({ config, footerSlot }) => {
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
    <div className="h-full flex flex-col justify-center text-white select-none">
      {/* Calm Apple Optical Time Display with Tabular Numerals */}
      <div className="flex items-baseline hig-tabular text-kiosk-shadow leading-none">
        <span className="text-[clamp(3.6rem,5.8vw,5.75rem)] font-medium tracking-[-0.04em] text-white">
          {hoursStr}
        </span>
        <span className="text-[clamp(3rem,4.8vw,4.75rem)] font-light mx-1 text-white/55">
          :
        </span>
        <span className="text-[clamp(3.6rem,5.8vw,5.75rem)] font-medium tracking-[-0.04em] text-white">
          {minutes}
        </span>

        {config.showSeconds && (
          <span className="text-[clamp(1.45rem,2.3vw,2.25rem)] font-normal text-white/55 ml-2.5 tracking-tight">
            {seconds}
          </span>
        )}

        {!config.format24 && (
          <span className="text-[clamp(1.25rem,1.9vw,1.85rem)] font-medium ml-2.5 text-white/65 tracking-normal">
            {ampm}
          </span>
        )}
      </div>

      {/* Natural Sentence-Case Date Line */}
      {config.showDate && (
        <div className="mt-2 text-[clamp(1.05rem,1.45vw,1.35rem)] font-normal tracking-[-0.01em] text-white/85 text-kiosk-shadow flex items-center gap-2 hig-tabular">
          <span className="text-white font-semibold">{dayName}</span>
          <span className="text-white/35" aria-hidden="true">·</span>
          <span className="text-white/80">
            {monthName} {dayNum}, {year}
          </span>
        </div>
      )}

      {footerSlot && <div className="mt-3.5">{footerSlot}</div>}
    </div>
  );
};
