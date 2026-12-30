import React, { useState, useEffect } from 'react';
import { ChildProfile, RewardShopItem, RewardRedemption } from '../../types/config';
import { getAvatarEmoji } from '../../constants/avatarIcons';
import {
  X,
  Star,
  Gift,
  Film,
  Gamepad2,
  IceCream,
  Moon,
  Pizza,
  Sparkles,
  CheckCircle,
  History,
  Lock,
} from 'lucide-react';
import { playRedeemFanfare } from '../../utils/soundEffects';
import { ParentPinModal } from './ParentPinModal';

interface RewardShopModalProps {
  childrenList: ChildProfile[];
  shopItems: RewardShopItem[];
  selectedChildId: string;
  onSelectChild: (id: string) => void;
  parentPin: string;
  requirePin: boolean;
  parentNames?: string[];
  activeParent?: string;
  redemptions: RewardRedemption[];
  onRedeem: (childId: string, item: RewardShopItem, approvedBy?: string) => void;
  onClose: () => void;
}

export const RewardShopModal: React.FC<RewardShopModalProps> = ({
  childrenList,
  shopItems,
  selectedChildId,
  onSelectChild,
  parentPin,
  requirePin,
  parentNames = ['Mom', 'Dad'],
  activeParent = 'Mom',
  redemptions,
  onRedeem,
  onClose,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [pendingRedeemItem, setPendingRedeemItem] = useState<RewardShopItem | null>(null);
  const [successCelebration, setSuccessCelebration] = useState<{ childName: string; itemTitle: string } | null>(null);
  const [showHistory, setShowHistory] = useState<boolean>(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !pendingRedeemItem) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, pendingRedeemItem]);

  const activeChild = childrenList.find((c) => c.id === selectedChildId) || childrenList[0];

  const getRewardIcon = (iconName?: string) => {
    switch (iconName?.toLowerCase()) {
      case 'film':
        return <Film className="w-5 h-5 text-sky-300" />;
      case 'gamepad':
        return <Gamepad2 className="w-5 h-5 text-emerald-300" />;
      case 'ice-cream':
        return <IceCream className="w-5 h-5 text-pink-300" />;
      case 'moon':
        return <Moon className="w-5 h-5 text-amber-300" />;
      case 'pizza':
        return <Pizza className="w-5 h-5 text-orange-300" />;
      case 'gift':
      default:
        return <Gift className="w-5 h-5 text-amber-300" />;
    }
  };

  const filteredItems = shopItems.filter((item) => {
    if (!item.enabled) return false;
    if (activeCategory === 'all') return true;
    return item.category === activeCategory;
  });

  const handleRedeemClick = (item: RewardShopItem) => {
    if (!activeChild || activeChild.currentStars < item.cost) return;
    if (requirePin) {
      setPendingRedeemItem(item);
    } else {
      executeRedemption(item, activeParent);
    }
  };

  const executeRedemption = (item: RewardShopItem, approvedBy?: string) => {
    if (!activeChild) return;
    onRedeem(activeChild.id, item, approvedBy || activeParent);
    playRedeemFanfare();
    setSuccessCelebration({ childName: activeChild.name, itemTitle: item.title });
    setTimeout(() => {
      setSuccessCelebration(null);
    }, 3500);
  };

  const childRedemptions = redemptions.filter((r) => r.childId === activeChild?.id);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Reward Shop"
      onClick={onClose}
    >
      <div
        className="hig-sheet-surface hig-sheet-enter relative w-full max-w-4xl rounded-[24px] p-5 sm:p-6 flex flex-col max-h-[90vh] overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Strip */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/[0.08] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-amber-400/15 border border-amber-300/25 flex items-center justify-center text-amber-300 shrink-0">
              <Gift className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xl font-semibold text-white tracking-tight truncate">
                Reward Shop
              </h2>
              <p className="text-sm text-white/55 truncate">
                Redeem earned stars for treats and privileges
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowHistory(!showHistory)}
              className={`min-h-[44px] flex items-center gap-2 px-4 rounded-full border text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                showHistory
                  ? 'bg-sky-400/20 border-sky-300/35 text-white'
                  : 'bg-white/[0.07] border-white/[0.1] text-white/80 hover:text-white hover:bg-white/[0.13]'
              }`}
            >
              <History className="w-4 h-4" />
              <span className="hidden sm:inline">{showHistory ? 'Back to Shop' : 'Past Rewards'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-white/75 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close Reward Shop"
              title="Close Shop"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Child Selector & Star Balance Bar */}
        <div className="py-3 px-4 bg-white/[0.04] rounded-2xl border border-white/[0.08] my-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto scrollbar-none">
            <span className="text-xs font-medium text-white/50 mr-1 shrink-0">Shopper</span>
            {childrenList.map((c) => {
              const isSelected = c.id === activeChild?.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectChild(c.id)}
                  className={`min-h-[40px] flex items-center gap-2 px-3.5 rounded-full border text-sm font-medium transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                    isSelected
                      ? 'bg-white text-slate-950 border-white font-semibold'
                      : 'bg-white/[0.05] border-white/[0.09] text-white/75 hover:text-white hover:bg-white/[0.1]'
                  }`}
                >
                  <span className="text-sm leading-none">{getAvatarEmoji(c.avatarIcon)}</span>
                  <span>{c.name}</span>
                </button>
              );
            })}
          </div>

          {activeChild && (
            <div className="flex items-center gap-2 text-sm hig-tabular shrink-0">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span className="text-base font-semibold text-amber-300">
                {activeChild.currentStars}
              </span>
              <span className="text-white/60">stars available</span>
            </div>
          )}
        </div>

        {/* Category Filters */}
        {!showHistory && (
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-3 shrink-0">
            {[
              { id: 'all', label: 'All Rewards' },
              { id: 'privilege', label: 'Privileges' },
              { id: 'treat', label: 'Treats & Outings' },
              { id: 'toy', label: 'Toys & Surprises' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`min-h-[38px] px-4 rounded-full text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                  activeCategory === cat.id
                    ? 'bg-sky-400/20 border border-sky-300/35 text-white font-semibold'
                    : 'bg-white/[0.06] border border-transparent hover:bg-white/[0.11] text-white/70 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        )}

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto pr-1 min-h-0 pt-1">
          {showHistory ? (
            <div>
              <h4 className="text-xs font-medium text-white/50 mb-3">
                Redemption history for {activeChild?.name}
              </h4>
              {childRedemptions.length === 0 ? (
                <div className="py-14 text-center text-white/50 text-sm">
                  No rewards redeemed yet. Complete daily habits to earn stars.
                </div>
              ) : (
                <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] divide-y divide-white/[0.07] overflow-hidden">
                  {childRedemptions.map((r) => (
                    <div
                      key={r.id}
                      className="px-4 py-3.5 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-emerald-400/15 border border-emerald-300/25 flex items-center justify-center text-emerald-300 shrink-0">
                          <CheckCircle className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-white truncate">{r.rewardTitle}</div>
                          <div className="text-xs text-white/50 hig-tabular mt-0.5">
                            {new Date(r.date).toLocaleDateString([], {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 font-semibold text-amber-300 hig-tabular shrink-0">
                        <span>-{r.starCost}</span>
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pb-2">
              {filteredItems.map((item) => {
                const canAfford = Boolean(activeChild && activeChild.currentStars >= item.cost);
                const progressPct = activeChild
                  ? Math.min(100, Math.round((activeChild.currentStars / item.cost) * 100))
                  : 0;
                const deficit = activeChild ? Math.max(0, item.cost - activeChild.currentStars) : item.cost;

                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl border transition-colors flex flex-col justify-between gap-4 ${
                      canAfford
                        ? 'bg-white/[0.06] border-white/[0.14]'
                        : 'bg-white/[0.03] border-white/[0.07] opacity-80'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-2xl bg-white/[0.07] border border-white/[0.1] flex items-center justify-center shrink-0">
                            {getRewardIcon(item.icon)}
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-base font-semibold text-white tracking-tight truncate">
                              {item.title}
                            </h4>
                            {item.description && (
                              <p className="text-xs text-white/60 mt-0.5 line-clamp-2">{item.description}</p>
                            )}
                          </div>
                        </div>

                        {/* Unboxed Cost */}
                        <div className="flex items-center gap-1 text-amber-300 font-semibold text-sm hig-tabular shrink-0 pt-0.5">
                          <span>{item.cost}</span>
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="mt-3.5">
                        <div className="flex items-center justify-between text-xs hig-tabular mb-1.5">
                          <span className="text-white/55">
                            {activeChild?.currentStars || 0} of {item.cost} stars
                          </span>
                          <span className={canAfford ? 'text-emerald-300 font-medium' : 'text-white/50'}>
                            {canAfford ? 'Ready to redeem' : `${deficit} more needed`}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-white/[0.1] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              canAfford ? 'bg-amber-400' : 'bg-white/35'
                            }`}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Action Button */}
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleRedeemClick(item)}
                      className={`min-h-[44px] w-full px-4 rounded-full font-semibold text-sm transition-all flex items-center justify-center gap-2 ${
                        canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 cursor-pointer'
                          : 'bg-white/[0.06] text-white/35 cursor-not-allowed'
                      }`}
                    >
                      {canAfford ? (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span className="hig-tabular">Redeem for {item.cost} Stars</span>
                          {requirePin && <Lock className="w-3.5 h-3.5 opacity-60" />}
                        </>
                      ) : (
                        <span className="hig-tabular">Needs {deficit} More Stars</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Calm Celebration Banner */}
        {successCelebration && (
          <div className="hig-liquid-glass absolute inset-x-6 top-20 z-30 px-5 py-3.5 rounded-2xl border border-emerald-300/35 text-white flex items-center justify-center gap-3">
            <CheckCircle className="w-5 h-5 text-emerald-300 shrink-0" />
            <div className="text-center">
              <div className="text-sm font-semibold">Reward Approved</div>
              <div className="text-xs text-white/75">
                {successCelebration.childName} redeemed &ldquo;{successCelebration.itemTitle}&rdquo;
              </div>
            </div>
          </div>
        )}

        {/* Parent PIN Approval Modal */}
        {pendingRedeemItem && (
          <ParentPinModal
            title="Approve Reward Redemption"
            description={`Enter Parent PIN to approve ${activeChild?.name}'s redemption of "${pendingRedeemItem.title}" (${pendingRedeemItem.cost} stars).`}
            expectedPin={parentPin}
            parentNames={parentNames}
            activeParent={activeParent}
            onSuccess={(approver) => {
              const item = pendingRedeemItem;
              setPendingRedeemItem(null);
              executeRedemption(item, approver || activeParent);
            }}
            onCancel={() => setPendingRedeemItem(null)}
          />
        )}
      </div>
    </div>
  );
};
