import React, { useRef } from 'react';
import GridLayout, { Layout, useContainerWidth } from 'react-grid-layout';
import { AppConfig } from '../../types/config';
import {
  Clock,
  CloudSun,
  Calendar,
  Hourglass,
  CheckSquare,
  Newspaper,
  Cpu,
  GripVertical,
  RotateCcw,
  LayoutGrid,
  Check,
  Eye,
  EyeOff,
  Maximize2,
  Star,
  UtensilsCrossed,
} from 'lucide-react';

interface GridVisualEditorProps {
  config: AppConfig;
  onChangeLayout: (newGridItems: AppConfig['layout']['gridItems']) => void;
  onToggleWidget: (widgetKey: keyof AppConfig) => void;
}

export const GridVisualEditor: React.FC<GridVisualEditorProps> = ({
  config,
  onChangeLayout,
  onToggleWidget,
}) => {
  const { containerRef, width } = useContainerWidth();

  // Current items or default fallback (ensuring 'meals' widget is always available to arrange/toggle)
  const rawItems = config.layout.gridItems || [
    { i: 'clock', x: 0, y: 0, w: 6, h: 3, minW: 3, minH: 2 },
    { i: 'weather', x: 6, y: 0, w: 6, h: 3, minW: 3, minH: 2 },
    { i: 'calendar', x: 0, y: 3, w: 8, h: 6, minW: 4, minH: 3 },
    { i: 'meals', x: 8, y: 3, w: 4, h: 2, minW: 3, minH: 2 },
    { i: 'countdown', x: 8, y: 5, w: 4, h: 2, minW: 3, minH: 1 },
    { i: 'rewards', x: 8, y: 7, w: 4, h: 2, minW: 3, minH: 2 },
    { i: 'notes', x: 8, y: 9, w: 4, h: 2, minW: 3, minH: 2 },
    { i: 'news', x: 0, y: 11, w: 12, h: 2, minW: 4, minH: 1 },
  ];
  const currentItems = rawItems.some((item) => item.i === 'meals')
    ? rawItems
    : [
        ...rawItems,
        {
          i: 'meals',
          x: 8,
          y: rawItems
            .filter((item) => item.x >= 6 && item.i !== 'news')
            .reduce((max, item) => Math.max(max, item.y + item.h), 3),
          w: 4,
          h: 2,
          minW: 3,
          minH: 2,
        },
      ];

  // Map to react-grid-layout LayoutItem format
  const rglLayout: Layout = currentItems.map((item) => ({
    i: item.i,
    x: item.x,
    y: item.y,
    w: item.w,
    h: item.h,
    minW: item.minW || 2,
    minH: item.minH || 1,
  }));

  const handleLayoutChange = (newLayout: Layout) => {
    const updated = newLayout.map((item) => {
      const original = currentItems.find((ci) => ci.i === item.i);
      return {
        i: item.i,
        x: item.x,
        y: item.y,
        w: item.w,
        h: item.h,
        minW: original?.minW || 2,
        minH: original?.minH || 1,
      };
    });
    onChangeLayout(updated);
  };

  // Layout preset templates
  const applyPreset = (preset: 'balanced' | 'calendar-focus' | 'split' | 'minimal') => {
    if (preset === 'balanced') {
      onChangeLayout([
        { i: 'clock', x: 0, y: 0, w: 6, h: 3, minW: 3, minH: 2 },
        { i: 'weather', x: 6, y: 0, w: 6, h: 3, minW: 3, minH: 2 },
        { i: 'calendar', x: 0, y: 3, w: 8, h: 6, minW: 4, minH: 3 },
        { i: 'meals', x: 8, y: 3, w: 4, h: 2, minW: 3, minH: 2 },
        { i: 'countdown', x: 8, y: 5, w: 4, h: 2, minW: 3, minH: 1 },
        { i: 'rewards', x: 8, y: 7, w: 4, h: 2, minW: 3, minH: 2 },
        { i: 'notes', x: 8, y: 9, w: 4, h: 2, minW: 3, minH: 2 },
        { i: 'news', x: 0, y: 11, w: 12, h: 2, minW: 4, minH: 1 },
      ]);
    } else if (preset === 'calendar-focus') {
      onChangeLayout([
        { i: 'clock', x: 0, y: 0, w: 4, h: 2, minW: 3, minH: 2 },
        { i: 'weather', x: 4, y: 0, w: 5, h: 2, minW: 3, minH: 2 },
        { i: 'meals', x: 9, y: 0, w: 3, h: 2, minW: 2, minH: 2 },
        { i: 'calendar', x: 0, y: 2, w: 9, h: 7, minW: 4, minH: 3 },
        { i: 'countdown', x: 9, y: 2, w: 3, h: 2, minW: 2, minH: 1 },
        { i: 'notes', x: 9, y: 4, w: 3, h: 3, minW: 2, minH: 2 },
        { i: 'rewards', x: 9, y: 7, w: 3, h: 2, minW: 2, minH: 2 },
        { i: 'news', x: 0, y: 9, w: 12, h: 2, minW: 4, minH: 1 },
      ]);
    } else if (preset === 'split') {
      onChangeLayout([
        { i: 'clock', x: 0, y: 0, w: 6, h: 3, minW: 3, minH: 2 },
        { i: 'weather', x: 0, y: 3, w: 6, h: 3, minW: 3, minH: 2 },
        { i: 'meals', x: 0, y: 6, w: 6, h: 2, minW: 3, minH: 2 },
        { i: 'countdown', x: 0, y: 8, w: 6, h: 2, minW: 3, minH: 2 },
        { i: 'calendar', x: 6, y: 0, w: 6, h: 8, minW: 4, minH: 3 },
        { i: 'notes', x: 6, y: 8, w: 6, h: 2, minW: 3, minH: 2 },
        { i: 'rewards', x: 0, y: 10, w: 6, h: 2, minW: 3, minH: 2 },
        { i: 'news', x: 0, y: 12, w: 12, h: 2, minW: 4, minH: 1 },
      ]);
    } else if (preset === 'minimal') {
      onChangeLayout([
        { i: 'clock', x: 0, y: 0, w: 7, h: 4, minW: 3, minH: 2 },
        { i: 'weather', x: 7, y: 0, w: 5, h: 4, minW: 3, minH: 2 },
        { i: 'calendar', x: 0, y: 4, w: 12, h: 6, minW: 4, minH: 3 },
        { i: 'meals', x: 0, y: 10, w: 4, h: 2, minW: 3, minH: 2 },
        { i: 'countdown', x: 4, y: 10, w: 4, h: 2, minW: 3, minH: 2 },
        { i: 'notes', x: 8, y: 10, w: 4, h: 2, minW: 3, minH: 2 },
        { i: 'rewards', x: 0, y: 12, w: 4, h: 2, minW: 3, minH: 2 },
        { i: 'news', x: 0, y: 14, w: 12, h: 2, minW: 4, minH: 1 },
      ]);
    }
  };

  // Helper to render widget card details inside grid
  const getWidgetInfo = (id: string) => {
    switch (id) {
      case 'clock':
        return {
          title: 'Digital Clock & Date',
          icon: <Clock className="w-4 h-4 text-sky-400" />,
          enabled: config.clock.enabled,
          configKey: 'clock' as keyof AppConfig,
          badge: config.clock.format24 ? '24h' : '12h AM/PM',
          desc: 'High-contrast digital time & full date display',
        };
      case 'weather':
        return {
          title: 'Weather & Forecast',
          icon: <CloudSun className="w-4 h-4 text-amber-400" />,
          enabled: config.weather.enabled,
          configKey: 'weather' as keyof AppConfig,
          badge: config.weather.units === 'imperial' ? '°F' : '°C',
          desc: `${config.weather.cityName || 'Local'} • 5-day strip`,
        };
      case 'calendar':
        return {
          title: 'Universal Calendar',
          icon: <Calendar className="w-4 h-4 text-emerald-400" />,
          enabled: config.calendar.enabled,
          configKey: 'calendar' as keyof AppConfig,
          badge: `${config.calendar.feeds.length} feeds`,
          desc: 'Month Grid & Upcoming Agenda Schedule',
        };
      case 'meals':
        return {
          title: "Tonight's Dinner",
          icon: <UtensilsCrossed className="w-4 h-4 text-emerald-400" />,
          enabled: config.kitchen?.showWidget !== false,
          configKey: 'kitchen' as keyof AppConfig,
          badge: 'Kitchen Plan',
          desc: "Today's dinner, prep notes & grocery count",
        };
      case 'rewards':
      case 'starbank':
        return {
          title: 'Star Bank & Rewards',
          icon: <Star className="w-4 h-4 text-amber-400" />,
          enabled: config.rewards?.enabled !== false && config.rewards?.showWidget !== false,
          configKey: 'rewards' as keyof AppConfig,
          badge: `${config.rewards?.children?.length || 2} children`,
          desc: 'Children star bank totals & habit motivation',
        };
      case 'countdown':
        return {
          title: 'Event Countdown',
          icon: <Hourglass className="w-4 h-4 text-orange-400" />,
          enabled: config.countdown.enabled,
          configKey: 'countdown' as keyof AppConfig,
          badge: 'Live Timer',
          desc: config.countdown.title || 'Vacation Countdown',
        };
      case 'notes':
        return {
          title: 'Daily Notes & Quotes',
          icon: <CheckSquare className="w-4 h-4 text-purple-400" />,
          enabled: config.notes.enabled,
          configKey: 'notes' as keyof AppConfig,
          badge: config.notes.mode,
          desc: 'Inspirational quotes or sticky reminders',
        };
      case 'news':
        return {
          title: 'News / RSS Ticker',
          icon: <Newspaper className="w-4 h-4 text-cyan-400" />,
          enabled: config.news.enabled,
          configKey: 'news' as keyof AppConfig,
          badge: config.news.displayMode,
          desc: 'Live headline ticker feed proxy',
        };
      case 'system':
        return {
          title: 'System & Pi Health',
          icon: <Cpu className="w-4 h-4 text-teal-400" />,
          enabled: config.system.enabled,
          configKey: 'system' as keyof AppConfig,
          badge: 'Heartbeat',
          desc: 'Local IP, online heartbeat & host uptime',
        };
      default:
        return {
          title: id,
          icon: <LayoutGrid className="w-4 h-4 text-white" />,
          enabled: true,
          configKey: 'clock' as keyof AppConfig,
          badge: '',
          desc: '',
        };
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Controls Bar */}
      <div className="hig-content-surface rounded-[20px] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5">
        <div>
          <h4 className="text-base font-semibold text-white flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 text-sky-300" />
            <span>Home Layout Builder</span>
          </h4>
          <p className="text-xs sm:text-sm text-white/55 mt-0.5">
            Drag any widget by its header to reposition, or drag the bottom-right corner to resize.
          </p>
        </div>

        {/* Quick Presets */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-white/45 font-medium mr-1">Presets</span>
          {[
            { id: 'balanced' as const, label: 'Balanced' },
            { id: 'calendar-focus' as const, label: 'Calendar Focus' },
            { id: 'split' as const, label: '50/50 Split' },
            { id: 'minimal' as const, label: 'Full Width' },
          ].map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className="min-h-[38px] px-3.5 rounded-full bg-white/[0.07] hover:bg-white/[0.14] text-white/85 hover:text-white text-xs font-medium border border-white/[0.1] transition-colors cursor-pointer whitespace-nowrap"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Visual Canvas Area */}
      <div
        ref={containerRef}
        className="w-full bg-white/[0.025] border border-dashed border-white/[0.14] rounded-[20px] p-4 relative overflow-hidden"
        style={{ minHeight: '620px' }}
      >
        {/* Clean Unboxed Aspect Ratio Guide */}
        <div className="flex items-center justify-end mb-2 px-1">
          <span className="text-xs text-white/45 hig-tabular">
            {config.general.orientation === 'landscape'
              ? 'Landscape · 1920×1200 · 12 columns'
              : 'Portrait · 1200×1920 · 12 columns'}
          </span>
        </div>

        {/* The Grid Component */}
        {width > 0 && (
          <GridLayout
            className="layout"
            layout={rglLayout}
            width={width - 32}
            onLayoutChange={handleLayoutChange}
            gridConfig={{
              cols: 12,
              rowHeight: 72,
              margin: [12, 12],
            }}
            dragConfig={{
              handle: '.drag-handle',
            }}
            resizeConfig={{
              handles: ['se'],
            }}
          >
            {currentItems.map((item) => {
              const info = getWidgetInfo(item.i);
              const isEnabled = info.enabled;

              return (
                <div
                  key={item.i}
                  className={`rounded-2xl border transition-colors flex flex-col justify-between overflow-hidden select-none ${
                    isEnabled
                      ? 'bg-[#101829]/95 border-white/[0.13] hover:border-sky-300/45 text-white'
                      : 'bg-white/[0.02] border-white/[0.06] text-white/40 opacity-60'
                  }`}
                >
                  {/* Card Header (Drag Handle) */}
                  <div className="drag-handle px-3 py-2 bg-white/[0.04] hover:bg-white/[0.07] border-b border-white/[0.08] flex items-center justify-between cursor-move">
                    <div className="flex items-center gap-2 min-w-0">
                      <GripVertical className="w-3.5 h-3.5 text-white/40 shrink-0" />
                      <div className="shrink-0">{info.icon}</div>
                      <span className="text-xs font-semibold truncate text-white">
                        {info.title}
                      </span>
                    </div>

                    {/* Enable/Disable Toggle */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[11px] hig-tabular text-white/45 hidden sm:inline">
                        {item.w}×{item.h}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWidget(info.configKey);
                        }}
                        className={`min-w-[32px] min-h-[32px] rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                          isEnabled
                            ? 'text-sky-300 hover:bg-sky-400/15'
                            : 'text-white/40 hover:text-white/80 hover:bg-white/[0.08]'
                        }`}
                        aria-label={isEnabled ? `Hide ${info.title}` : `Show ${info.title}`}
                        title={isEnabled ? 'Hide Widget' : 'Show Widget'}
                      >
                        {isEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-3 flex-1 flex flex-col justify-center items-center text-center">
                    <span className="text-xs font-medium text-white/80">
                      {info.desc}
                    </span>
                    {info.badge && (
                      <span className="mt-1 text-[11px] text-white/45 hig-tabular">
                        {info.badge}
                      </span>
                    )}
                  </div>

                  {/* Card Footer */}
                  <div className="px-3 py-1.5 bg-white/[0.02] border-t border-white/[0.06] flex items-center justify-between text-[10px] text-white/40 hig-tabular">
                    <span>Cols {item.x + 1}–{item.x + item.w}</span>
                    <span>Drag corner to resize</span>
                  </div>
                </div>
              );
            })}
          </GridLayout>
        )}
      </div>
    </div>
  );
};
