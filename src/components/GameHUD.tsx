import React from 'react';
import {
  Crosshair,
  Lightbulb,
  Maximize2,
  RotateCcw,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { GameMode, HintState, LevelData } from '../game/types';
import { BackCircleButton, CoinPill, PauseCircleButton } from './Chrome';
import { GlossyHeart } from './GameArt';

interface GameHUDProps {
  level: LevelData;
  gameMode: GameMode;
  remainingCount: number;
  totalCount: number;
  hearts: number;
  maxHearts: number;
  coins: number;
  canUndo: boolean;
  hint: HintState | null;
  showSightline: boolean;
  zoom: number;
  onBack: () => void;
  onPause: () => void;
  onOpenRewards: () => void;
  onHint: () => void;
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
  coins,
  canUndo,
  hint,
  showSightline,
  zoom,
  onBack,
  onPause,
  onOpenRewards,
  onHint,
  onUndo,
  onRestart,
  onToggleSightline,
  onZoomIn,
  onZoomOut,
  onResetZoom,
}) => {
  const clearedCount = totalCount - remainingCount;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Perimeter Casual HUD Bar */}
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-2">
        {/* Left: Back Button + Level Label */}
        <div className="pointer-events-auto flex items-center gap-2.5">
          <BackCircleButton onClick={onBack} label="Back to Journey" />
          <div className="flex flex-col rounded-2xl border-2 border-white/85 bg-white/95 px-3.5 py-1 shadow-[0_4px_0_rgba(12,118,200,0.2)]">
            <span className="font-display text-sm font-extrabold leading-tight text-[#4A1C88] whitespace-nowrap">
              {level.isDaily
                ? 'Daily Challenge'
                : level.isEndless
                ? level.name
                : `Level ${level.levelNumber}`}
              {gameMode === 'bird_escape' ? ' · Birds' : ''}
            </span>
            <span className="font-mono-num text-[11px] font-bold text-[#0284C7]">
              {clearedCount}/{totalCount} cleared
            </span>
          </div>
        </div>

        {/* Center: 3 Glossy Pink Hearts + Numeric Count */}
        <div
          className="pointer-events-auto flex items-center gap-1.5 rounded-full border-2 border-white bg-white/95 px-3 py-1.5 shadow-[0_4px_0_rgba(12,118,200,0.2)]"
          aria-label={`${hearts} of ${maxHearts} lives remaining`}
        >
          {Array.from({ length: maxHearts }).map((_, idx) => (
            <GlossyHeart
              key={idx}
              filled={idx < hearts}
              size={24}
              className="transition-transform duration-150"
            />
          ))}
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

      {/* Bottom Perimeter Glossy Tool Dock (Never occludes board) */}
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onHint}
            title="Show Hint (H)"
            className="btn-candy-gold flex h-11 items-center gap-1.5 rounded-full px-4 font-display text-sm font-extrabold whitespace-nowrap"
          >
            <Lightbulb className="h-4 w-4 stroke-[2.8]" />
            <span>
              {hint?.tier === 1
                ? 'Show Path'
                : hint?.tier === 2
                ? 'Path Shown'
                : 'Hint'}
            </span>
          </button>

          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Z)"
            className="btn-candy-sky flex h-11 items-center gap-1.5 rounded-full px-3.5 font-display text-sm font-bold disabled:opacity-45 whitespace-nowrap"
          >
            <Undo2 className="h-4 w-4 stroke-[2.8]" />
            <span className="hidden sm:inline">Undo</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            title="Restart (R)"
            className="btn-candy-purple flex h-11 items-center gap-1.5 rounded-full px-3.5 font-display text-sm font-bold whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4 stroke-[2.8]" />
            <span className="hidden sm:inline">Restart</span>
          </button>
        </div>

        {/* Right: Sightline & Zoom */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSightline}
            title="Toggle Guide Lines (G)"
            aria-pressed={showSightline}
            className={`flex h-11 items-center gap-1.5 rounded-full border-2 px-3.5 font-display text-sm font-bold shadow-[0_4px_0_rgba(12,118,200,0.2)] transition-colors whitespace-nowrap ${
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
