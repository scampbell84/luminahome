import React, { useEffect } from 'react';
import { RewardTask, ChildProfile, StarLogEntry } from '../../types/config';
import { getAvatarEmoji } from '../../constants/avatarIcons';
import {
  X,
  Star,
  CheckCircle2,
  Clock,
  Sparkles,
  Bed,
  BookOpen,
  Utensils,
  Heart,
  Gamepad2,
  Music,
  Apple,
  Droplets,
  Shirt,
  Brain,
  Sun,
  Trash2,
  ThumbsUp,
  Activity,
} from 'lucide-react';

interface TaskDetailModalProps {
  task: RewardTask | null;
  isOpen: boolean;
  onClose: () => void;
  childrenList: ChildProfile[];
  starLogs: StarLogEntry[];
  weekDays: Array<{ dateStr: string; label: string; dayNum: number; isToday: boolean }>;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  task,
  isOpen,
  onClose,
  childrenList,
  starLogs,
  weekDays,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !task) return null;

  const isWeekly = task.frequency === 'weekly';
  const weekStartStr = weekDays.length > 0 ? weekDays[0].dateStr : '';

  const getTaskIcon = (iconName?: string) => {
    switch (iconName?.toLowerCase()) {
      case 'bed':
        return <Bed className="w-5 h-5 text-sky-300" />;
      case 'book':
        return <BookOpen className="w-5 h-5 text-emerald-300" />;
      case 'utensils':
        return <Utensils className="w-5 h-5 text-orange-300" />;
      case 'heart':
        return <Heart className="w-5 h-5 text-rose-300" />;
      case 'gamepad':
        return <Gamepad2 className="w-5 h-5 text-indigo-300" />;
      case 'music':
        return <Music className="w-5 h-5 text-pink-300" />;
      case 'apple':
        return <Apple className="w-5 h-5 text-rose-300" />;
      case 'droplets':
        return <Droplets className="w-5 h-5 text-cyan-300" />;
      case 'shirt':
        return <Shirt className="w-5 h-5 text-purple-300" />;
      case 'brain':
        return <Brain className="w-5 h-5 text-violet-300" />;
      case 'sun':
        return <Sun className="w-5 h-5 text-amber-300" />;
      case 'trash':
        return <Trash2 className="w-5 h-5 text-slate-300" />;
      case 'thumbs-up':
      case 'thumbsup':
        return <ThumbsUp className="w-5 h-5 text-emerald-300" />;
      case 'activity':
        return <Activity className="w-5 h-5 text-lime-300" />;
      case 'clock':
        return <Clock className="w-5 h-5 text-teal-300" />;
      case 'star':
        return <Star className="w-5 h-5 text-amber-300" />;
      case 'sparkles':
      default:
        return <Sparkles className="w-5 h-5 text-amber-300" />;
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'routine':
        return 'Daily Routine';
      case 'chore':
        return 'Household Chore';
      case 'learning':
        return 'Learning & School';
      case 'behaviour':
        return 'Manners & Kindness';
      case 'health':
        return 'Health & Activity';
      default:
        return 'Positive Habit';
    }
  };

  const assignedLabel =
    !task.assignedChildIds ||
    task.assignedChildIds.length === 0 ||
    task.assignedChildIds.length === childrenList.length
      ? 'All Children'
      : task.assignedChildIds
          .map((id) => childrenList.find((c) => c.id === id)?.name || id)
          .join(', ');

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center p-4 select-none"
      role="dialog"
      aria-modal="true"
      aria-label={task.title}
      onClick={onClose}
    >
      <div
        className="hig-sheet-surface hig-sheet-enter w-full max-w-lg rounded-[24px] p-5 sm:p-6 text-white space-y-5 overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/[0.07] border border-white/[0.1] flex items-center justify-center shrink-0">
              {getTaskIcon(task.icon)}
            </div>
            <div className="min-w-0">
              <p className="text-xs text-white/55 font-medium">
                {getCategoryLabel(task.category)} · {isWeekly ? 'Weekly Goal' : 'Daily Habit'}
              </p>
              <h3 className="text-lg sm:text-xl font-semibold text-white tracking-tight leading-snug mt-0.5">
                {task.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-white/75 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Close task details"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto pr-0.5 min-h-0">
          {/* Task Overview Strip */}
          <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/[0.08] grid grid-cols-3 gap-3 text-sm">
            <div>
              <span className="text-xs text-white/50 block">Star Value</span>
              <div className="flex items-center gap-1 font-semibold text-amber-300 hig-tabular mt-1">
                <span>+{task.points || 1}</span>
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              </div>
            </div>

            <div>
              <span className="text-xs text-white/50 block">Schedule</span>
              <span className="text-sm font-medium text-white mt-1 block">
                {isWeekly ? 'Weekly' : 'Daily'}
              </span>
            </div>

            <div>
              <span className="text-xs text-white/50 block">Assigned To</span>
              <span className="text-sm font-medium text-white mt-1 block truncate" title={assignedLabel}>
                {assignedLabel}
              </span>
            </div>
          </div>

          {/* Description / Instructions */}
          <div className="space-y-1.5">
            <h4 className="text-xs font-medium text-white/50">Details & Instructions</h4>
            <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.07] text-sm text-white/80 leading-relaxed">
              {task.description ? (
                <p>{task.description}</p>
              ) : isWeekly ? (
                <p>
                  Flexible weekly goal that can be completed anytime during the current week. Marking it done banks the stars immediately.
                </p>
              ) : (
                <p>
                  Complete this habit each day. Tapping a day on the reward chart awards stars directly to the child&apos;s bank.
                </p>
              )}
            </div>
          </div>

          {/* Current Week Progress by Child */}
          <div className="space-y-2">
            <h4 className="text-xs font-medium text-white/50">This Week&apos;s Progress</h4>

            <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] divide-y divide-white/[0.07] overflow-hidden">
              {childrenList.map((child) => {
                const isAssigned =
                  !task.assignedChildIds ||
                  task.assignedChildIds.length === 0 ||
                  task.assignedChildIds.includes(child.id);

                if (!isAssigned) {
                  return (
                    <div
                      key={child.id}
                      className="px-3.5 py-3 flex items-center justify-between text-sm opacity-50"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-base leading-none">{getAvatarEmoji(child.avatarIcon)}</span>
                        <span className="font-medium text-white/70">{child.name}</span>
                      </div>
                      <span className="text-xs text-white/45">Not assigned</span>
                    </div>
                  );
                }

                if (isWeekly) {
                  const isCompletedThisWeek = starLogs.some((l) => {
                    if (l.childId !== child.id || l.taskId !== task.id) return false;
                    return (
                      l.date === weekStartStr ||
                      l.date === `week_${weekStartStr}` ||
                      weekDays.some((w) => w.dateStr === l.date)
                    );
                  });

                  return (
                    <div
                      key={child.id}
                      className="px-3.5 py-3 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-base leading-none">{getAvatarEmoji(child.avatarIcon)}</span>
                        <span className="font-medium text-white">{child.name}</span>
                      </div>

                      {isCompletedThisWeek ? (
                        <span className="flex items-center gap-1.5 font-medium text-emerald-300 text-xs hig-tabular">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Completed (+{task.points || 1})</span>
                        </span>
                      ) : (
                        <span className="text-white/45 text-xs">Not completed yet</span>
                      )}
                    </div>
                  );
                }

                const completedDays = weekDays.filter((w) =>
                  starLogs.some((l) => l.childId === child.id && l.taskId === task.id && l.date === w.dateStr)
                );

                return (
                  <div
                    key={child.id}
                    className="px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-sm"
                  >
                    <div className="flex items-center justify-between sm:justify-start gap-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="text-base leading-none">{getAvatarEmoji(child.avatarIcon)}</span>
                        <span className="font-medium text-white">{child.name}</span>
                      </div>
                      <span className="text-xs font-medium text-amber-300 hig-tabular">
                        {completedDays.length} / 7 days
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 self-end sm:self-auto">
                      {weekDays.map((w) => {
                        const done = starLogs.some(
                          (l) => l.childId === child.id && l.taskId === task.id && l.date === w.dateStr
                        );
                        return (
                          <div
                            key={w.dateStr}
                            className={`w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-semibold transition-colors ${
                              done
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-white/[0.05] text-white/40 border border-white/[0.08]'
                            }`}
                            title={`${w.label} ${w.dayNum}: ${done ? 'Completed' : 'Not completed'}`}
                          >
                            {done ? '★' : w.label[0]}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-white/[0.08] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] w-full sm:w-auto px-6 rounded-full bg-white/[0.09] hover:bg-white/[0.16] text-white font-medium text-sm transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
