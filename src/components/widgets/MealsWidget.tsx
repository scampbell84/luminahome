import React, { useMemo } from 'react';
import { KitchenConfig, MealDayKey } from '../../types/config';
import { UtensilsCrossed, ShoppingCart, ChevronRight } from 'lucide-react';
import { JEWEL_TONES } from '../../utils/iconTones';

interface MealsWidgetProps {
  kitchen?: KitchenConfig;
  onOpenKitchen?: () => void;
}

const JS_DAY_TO_KEY: MealDayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

const DAY_LABELS: Record<MealDayKey, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};

export const MealsWidget: React.FC<MealsWidgetProps> = ({
  kitchen,
  onOpenKitchen,
}) => {
  const { todayKey, todayPlan, tomorrowKey, tomorrowDinner, uncheckedCount } = useMemo(() => {
    const now = new Date();
    const tKey = JS_DAY_TO_KEY[now.getDay()];
    const nextKey = JS_DAY_TO_KEY[(now.getDay() + 1) % 7];
    const plan = kitchen?.meals?.[tKey];
    const nextPlan = kitchen?.meals?.[nextKey];
    const remainingGroceries = (kitchen?.groceries || []).filter((g) => !g.checked).length;

    return {
      todayKey: tKey,
      todayPlan: plan,
      tomorrowKey: nextKey,
      tomorrowDinner: nextPlan?.dinner?.trim() || '',
      uncheckedCount: remainingGroceries,
    };
  }, [kitchen]);

  const dinnerText = todayPlan?.dinner?.trim() || '';
  const lunchText = todayPlan?.lunch?.trim() || '';
  const notesText = todayPlan?.notes?.trim() || '';

  return (
    <button
      type="button"
      onClick={onOpenKitchen}
      disabled={!onOpenKitchen}
      className={`hig-content-surface w-full h-full min-h-0 rounded-[20px] p-4 lg:p-5 text-left flex flex-col justify-between gap-2.5 overflow-hidden select-none transition-colors ${
        onOpenKitchen
          ? 'hover:bg-white/[0.08] active:scale-[0.99] cursor-pointer group'
          : 'cursor-default'
      }`}
      title={onOpenKitchen ? 'Open Kitchen & Meal Planner' : undefined}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${JEWEL_TONES.emerald.badge}`}
          >
            <UtensilsCrossed className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-[13px] font-semibold tracking-tight text-white/95 truncate leading-tight">
              Tonight&apos;s Dinner
            </h3>
            <span className="text-[11px] text-white/50 block leading-tight">
              {DAY_LABELS[todayKey]}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {uncheckedCount > 0 && (
            <span className="hig-tabular inline-flex items-center gap-1 text-[11px] text-teal-300/90 font-medium">
              <ShoppingCart className="w-3 h-3" />
              <span>{uncheckedCount}</span>
            </span>
          )}
          {onOpenKitchen && (
            <ChevronRight className="w-4 h-4 text-white/35 group-hover:text-emerald-300 transition-colors" />
          )}
        </div>
      </div>

      {/* Main Dinner Title + Prep Note */}
      <div className="flex-1 min-h-0 flex flex-col justify-center">
        {dinnerText ? (
          <>
            <p className="text-base lg:text-[17px] font-semibold text-white tracking-tight leading-snug line-clamp-2">
              {dinnerText}
            </p>
            {notesText && (
              <p className="text-xs text-emerald-200/75 mt-1 truncate">{notesText}</p>
            )}
          </>
        ) : (
          <p className="text-sm text-white/50">
            No dinner planned yet — tap to add in Kitchen
          </p>
        )}
      </div>

      {/* Subtle Secondary Line: Lunch or Tomorrow's Dinner */}
      {(lunchText || tomorrowDinner) && (
        <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between gap-2 text-[11px] text-white/55 shrink-0">
          {lunchText ? (
            <span className="truncate">
              <span className="text-sky-300/85 font-medium">Lunch: </span>
              {lunchText}
            </span>
          ) : (
            <span className="truncate">
              <span className="text-amber-300/85 font-medium">
                {DAY_LABELS[tomorrowKey]}:{' '}
              </span>
              {tomorrowDinner}
            </span>
          )}
        </div>
      )}
    </button>
  );
};
