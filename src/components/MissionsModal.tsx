import React, { useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Crown,
  Flame,
  Heart,
  Infinity as InfinityIcon,
  Sparkles,
  Star,
  Target,
} from 'lucide-react';
import {
  buildAchievementsView,
  buildDailyMissionsView,
  DAILY_BONUS_CHEST_COINS,
  MissionItemView,
  MissionsStore,
} from '../game/missions';
import { SavedProgress } from '../game/types';
import { CloseCircleButton, PinkRibbon } from './Chrome';
import { GoldCoin, TreasureChestArt } from './GameArt';

interface MissionsModalProps {
  missions: MissionsStore;
  progress: SavedProgress;
  onClaimDailyMission: (missionId: string, coins: number) => void;
  onClaimDailyBonusChest: (coins: number) => void;
  onClaimAchievement: (achievementId: string, coins: number) => void;
  onClose: () => void;
}

function MissionIcon({ icon }: { icon: MissionItemView['icon'] }) {
  switch (icon) {
    case 'arrows':
      return <Flame className="h-5 w-5 text-white" />;
    case 'hearts':
      return <Heart className="h-5 w-5 fill-white text-white" />;
    case 'stars':
      return <Star className="h-5 w-5 fill-white text-white" />;
    case 'daily':
      return <Calendar className="h-5 w-5 text-white" />;
    case 'endless':
      return <InfinityIcon className="h-5 w-5 text-white" />;
    case 'crown':
      return <Crown className="h-5 w-5 text-white" />;
    default:
      return <Target className="h-5 w-5 text-white" />;
  }
}

function getIconGradient(icon: MissionItemView['icon']): string {
  switch (icon) {
    case 'arrows':
      return 'from-[#38BDF8] to-[#0284C7]';
    case 'hearts':
      return 'from-[#FF5C97] to-[#E11D48]';
    case 'stars':
      return 'from-[#FDE047] to-[#F59E0B]';
    case 'daily':
      return 'from-[#C084FC] to-[#7C3AED]';
    case 'endless':
      return 'from-[#34D399] to-[#059669]';
    case 'crown':
      return 'from-[#FBBF24] to-[#D97706]';
    default:
      return 'from-[#60A5FA] to-[#2563EB]';
  }
}

export const MissionsModal: React.FC<MissionsModalProps> = ({
  missions,
  progress,
  onClaimDailyMission,
  onClaimDailyBonusChest,
  onClaimAchievement,
  onClose,
}) => {
  const dailyList = buildDailyMissionsView(missions);
  const achList = buildAchievementsView(missions, progress);

  const dailyClaimableCount =
    dailyList.filter((m) => m.canClaim).length +
    (dailyList.every((m) => m.current >= m.target) &&
    !missions.daily.bonusChestClaimed
      ? 1
      : 0);
  const achClaimableCount = achList.filter((a) => a.canClaim).length;

  const [tab, setTab] = useState<'daily' | 'achievements'>(() =>
    dailyClaimableCount === 0 && achClaimableCount > 0 ? 'achievements' : 'daily'
  );

  const completedDailyCount = dailyList.filter(
    (m) => m.current >= m.target
  ).length;
  const allDailyComplete = completedDailyCount >= dailyList.length;
  const canClaimChest = allDailyComplete && !missions.daily.bonusChestClaimed;

  const renderCard = (
    item: MissionItemView,
    onClaim: () => void
  ) => {
    const pct = Math.min(100, Math.round((item.current / item.target) * 100));
    return (
      <div
        key={item.id}
        className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-3.5 py-3 transition-colors ${
          item.canClaim
            ? 'border-[#22C55E] bg-gradient-to-r from-[#ECFDF5] to-[#F0FDF4] shadow-sm'
            : item.claimed
            ? 'border-[#E2E8F0] bg-[#F8FAFC] opacity-75'
            : 'border-[#E9E0F5] bg-white'
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b shadow-sm ${getIconGradient(
              item.icon
            )}`}
          >
            <MissionIcon icon={item.icon} />
          </div>
          <div className="min-w-0 flex-1 text-left">
            <p className="font-display truncate text-sm font-extrabold text-[#1E1B4B]">
              {item.title}
            </p>
            <p className="truncate text-[11px] font-semibold text-slate-500">
              {item.description}
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    item.current >= item.target
                      ? 'bg-gradient-to-r from-[#4ADE80] to-[#16A34A]'
                      : 'bg-gradient-to-r from-[#38BDF8] to-[#6366F1]'
                  }`}
                  style={{ width: `${Math.max(item.current > 0 ? 12 : 0, pct)}%` }}
                />
              </div>
              <span className="font-display font-mono-num text-[11px] font-bold text-[#4A1C88]">
                {item.current}/{item.target}
              </span>
            </div>
          </div>
        </div>

        <div className="shrink-0">
          {item.claimed ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1.5 font-display text-xs font-extrabold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Done
            </span>
          ) : item.canClaim ? (
            <button
              type="button"
              onClick={onClaim}
              className="btn-candy-green inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-display text-xs font-extrabold whitespace-nowrap"
            >
              <GoldCoin size={16} />
              <span>+{item.rewardCoins}</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1 rounded-full border border-[#FFE0A3] bg-[#FFF8EB] px-2.5 py-1 font-display font-mono-num text-xs font-extrabold text-[#92400E]">
              <GoldCoin size={16} />
              <span>+{item.rewardCoins}</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#004E9A]/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Daily Missions and Achievements"
    >
      <div className="animate-pop-in relative flex max-h-[88dvh] w-full max-w-md flex-col pt-6">
        <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2">
          <PinkRibbon title="Missions" withStars compact />
        </div>
        <div className="absolute -right-2 top-4 z-30">
          <CloseCircleButton onClick={onClose} />
        </div>

        <div className="card-glossy flex min-h-0 flex-1 flex-col overflow-hidden rounded-[32px] pt-10">
          {/* Tabs: Daily Missions vs Achievements */}
          <div className="grid shrink-0 grid-cols-2 gap-2 px-4 pb-3">
            <button
              type="button"
              onClick={() => setTab('daily')}
              className={`relative flex items-center justify-center gap-1.5 rounded-2xl py-2.5 font-display text-sm font-extrabold transition-colors ${
                tab === 'daily'
                  ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white shadow-sm'
                  : 'bg-[#EFE9F5] text-[#4A1C88] hover:bg-[#E4DAEE]'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              <span>Daily ({completedDailyCount}/3)</span>
              {dailyClaimableCount > 0 && (
                <span className="ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF1F5A] px-1 text-[10px] font-extrabold text-white">
                  {dailyClaimableCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTab('achievements')}
              className={`relative flex items-center justify-center gap-1.5 rounded-2xl py-2.5 font-display text-sm font-extrabold transition-colors ${
                tab === 'achievements'
                  ? 'bg-gradient-to-b from-[#A855F7] to-[#7C3AED] text-white shadow-sm'
                  : 'bg-[#EFE9F5] text-[#4A1C88] hover:bg-[#E4DAEE]'
              }`}
            >
              <Award className="h-4 w-4" />
              <span>Badges</span>
              {achClaimableCount > 0 && (
                <span className="ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF1F5A] px-1 text-[10px] font-extrabold text-white">
                  {achClaimableCount}
                </span>
              )}
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 pb-5 no-scrollbar">
            {tab === 'daily' ? (
              <>
                {/* Daily 3/3 Bonus Treasure Chest Banner */}
                <div
                  className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-3.5 py-2.5 ${
                    canClaimChest
                      ? 'border-[#F59E0B] bg-gradient-to-r from-[#FFF7B2] via-[#FFE066] to-[#FFC947] shadow-sm'
                      : 'border-[#FDE68A] bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <TreasureChestArt size={46} />
                    <div className="text-left">
                      <p className="font-display text-sm font-extrabold text-[#78350F]">
                        All-Clear Bonus Chest
                      </p>
                      <p className="text-[11px] font-bold text-[#92400E]">
                        {missions.daily.bonusChestClaimed
                          ? 'Claimed today! Resets tomorrow'
                          : allDailyComplete
                          ? 'All 3 daily missions done!'
                          : `Complete all 3 daily missions (${completedDailyCount}/3)`}
                      </p>
                    </div>
                  </div>
                  {missions.daily.bonusChestClaimed ? (
                    <span className="rounded-full bg-amber-200 px-2.5 py-1 font-display text-xs font-extrabold text-amber-900">
                      Opened ✓
                    </span>
                  ) : canClaimChest ? (
                    <button
                      type="button"
                      onClick={() =>
                        onClaimDailyBonusChest(DAILY_BONUS_CHEST_COINS)
                      }
                      className="btn-candy-gold inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-display text-xs font-extrabold whitespace-nowrap"
                    >
                      <GoldCoin size={16} />
                      <span>+{DAILY_BONUS_CHEST_COINS}</span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 font-display font-mono-num text-xs font-extrabold text-[#92400E]">
                      <GoldCoin size={16} />
                      <span>+{DAILY_BONUS_CHEST_COINS}</span>
                    </span>
                  )}
                </div>

                {dailyList.map((item) =>
                  renderCard(item, () =>
                    onClaimDailyMission(item.id, item.rewardCoins)
                  )
                )}
              </>
            ) : (
              <>
                {achList.map((item) =>
                  renderCard(item, () =>
                    onClaimAchievement(item.id, item.rewardCoins)
                  )
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
