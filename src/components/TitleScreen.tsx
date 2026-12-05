import React from 'react';
import { Grid3X3, Infinity as InfinityIcon, Play, Volume2, VolumeX } from 'lucide-react';
import { LEVEL_CONFIGS } from '../game/generator';
import { SavedProgress } from '../game/types';

interface TitleScreenProps {
  progress: SavedProgress;
  onStartPrimary: () => void;
  onOpenLevels: () => void;
  onStartEndless: (size: 'small' | 'medium' | 'large') => void;
  onToggleMute: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  progress,
  onStartPrimary,
  onOpenLevels,
  onStartEndless,
  onToggleMute,
}) => {
  const completedCount = Object.values(progress.levels).filter(
    (l) => l.completed
  ).length;
  const totalStars = Object.values(progress.levels).reduce(
    (sum, l) => sum + (l.bestStars || 0),
    0
  );
  const nextLevel = Math.min(
    LEVEL_CONFIGS.length,
    Math.max(1, progress.highestUnlocked)
  );
  const hasProgress = completedCount > 0;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-6 md:p-10">
      {/* Top quiet utility bar */}
      <div className="flex items-center justify-between">
        <div className="pointer-events-auto flex items-center gap-3 text-xs font-medium text-[#526071]">
          <span className="font-mono-num">
            {completedCount}/{LEVEL_CONFIGS.length} Levels
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">
            {totalStars}/{LEVEL_CONFIGS.length * 3} Stars
          </span>
          {progress.endlessSolved > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                {progress.endlessSolved} Endless Cleared
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={progress.muted ? 'Unmute audio' : 'Mute audio'}
          className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#D8E0EA] bg-white text-[#1C2534] shadow-xs transition-colors hover:border-[#94A3B8] hover:bg-[#F8FAFC]"
        >
          {progress.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      {/* Main focal title lockup anchored left on desktop over calm negative space */}
      <div className="my-auto flex w-full max-w-md flex-col items-start lg:ml-6">
        <div className="pointer-events-auto w-full rounded-2xl border border-[#DCE3EC] bg-white/95 p-7 shadow-[0_14px_38px_-14px_rgba(15,23,42,0.12)] md:p-8">
          {/* Bespoke inline SVG emblem + typographic lockup */}
          <div className="mb-6 flex items-center gap-4">
            <svg
              width="52"
              height="52"
              viewBox="0 0 52 52"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect
                x="1"
                y="1"
                width="50"
                height="50"
                rx="13"
                fill="#F8FAFC"
                stroke="#DDE3EC"
                strokeWidth="1.5"
              />
              {/* Interlocking bent blue escape arrow */}
              <path
                d="M14 35V20C14 17.7909 15.7909 16 18 16H34"
                stroke="#2357B8"
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M39.5 16L31 11.2L32.8 16L31 20.8L39.5 16Z"
                fill="#2357B8"
              />
              {/* Secondary obsidian arrow pointing down */}
              <path
                d="M25 26H33C34.6569 26 36 27.3431 36 29V35"
                stroke="#1C2534"
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M36 41L31.2 32.5L36 34.3L40.8 32.5L36 41Z"
                fill="#1C2534"
              />
              {/* Subtle drafting grid dots */}
              <circle cx="24" cy="36" r="1.8" fill="#CBD5E1" />
              <circle cx="24" cy="16" r="1.4" fill="#FFFFFF" opacity="0.7" />
            </svg>

            <div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#141B24] leading-none">
                Arrow Escape
              </h1>
              <p className="mt-1.5 text-sm font-medium text-[#526071]">
                Spatial Unspooling Logic Puzzle
              </p>
            </div>
          </div>

          <p className="mb-6 text-sm leading-relaxed text-[#475569]">
            Clear every arrow from the drafting board. Tap any arrow with an
            unobstructed path ahead to glide it out—avoid colliding with
            blocking arrows or you lose a heart.
          </p>

          {/* Primary Start CTA */}
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={onStartPrimary}
              className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-[#1C2534] px-5 text-sm font-semibold text-white transition-transform duration-150 hover:bg-[#0F172A] active:scale-[0.985] whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>
                {hasProgress ? `Continue Level ${nextLevel}` : 'Start Level 1'}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onOpenLevels}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#D8E0EA] bg-white px-4 text-sm font-medium text-[#1C2534] transition-colors hover:border-[#94A3B8] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
              >
                <Grid3X3 className="h-4 w-4 text-[#526071]" />
                <span>Levels</span>
              </button>

              <button
                type="button"
                onClick={() => onStartEndless('medium')}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#D8E0EA] bg-white px-4 text-sm font-medium text-[#1C2534] transition-colors hover:border-[#94A3B8] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
              >
                <InfinityIcon className="h-4 w-4 text-[#2357B8]" />
                <span>Endless</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Single flat control-hint line at bottom */}
      <div className="flex items-center justify-between text-xs text-[#64748B]">
        <p className="truncate">
          Click Arrow to Escape · Enter Start · H Hint · Z Undo · R Restart · Esc Pause
        </p>
      </div>
    </div>
  );
};
