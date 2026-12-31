import React, { useState, useEffect } from 'react';
import { NewsItem, AppConfig } from '../../types/config';
import { Newspaper, ChevronRight } from 'lucide-react';
import { JEWEL_TONES } from '../../utils/iconTones';

interface NewsWidgetProps {
  config: AppConfig['news'];
}

export const NewsWidget: React.FC<NewsWidgetProps> = ({ config }) => {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [feedTitle, setFeedTitle] = useState<string>(config.feedName || 'News Feed');
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  const fetchNews = async () => {
    try {
      const url = `/api/rss?url=${encodeURIComponent(config.feedUrl)}`;
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
      });
      const contentType = res.headers.get('content-type');
      if (res.ok && contentType && contentType.includes('application/json')) {
        const data = await res.json();
        setItems(data.items || []);
        if (data.title) setFeedTitle(data.title);
      }
    } catch (err) {
      console.warn('Failed to fetch news feed:', err);
    }
  };

  useEffect(() => {
    fetchNews();
    const intervalMinutes = Math.max(10, config.refreshIntervalMinutes || 30);
    const interval = setInterval(fetchNews, intervalMinutes * 60 * 1000);
    return () => clearInterval(interval);
  }, [config.feedUrl, config.refreshIntervalMinutes]);

  // Rotate headline in card mode
  useEffect(() => {
    if (config.displayMode !== 'card' || items.length === 0) return;
    const cycleSec = Math.max(5, config.cycleSeconds || 12);
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % items.length);
    }, cycleSec * 1000);
    return () => clearInterval(interval);
  }, [config.displayMode, config.cycleSeconds, items.length]);

  if (items.length === 0) return null;

  // Ticker Mode (Calm floating glass marquee strip matching the floating dock)
  if (config.displayMode === 'ticker') {
    return (
      <div className="hig-content-surface w-full rounded-full px-4 py-2 flex items-center overflow-hidden text-kiosk-shadow select-none">
        <div className="flex items-center gap-2 shrink-0 pr-3.5 border-r border-white/15 z-10">
          <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${JEWEL_TONES.cyan.badge}`}>
            <Newspaper className="w-3.5 h-3.5" />
          </div>
          <span className="text-[12px] font-semibold text-white/90 whitespace-nowrap">
            {feedTitle}
          </span>
        </div>

        <div className="overflow-hidden whitespace-nowrap flex-1 ml-3.5">
          <div className="animate-marquee flex items-center gap-7">
            {items.concat(items).map((item, idx) => (
              <div key={`${item.id}-${idx}`} className="flex items-center gap-2.5 text-[13px] text-white/85">
                <span className="text-white/30" aria-hidden="true">·</span>
                <span className="font-medium text-white/90">{item.title}</span>
                {item.source && (
                  <span className="text-[12px] text-white/50">
                    — {item.source}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Card Mode (Rotating headline card)
  const currentItem = items[currentIndex] || items[0];

  return (
    <div className="hig-content-surface p-4 text-white select-none text-kiosk-shadow">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2.5">
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${JEWEL_TONES.cyan.badge}`}>
            <Newspaper className="w-3.5 h-3.5" />
          </div>
          <span className="text-[14px] font-semibold tracking-[-0.01em] text-white">
            {feedTitle}
          </span>
        </div>
        <span className="text-[12px] text-white/50 hig-tabular">
          {currentIndex + 1} / {items.length}
        </span>
      </div>

      <p className="text-[14px] md:text-[15px] font-medium line-clamp-2 text-white/92 leading-snug">
        {currentItem?.title}
      </p>

      {currentItem?.snippet && (
        <p className="text-[12px] text-white/55 line-clamp-2 mt-1.5 leading-relaxed">
          {currentItem.snippet}
        </p>
      )}
    </div>
  );
};
