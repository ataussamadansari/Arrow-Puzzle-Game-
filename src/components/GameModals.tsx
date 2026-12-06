import React, { useEffect, useState } from 'react';
import {
  ChevronRight,
  Clock,
  Crown,
  Film,
  Flame,
  Home,
  Mail,
  Music,
  Palette,
  Play,
  RotateCcw,
  Share2,
  Shield,
  ShieldCheck,
  Smartphone,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import { getStreakBonusInfo } from '../game/streak';
import { AppConfig, LevelData, MascotSkinId, SavedProgress } from '../game/types';
import {
  CandyToggle,
  CloseCircleButton,
  PinkRibbon,
} from './Chrome';
import {
  ArrowMascot,
  CoinStackArt,
  GlossyHeart,
  GlossyStar,
  GoldCoin,
  TreasureChestArt,
} from './GameArt';

/* -------------------------------------------------------------------------- */
/* 1. Daily Reward Modal (Screenshot 1)                                       */
/* -------------------------------------------------------------------------- */

interface DailyRewardModalProps {
  currentDay: number; // 1..7
  canClaim: boolean;
  onClaim: (amount: number) => void;
  onClose: () => void;
}

const DAILY_REWARDS = [
  { day: 1, amount: 100, stacks: 1 },
  { day: 2, amount: 100, stacks: 2 },
  { day: 3, amount: 100, stacks: 3 },
  { day: 4, amount: 100, stacks: 2 },
  { day: 5, amount: 100, stacks: 3 },
  { day: 6, amount: 100, stacks: 4 },
];

export const DailyRewardModal: React.FC<DailyRewardModalProps> = ({
  currentDay,
  canClaim,
  onClaim,
  onClose,
}) => {
  const claimAmount = currentDay === 7 ? 1000 : 100;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#004E9A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Daily Reward"
    >
      <div className="animate-pop-in relative w-full max-w-sm pt-5">
        <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2">
          <PinkRibbon title="Daily Reward" withStars compact />
        </div>
        <div className="absolute -right-2 top-3 z-30">
          <CloseCircleButton onClick={onClose} />
        </div>

        <div className="card-glossy rounded-[32px] px-4 pb-5 pt-11">
          {/* Days 1..6 Grid */}
          <div className="grid grid-cols-3 gap-2.5">
            {DAILY_REWARDS.map((item) => {
              const isToday = item.day === currentDay;
              const isPast = item.day < currentDay;
              return (
                <div
                  key={item.day}
                  className={`flex flex-col items-center justify-between rounded-2xl border-2 px-2 py-2.5 text-center ${
                    isToday
                      ? 'border-[#00D68F] bg-gradient-to-b from-[#E6FFF6] to-[#B7FDE3] shadow-[0_0_16px_rgba(0,214,143,0.3)]'
                      : isPast
                      ? 'border-[#E6DAE4] bg-[#F7EFF4] opacity-60'
                      : 'border-[#F2E3EC] bg-gradient-to-b from-[#FFF9FC] to-[#FCEFF6]'
                  }`}
                >
                  <span className="font-display text-sm font-bold text-[#3B1872]">
                    Day {item.day}
                  </span>
                  <div className="my-1 flex h-11 items-center justify-center">
                    <CoinStackArt count={item.stacks} size={50} />
                  </div>
                  <span className="font-display font-mono-num text-base font-extrabold text-[#3B1872]">
                    {isPast ? '✓' : item.amount}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Day 7 Full-Width Golden Treasure Chest Card */}
          <div
            className={`mt-3 flex items-center justify-between rounded-2xl border-[3px] px-4 py-3 ${
              currentDay === 7
                ? 'border-[#FF9900] bg-gradient-to-b from-[#FFF673] via-[#FFD800] to-[#FFA800] shadow-md'
                : 'border-[#FFB800] bg-gradient-to-b from-[#FFF466] via-[#FFD400] to-[#FFA900]'
            }`}
          >
            <div className="flex items-center gap-3">
              <TreasureChestArt size={64} />
              <div>
                <p className="font-display text-lg font-extrabold text-[#5C2800]">
                  Day 7
                </p>
                <p className="text-xs font-bold text-[#7C3A00]">
                  Grand Treasure Chest
                </p>
              </div>
            </div>
            <span className="font-display font-mono-num text-2xl font-extrabold text-[#5C2800]">
              1,000
            </span>
          </div>

          {/* Giant Glossy Gold Claim Button */}
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => (canClaim ? onClaim(claimAmount) : onClose())}
              className={`h-13 w-56 rounded-full font-display text-2xl font-extrabold ${
                canClaim ? 'btn-candy-gold' : 'btn-candy-sky'
              }`}
            >
              {canClaim ? 'Claim' : 'Claimed ✓'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Victory Modal — "Amazing!" (Screenshot 4)                               */
/* -------------------------------------------------------------------------- */

interface VictoryModalProps {
  level: LevelData;
  mascotSkin: MascotSkinId;
  heartsRemaining: number;
  coinsEarned: number;
  bossBonusCoins?: number;
  winStreak?: number;
  chestProgress: number; // 1..5
  chestBonusAwarded: boolean;
  hasNextLevel: boolean;
  onNextLevel: () => void;
  onReplay: () => void;
  onShare: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  level,
  mascotSkin,
  heartsRemaining,
  coinsEarned,
  bossBonusCoins = 0,
  winStreak = 0,
  chestProgress,
  chestBonusAwarded,
  hasNextLevel,
  onNextLevel,
  onReplay,
  onShare,
}) => {
  const stars = Math.max(1, Math.min(3, heartsRemaining));
  const shownChest = chestBonusAwarded ? 5 : chestProgress;
  const streakInfo = getStreakBonusInfo(winStreak);
  const ribbonTitle =
    level.bossTier === 'super'
      ? 'Super Boss!'
      : level.isBoss
      ? 'Boss Clear!'
      : level.isHardShaped && level.difficulty === 'extreme'
      ? 'Extreme Clear!'
      : level.isHardShaped
      ? 'Shape Clear!'
      : 'Amazing!';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#004E9A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Level Cleared"
    >
      <div className="animate-pop-in relative w-full max-w-sm pt-6">
        <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2">
          <PinkRibbon title={ribbonTitle} withTails />
        </div>

        <div className="card-glossy flex flex-col items-center rounded-[34px] px-5 pb-6 pt-12 text-center">
          {/* 3 Big Glossy Golden Stars */}
          <div className="flex items-end justify-center gap-2">
            <GlossyStar filled={stars >= 1} size={52} className="-rotate-12" />
            <GlossyStar filled={stars >= 2} size={62} className="-translate-y-2" />
            <GlossyStar filled={stars >= 3} size={52} className="rotate-12" />
          </div>

          {/* Cheering Cyan Arrow Mascot */}
          <ArrowMascot
            skin={mascotSkin}
            pose="celebrating"
            size={134}
            className="my-1"
          />

          {/* +Coins Cream Capsule */}
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border-2 border-[#FFDCA8] bg-gradient-to-b from-[#FFFBF2] to-[#FFEBD1] px-5 py-1.5 shadow-inner">
            <GoldCoin size={28} />
            <span className="font-display font-mono-num text-2xl font-extrabold text-[#6B2D00]">
              +{coinsEarned}
            </span>
          </div>

          {/* Boss Bonus, Hard/Extreme Shaped Tier & Win Streak Multiplier Chips */}
          {(bossBonusCoins > 0 ||
            winStreak >= 2 ||
            level.isHardShaped ||
            level.difficulty === 'hard' ||
            level.difficulty === 'extreme') && (
            <div className="mb-3 flex flex-wrap items-center justify-center gap-1.5">
              {(level.isHardShaped ||
                level.difficulty === 'hard' ||
                level.difficulty === 'extreme') && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-display text-[11px] font-extrabold text-white shadow-xs ${
                    level.difficulty === 'extreme'
                      ? 'bg-gradient-to-r from-[#DC2626] to-[#E11D48]'
                      : 'bg-gradient-to-r from-[#7C3AED] to-[#6366F1]'
                  }`}
                >
                  <Flame className="h-3 w-3 fill-[#FDE047] text-[#FDE047]" />
                  <span>
                    {level.difficulty === 'extreme' ? 'Extreme' : 'Hard'}
                    {level.isHardShaped ? ` · ${level.name}` : ' Board'}
                  </span>
                </span>
              )}
              {bossBonusCoins > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#D97706] to-[#DC2626] px-2.5 py-0.5 font-display text-[11px] font-extrabold text-white shadow-xs">
                  <Crown className="h-3 w-3 fill-[#FDE047] text-[#FDE047]" />
                  <span>Boss Bonus +{bossBonusCoins}</span>
                </span>
              )}
              {winStreak >= 2 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#EA580C] to-[#F59E0B] px-2.5 py-0.5 font-display text-[11px] font-extrabold text-white shadow-xs">
                  <Flame className="h-3 w-3 fill-[#FDE047] text-[#FDE047]" />
                  <span>
                    {winStreak} Streak · {streakInfo.multiplier}×
                  </span>
                </span>
              )}
            </div>
          )}

          {/* Treasure Chest Progress Bar (3/5) */}
          <div className="mb-5 flex w-full items-center gap-2 px-1">
            <TreasureChestArt size={44} />
            <div className="relative h-6 flex-1 overflow-hidden rounded-full border-2 border-[#D4E2F2] bg-[#E2E8F0] shadow-inner">
              <div
                className="h-full rounded-full bg-gradient-to-b from-[#55FF9E] to-[#00C45A] transition-all duration-300"
                style={{ width: `${(shownChest / 5) * 100}%` }}
              />
              <span className="font-display font-mono-num absolute inset-0 flex items-center justify-center text-xs font-extrabold text-[#0B3D1F] drop-shadow-[0_1px_0_rgba(255,255,255,0.75)]">
                {chestBonusAwarded ? 'Chest Unlocked! +250' : `${shownChest} / 5`}
              </span>
            </div>
            <TreasureChestArt size={38} />
          </div>

          {/* Next Level (Gold) + Replay (Sky Blue) */}
          <button
            type="button"
            onClick={onNextLevel}
            className="btn-candy-gold flex h-13 w-full max-w-[260px] items-center justify-center gap-2 rounded-full font-display text-2xl font-extrabold whitespace-nowrap"
          >
            <span>
              {level.isDaily
                ? 'Continue'
                : level.isHardShaped
                ? 'Next Shape'
                : level.isEndless
                ? 'Next Board'
                : hasNextLevel
                ? 'Next Level'
                : 'Play Endless'}
            </span>
            <ChevronRight className="h-6 w-6 stroke-[3.5]" />
          </button>

          <div className="mt-3 flex w-full max-w-[260px] items-center gap-2.5">
            <button
              type="button"
              onClick={onReplay}
              className="btn-candy-sky flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full font-display text-base font-bold whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4 stroke-[3]" />
              <span>Replay</span>
            </button>
            <button
              type="button"
              onClick={onShare}
              className="btn-candy-green flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full font-display text-base font-extrabold whitespace-nowrap"
            >
              <Share2 className="h-4 w-4 stroke-[2.8]" />
              <span>Share</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Out of Lives! Modal (Screenshot 11)                                     */
/* -------------------------------------------------------------------------- */

interface OutOfLivesModalProps {
  coins: number;
  refillCost: number;
  winStreak?: number;
  rewardedAdsEnabled: boolean;
  onRefillFree: () => void;
  onRefillWithCoins: () => void;
  onRetryFresh: () => void;
}

export const OutOfLivesModal: React.FC<OutOfLivesModalProps> = ({
  coins,
  refillCost,
  winStreak = 0,
  rewardedAdsEnabled,
  onRefillFree,
  onRefillWithCoins,
  onRetryFresh,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(899); // 14:59 live countdown

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 899));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const canAffordRefill = coins >= refillCost;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#004E9A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Out of Lives"
    >
      <div className="animate-pop-in relative w-full max-w-sm pt-6">
        <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2">
          <PinkRibbon title="Out of Lives!" compact />
        </div>
        <div className="absolute -right-2 top-4 z-30">
          <CloseCircleButton onClick={onRetryFresh} />
        </div>

        <div className="card-glossy flex flex-col items-center rounded-[34px] px-5 pb-6 pt-12 text-center">
          {/* 3 Large Glossy Pink Hearts */}
          <div className="mb-3 flex items-center justify-center gap-3">
            <GlossyHeart filled={false} size={58} />
            <GlossyHeart filled={false} size={58} />
            <GlossyHeart filled={false} size={58} />
          </div>

          {winStreak >= 2 && (
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border-2 border-[#FED7AA] bg-gradient-to-r from-[#FFF7ED] to-[#FFEDD5] px-3.5 py-1 font-display text-xs font-extrabold text-[#C2410C]">
              <Flame className="h-4 w-4 fill-[#F97316] text-[#EA580C]" />
              <span>Refill to keep your {winStreak} Win Streak!</span>
            </div>
          )}

          <p className="font-display text-lg font-bold text-[#6D35B5]">
            Refill in
          </p>

          {/* Soft Peach Countdown Pill */}
          <div className="mb-5 mt-1.5 inline-flex items-center gap-2.5 rounded-2xl bg-[#FDECE4] px-6 py-2.5">
            <Clock className="h-6 w-6 stroke-[2.8] text-[#E6157D]" />
            <span className="font-display font-mono-num text-2xl font-extrabold text-[#E6157D]">
              {mm}:{ss}
            </span>
          </div>

          {/* Glossy Green Watch & Claim Heart CTA */}
          {rewardedAdsEnabled && (
            <button
              type="button"
              onClick={onRefillFree}
              className="btn-candy-green mb-3 flex h-13 w-full items-center justify-center gap-2.5 rounded-full font-display text-xl font-extrabold whitespace-nowrap"
            >
              <Film className="h-6 w-6 stroke-[2.6]" />
              <span>Watch &amp; Claim</span>
              <GlossyHeart filled size={24} />
            </button>
          )}

          {/* Glossy Gold Refill Coins CTA */}
          <button
            type="button"
            onClick={canAffordRefill ? onRefillWithCoins : onRetryFresh}
            className="btn-candy-gold flex h-13 w-full items-center justify-center gap-2.5 rounded-full font-display text-xl font-extrabold whitespace-nowrap"
          >
            {canAffordRefill ? (
              <>
                <GoldCoin size={28} />
                <span>Refill {refillCost}</span>
              </>
            ) : (
              <>
                <RotateCcw className="h-5 w-5 stroke-[3]" />
                <span>Retry Board Free</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Paused Modal (Screenshot 9)                                             */
/* -------------------------------------------------------------------------- */

interface PausedModalProps {
  soundEnabled: boolean;
  musicEnabled: boolean;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
}

export const PausedModal: React.FC<PausedModalProps> = ({
  soundEnabled,
  musicEnabled,
  onResume,
  onRestart,
  onHome,
  onToggleSound,
  onToggleMusic,
}) => (
  <div
    className="fixed inset-0 z-40 flex items-center justify-center bg-[#004E9A]/45 p-4"
    role="dialog"
    aria-modal="true"
    aria-label="Game Paused"
  >
    <div className="animate-pop-in relative w-full max-w-sm pt-6">
      <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2">
        <PinkRibbon title="Paused" compact />
      </div>
      <div className="absolute -right-2 top-4 z-30">
        <CloseCircleButton onClick={onResume} />
      </div>

      <div className="card-glossy flex flex-col items-center gap-3.5 rounded-[34px] px-6 pb-6 pt-12">
        <button
          type="button"
          onClick={onResume}
          className="btn-candy-gold flex h-13 w-full items-center justify-center gap-2.5 rounded-full font-display text-2xl font-extrabold"
        >
          <Play className="h-6 w-6 fill-current" />
          <span>Resume</span>
        </button>

        <button
          type="button"
          onClick={onRestart}
          className="btn-candy-sky flex h-13 w-full items-center justify-center gap-2.5 rounded-full font-display text-2xl font-extrabold"
        >
          <RotateCcw className="h-6 w-6 stroke-[3]" />
          <span>Restart</span>
        </button>

        <button
          type="button"
          onClick={onHome}
          className="btn-candy-purple flex h-13 w-full items-center justify-center gap-2.5 rounded-full font-display text-2xl font-extrabold"
        >
          <Home className="h-6 w-6 stroke-[2.8]" />
          <span>Home</span>
        </button>

        {/* Bottom Music + Sound Dual Toggle Pills (Screenshot 9) */}
        <div className="mt-1 grid w-full grid-cols-2 gap-3">
          <div className="flex items-center justify-between rounded-full bg-[#FDEFF3] px-3 py-2">
            <Music className="h-6 w-6 stroke-[2.6] text-[#FF2E7E]" />
            <CandyToggle
              checked={musicEnabled}
              onChange={onToggleMusic}
              label="Toggle music"
            />
          </div>
          <div className="flex items-center justify-between rounded-full bg-[#EFE9FF] px-3 py-2">
            <Volume2 className="h-6 w-6 stroke-[2.6] text-[#6D3DF5]" />
            <CandyToggle
              checked={soundEnabled}
              onChange={onToggleSound}
              label="Toggle sound effects"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
);

/* -------------------------------------------------------------------------- */
/* 5. Settings Modal (Screenshot 10)                                          */
/* -------------------------------------------------------------------------- */

function formatAdFreeCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

interface SettingsModalProps {
  progress: SavedProgress;
  appConfig: AppConfig;
  isAdmin: boolean;
  adFreeRemainingMs: number;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onToggleVibration: () => void;
  onWatchRemoveAds1Hr: () => void;
  onOpenThemes: () => void;
  onOpenRateUs: () => void;
  onOpenLegal: () => void;
  onOpenAdPrivacy: () => void;
  onOpenAdmin: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  progress,
  appConfig,
  isAdmin,
  adFreeRemainingMs,
  onToggleSound,
  onToggleMusic,
  onToggleVibration,
  onWatchRemoveAds1Hr,
  onOpenThemes,
  onOpenRateUs,
  onOpenLegal,
  onOpenAdPrivacy,
  onOpenAdmin,
  onClose,
}) => {
  const isAdFreeActive = adFreeRemainingMs > 0;
  const [secretTaps, setSecretTaps] = useState(0);

  const handleSecretTitleTap = () => {
    const next = secretTaps + 1;
    if (next >= 5) {
      setSecretTaps(0);
      onOpenAdmin();
    } else {
      setSecretTaps(next);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#004E9A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
    >
      <div className="animate-pop-in card-glossy max-h-[90dvh] w-full max-w-sm overflow-hidden rounded-[32px]">
        {/* Pink Header Bar */}
        <div className="flex items-center justify-between bg-gradient-to-b from-[#FF6CC0] via-[#FF3497] to-[#E01479] px-5 py-3.5 shadow-[inset_0_3px_2px_rgba(255,255,255,0.5)]">
          <span className="w-8" aria-hidden="true" />
          <h2
            onClick={handleSecretTitleTap}
            className="font-display select-none text-2xl font-bold text-white text-stroke-pink"
          >
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#E01479] shadow"
          >
            <X className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        <div className="flex max-h-[75dvh] flex-col gap-2.5 overflow-y-auto p-5 no-scrollbar">
          {/* Sound Row */}
          <div className="flex items-center justify-between rounded-2xl bg-[#EFE9F5] px-4 py-2.5">
            <div className="flex items-center gap-3">
              <Volume2 className="h-6 w-6 text-[#2563EB]" />
              <span className="font-display text-lg font-bold text-[#1E1B4B]">
                Sound
              </span>
            </div>
            <CandyToggle
              checked={progress.soundEnabled}
              onChange={onToggleSound}
              label="Toggle sound effects"
            />
          </div>

          {/* Music Row */}
          <div className="flex items-center justify-between rounded-2xl bg-[#EFE9F5] px-4 py-2.5">
            <div className="flex items-center gap-3">
              <Music className="h-6 w-6 text-[#4F46E5]" />
              <span className="font-display text-lg font-bold text-[#1E1B4B]">
                Music
              </span>
            </div>
            <CandyToggle
              checked={progress.musicEnabled}
              onChange={onToggleMusic}
              label="Toggle background music"
            />
          </div>

          {/* Vibration Row */}
          <div className="flex items-center justify-between rounded-2xl bg-[#EFE9F5] px-4 py-2.5">
            <div className="flex items-center gap-3">
              <Smartphone className="h-6 w-6 text-[#2563EB]" />
              <span className="font-display text-lg font-bold text-[#1E1B4B]">
                Vibration
              </span>
            </div>
            <CandyToggle
              checked={progress.vibrationEnabled}
              onChange={onToggleVibration}
              label="Toggle vibration"
            />
          </div>

          {/* Remove Ads (1 Hour via 1 Rewarded Ad) */}
          {appConfig.adsEnabled && appConfig.rewardedAdsEnabled && (
            isAdFreeActive ? (
              <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#4ADE80] bg-[#ECFDF5] px-4 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <ShieldCheck className="h-6 w-6 shrink-0 text-[#16A34A]" />
                  <div className="min-w-0">
                    <p className="font-display text-sm font-extrabold text-[#14532D]">
                      Ad-Free Active
                    </p>
                    <p className="text-[11px] font-semibold text-[#15803D]">
                      Banner &amp; Interstitial ads paused
                    </p>
                  </div>
                </div>
                <span className="font-display font-mono-num shrink-0 rounded-full bg-[#16A34A] px-2.5 py-1 text-xs font-extrabold text-white">
                  {formatAdFreeCountdown(adFreeRemainingMs)}
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={onWatchRemoveAds1Hr}
                className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#38BDF8] bg-gradient-to-r from-[#E0F2FE] to-[#ECFDF5] px-4 py-2.5 text-left transition-transform hover:scale-[1.01] active:scale-[0.99]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Film className="h-6 w-6 shrink-0 text-[#0284C7]" />
                  <div className="min-w-0">
                    <p className="font-display text-sm font-extrabold text-[#0F172A]">
                      Remove Ads (1 Hr)
                    </p>
                    <p className="text-[11px] font-semibold text-[#0369A1]">
                      Watch 1 Rewarded Ad · 60 min Ad-Free
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-[#16A34A] px-3 py-1 font-display text-xs font-extrabold text-white shadow-xs">
                  Watch Ad
                </span>
              </button>
            )
          )}

          <div className="my-0.5 h-px bg-[#E6ECF5]" />

          {/* Themes Link */}
          {appConfig.themesShopEnabled && (
            <button
              type="button"
              onClick={onOpenThemes}
              className="flex items-center justify-between rounded-2xl bg-[#EFE9F5] px-4 py-3 text-left transition-colors hover:bg-[#E5DCF0]"
            >
              <div className="flex items-center gap-3">
                <Palette className="h-6 w-6 text-[#EC4899]" />
                <span className="font-display text-lg font-bold text-[#1E1B4B]">
                  Themes
                </span>
              </div>
              <ChevronRight className="h-5 w-5 stroke-[3] text-[#1E1B4B]" />
            </button>
          )}

          {/* Rate Us Link */}
          {appConfig.rateUsEnabled && (
            <button
              type="button"
              onClick={onOpenRateUs}
              className="flex items-center justify-between rounded-2xl bg-[#EFE9F5] px-4 py-3 text-left transition-colors hover:bg-[#E5DCF0]"
            >
              <div className="flex items-center gap-3">
                <Star className="h-6 w-6 fill-[#F59E0B] text-[#D97706]" />
                <span className="font-display text-lg font-bold text-[#1E1B4B]">
                  Rate Us
                </span>
              </div>
              <ChevronRight className="h-5 w-5 stroke-[3] text-[#1E1B4B]" />
            </button>
          )}

          {/* Privacy Policy & Terms Link */}
          <button
            type="button"
            onClick={onOpenLegal}
            className="flex items-center justify-between rounded-2xl bg-[#EFE9F5] px-4 py-3 text-left transition-colors hover:bg-[#E5DCF0]"
          >
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-6 w-6 text-[#2563EB]" />
              <span className="font-display text-lg font-bold text-[#1E1B4B]">
                Privacy &amp; Terms
              </span>
            </div>
            <ChevronRight className="h-5 w-5 stroke-[3] text-[#1E1B4B]" />
          </button>

          {/* AdMob UMP / Ad Privacy Choices (Required by Play Store & AdMob GDPR policy) */}
          {appConfig.adsEnabled && (
            <button
              type="button"
              onClick={onOpenAdPrivacy}
              className="flex items-center justify-between rounded-2xl bg-[#EFE9F5] px-4 py-3 text-left transition-colors hover:bg-[#E5DCF0]"
            >
              <div className="flex items-center gap-3">
                <Shield className="h-6 w-6 text-[#0284C7]" />
                <span className="font-display text-lg font-bold text-[#1E1B4B]">
                  Ad Privacy &amp; Consent
                </span>
              </div>
              <ChevronRight className="h-5 w-5 stroke-[3] text-[#1E1B4B]" />
            </button>
          )}

          {/* Admin Panel Entry — visible ONLY to authenticated Admins */}
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="flex items-center justify-between rounded-2xl border-2 border-[#38BDF8] bg-[#E0F2FE] px-4 py-3 text-left transition-colors hover:bg-[#BAE6FD]"
            >
              <div className="flex items-center gap-3">
                <Shield className="h-6 w-6 text-[#0284C7]" />
                <span className="font-display text-lg font-bold text-[#0F172A]">
                  Admin Panel
                </span>
              </div>
              <ChevronRight className="h-5 w-5 stroke-[3] text-[#0F172A]" />
            </button>
          )}
        </div>
      </div>

      {/* Cute Mascot Standing Below Settings Card */}
      <div className="-mt-3 hidden sm:block">
        <ArrowMascot skin={progress.mascotSkin} pose="standing" size={96} />
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. Rewards (+200 Coins) Modal (Screenshot 5)                               */
/* -------------------------------------------------------------------------- */

interface RewardsModalProps {
  mascotSkin: MascotSkinId;
  rewardCoinsAmount: number;
  adsActive: boolean;
  adFreeRemainingMs: number;
  onWatchRewardAd: () => void;
  onWatchRemoveAds1Hr?: () => void;
  onClose: () => void;
}

export const RewardsModal: React.FC<RewardsModalProps> = ({
  mascotSkin,
  rewardCoinsAmount,
  adsActive,
  adFreeRemainingMs,
  onWatchRewardAd,
  onWatchRemoveAds1Hr,
  onClose,
}) => {
  const isAdFreeActive = adFreeRemainingMs > 0;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#004E9A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Bonus Rewards"
    >
      <div className="animate-pop-in relative w-full max-w-sm pt-6">
        <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2">
          <PinkRibbon title="REWARDS" compact />
        </div>
        <div className="absolute -right-2 top-4 z-30">
          <CloseCircleButton onClick={onClose} />
        </div>

        <div className="card-glossy flex flex-col items-center rounded-[34px] px-6 pb-6 pt-10 text-center">
          <ArrowMascot skin={mascotSkin} pose="coins" size={146} />

          <h3 className="font-display -mt-2 text-4xl font-extrabold text-[#FF1F8F]">
            +{rewardCoinsAmount} Coins
          </h3>
          <p className="mt-1 text-sm font-bold text-[#4A1C88]">
            {adsActive
              ? 'Watch a short rewarded ad to collect!'
              : 'Collect a quick bonus coin bundle!'}
          </p>

          <button
            type="button"
            onClick={onWatchRewardAd}
            className="btn-candy-green mt-4 flex h-13 w-full items-center justify-center gap-2.5 rounded-full font-display text-xl font-extrabold whitespace-nowrap"
          >
            <Film className="h-6 w-6 stroke-[2.6]" />
            <span>Watch &amp; Claim</span>
          </button>

          {/* 1 Rewarded Ad -> Remove Ads for 1 Hour */}
          {adsActive && onWatchRemoveAds1Hr && (
            <div className="mt-3 w-full">
              {isAdFreeActive ? (
                <div className="flex items-center justify-between rounded-2xl border-2 border-[#4ADE80] bg-[#ECFDF5] px-4 py-2.5 text-left">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-[#16A34A]" />
                    <span className="font-display text-sm font-extrabold text-[#14532D]">
                      Ad-Free Active
                    </span>
                  </div>
                  <span className="font-display font-mono-num rounded-full bg-[#16A34A] px-2.5 py-0.5 text-xs font-extrabold text-white">
                    {formatAdFreeCountdown(adFreeRemainingMs)}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onWatchRemoveAds1Hr}
                  className="btn-candy-sky flex h-12 w-full items-center justify-center gap-2 rounded-full font-display text-base font-extrabold whitespace-nowrap"
                >
                  <ShieldCheck className="h-5 w-5 stroke-[2.6]" />
                  <span>Remove Ads (1 Hr) · Watch Ad</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. Rate Us! Modal (Screenshot 3)                                           */
/* -------------------------------------------------------------------------- */

interface RateUsModalProps {
  mascotSkin: MascotSkinId;
  onSubmitRating: (stars: number) => void;
  onClose: () => void;
}

export const RateUsModal: React.FC<RateUsModalProps> = ({
  mascotSkin,
  onSubmitRating,
  onClose,
}) => {
  const [rating, setRating] = useState(5);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#004E9A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Rate Us"
    >
      <div className="animate-pop-in relative w-full max-w-sm pt-6">
        <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2">
          <PinkRibbon title="Rate Us!" compact />
        </div>
        <div className="absolute -right-2 top-4 z-30">
          <CloseCircleButton onClick={onClose} />
        </div>

        <div className="card-glossy flex flex-col items-center rounded-[34px] px-5 pb-6 pt-10 text-center">
          <ArrowMascot skin={mascotSkin} pose="star" size={146} />

          <p className="font-display mt-1 text-xl font-bold text-[#5B21B6]">
            Enjoying the game?
          </p>

          {/* Interactive 5 Glossy Stars */}
          <div className="my-3 flex items-center justify-center gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                aria-label={`Rate ${n} stars`}
                className="transition-transform hover:scale-115 active:scale-95"
              >
                <GlossyStar filled={n <= rating} size={42} />
              </button>
            ))}
          </div>

          <div className="mt-2 grid w-full grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onSubmitRating(rating)}
              className="btn-candy-gold h-12 rounded-full font-display text-lg font-extrabold whitespace-nowrap"
            >
              Rate now
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-candy-sky h-12 rounded-full font-display text-lg font-extrabold whitespace-nowrap"
            >
              Later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 8. Privacy Policy & Terms of Service Modal (Admin-Managed)                 */
/* -------------------------------------------------------------------------- */

interface LegalModalProps {
  appConfig: AppConfig;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({
  appConfig,
  onClose,
}) => {
  const [section, setSection] = useState<'privacy' | 'terms'>('privacy');
  const activeTitle =
    section === 'privacy'
      ? appConfig.privacyPolicyTitle
      : appConfig.termsTitle;
  const activeContent =
    section === 'privacy'
      ? appConfig.privacyPolicyContent
      : appConfig.termsContent;

  const paragraphs = activeContent.split(/\n{2,}/).filter((p) => p.trim());

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#004E9A]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Privacy Policy and Terms of Service"
    >
      <div className="animate-pop-in card-glossy flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-[32px]">
        <div className="flex shrink-0 items-center justify-between bg-gradient-to-b from-[#38BDF8] to-[#0284C7] px-5 py-3.5">
          <div className="flex items-center gap-2 text-white">
            <ShieldCheck className="h-5 w-5" />
            <h2 className="font-display text-lg font-extrabold">
              Legal &amp; Privacy
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#0284C7] shadow"
          >
            <X className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="grid shrink-0 grid-cols-2 gap-2 border-b border-slate-200 bg-[#F8FAFC] p-3">
          <button
            type="button"
            onClick={() => setSection('privacy')}
            className={`rounded-xl py-2 font-display text-sm font-bold transition-colors ${
              section === 'privacy'
                ? 'bg-[#0284C7] text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {appConfig.privacyPolicyTitle || 'Privacy Policy'}
          </button>
          <button
            type="button"
            onClick={() => setSection('terms')}
            className={`rounded-xl py-2 font-display text-sm font-bold transition-colors ${
              section === 'terms'
                ? 'bg-[#0284C7] text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {appConfig.termsTitle || 'Terms of Service'}
          </button>
        </div>

        {/* Safe Plain-Text Policy Content */}
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4 text-left">
          <h3 className="font-display text-lg font-extrabold text-[#1E1B4B]">
            {activeTitle}
          </h3>
          {paragraphs.map((para, idx) => (
            <p
              key={idx}
              className="whitespace-pre-line text-xs leading-relaxed text-slate-700"
            >
              {para.trim()}
            </p>
          ))}

          {appConfig.supportEmail && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs font-semibold text-sky-900">
              <Mail className="h-4 w-4 shrink-0 text-sky-600" />
              <span>Support: {appConfig.supportEmail}</span>
            </div>
          )}
        </div>

        <div className="shrink-0 border-t border-slate-200 bg-[#F8FAFC] p-3 text-center">
          <button
            type="button"
            onClick={onClose}
            className="btn-candy-sky h-11 w-44 rounded-full font-display text-base font-extrabold"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
