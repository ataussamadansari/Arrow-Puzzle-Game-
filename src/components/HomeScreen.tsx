import React from 'react';
import { User } from 'firebase/auth';
import {
  Award,
  Calendar,
  Crown,
  Flame,
  LogIn,
  Megaphone,
  Palette,
  Play,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Trophy,
} from 'lucide-react';
import { getBossTierForLevel, getStreakBonusInfo } from '../game/streak';
import { AppConfig, SavedProgress } from '../game/types';
import { CoinPill, SettingsCircleButton } from './Chrome';
import {
  GiftBoxArt,
  GlossyStar,
  HomeHeroCenterpiece,
  PlayerAvatarArt,
} from './GameArt';

interface HomeScreenProps {
  user: User | null;
  isAdmin: boolean;
  progress: SavedProgress;
  appConfig: AppConfig;
  canClaimDaily: boolean;
  dailyChallengePending: boolean;
  adFreeRemainingMs: number;
  claimableMissionsCount: number;
  completedShapedCount: number;
  winStreak: number;
  onPlayCurrent: () => void;
  onOpenJourney: () => void;
  onOpenHardShaped: () => void;
  onOpenLeaderboard: () => void;
  onStartDailyChallenge: () => void;
  onOpenStore: () => void;
  onOpenDailyReward: () => void;
  onOpenMissions: () => void;
  onOpenThemes: () => void;
  onOpenProfile: () => void;
  onOpenAdmin: () => void;
  onOpenLegal: () => void;
  onSignIn: () => Promise<void>;
  onOpenSettings: () => void;
  onOpenRewards: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  user,
  isAdmin,
  progress,
  appConfig,
  canClaimDaily,
  dailyChallengePending,
  adFreeRemainingMs,
  claimableMissionsCount,
  completedShapedCount,
  winStreak,
  onPlayCurrent,
  onOpenJourney,
  onOpenHardShaped,
  onOpenLeaderboard,
  onStartDailyChallenge,
  onOpenStore,
  onOpenDailyReward,
  onOpenMissions,
  onOpenThemes,
  onOpenProfile,
  onOpenAdmin,
  onOpenLegal,
  onSignIn,
  onOpenSettings,
  onOpenRewards,
}) => {
  const completedCount = Object.values(progress.levels).filter(
    (l) => l.completed
  ).length;
  const totalStars = Object.values(progress.levels).reduce(
    (sum, l) => sum + (l?.completed ? l.bestStars || 0 : 0),
    0
  );
  const currentLevel = appConfig.infiniteLevelsEnabled
    ? Math.max(1, progress.highestUnlocked)
    : Math.min(24, Math.max(1, progress.highestUnlocked));
  const currentBossTier = getBossTierForLevel(currentLevel);
  const streakInfo = getStreakBonusInfo(winStreak);
  const tierProgress = completedCount % 10;
  const playerRank = Math.floor(completedCount / 5) + 1;
  const rankPct = ((completedCount % 5) / 5) * 100;

  return (
    <div className="relative z-10 flex min-h-0 w-full flex-1 flex-col overflow-hidden">
      {/* Sticky Top Translucent Blue Header Bar — fits cleanly on 360px+ phones */}
      <header className="w-full shrink-0 border-b border-white/35 bg-[#0086E6]/35 px-2.5 py-2 shadow-xs sm:px-4 sm:py-2.5">
        <div className="mx-auto flex w-full max-w-lg items-center justify-between gap-1.5 sm:gap-2">
          {/* Left: Player Avatar + Real Infinite Star Total + Level XP */}
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-full pr-1 text-left transition-transform hover:scale-[1.02] active:scale-[0.98]"
            aria-label="Open player profile"
          >
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border-[2.5px] border-white bg-white shadow-md sm:h-12 sm:w-12 sm:border-[3px]">
              <PlayerAvatarArt avatarId={progress.avatarId} size={44} className="h-full w-full" />
            </div>
            <div className="flex min-w-0 flex-col">
              <div className="flex items-center gap-1">
                <GlossyStar filled={totalStars > 0} size={14} />
                <span className="font-display font-mono-num text-[11px] font-extrabold text-[#FFF36B] drop-shadow sm:text-xs">
                  {totalStars}
                </span>
              </div>
              <span className="font-display truncate text-[11px] font-bold leading-tight text-white drop-shadow sm:text-xs">
                {progress.playerName} · Lv.{playerRank}
              </span>
              <div className="mt-0.5 h-1.5 w-16 overflow-hidden rounded-full border border-white/70 bg-[#0A4D8A]/60 sm:h-2 sm:w-20">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#45FF9E] to-[#00D06B]"
                  style={{ width: `${Math.max(18, rankPct)}%` }}
                />
              </div>
            </div>
          </button>

          {/* Right: Admin Shortcut / Sign In + Coin Pill + Gear */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                aria-label="Open Admin Panel"
                title="Open Admin Panel"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1 rounded-full border-2 border-white bg-[#0F172A] font-display text-xs font-extrabold text-[#38BDF8] shadow-md transition-transform hover:scale-105 active:scale-95 sm:h-10 sm:w-auto sm:px-2.5"
              >
                <Shield className="h-4 w-4" />
                <span className="hidden sm:inline">Admin</span>
              </button>
            )}
            {!user && (
              <button
                type="button"
                onClick={onSignIn}
                aria-label="Sign in with Google"
                title="Sign in with Google"
                className="btn-candy-green inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1 rounded-full font-display text-xs font-extrabold whitespace-nowrap sm:h-10 sm:w-auto sm:px-3"
              >
                <LogIn className="h-4 w-4 stroke-[2.6]" />
                <span className="hidden sm:inline">Sign In</span>
              </button>
            )}
            <CoinPill coins={progress.coins} onAddCoins={onOpenRewards} />
            <SettingsCircleButton onClick={onOpenSettings} />
          </div>
        </div>
      </header>

      {/* Scrollable Home Body */}
      <div className="flex min-h-0 w-full flex-1 flex-col items-center overflow-y-auto px-4 pb-6 pt-2 no-scrollbar">
        {/* Admin Announcement Banner */}
        {appConfig.announcementBanner.trim().length > 0 && (
          <div className="mx-auto mb-1.5 w-full max-w-md">
            <div className="flex items-center justify-center gap-2 rounded-2xl border-2 border-white/80 bg-[#0F172A]/80 px-3 py-1.5 text-center text-xs font-bold text-[#FFE66D] shadow-md">
              <Megaphone className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
              <span className="truncate">{appConfig.announcementBanner}</span>
            </div>
          </div>
        )}

        {/* Active Status Pills (Compact single row when both active) */}
        {(adFreeRemainingMs > 0 || winStreak >= 2) && (
          <div className="mx-auto mb-1 flex flex-wrap items-center justify-center gap-1.5">
            {winStreak >= 2 && (
              <div className="inline-flex items-center gap-1 rounded-full border-2 border-[#FDE047] bg-gradient-to-r from-[#EA580C] to-[#DC2626] px-2.5 py-0.5 font-display text-[11px] font-extrabold text-white shadow-md">
                <Flame className="h-3 w-3 fill-[#FDE047] text-[#FDE047]" />
                <span>
                  {winStreak} Streak · {streakInfo.multiplier}×
                </span>
              </div>
            )}
            {adFreeRemainingMs > 0 && (
              <div className="inline-flex items-center gap-1 rounded-full border-2 border-white/85 bg-[#15803D] px-2.5 py-0.5 font-display text-[11px] font-extrabold text-white shadow-md">
                <ShieldCheck className="h-3 w-3 text-[#BBF7D0]" />
                <span>
                  Ad-Free ·{' '}
                  {adFreeRemainingMs >= 3600000
                    ? `${Math.floor(adFreeRemainingMs / 3600000)}h ${Math.ceil(
                        (adFreeRemainingMs % 3600000) / 60000
                      )}m`
                    : `${Math.ceil(adFreeRemainingMs / 60000)}m`}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Center Stage */}
        <div className="mx-auto flex w-full max-w-md flex-col items-center">
          {/* Hero Mascot Leaping on Isometric Arrow Tiles */}
          <HomeHeroCenterpiece skin={progress.mascotSkin} />

          {/* Clean Cloud Level Progress Plate */}
          <button
            type="button"
            onClick={onOpenJourney}
            className="group relative -mt-2 mb-3 w-full max-w-[330px] rounded-[28px] border-[3px] border-white bg-gradient-to-b from-white to-[#EEF7FF] px-5 pb-3 pt-2.5 shadow-[0_10px_22px_rgba(0,74,153,0.22),0_4px_0_rgba(176,222,255,0.9)] transition-transform hover:scale-[1.02] active:scale-[0.98]"
            aria-label={`Open Journey Map — currently at Level ${currentLevel}`}
          >
            <div className="relative z-10 flex items-center justify-center gap-2">
              <span className="font-display text-xl font-bold text-[#4A1C88] group-hover:text-[#7C3AED]">
                Level {currentLevel}
              </span>
              {currentBossTier && (
                <span
                  className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-display text-[10px] font-extrabold uppercase text-white shadow-xs ${
                    currentBossTier === 'super'
                      ? 'bg-gradient-to-r from-[#D97706] to-[#DC2626]'
                      : 'bg-[#E11D48]'
                  }`}
                >
                  <Crown className="h-3 w-3 fill-[#FDE047] text-[#FDE047]" />
                  <span>{currentBossTier === 'super' ? 'Super Boss' : 'Boss'}</span>
                </span>
              )}
              <span className="text-xs font-bold text-[#0284C7]">
                Map {appConfig.infiniteLevelsEnabled ? '∞' : ''} ▸
              </span>
            </div>

            <div className="relative z-10 mt-1.5 flex items-center gap-2">
              <div className="relative h-5 flex-1 overflow-hidden rounded-full border-2 border-[#0E7C3A]/30 bg-[#7A5612]/75 shadow-inner">
                <div
                  className="h-full rounded-full bg-gradient-to-b from-[#66FF66] via-[#27DF3A] to-[#08AF20]"
                  style={{
                    width: `${Math.max(12, ((tierProgress || (completedCount > 0 ? 10 : 1)) / 10) * 100)}%`,
                  }}
                />
                <span className="font-display font-mono-num absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow">
                  {tierProgress}/10
                </span>
              </div>
              <div className="-mr-1 shrink-0">
                <GiftBoxArt size={30} />
              </div>
            </div>
          </button>

          {/* Primary Giant Glossy Gold Play CTA */}
          <button
            type="button"
            onClick={onPlayCurrent}
            className="btn-candy-gold mb-2 flex h-14 w-full max-w-[300px] items-center justify-center gap-2.5 rounded-full text-2xl font-extrabold tracking-wide whitespace-nowrap sm:h-15 sm:text-3xl"
          >
            {currentBossTier ? (
              <Crown className="h-7 w-7 fill-[#B91C1C] text-[#7F1D1D]" />
            ) : (
              <Play className="h-7 w-7 fill-[#6B2D00] text-[#6B2D00]" />
            )}
            <span className="font-display">
              {currentBossTier === 'super'
                ? 'Super Boss!'
                : currentBossTier === 'mini'
                ? 'Play Boss!'
                : 'Play'}
            </span>
          </button>

          {/* Dedicated Hard & Shaped Levels CTA */}
          <button
            type="button"
            onClick={onOpenHardShaped}
            className="mb-3 flex h-11 w-full max-w-[300px] items-center justify-center gap-2 rounded-full border-[3px] border-white bg-gradient-to-b from-[#FB7185] via-[#E11D48] to-[#9F1239] px-4 font-display text-sm font-extrabold text-white shadow-[0_5px_0_#881337,0_10px_18px_rgba(136,19,55,0.3)] transition-transform hover:scale-[1.02] active:translate-y-0.5 whitespace-nowrap"
          >
            <Flame className="h-4 w-4 fill-[#FDE047] text-[#FDE047]" />
            <span>Hard &amp; Shaped Levels</span>
            <span className="rounded-full bg-black/25 px-2 py-0.5 font-mono-num text-[11px] text-[#FDE047]">
              {completedShapedCount}/24
            </span>
          </button>

          {/* Feature Action Grid (respects Admin Module Toggles) */}
          <div className="grid w-full max-w-[350px] grid-cols-2 gap-2.5">
            {appConfig.dailyChallengeEnabled && (
              <button
                type="button"
                onClick={onStartDailyChallenge}
                className="card-glossy relative flex flex-col items-center justify-center rounded-3xl px-3 py-2.5 text-center transition-transform hover:scale-[1.03] active:scale-[0.97]"
                style={{
                  background: 'linear-gradient(180deg, #FFFDF9 0%, #FFEFE3 100%)',
                }}
              >
                {dailyChallengePending && (
                  <span
                    className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#FF1F5A] font-display text-xs font-bold text-white shadow"
                    aria-label="New daily challenge available"
                  >
                    !
                  </span>
                )}
                <div className="mb-1 flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-b from-[#FF56A8] to-[#D61573] text-white shadow-sm">
                  <Calendar className="h-5 w-5 stroke-[2.5]" />
                </div>
                <span className="font-display text-sm font-bold leading-tight text-[#3E1D78]">
                  Daily Challenge
                </span>
              </button>
            )}

            {appConfig.leaderboardEnabled && (
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="card-glossy relative flex flex-col items-center justify-center rounded-3xl px-3 py-2.5 text-center transition-transform hover:scale-[1.03] active:scale-[0.97]"
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #E7F5FF 100%)',
                }}
              >
                <div className="mb-1 flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-b from-[#FFE64A] to-[#F59E0B] text-[#6B2D00] shadow-sm">
                  <Trophy className="h-5 w-5 stroke-[2.5]" />
                </div>
                <span className="font-display text-sm font-bold leading-tight text-[#3E1D78]">
                  Leaderboard
                </span>
              </button>
            )}

            {appConfig.dailyRewardsEnabled && (
              <button
                type="button"
                onClick={onOpenDailyReward}
                className="btn-candy-green relative flex h-12 items-center justify-center gap-2 rounded-full px-3 text-sm font-bold whitespace-nowrap"
              >
                {canClaimDaily && (
                  <span
                    className="absolute -right-1 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#FF1F5A] font-display text-xs font-bold text-white shadow"
                    aria-label="Daily reward ready"
                  >
                    !
                  </span>
                )}
                <GiftBoxArt size={22} />
                <span className="font-display text-[#083A21]">Daily Reward</span>
              </button>
            )}

            {appConfig.themesShopEnabled && (
              <button
                type="button"
                onClick={onOpenThemes}
                className="btn-candy-purple flex h-12 items-center justify-center gap-2 rounded-full px-3 text-sm font-bold whitespace-nowrap"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/70 text-[#7C3AED]">
                  <Palette className="h-4 w-4" />
                </span>
                <span className="font-display text-[#3D1275]">Themes</span>
              </button>
            )}
          </div>

          {/* Missions & Store Row */}
          <div className="mt-2.5 flex w-full max-w-[350px] items-center gap-2">
            <button
              type="button"
              onClick={onOpenMissions}
              className="btn-candy-gold relative flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-3 font-display text-sm font-extrabold whitespace-nowrap"
            >
              {claimableMissionsCount > 0 && (
                <span
                  className="absolute -right-1 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white bg-[#FF1F5A] px-1 font-display text-xs font-extrabold text-white shadow"
                  aria-label={`${claimableMissionsCount} mission rewards ready`}
                >
                  {claimableMissionsCount}
                </span>
              )}
              <Award className="h-4 w-4 stroke-[2.6]" />
              <span>Missions</span>
            </button>

            <button
              type="button"
              onClick={onOpenStore}
              className="btn-candy-sky flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-3 font-display text-sm font-extrabold whitespace-nowrap"
            >
              <ShoppingBag className="h-4 w-4 stroke-[2.6]" />
              <span>Coin Store</span>
            </button>
          </div>

          {/* Privacy & Terms Footer Link */}
          <div className="mt-3 flex items-center gap-3 text-[11px] font-bold text-white/85">
            <button
              type="button"
              onClick={onOpenLegal}
              className="underline decoration-white/50 underline-offset-2 hover:text-white"
            >
              Privacy Policy &amp; Terms
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
