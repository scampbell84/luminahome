import React, { useState, useMemo } from 'react';
import { AppConfig, RewardConfig, ChildProfile, RewardTask, StarLogEntry, RewardShopItem, RewardRedemption, RewardAuditEvent } from '../../types/config';
import { DEFAULT_REWARD_CONFIG } from '../../constants/defaultConfig';
import { getAvatarEmoji } from '../../constants/avatarIcons';
import {
  Star,
  Gift,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Trash2,
  BookOpen,
  Bed,
  Utensils,
  Heart,
  Gamepad2,
  Columns2,
  Music,
  Apple,
  Droplets,
  Shirt,
  Brain,
  Sun,
  ThumbsUp,
  Activity,
  Clock,
  Sliders,
} from 'lucide-react';
import { playStarChime, playRemovePop } from '../../utils/soundEffects';
import { StarRemovalModal } from './StarRemovalModal';
import { RewardShopModal } from './RewardShopModal';
import { TaskDetailModal } from './TaskDetailModal';

interface RewardScreenProps {
  config: AppConfig;
  onUpdateConfig?: (updatedConfig: AppConfig) => void;
  onOpenSettings?: () => void;
}

export const RewardScreen: React.FC<RewardScreenProps> = ({ config, onUpdateConfig, onOpenSettings }) => {
  const rewards: RewardConfig = config.rewards || DEFAULT_REWARD_CONFIG;
  const childrenList: ChildProfile[] = rewards.children && rewards.children.length > 0
    ? rewards.children
    : DEFAULT_REWARD_CONFIG.children;
  const tasksList: RewardTask[] = rewards.tasks && rewards.tasks.length > 0
    ? rewards.tasks
    : DEFAULT_REWARD_CONFIG.tasks;
  const shopItems: RewardShopItem[] = rewards.shopItems && rewards.shopItems.length > 0
    ? rewards.shopItems
    : DEFAULT_REWARD_CONFIG.shopItems;
  const starLogs: StarLogEntry[] = rewards.starLogs || [];

  // Split daily habits vs weekly tasks
  const dailyTasks = useMemo(() => tasksList.filter((t) => t.frequency !== 'weekly'), [tasksList]);
  const weeklyTasks = useMemo(() => tasksList.filter((t) => t.frequency === 'weekly'), [tasksList]);

  // Selected child filter: 'all' or child.id
  const [selectedChildId, setSelectedChildId] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'week' | 'month'>('week');
  const [currentWeekOffset, setCurrentWeekOffset] = useState<number>(0); // 0 = current week
  const [currentMonthOffset, setCurrentMonthOffset] = useState<number>(0);

  // Modals state
  const [isShopOpen, setIsShopOpen] = useState<boolean>(false);
  const [selectedDetailTask, setSelectedDetailTask] = useState<RewardTask | null>(null);
  const [removalTarget, setRemovalTarget] = useState<{
    childId: string;
    childName: string;
    taskId: string;
    taskTitle: string;
    dateStr: string;
    actualDateStr?: string;
    logId: string;
    starsDeducted?: number;
  } | null>(null);

  // Tactile celebration highlight
  const [celebrationCell, setCelebrationCell] = useState<string | null>(null);

  // Child avatar icon helper
  const getChildAvatarIcon = (iconName?: string) => {
    return <span className="text-base leading-none select-none">{getAvatarEmoji(iconName)}</span>;
  };

  // Calm Apple HIG child avatar tint classes (restraint: no neon glow shadows)
  const getChildAccentBadge = (color?: string) => {
    switch (color) {
      case 'sky':
        return 'bg-sky-400/15 border-sky-300/30 text-sky-200';
      case 'rose':
        return 'bg-rose-400/15 border-rose-300/30 text-rose-200';
      case 'emerald':
        return 'bg-emerald-400/15 border-emerald-300/30 text-emerald-200';
      case 'purple':
        return 'bg-purple-400/15 border-purple-300/30 text-purple-200';
      case 'orange':
        return 'bg-orange-400/15 border-orange-300/30 text-orange-200';
      case 'amber':
      default:
        return 'bg-amber-400/15 border-amber-300/30 text-amber-200';
    }
  };

  const getChildDotColor = (color?: string) => {
    switch (color) {
      case 'sky':
        return 'bg-sky-400';
      case 'rose':
        return 'bg-rose-400';
      case 'emerald':
        return 'bg-emerald-400';
      case 'purple':
        return 'bg-purple-400';
      case 'orange':
        return 'bg-orange-400';
      case 'amber':
      default:
        return 'bg-amber-400';
    }
  };

  // Task icon helper
  const getTaskIcon = (iconName?: string) => {
    switch (iconName?.toLowerCase()) {
      case 'bed':
        return <Bed className="w-4 h-4 text-sky-300" />;
      case 'book':
        return <BookOpen className="w-4 h-4 text-emerald-300" />;
      case 'utensils':
        return <Utensils className="w-4 h-4 text-orange-300" />;
      case 'heart':
        return <Heart className="w-4 h-4 text-rose-300" />;
      case 'gamepad':
        return <Gamepad2 className="w-4 h-4 text-indigo-300" />;
      case 'music':
        return <Music className="w-4 h-4 text-pink-300" />;
      case 'apple':
        return <Apple className="w-4 h-4 text-rose-300" />;
      case 'droplets':
        return <Droplets className="w-4 h-4 text-cyan-300" />;
      case 'shirt':
        return <Shirt className="w-4 h-4 text-purple-300" />;
      case 'brain':
        return <Brain className="w-4 h-4 text-violet-300" />;
      case 'sun':
        return <Sun className="w-4 h-4 text-amber-300" />;
      case 'trash':
        return <Trash2 className="w-4 h-4 text-slate-300" />;
      case 'thumbs-up':
      case 'thumbsup':
        return <ThumbsUp className="w-4 h-4 text-emerald-300" />;
      case 'activity':
        return <Activity className="w-4 h-4 text-lime-300" />;
      case 'clock':
        return <Clock className="w-4 h-4 text-teal-300" />;
      case 'star':
        return <Star className="w-4 h-4 text-amber-300" />;
      case 'sparkles':
      default:
        return <Sparkles className="w-4 h-4 text-amber-300" />;
    }
  };

  // Compute 7 days of the active week (Monday to Sunday)
  const weekDays = useMemo(() => {
    const today = new Date();
    const currentDay = today.getDay(); // 0 is Sunday, 1 is Monday
    const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;

    const monday = new Date(today);
    monday.setDate(today.getDate() + distanceToMonday + currentWeekOffset * 7);
    monday.setHours(0, 0, 0, 0);

    const days: Array<{ dateStr: string; label: string; dayNum: number; isToday: boolean; dateObj: Date }> = [];
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      days.push({
        dateStr,
        label: dayNames[i],
        dayNum: d.getDate(),
        isToday: dateStr === todayStr,
        dateObj: d,
      });
    }

    return days;
  }, [currentWeekOffset]);

  // Compute Month days for monthly overview
  const monthDays = useMemo(() => {
    const today = new Date();
    const targetMonthDate = new Date(today.getFullYear(), today.getMonth() + currentMonthOffset, 1);
    const year = targetMonthDate.getFullYear();
    const month = targetMonthDate.getMonth();
    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7; // Monday = 0

    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    const days: Array<{ dayNum: number; dateStr: string; isToday: boolean } | null> = [];

    for (let i = 0; i < firstDayIndex; i++) {
      days.push(null);
    }

    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      const dateStr = `${monthPrefix}-${String(dayNum).padStart(2, '0')}`;
      days.push({
        dayNum,
        dateStr,
        isToday: dateStr === todayStr,
      });
    }

    return {
      year,
      monthPrefix,
      monthName: targetMonthDate.toLocaleDateString([], { month: 'long', year: 'numeric' }),
      days,
    };
  }, [currentMonthOffset]);

  // Star Log lookup map: `${childId}_${taskId}_${dateStr}` -> StarLogEntry
  const starLogMap = useMemo(() => {
    const map = new Map<string, StarLogEntry>();
    for (const entry of starLogs) {
      map.set(`${entry.childId}_${entry.taskId}_${entry.date}`, entry);
    }
    return map;
  }, [starLogs]);

  // Helper to determine if a task is assigned to a specific child
  const isTaskAssignedToChild = (task: RewardTask, childId: string) => {
    if (!task.assignedChildIds || task.assignedChildIds.length === 0) return true;
    return task.assignedChildIds.includes(childId);
  };

  // Week range label e.g. "20 Oct – 26 Oct 2026"
  const weekRangeLabel = useMemo(() => {
    if (weekDays.length < 7) return '';
    const first = weekDays[0].dateObj;
    const last = weekDays[6].dateObj;
    const firstMonth = first.toLocaleDateString([], { month: 'short', day: 'numeric' });
    const lastMonth = last.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
    return `${firstMonth} – ${lastMonth}`;
  }, [weekDays]);

  // Handle cell click (award star or prompt removal)
  const handleCellClick = (child: ChildProfile, task: RewardTask, dateStr: string) => {
    const cellKey = `${child.id}_${task.id}_${dateStr}`;
    const existingLog = starLogMap.get(cellKey);

    if (existingLog) {
      const pts = existingLog.starsAwarded || task.points || 1;
      setRemovalTarget({
        childId: child.id,
        childName: child.name,
        taskId: task.id,
        taskTitle: task.title,
        dateStr: dateStr.startsWith('week_') ? `Week of ${weekRangeLabel}` : dateStr,
        actualDateStr: dateStr,
        logId: existingLog.id,
        starsDeducted: pts,
      });
    } else {
      if (rewards.enableSoundEffects) {
        playStarChime();
      }

      setCelebrationCell(cellKey);
      setTimeout(() => setCelebrationCell(null), 900);

      const approver = rewards.activeParent || 'Mom';
      const pts = task.points || 1;

      const newLog: StarLogEntry = {
        id: cellKey,
        childId: child.id,
        taskId: task.id,
        date: dateStr,
        starsAwarded: pts,
        timestamp: Date.now(),
        approvedBy: approver,
      };

      const auditEvent: RewardAuditEvent = {
        id: `audit_star_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        type: 'star_earned',
        timestamp: new Date().toISOString(),
        childId: child.id,
        childName: child.name,
        childAvatar: child.avatarIcon,
        actionTitle: task.title,
        starsDelta: pts,
        category: task.category,
        approvedBy: approver,
        notes: `Awarded ${pts} star${pts > 1 ? 's' : ''} for completing ${task.title}`,
      };

      const updatedChildren = childrenList.map((c) => {
        if (c.id === child.id) {
          return {
            ...c,
            currentStars: c.currentStars + pts,
            lifetimeStars: c.lifetimeStars + pts,
          };
        }
        return c;
      });

      const updatedConfig: AppConfig = {
        ...config,
        rewards: {
          ...rewards,
          children: updatedChildren,
          starLogs: [...starLogs, newLog],
          auditLogs: [auditEvent, ...(rewards.auditLogs || [])],
        },
      };

      if (onUpdateConfig) {
        onUpdateConfig(updatedConfig);
      }
    }
  };

  // Confirm star removal
  const handleConfirmRemoval = () => {
    if (!removalTarget) return;

    if (rewards.enableSoundEffects) {
      playRemovePop();
    }

    const { childId, taskId, dateStr, actualDateStr, starsDeducted } = removalTarget;
    const targetDate = actualDateStr || dateStr;
    const cellKey = `${childId}_${taskId}_${targetDate}`;
    const existingLog = starLogMap.get(cellKey);
    const starVal = starsDeducted || existingLog?.starsAwarded || 1;
    const approver = rewards.activeParent || 'Mom';

    const removalAuditEvent: RewardAuditEvent = {
      id: `audit_rem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      type: 'star_removed',
      timestamp: new Date().toISOString(),
      childId: childId,
      childName: removalTarget.childName,
      actionTitle: removalTarget.taskTitle,
      starsDelta: -starVal,
      approvedBy: `${approver} (Confirmed Removal)`,
      notes: `Removed star for ${removalTarget.taskTitle} on ${dateStr}`,
    };

    const updatedChildren = childrenList.map((c) => {
      if (c.id === childId) {
        return {
          ...c,
          currentStars: Math.max(0, c.currentStars - starVal),
          lifetimeStars: Math.max(0, c.lifetimeStars - starVal),
        };
      }
      return c;
    });

    const updatedStarLogs = starLogs.filter((l) => !(l.childId === childId && l.taskId === taskId && l.date === targetDate));

    const updatedConfig: AppConfig = {
      ...config,
      rewards: {
        ...rewards,
        children: updatedChildren,
        starLogs: updatedStarLogs,
        auditLogs: [removalAuditEvent, ...(rewards.auditLogs || [])],
      },
    };

    if (onUpdateConfig) {
      onUpdateConfig(updatedConfig);
    }

    setRemovalTarget(null);
  };

  // Handle prize redemption in Reward Shop
  const handleRedeemReward = (childId: string, item: RewardShopItem, approvedBy?: string) => {
    const approver = approvedBy || rewards.activeParent || 'Mom';
    const targetChild = childrenList.find((c) => c.id === childId);

    const updatedChildren = childrenList.map((c) => {
      if (c.id === childId) {
        return {
          ...c,
          currentStars: Math.max(0, c.currentStars - item.cost),
        };
      }
      return c;
    });

    const newRedemption: RewardRedemption = {
      id: `redemption_${Date.now()}`,
      childId,
      rewardId: item.id,
      rewardTitle: item.title,
      starCost: item.cost,
      date: new Date().toISOString(),
      status: 'approved' as const,
      approvedBy: `${approver} (PIN Verified)`,
    };

    const redemptionAuditEvent: RewardAuditEvent = {
      id: `audit_red_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      type: 'redemption',
      timestamp: new Date().toISOString(),
      childId,
      childName: targetChild?.name || 'Child',
      childAvatar: targetChild?.avatarIcon,
      actionTitle: item.title,
      starsDelta: -item.cost,
      category: item.category,
      approvedBy: `${approver} (PIN Verified)`,
      notes: `Redeemed "${item.title}" for ${item.cost} stars`,
    };

    const updatedConfig: AppConfig = {
      ...config,
      rewards: {
        ...rewards,
        children: updatedChildren,
        redemptions: [newRedemption, ...(rewards.redemptions || [])],
        auditLogs: [redemptionAuditEvent, ...(rewards.auditLogs || [])],
      },
    };

    if (onUpdateConfig) {
      onUpdateConfig(updatedConfig);
    }
  };

  // Target child for individual view or shop
  const activeSingleChild = childrenList.find((c) => c.id === selectedChildId);

  return (
    <div className="relative w-full h-full min-h-screen bg-[#070a10] text-white font-sans select-none overflow-y-auto pb-28 pt-5 px-4 md:px-8">
      {/* 1. Header Toolbar */}
      <header className="max-w-[1920px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-amber-400/15 border border-amber-300/25 flex items-center justify-center text-amber-300 shrink-0">
            <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
          </div>
          <div>
            <h1 className="text-2xl md:text-[28px] font-semibold text-white tracking-tight leading-tight">
              Rewards
            </h1>
            <p className="text-sm text-white/55 mt-0.5">
              Daily habits, weekly goals, and star redemptions
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 w-full md:w-auto justify-between md:justify-end flex-wrap">
          {activeSingleChild && (
            <div className="flex items-center gap-1.5 px-2 text-sm text-white/75 hig-tabular mr-1">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span className="font-semibold text-amber-300">{activeSingleChild.currentStars}</span>
              <span className="text-white/50">stars in bank</span>
            </div>
          )}

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[44px] flex items-center gap-2 px-4 rounded-full bg-white/[0.07] hover:bg-white/[0.13] border border-white/[0.1] text-white/90 font-medium text-sm active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              title="Configure habits, weekly tasks, and children"
            >
              <Sliders className="w-4 h-4 text-sky-300" />
              <span>Chart Settings</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsShopOpen(true)}
            className="min-h-[44px] flex items-center gap-2 px-5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <Gift className="w-4 h-4" />
            <span>Reward Shop</span>
          </button>
        </div>
      </header>

      {/* 2. Controls Bar: Child Switcher & Date Range Navigator */}
      <div className="max-w-[1920px] mx-auto py-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5">
        {/* Child Selector Pills */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-0.5">
          <button
            type="button"
            onClick={() => setSelectedChildId('all')}
            className={`min-h-[44px] flex items-center gap-2 px-4 rounded-full border text-sm font-medium transition-all cursor-pointer shrink-0 whitespace-nowrap ${
              selectedChildId === 'all'
                ? 'bg-white text-slate-950 border-white font-semibold'
                : 'bg-white/[0.05] border-white/[0.09] text-white/75 hover:text-white hover:bg-white/[0.1]'
            }`}
            title="Display children side-by-side"
          >
            <Columns2 className={`w-4 h-4 ${selectedChildId === 'all' ? 'text-slate-900' : 'text-sky-300'}`} />
            <span>All Children</span>
          </button>

          {childrenList.map((c) => {
            const isSelected = selectedChildId === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedChildId(c.id)}
                className={`min-h-[44px] flex items-center gap-2.5 px-4 rounded-full border text-sm font-medium transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                  isSelected
                    ? 'bg-sky-400/20 border-sky-300/35 text-white font-semibold'
                    : 'bg-white/[0.05] border-white/[0.09] text-white/75 hover:text-white hover:bg-white/[0.1]'
                }`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${getChildDotColor(c.avatarColor)}`} />
                {getChildAvatarIcon(c.avatarIcon)}
                <span>{c.name}</span>
                <span className="text-xs text-amber-300/90 hig-tabular flex items-center gap-1 pl-1.5 border-l border-white/15">
                  {c.currentStars}
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                </span>
              </button>
            );
          })}
        </div>

        {/* View Switcher & Date Stepper */}
        <div className="flex items-center gap-2.5 justify-between lg:justify-end shrink-0 flex-wrap">
          {/* Apple Segmented Control: Weekly / Monthly */}
          <div className="flex items-center p-1 bg-white/[0.06] rounded-full border border-white/[0.09]">
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`min-h-[36px] px-4 rounded-full text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                viewMode === 'week'
                  ? 'bg-white text-slate-950 font-semibold'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              Weekly
            </button>
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`min-h-[36px] px-4 rounded-full text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                viewMode === 'month'
                  ? 'bg-white text-slate-950 font-semibold'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              Monthly
            </button>
          </div>

          {/* Date Stepper */}
          {viewMode === 'week' ? (
            <div className="flex items-center bg-white/[0.06] rounded-full p-1 border border-white/[0.09]">
              <button
                type="button"
                onClick={() => setCurrentWeekOffset((prev) => prev - 1)}
                className="min-w-[36px] min-h-[36px] rounded-full hover:bg-white/[0.1] text-white/75 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Previous week"
                title="Previous Week"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentWeekOffset(0)}
                className="min-h-[36px] px-3 text-sm font-medium text-white/90 hover:text-white transition-colors hig-tabular whitespace-nowrap cursor-pointer"
                title="Jump to Current Week"
              >
                {currentWeekOffset === 0 ? 'This Week' : weekRangeLabel}
              </button>
              <button
                type="button"
                onClick={() => setCurrentWeekOffset((prev) => prev + 1)}
                className="min-w-[36px] min-h-[36px] rounded-full hover:bg-white/[0.1] text-white/75 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Next week"
                title="Next Week"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center bg-white/[0.06] rounded-full p-1 border border-white/[0.09]">
              <button
                type="button"
                onClick={() => setCurrentMonthOffset((prev) => prev - 1)}
                className="min-w-[36px] min-h-[36px] rounded-full hover:bg-white/[0.1] text-white/75 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Previous month"
                title="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentMonthOffset(0)}
                className="min-h-[36px] px-3 text-sm font-medium text-white/90 hover:text-white transition-colors hig-tabular whitespace-nowrap cursor-pointer"
                title="Jump to Current Month"
              >
                {monthDays.monthName}
              </button>
              <button
                type="button"
                onClick={() => setCurrentMonthOffset((prev) => prev + 1)}
                className="min-w-[36px] min-h-[36px] rounded-full hover:bg-white/[0.1] text-white/75 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Next month"
                title="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3. Main Chart View Area */}
      <main className="max-w-[1920px] mx-auto mt-1 w-full">
        {viewMode === 'week' ? (
          /* WEEKLY GRID VIEW */
          <div className={selectedChildId === 'all' ? 'grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-6 items-start' : 'max-w-5xl mx-auto'}>
            {childrenList
              .filter((c) => selectedChildId === 'all' || selectedChildId === c.id)
              .map((child) => {
                const weeklyDateKey = `week_${weekDays[0]?.dateStr}`;
                const childWeekStars = starLogs
                  .filter((l) => l.childId === child.id && (weekDays.some((w) => w.dateStr === l.date) || l.date === weeklyDateKey))
                  .reduce((sum, l) => sum + (l.starsAwarded || 1), 0);

                const childDailyTasks = dailyTasks.filter((t) => isTaskAssignedToChild(t, child.id));
                const childWeeklyTasks = weeklyTasks.filter((t) => isTaskAssignedToChild(t, child.id));
                const completedWeeklyCount = childWeeklyTasks.filter((t) => starLogMap.has(`${child.id}_${t.id}_${weeklyDateKey}`)).length;

                return (
                  <section
                    key={child.id}
                    className="hig-content-surface rounded-[20px] p-4 sm:p-5 md:p-6 overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      {/* Child Card Header */}
                      <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/[0.08] gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-11 h-11 rounded-2xl flex items-center justify-center border shrink-0 ${getChildAccentBadge(
                              child.avatarColor
                            )}`}
                          >
                            {getChildAvatarIcon(child.avatarIcon)}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-lg font-semibold text-white tracking-tight truncate">
                              {child.name}
                            </h3>
                            <p className="text-xs sm:text-sm text-white/60 flex items-center gap-1.5 flex-wrap hig-tabular mt-0.5">
                              <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                {child.currentStars} stars
                              </span>
                              <span className="text-white/30">·</span>
                              <span>+{childWeekStars} this week</span>
                              <span className="text-white/30">·</span>
                              <span>{child.lifetimeStars} total</span>
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedChildId(child.id);
                            setIsShopOpen(true);
                          }}
                          className="min-h-[40px] flex items-center gap-1.5 px-3.5 rounded-full bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/25 text-amber-200 text-xs sm:text-sm font-medium transition-all active:scale-[0.98] cursor-pointer shrink-0 whitespace-nowrap"
                          title={`Open Reward Shop for ${child.name}`}
                        >
                          <Gift className="w-4 h-4 text-amber-300" />
                          <span>Shop</span>
                        </button>
                      </div>

                      {/* Daily Habits Table */}
                      <div className="overflow-x-auto scrollbar-thin">
                        <table className="w-full text-left border-collapse min-w-[500px]">
                          <thead>
                            <tr className="border-b border-white/[0.08]">
                              <th className="py-2.5 pl-1 pr-3 font-medium text-xs text-white/50 w-[140px] sm:w-[170px]">
                                Daily Habits
                              </th>
                              {weekDays.map((d) => (
                                <th
                                  key={d.dateStr}
                                  className={`py-2 px-1 text-center font-medium transition-colors ${
                                    d.isToday
                                      ? 'bg-sky-400/[0.08] rounded-t-xl text-sky-300'
                                      : 'text-white/50'
                                  }`}
                                >
                                  <div className="text-xs">{d.label}</div>
                                  <div className={`text-sm font-semibold hig-tabular mt-0.5 ${d.isToday ? 'text-white' : 'text-white/80'}`}>
                                    {d.dayNum}
                                  </div>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/[0.06]">
                            {childDailyTasks.length > 0 ? (
                              childDailyTasks.map((task) => (
                                <tr key={task.id} className="hover:bg-white/[0.02] transition-colors">
                                  {/* Task Name & Icon */}
                                  <td className="py-2 pl-1 pr-3">
                                    <button
                                      type="button"
                                      onClick={() => setSelectedDetailTask(task)}
                                      className="min-h-[44px] flex items-center gap-2.5 text-left group w-full cursor-pointer"
                                      title="Tap to view details and instructions"
                                    >
                                      <div className="w-8 h-8 rounded-xl bg-white/[0.06] border border-white/[0.08] flex items-center justify-center shrink-0 group-hover:border-white/25 transition-colors">
                                        {getTaskIcon(task.icon)}
                                      </div>
                                      <div className="min-w-0">
                                        <span className="block text-sm font-medium text-white/95 truncate max-w-[100px] sm:max-w-[130px] group-hover:text-sky-300 transition-colors" title={task.title}>
                                          {task.title}
                                        </span>
                                        {(task.points && task.points > 1) ? (
                                          <span className="text-[11px] text-amber-300/90 font-medium hig-tabular">
                                            +{task.points} stars
                                          </span>
                                        ) : null}
                                      </div>
                                    </button>
                                  </td>

                                  {/* Day Interactive Star Cells (44×44px Apple HIG touch target) */}
                                  {weekDays.map((d) => {
                                    const cellKey = `${child.id}_${task.id}_${d.dateStr}`;
                                    const isEarned = starLogMap.has(cellKey);
                                    const isBursting = celebrationCell === cellKey;
                                    const pts = task.points || 1;

                                    return (
                                      <td
                                        key={d.dateStr}
                                        className={`py-1.5 px-0.5 sm:px-1 text-center align-middle ${
                                          d.isToday ? 'bg-sky-400/[0.05]' : ''
                                        }`}
                                      >
                                        <button
                                          type="button"
                                          onClick={() => handleCellClick(child, task, d.dateStr)}
                                          className={`relative min-w-[44px] min-h-[44px] w-11 h-11 mx-auto rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer active:scale-95 ${
                                            isEarned
                                              ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                              : 'bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.1] hover:border-amber-300/40 text-white/25 hover:text-amber-300'
                                          } ${isBursting ? 'scale-110 ring-4 ring-amber-300/50' : ''}`}
                                          aria-label={isEarned ? `Remove ${pts} star for ${task.title} on ${d.label}` : `Award ${pts} star for ${task.title} on ${d.label}`}
                                          title={isEarned ? `${pts} star${pts > 1 ? 's' : ''} awarded · Tap to remove` : `Tap to award +${pts} star${pts > 1 ? 's' : ''}`}
                                        >
                                          {isEarned ? (
                                            <div className="relative flex items-center justify-center">
                                              <Star className="w-5 h-5 fill-slate-950 text-slate-950" />
                                              {pts > 1 && (
                                                <span className="absolute -bottom-1.5 -right-2 text-[10px] font-bold hig-tabular bg-slate-950 text-amber-300 px-1 rounded leading-tight">
                                                  +{pts}
                                                </span>
                                              )}
                                            </div>
                                          ) : (
                                            <div className="relative flex items-center justify-center">
                                              <Star className="w-4 h-4 stroke-[1.5]" />
                                              {pts > 1 && (
                                                <span className="absolute -bottom-2 -right-2 text-[9px] font-medium hig-tabular text-amber-300/70">
                                                  +{pts}
                                                </span>
                                              )}
                                            </div>
                                          )}
                                        </button>
                                      </td>
                                    );
                                  })}
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td colSpan={8} className="py-8 text-center text-sm text-white/50">
                                  <p>No daily habits assigned to {child.name}.</p>
                                  {onOpenSettings && (
                                    <button
                                      type="button"
                                      onClick={onOpenSettings}
                                      className="mt-2 min-h-[40px] px-4 rounded-full bg-white/[0.07] hover:bg-white/[0.12] text-sm text-sky-300 font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                                    >
                                      <Sliders className="w-3.5 h-3.5" />
                                      Assign habits in Chart Settings
                                    </button>
                                  )}
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Dedicated Weekly Tasks Section */}
                      <div className="mt-5 pt-4 border-t border-white/[0.08]">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-baseline gap-2">
                            <h4 className="text-sm font-semibold text-white">
                              Weekly Goals
                            </h4>
                            <span className="text-xs text-white/45">
                              Complete anytime this week
                            </span>
                          </div>

                          {childWeeklyTasks.length > 0 && (
                            <span className="text-xs text-white/55 font-medium hig-tabular">
                              {completedWeeklyCount} of {childWeeklyTasks.length} done
                            </span>
                          )}
                        </div>

                        {childWeeklyTasks.length > 0 ? (
                          <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] divide-y divide-white/[0.07] overflow-hidden">
                            {childWeeklyTasks.map((task) => {
                              const cellKey = `${child.id}_${task.id}_${weeklyDateKey}`;
                              const isCompleted = starLogMap.has(cellKey);
                              const pts = task.points || 1;
                              const isBursting = celebrationCell === cellKey;

                              return (
                                <div
                                  key={task.id}
                                  className={`px-3.5 py-2.5 transition-colors flex items-center justify-between gap-3 ${
                                    isCompleted ? 'bg-amber-400/[0.06]' : 'hover:bg-white/[0.02]'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => setSelectedDetailTask(task)}
                                    className="flex items-center gap-3 min-w-0 text-left cursor-pointer group flex-1 py-1"
                                    title="Tap to view details and instructions"
                                  >
                                    <div className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/[0.08] flex items-center justify-center shrink-0 group-hover:border-white/25 transition-colors">
                                      {getTaskIcon(task.icon)}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-sm font-medium text-white group-hover:text-sky-300 transition-colors truncate">
                                          {task.title}
                                        </span>
                                        <span className="text-xs font-medium text-amber-300 hig-tabular shrink-0">
                                          +{pts} {pts === 1 ? 'star' : 'stars'}
                                        </span>
                                      </div>
                                      {task.description && (
                                        <p className="text-xs text-white/50 truncate mt-0.5">
                                          {task.description}
                                        </p>
                                      )}
                                    </div>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleCellClick(child, task, weeklyDateKey)}
                                    className={`min-h-[40px] px-4 rounded-full font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition-all cursor-pointer shrink-0 active:scale-95 whitespace-nowrap ${
                                      isCompleted
                                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                        : 'bg-white/[0.08] hover:bg-white/[0.15] text-white border border-white/[0.1]'
                                    } ${isBursting ? 'scale-105 ring-2 ring-amber-300/60' : ''}`}
                                    title={isCompleted ? `Earned +${pts} stars · Tap to remove` : `Mark completed to earn +${pts} stars`}
                                  >
                                    <Star className={`w-3.5 h-3.5 ${isCompleted ? 'fill-slate-950 text-slate-950' : 'text-amber-300'}`} />
                                    <span>{isCompleted ? 'Done' : 'Complete'}</span>
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.07] text-center">
                            <p className="text-sm text-white/50">No weekly goals assigned to {child.name}.</p>
                            {onOpenSettings && (
                              <button
                                type="button"
                                onClick={onOpenSettings}
                                className="mt-2 min-h-[40px] px-4 rounded-full bg-white/[0.07] hover:bg-white/[0.12] text-sm text-sky-300 font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                              >
                                <Sliders className="w-3.5 h-3.5" />
                                Configure goals in Chart Settings
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </section>
                );
              })}
          </div>
        ) : (
          /* MONTHLY CALENDAR VIEW */
          <div className={selectedChildId === 'all' ? 'grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-6 items-start' : 'max-w-5xl mx-auto'}>
            {childrenList
              .filter((c) => selectedChildId === 'all' || selectedChildId === c.id)
              .map((child) => {
                const monthStarsByDate = new Map<string, number>();
                let totalMonthStars = 0;

                for (const log of starLogs) {
                  if (log.childId === child.id) {
                    const pts = log.starsAwarded || 1;
                    monthStarsByDate.set(log.date, (monthStarsByDate.get(log.date) || 0) + pts);
                    if (log.date.startsWith(monthDays.monthPrefix) || log.date.startsWith(`week_${monthDays.monthPrefix}`)) {
                      totalMonthStars += pts;
                    }
                  }
                }

                return (
                  <section
                    key={child.id}
                    className="hig-content-surface rounded-[20px] p-4 sm:p-5 md:p-6 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/[0.08] gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center border shrink-0 ${getChildAccentBadge(
                            child.avatarColor
                          )}`}
                        >
                          {getChildAvatarIcon(child.avatarIcon)}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-lg font-semibold text-white tracking-tight truncate">
                            {child.name}
                          </h3>
                          <p className="text-xs sm:text-sm text-white/60 flex items-center gap-1.5 flex-wrap hig-tabular mt-0.5">
                            <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                              {totalMonthStars} stars in {monthDays.monthName}
                            </span>
                            <span className="text-white/30">·</span>
                            <span>{child.currentStars} in bank</span>
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedChildId(child.id);
                          setIsShopOpen(true);
                        }}
                        className="min-h-[40px] flex items-center gap-1.5 px-3.5 rounded-full bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/25 text-amber-200 text-xs sm:text-sm font-medium transition-all active:scale-[0.98] cursor-pointer shrink-0 whitespace-nowrap"
                        title={`Open Reward Shop for ${child.name}`}
                      >
                        <Gift className="w-4 h-4 text-amber-300" />
                        <span>Shop</span>
                      </button>
                    </div>

                    {/* Month Grid */}
                    <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center">
                      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                        <div key={d} className="text-xs font-medium text-white/45 py-1.5">
                          {d}
                        </div>
                      ))}

                      {monthDays.days.map((day, idx) => {
                        if (!day) {
                          return <div key={`empty-${idx}`} className="h-14 sm:h-16 rounded-xl bg-transparent" />;
                        }

                        const dayStars = monthStarsByDate.get(day.dateStr) || 0;

                        return (
                          <div
                            key={day.dateStr}
                            className={`h-14 sm:h-16 rounded-xl p-2 border flex flex-col justify-between transition-colors hig-tabular ${
                              day.isToday
                                ? 'bg-sky-400/12 border-sky-300/40'
                                : dayStars > 0
                                ? 'bg-white/[0.06] border-amber-300/25'
                                : 'bg-white/[0.02] border-white/[0.06]'
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span
                                className={
                                  day.isToday
                                    ? 'font-semibold text-sky-300'
                                    : 'font-medium text-white/55'
                                }
                              >
                                {day.dayNum}
                              </span>
                              {day.isToday && (
                                <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                              )}
                            </div>

                            {dayStars > 0 ? (
                              <div className="flex items-center justify-center gap-0.5 font-semibold text-amber-300 text-xs">
                                <span>+{dayStars}</span>
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              </div>
                            ) : (
                              <div className="text-[11px] text-white/20">–</div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
          </div>
        )}
      </main>

      {/* 4. Reward Shop Modal */}
      {isShopOpen && (
        <RewardShopModal
          childrenList={childrenList}
          shopItems={shopItems}
          selectedChildId={selectedChildId === 'all' ? childrenList[0]?.id : selectedChildId}
          onSelectChild={(id) => setSelectedChildId(id)}
          parentPin={rewards.parentPin || '1234'}
          requirePin={rewards.requirePinForRedemption !== false}
          parentNames={rewards.parentNames || ['Mom', 'Dad']}
          activeParent={rewards.activeParent || 'Mom'}
          redemptions={rewards.redemptions || []}
          onRedeem={handleRedeemReward}
          onClose={() => setIsShopOpen(false)}
        />
      )}

      {/* 5. Star Removal Confirmation Modal */}
      {removalTarget && (
        <StarRemovalModal
          childName={removalTarget.childName}
          taskTitle={removalTarget.taskTitle}
          dateStr={removalTarget.dateStr}
          starsDeducted={removalTarget.starsDeducted}
          onConfirm={handleConfirmRemoval}
          onCancel={() => setRemovalTarget(null)}
        />
      )}

      {/* 6. Task Detail Popup Overlay Modal */}
      <TaskDetailModal
        task={selectedDetailTask}
        isOpen={!!selectedDetailTask}
        onClose={() => setSelectedDetailTask(null)}
        childrenList={childrenList}
        starLogs={starLogs}
        weekDays={weekDays}
      />
    </div>
  );
};
