import React from 'react';
import {
  Crosshair,
  Lightbulb,
  Maximize2,
  Palette,
  Pause,
  RotateCcw,
  Undo2,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { HintState, InkMode, LevelData } from '../game/types';

interface GameHUDProps {
  level: LevelData;
  remainingCount: number;
  totalCount: number;
  hearts: number;
  maxHearts: number;
  canUndo: boolean;
  hint: HintState | null;
  showSightline: boolean;
  inkMode: InkMode;
  muted: boolean;
  zoom: number;
  onHint: () => void;
  onUndo: () => void;
  onRestart: () => void;
  onToggleSightline: () => void;
  onToggleInkMode: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onNewEndless?: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  level,
  remainingCount,
  totalCount,
  hearts,
  maxHearts,
  canUndo,
  hint,
  showSightline,
  inkMode,
  muted,
  zoom,
  onHint,
  onUndo,
  onRestart,
  onToggleSightline,
  onToggleInkMode,
  onToggleMute,
  onPause,
  onZoomIn,
  onZoomOut,
  onResetZoom,
}) => {
  const clearedCount = totalCount - remainingCount;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Perimeter HUD Bar */}
      <div className="flex items-center justify-between gap-3">
        {/* Left: Level Identity & Unboxed Progress Metadata */}
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-2 shadow-xs">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-bold text-[#141B24] whitespace-nowrap">
                {level.isEndless
                  ? level.name
                  : `Level ${String(level.levelNumber).padStart(2, '0')}`}
              </span>
              {!level.isEndless && (
                <>
                  <span className="text-[#CBD5E1]" aria-hidden="true">
                    ·
                  </span>
                  <span className="hidden text-sm font-medium text-[#475569] sm:inline whitespace-nowrap">
                    {level.name}
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-[#64748B]">
              <span className="font-mono-num">
                {clearedCount}/{totalCount} cleared
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                {level.width}×{level.height}
              </span>
            </div>
          </div>
        </div>

        {/* Center: Hearts Meter (SVG + Explicit Tabular Count) */}
        <div
          className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-2.5 shadow-xs"
          aria-label={`${hearts} of ${maxHearts} hearts remaining`}
        >
          <div className="flex items-center gap-1.5">
            {Array.from({ length: maxHearts }).map((_, idx) => {
              const filled = idx < hearts;
              return (
                <svg
                  key={idx}
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill={filled ? '#DC2626' : 'none'}
                  stroke={filled ? '#DC2626' : '#CBD5E1'}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="transition-transform duration-150"
                  style={{ transform: filled ? 'scale(1)' : 'scale(0.88)' }}
                  aria-hidden="true"
                >
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                </svg>
              );
            })}
          </div>
          <span className="font-mono-num text-xs font-semibold text-[#334155]">
            {hearts}/{maxHearts}
          </span>
        </div>

        {/* Right: Audio & Pause Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title="Mute (M)"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE3EC] bg-white text-[#334155] shadow-xs transition-colors hover:border-[#94A3B8] hover:text-[#141B24]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            title="Pause (Esc)"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#DCE3EC] bg-white px-3.5 text-sm font-medium text-[#141B24] shadow-xs transition-colors hover:border-[#94A3B8] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
          >
            <Pause className="h-4 w-4" />
            <span className="hidden sm:inline">Menu</span>
          </button>
        </div>
      </div>

      {/* Bottom Perimeter Action Dock */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Left: Primary Puzzle Tools */}
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-[#DCE3EC] bg-white p-1.5 shadow-xs">
          <button
            type="button"
            onClick={onHint}
            title="Show Hint (H)"
            className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              hint
                ? 'bg-[#FEF3C7] text-[#92400E]'
                : 'text-[#1C2534] hover:bg-[#F1F5F9]'
            }`}
          >
            <Lightbulb className="h-4 w-4 text-[#D97706]" />
            <span>
              {hint?.tier === 1 ? 'Show Path' : hint?.tier === 2 ? 'Path Shown' : 'Hint'}
            </span>
          </button>

          <div className="h-5 w-px bg-[#E2E8F0]" aria-hidden="true" />

          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo Last Escape (Z)"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-[#1C2534] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Undo2 className="h-4 w-4 text-[#475569]" />
            <span className="hidden sm:inline">Undo</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            title="Restart Level (R)"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-[#1C2534] transition-colors hover:bg-[#F1F5F9] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-4 w-4 text-[#475569]" />
            <span className="hidden sm:inline">Restart</span>
          </button>
        </div>

        {/* Right: Drafting Aids & Camera Zoom */}
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-[#DCE3EC] bg-white p-1.5 shadow-xs">
          <button
            type="button"
            onClick={onToggleSightline}
            title="Toggle Drafting Sightline (G)"
            aria-pressed={showSightline}
            className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              showSightline
                ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#1C2534]'
            }`}
          >
            <Crosshair className="h-4 w-4" />
            <span className="hidden md:inline">Sightline</span>
          </button>

          <button
            type="button"
            onClick={onToggleInkMode}
            title="Switch Ink Palette"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#1C2534] whitespace-nowrap shrink-0"
          >
            <Palette className="h-4 w-4" />
            <span className="hidden md:inline">
              {inkMode === 'swiss' ? 'Color Ink' : 'Mono Ink'}
            </span>
          </button>

          <div className="hidden h-5 w-px bg-[#E2E8F0] sm:block" aria-hidden="true" />

          <div className="hidden items-center gap-0.5 sm:flex">
            <button
              type="button"
              onClick={onZoomOut}
              aria-label="Zoom out"
              title="Zoom Out (-)"
              className="inline-flex h-10 w-9 items-center justify-center rounded-lg text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#141B24]"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onResetZoom}
              title="Fit Board (0)"
              className="inline-flex h-10 items-center justify-center rounded-lg px-2 font-mono-num text-xs font-medium text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#141B24]"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={onZoomIn}
              aria-label="Zoom in"
              title="Zoom In (+)"
              className="inline-flex h-10 w-9 items-center justify-center rounded-lg text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#141B24]"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            {Math.abs(zoom - 1) > 0.05 && (
              <button
                type="button"
                onClick={onResetZoom}
                aria-label="Reset zoom and pan"
                title="Reset View"
                className="inline-flex h-10 w-9 items-center justify-center rounded-lg text-[#2357B8] transition-colors hover:bg-[#EFF6FF]"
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
