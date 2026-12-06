import React from 'react';
import {
  Crosshair,
  Crown,
  Flame,
  Lightbulb,
  Maximize2,
  RotateCcw,
  Shield,
  Skull,
  Undo2,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BOARD_SHAPE_LABELS } from '../game/generator';
import { getStreakBonusInfo } from '../game/streak';
import { GameMode, HintState, LevelData } from '../game/types';
import { BackCircleButton, CoinPill, PauseCircleButton } from './Chrome';
import { GlossyHeart, GoldCoin } from './GameArt';

export const AUTO_CLEAR_COST = 100;
export const SHIELD_BOOSTER_COST = 75;

interface GameHUDProps {
  level: LevelData;
  gameMode: GameMode;
  remainingCount: number;
  totalCount: number;
  hearts: number;
  maxHearts: number;
  shieldActive: boolean;
  winStreak: number;
  coins: number;
  canUndo: boolean;
  hint: HintState | null;
  showSightline: boolean;
  zoom: number;
  onBack: () => void;
  onPause: () => void;
  onOpenRewards: () => void;
  onHint: () => void;
  onAutoClear: () => void;
  onActivateShield: () => void;
  onUndo: () => void;
  onRestart: () => void;
  onToggleSightline: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  level,
  gameMode,
  remainingCount,
  totalCount,
  hearts,
  maxHearts,
  shieldActive,
  winStreak,
  coins,
  canUndo,
  hint,
  showSightline,
  zoom,
  onBack,
  onPause,
  onOpenRewards,
  onHint,
  onAutoClear,
  onActivateShield,
  onUndo,
  onRestart,
  onToggleSightline,
  onZoomIn,
  onZoomOut,
  onResetZoom,
}) => {
  const clearedCount = totalCount - remainingCount;
  const streakInfo = getStreakBonusInfo(winStreak);
  const isSuperBoss = level.bossTier === 'super';
  const isExtreme = level.difficulty === 'extreme';
  const isHard = level.difficulty === 'hard';
  const shapeLabel =
    level.shape && level.shape !== 'square'
      ? BOARD_SHAPE_LABELS[level.shape]
      : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-5">
      {/* Top Perimeter Casual HUD Bar */}
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-2">
        {/* Left: Back Button + Level Label (+ Boss / Hard / Shape Badge) */}
        <div className="pointer-events-auto flex items-center gap-2">
          <BackCircleButton onClick={onBack} label="Back" />
          <div
            className={`flex flex-col rounded-2xl border-2 px-3 py-1 shadow-[0_4px_0_rgba(12,118,200,0.2)] sm:px-3.5 ${
              isSuperBoss
                ? 'border-[#F59E0B] bg-gradient-to-b from-[#FFFBEB] to-[#FEF3C7]'
                : isExtreme
                ? 'border-[#F43F5E] bg-gradient-to-b from-[#FFF1F2] to-[#FFE4E6]'
                : level.isBoss
                ? 'border-[#FB7185] bg-gradient-to-b from-[#FFF1F2] to-[#FFE4E6]'
                : isHard
                ? 'border-[#A78BFA] bg-gradient-to-b from-[#F5F3FF] to-[#EDE9FE]'
                : 'border-white/85 bg-white/95'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <span className="font-display max-w-[130px] truncate text-sm font-extrabold leading-tight text-[#4A1C88] sm:max-w-none">
                {level.isHardShaped
                  ? level.name
                  : level.isDaily
                  ? 'Daily Challenge'
                  : level.isEndless
                  ? level.name
                  : `Level ${level.levelNumber}`}
                {gameMode === 'bird_escape' ? ' · Birds' : ''}
              </span>
              {level.isBoss ? (
                <span
                  className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 font-display text-[9px] font-extrabold uppercase text-white shadow-xs ${
                    isSuperBoss
                      ? 'bg-gradient-to-r from-[#D97706] to-[#DC2626]'
                      : 'bg-[#E11D48]'
                  }`}
                >
                  <Crown className="h-2.5 w-2.5 fill-[#FDE047] text-[#FDE047]" />
                  <span>{isSuperBoss ? 'Super' : 'Boss'}</span>
                </span>
              ) : isExtreme ? (
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-gradient-to-r from-[#E11D48] to-[#991B1B] px-1.5 py-0.5 font-display text-[9px] font-extrabold uppercase text-white shadow-xs">
                  <Skull className="h-2.5 w-2.5 text-[#FDE047]" />
                  <span>Extreme</span>
                </span>
              ) : isHard ? (
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] px-1.5 py-0.5 font-display text-[9px] font-extrabold uppercase text-white shadow-xs">
                  <Flame className="h-2.5 w-2.5 fill-[#FDE047] text-[#FDE047]" />
                  <span>Hard</span>
                </span>
              ) : null}
            </div>
            <span className="font-mono-num text-[11px] font-bold text-[#0284C7]">
              {clearedCount}/{totalCount} cleared
              {shapeLabel && !level.isHardShaped ? ` · ${shapeLabel}` : ''}
            </span>
          </div>
          {winStreak >= 2 && (
            <div
              className="hidden items-center gap-1 rounded-full border-2 border-[#FDE047] bg-gradient-to-r from-[#EA580C] to-[#DC2626] px-2.5 py-1 font-display text-xs font-extrabold text-white shadow-sm md:inline-flex"
              title={`${winStreak} Win Streak (${streakInfo.multiplier}× Coin Bonus)`}
            >
              <Flame className="h-3.5 w-3.5 fill-[#FDE047] text-[#FDE047]" />
              <span>
                {winStreak} · {streakInfo.multiplier}×
              </span>
            </div>
          )}
        </div>

        {/* Center: 3 Glossy Pink Hearts + Active Shield Indicator */}
        <div
          className={`pointer-events-auto flex items-center gap-1 rounded-full border-2 px-2.5 py-1.5 shadow-[0_4px_0_rgba(12,118,200,0.2)] transition-colors sm:gap-1.5 sm:px-3 ${
            shieldActive
              ? 'border-[#38BDF8] bg-[#E0F2FE]'
              : 'border-white bg-white/95'
          }`}
          aria-label={`${hearts} of ${maxHearts} lives remaining${
            shieldActive ? ', Mistake Shield active' : ''
          }`}
        >
          {Array.from({ length: maxHearts }).map((_, idx) => (
            <GlossyHeart
              key={idx}
              filled={idx < hearts}
              size={22}
              className="transition-transform duration-150 sm:h-6 sm:w-6"
            />
          ))}
          {shieldActive && (
            <span
              className="ml-0.5 inline-flex items-center gap-0.5 rounded-full bg-[#0284C7] px-1.5 py-0.5 font-display text-[10px] font-extrabold text-white shadow-xs"
              title="Next mistake won't lose a heart"
            >
              <Shield className="h-3 w-3 fill-white/30" />
              <span>1×</span>
            </span>
          )}
          <span className="font-display font-mono-num ml-0.5 hidden text-xs font-extrabold text-[#E01479] sm:inline">
            {hearts}/{maxHearts}
          </span>
        </div>

        {/* Right: Coin Capsule + Pause Circle */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="hidden sm:block">
            <CoinPill coins={coins} onAddCoins={onOpenRewards} />
          </div>
          <PauseCircleButton onClick={onPause} />
        </div>
      </div>

      {/* Bottom Perimeter Glossy Tool Dock (Compact responsive fit so ZERO buttons clip on mobile) */}
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-1 sm:gap-2">
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-2">
          {/* Free Hint */}
          <button
            type="button"
            onClick={onHint}
            title="Show Hint (H)"
            className="btn-candy-gold flex h-10 shrink-0 items-center gap-1 rounded-full px-2.5 font-display text-xs font-extrabold whitespace-nowrap sm:h-11 sm:px-4 sm:text-sm"
          >
            <Lightbulb className="h-4 w-4 stroke-[2.8]" />
            <span>
              {hint?.tier === 1
                ? 'Path'
                : hint?.tier === 2
                ? 'Shown'
                : 'Hint'}
            </span>
          </button>

          {/* Power-Up 1: Auto-Clear 1 Arrow (100 Coins) */}
          <button
            type="button"
            onClick={onAutoClear}
            disabled={remainingCount === 0}
            title={`Auto-Clear 1 Arrow (${AUTO_CLEAR_COST} Coins)`}
            className="btn-candy-green flex h-10 shrink-0 items-center gap-1 rounded-full px-2 font-display text-xs font-extrabold disabled:opacity-45 whitespace-nowrap sm:h-11 sm:px-3.5 sm:text-sm"
          >
            <Zap className="h-4 w-4 fill-current" />
            <span className="hidden md:inline">Zap</span>
            <span className="inline-flex items-center gap-0.5 rounded-full bg-black/15 px-1.5 py-0.5 font-mono-num text-[10px]">
              <GoldCoin size={11} />
              {AUTO_CLEAR_COST}
            </span>
          </button>

          {/* Power-Up 2: Mistake Shield (75 Coins) */}
          <button
            type="button"
            onClick={onActivateShield}
            disabled={shieldActive}
            title={
              shieldActive
                ? 'Shield Active — blocks 1 mistake'
                : `Activate Mistake Shield (${SHIELD_BOOSTER_COST} Coins)`
            }
            className={`flex h-10 shrink-0 items-center gap-1 rounded-full border-2 px-2 font-display text-xs font-extrabold shadow-[0_4px_0_rgba(12,118,200,0.2)] transition-transform active:scale-95 whitespace-nowrap sm:h-11 sm:px-3.5 sm:text-sm ${
              shieldActive
                ? 'border-[#38BDF8] bg-[#E0F2FE] text-[#0369A1]'
                : 'border-white bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white hover:brightness-105'
            }`}
          >
            <Shield className="h-4 w-4 stroke-[2.6]" />
            <span className="hidden md:inline">
              {shieldActive ? 'Shielded' : 'Shield'}
            </span>
            {!shieldActive && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-black/20 px-1.5 py-0.5 font-mono-num text-[10px]">
                <GoldCoin size={11} />
                {SHIELD_BOOSTER_COST}
              </span>
            )}
          </button>
        </div>

        {/* Right: Undo, Restart, Guide & Zoom (always 100% visible on mobile!) */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Z)"
            aria-label="Undo last move"
            className="btn-candy-sky flex h-10 w-10 shrink-0 items-center justify-center gap-1.5 rounded-full font-display text-sm font-bold disabled:opacity-45 whitespace-nowrap sm:h-11 sm:w-auto sm:px-3.5"
          >
            <Undo2 className="h-4 w-4 stroke-[2.8]" />
            <span className="hidden lg:inline">Undo</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            title="Restart (R)"
            aria-label="Restart level"
            className="btn-candy-purple flex h-10 w-10 shrink-0 items-center justify-center gap-1.5 rounded-full font-display text-sm font-bold whitespace-nowrap sm:h-11 sm:w-auto sm:px-3.5"
          >
            <RotateCcw className="h-4 w-4 stroke-[2.8]" />
            <span className="hidden lg:inline">Restart</span>
          </button>

          <button
            type="button"
            onClick={onToggleSightline}
            title="Toggle Guide Lines (G)"
            aria-label="Toggle guide lines"
            aria-pressed={showSightline}
            className={`flex h-10 w-10 shrink-0 items-center justify-center gap-1.5 rounded-full border-2 font-display text-sm font-bold shadow-[0_4px_0_rgba(12,118,200,0.2)] transition-colors whitespace-nowrap sm:h-11 sm:w-auto sm:px-3.5 ${
              showSightline
                ? 'border-[#00A854] bg-[#D9FFEB] text-[#094D2B]'
                : 'border-white bg-white/95 text-[#4A1C88] hover:bg-white'
            }`}
          >
            <Crosshair className="h-4 w-4 stroke-[2.6]" />
            <span className="hidden md:inline">Guide</span>
          </button>

          <div className="hidden items-center gap-1 rounded-full border-2 border-white bg-white/95 px-2 py-1 shadow-[0_4px_0_rgba(12,118,200,0.2)] sm:flex">
            <button
              type="button"
              onClick={onZoomOut}
              aria-label="Zoom out"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#4A1C88] hover:bg-[#EFF6FF]"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onResetZoom}
              className="font-display font-mono-num px-1 text-xs font-bold text-[#4A1C88]"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={onZoomIn}
              aria-label="Zoom in"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#4A1C88] hover:bg-[#EFF6FF]"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            {Math.abs(zoom - 1) > 0.05 && (
              <button
                type="button"
                onClick={onResetZoom}
                aria-label="Fit board"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#0284C7] hover:bg-[#EFF6FF]"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
