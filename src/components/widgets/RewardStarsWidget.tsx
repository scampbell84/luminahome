import React, { useMemo } from 'react';
import { AppConfig, RewardConfig, ChildProfile, StarLogEntry, RewardShopItem } from '../../types/config';
import { DEFAULT_REWARD_CONFIG } from '../../constants/defaultConfig';
import { getAvatarEmoji } from '../../constants/avatarIcons';
import {
  Star,
  Rocket,
  Crown,
  Heart,
  Sparkles,
  Smile,
  ChevronRight,
  Gift,
  Award,
} from 'lucide-react';
import { JEWEL_TONES } from '../../utils/iconTones';

interface RewardStarsWidgetProps {
  config?: RewardConfig;
  allConfig?: AppConfig;
  onOpenRewards?: () => void;
}

export const RewardStarsWidget: React.FC<RewardStarsWidgetProps> = ({
  config,
  onOpenRewards,
}) => {
  const rewards = config || DEFAULT_REWARD_CONFIG;
  const childrenList: ChildProfile[] =
    rewards.children && rewards.children.length > 0
      ? rewards.children
      : DEFAULT_REWARD_CONFIG.children;
  const starLogs: StarLogEntry[] = rewards.starLogs || [];
  const shopItems: RewardShopItem[] = rewards.shopItems || DEFAULT_REWARD_CONFIG.shopItems;

  // Compute stars earned this week
  const weekStartStr = useMemo(() => {
    const today = new Date();
    const currentDay = today.getDay();
    const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;
    const monday = new Date(today);
    monday.setDate(today.getDate() + distanceToMonday);
    return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
  }, []);

  const getChildWeekStars = (childId: string) => {
    return starLogs
      .filter((l) => l.childId === childId && l.date >= weekStartStr)
      .reduce((sum, l) => sum + (l.starsAwarded || 1), 0);
  };

  // Find next affordable or aspirational reward
  const getNextGoal = (currentStars: number) => {
    const sorted = [...shopItems].filter((i) => i.enabled !== false).sort((a, b) => a.cost - b.cost);
    const nextItem = sorted.find((i) => i.cost > currentStars) || sorted[sorted.length - 1];
    return nextItem;
  };

  const getChildAvatarIcon = (iconName?: string) => {
    return <span className="text-sm leading-none select-none">{getAvatarEmoji(iconName)}</span>;
  };

  const getChildColorClasses = (color?: string) => {
    switch (color) {
      case 'sky':
        return 'bg-sky-500/20 text-sky-300 border-sky-400/40 shadow-[0_0_10px_rgba(56,189,248,0.2)]';
      case 'rose':
        return 'bg-rose-500/20 text-rose-300 border-rose-400/40 shadow-[0_0_10px_rgba(244,63,94,0.2)]';
      case 'emerald':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]';
      case 'purple':
        return 'bg-purple-500/20 text-purple-300 border-purple-400/40 shadow-[0_0_10px_rgba(168,85,247,0.2)]';
      case 'orange':
        return 'bg-orange-500/20 text-orange-300 border-orange-400/40 shadow-[0_0_10px_rgba(249,115,22,0.2)]';
      case 'amber':
      default:
        return 'bg-amber-500/20 text-amber-300 border-amber-400/40 shadow-[0_0_10px_rgba(251,191,36,0.2)]';
    }
  };

  return (
    <div className="hig-content-surface p-4 md:p-5 text-white select-none text-kiosk-shadow h-full min-h-0 flex flex-col">
      {/* Widget Header */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${JEWEL_TONES.amber.badge}`}>
            <Star className="w-3.5 h-3.5 fill-amber-300/35" />
          </div>
          <span className="text-[15px] font-semibold tracking-[-0.015em] text-white">
            Star Bank
          </span>
        </div>

        {onOpenRewards && (
          <button
            type="button"
            onClick={onOpenRewards}
            className="min-h-[36px] flex items-center gap-1 px-2.5 rounded-full text-sky-300 hover:text-sky-200 hover:bg-white/[0.08] text-[12px] font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.97] cursor-pointer"
            title="Open Family Reward Chart"
          >
            <span>Open Chart</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Children Star Bank Rows — Hairline-separated, 52px touch height */}
      <div className="divide-y divide-white/[0.07] flex-1 min-h-0 overflow-y-auto agenda-scroll pr-1">
        {childrenList.map((child) => {
          const weekStars = getChildWeekStars(child.id);
          const nextGoal = getNextGoal(child.currentStars);

          return (
            <button
              type="button"
              key={child.id}
              onClick={onOpenRewards}
              className="w-full text-left min-h-[54px] px-2 py-2.5 rounded-xl hover:bg-white/[0.06] active:scale-[0.99] transition-[background-color,transform] duration-150 cursor-pointer group flex items-center justify-between gap-3"
            >
              {/* Child Info & Avatar */}
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center border shrink-0 ${getChildColorClasses(
                    child.avatarColor
                  )}`}
                >
                  {getChildAvatarIcon(child.avatarIcon)}
                </div>
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-white truncate group-hover:text-sky-200 transition-colors">
                    {child.name}
                  </div>
                  <div className="text-[12px] text-white/55 truncate hig-tabular">
                    <span>+{weekStars} this week</span>
                    {nextGoal && (
                      <span className="hidden sm:inline text-white/45">
                        {' '}· {nextGoal.title} ({nextGoal.cost})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Clean Tabular Star Total */}
              <div className="flex items-center gap-1.5 shrink-0 hig-tabular pr-1">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400 shrink-0" />
                <span className="text-[17px] font-semibold text-white">
                  {child.currentStars}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
