import React from 'react';
import {
  ArrowRight,
  Check,
  Grid3X3,
  Home,
  Infinity as InfinityIcon,
  Play,
  RotateCcw,
  Star,
  X,
} from 'lucide-react';
import { LEVEL_CONFIGS } from '../game/generator';
import { ChapterName, LevelData, SavedProgress } from '../game/types';

/* -------------------------------------------------------------------------- */
/* Pause Modal                                                                */
/* -------------------------------------------------------------------------- */

interface PauseModalProps {
  level: LevelData;
  onResume: () => void;
  onRestart: () => void;
  onOpenLevels: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  level,
  onResume,
  onRestart,
  onOpenLevels,
  onReturnTitle,
}) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F172A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#DCE3EC] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-[#64748B]">
              {level.isEndless ? 'Endless Mode' : level.chapter}
            </p>
            <h2
              id="pause-title"
              className="mt-0.5 font-display text-2xl font-bold text-[#141B24]"
            >
              Game Paused
            </h2>
          </div>
          <button
            type="button"
            onClick={onResume}
            aria-label="Resume game"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#141B24]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1C2534] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0F172A] whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Resume</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#D8E0EA] bg-white px-4 text-sm font-medium text-[#1C2534] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4 text-[#475569]" />
            <span>Restart Board</span>
          </button>

          <button
            type="button"
            onClick={onOpenLevels}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#D8E0EA] bg-white px-4 text-sm font-medium text-[#1C2534] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap"
          >
            <Grid3X3 className="h-4 w-4 text-[#475569]" />
            <span>Select Level</span>
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium text-[#526071] transition-colors hover:bg-[#F1F5F9] hover:text-[#141B24] whitespace-nowrap"
          >
            <Home className="h-4 w-4" />
            <span>Title Screen</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Victory Modal                                                              */
/* -------------------------------------------------------------------------- */

interface VictoryModalProps {
  level: LevelData;
  heartsRemaining: number;
  movesCount: number;
  hintsUsed: number;
  hasNextLevel: boolean;
  onNextLevel: () => void;
  onReplay: () => void;
  onOpenLevels: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  level,
  heartsRemaining,
  movesCount,
  hintsUsed,
  hasNextLevel,
  onNextLevel,
  onReplay,
  onOpenLevels,
}) => {
  const stars = Math.max(1, Math.min(3, heartsRemaining));

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F172A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#DCE3EC] bg-white p-7 text-center shadow-xl">
        <p className="text-xs font-medium text-[#059669]">
          {level.isEndless
            ? `${level.name} Cleared`
            : `Level ${String(level.levelNumber).padStart(2, '0')} · ${level.name}`}
        </p>

        <h2
          id="victory-title"
          className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#141B24]"
        >
          Board Cleared
        </h2>

        {/* Star rating display */}
        <div
          className="my-5 flex items-center justify-center gap-2"
          aria-label={`Earned ${stars} out of 3 stars`}
        >
          {[1, 2, 3].map((idx) => {
            const active = idx <= stars;
            return (
              <Star
                key={idx}
                className={`h-8 w-8 transition-transform ${
                  active
                    ? 'fill-[#F59E0B] text-[#D97706]'
                    : 'fill-transparent text-[#CBD5E1]'
                }`}
              />
            );
          })}
        </div>

        {/* Unboxed tabular stats strip */}
        <div className="mb-6 flex items-center justify-center gap-3 border-y border-[#E2E8F0] py-3 text-xs text-[#526071]">
          <span className="font-mono-num">{movesCount} Moves</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">{heartsRemaining}/3 Hearts</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">
            {hintsUsed} {hintsUsed === 1 ? 'Hint' : 'Hints'}
          </span>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onNextLevel}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1C2534] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0F172A] whitespace-nowrap"
          >
            <span>
              {level.isEndless
                ? 'Next Endless Board'
                : hasNextLevel
                ? `Next Level (${level.levelNumber + 1})`
                : 'Play Endless Mode'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#D8E0EA] bg-white px-4 text-sm font-medium text-[#1C2534] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4 text-[#475569]" />
              <span>Replay</span>
            </button>

            <button
              type="button"
              onClick={onOpenLevels}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#D8E0EA] bg-white px-4 text-sm font-medium text-[#1C2534] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              <Grid3X3 className="h-4 w-4 text-[#475569]" />
              <span>Levels</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Game Over Modal                                                            */
/* -------------------------------------------------------------------------- */

interface GameOverModalProps {
  level: LevelData;
  remainingCount: number;
  onRetry: () => void;
  onOpenLevels: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  level,
  remainingCount,
  onRetry,
  onOpenLevels,
}) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F172A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#DCE3EC] bg-white p-7 text-center shadow-xl">
        <p className="text-xs font-medium text-[#DC2626]">
          0/3 Hearts Remaining
        </p>

        <h2
          id="gameover-title"
          className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#141B24]"
        >
          Path Blocked
        </h2>

        <p className="mt-3 text-sm text-[#475569]">
          <span className="font-mono-num font-semibold text-[#141B24]">
            {remainingCount}
          </span>{' '}
          {remainingCount === 1 ? 'arrow' : 'arrows'} remained on{' '}
          {level.isEndless ? level.name : `Level ${level.levelNumber}`}. Look
          for outer arrowheads facing an open edge first.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1C2534] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0F172A] whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Try Again</span>
          </button>

          <button
            type="button"
            onClick={onOpenLevels}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#D8E0EA] bg-white px-4 text-sm font-medium text-[#1C2534] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap"
          >
            <Grid3X3 className="h-4 w-4 text-[#475569]" />
            <span>Select Level</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Level Select Modal                                                         */
/* -------------------------------------------------------------------------- */

interface LevelSelectModalProps {
  progress: SavedProgress;
  currentLevelNumber: number | null;
  onSelectLevel: (levelNumber: number) => void;
  onSelectEndless: (size: 'small' | 'medium' | 'large') => void;
  onClose: () => void;
}

const CHAPTERS: ChapterName[] = [
  'First Vectors',
  'Interlock',
  'Labyrinth',
  'Masterwork',
];

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  progress,
  currentLevelNumber,
  onSelectLevel,
  onSelectEndless,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F172A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="levels-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border border-[#DCE3EC] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
          <div>
            <h2
              id="levels-title"
              className="font-display text-xl font-bold text-[#141B24]"
            >
              Select Puzzle
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              24 deterministic spatial boards · Every board verified solvable
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close level selector"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#141B24]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Chapters */}
        <div className="overflow-y-auto px-6 py-5">
          {/* Endless Mode Bar */}
          <div className="mb-6 flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2357B8]">
                <InfinityIcon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-[#141B24]">
                  Endless Generator
                </h3>
                <p className="text-xs text-[#526071]">
                  Freshly generated solvable boards on demand
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'small', label: '6×6' },
                  { id: 'medium', label: '8×8' },
                  { id: 'large', label: '10×10' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectEndless(opt.id)}
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-[#D8E0EA] bg-white px-3 font-mono-num text-xs font-semibold text-[#1C2534] transition-colors hover:border-[#2357B8] hover:text-[#2357B8] whitespace-nowrap"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-6">
            {CHAPTERS.map((chapter, chapterIdx) => {
              const items = LEVEL_CONFIGS.filter((c) => c.chapter === chapter);
              return (
                <section key={chapter}>
                  <div className="mb-2.5 flex items-baseline justify-between">
                    <h3 className="font-display text-sm font-bold text-[#141B24]">
                      0{chapterIdx + 1}. {chapter}
                    </h3>
                    <span className="font-mono-num text-xs text-[#64748B]">
                      {items[0].width}×{items[0].height}–
                      {items[items.length - 1].width}×
                      {items[items.length - 1].height}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {items.map((cfg) => {
                      const rec = progress.levels[cfg.levelNumber];
                      const isCurrent = currentLevelNumber === cfg.levelNumber;
                      return (
                        <button
                          key={cfg.levelNumber}
                          type="button"
                          onClick={() => onSelectLevel(cfg.levelNumber)}
                          className={`group flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                            isCurrent
                              ? 'border-[#2357B8] bg-[#EFF6FF]/60'
                              : rec?.completed
                              ? 'border-[#CBD5E1] bg-white hover:border-[#94A3B8]'
                              : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8]'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between">
                            <span className="font-mono-num text-xs font-semibold text-[#64748B]">
                              {String(cfg.levelNumber).padStart(2, '0')}
                            </span>
                            {rec?.completed ? (
                              <div
                                className="flex items-center gap-0.5"
                                aria-label={`${rec.bestStars} stars`}
                              >
                                {[1, 2, 3].map((s) => (
                                  <Star
                                    key={s}
                                    className={`h-3.5 w-3.5 ${
                                      s <= rec.bestStars
                                        ? 'fill-[#F59E0B] text-[#D97706]'
                                        : 'text-[#E2E8F0]'
                                    }`}
                                  />
                                ))}
                              </div>
                            ) : (
                              <span className="font-mono-num text-[11px] text-[#94A3B8]">
                                {cfg.width}×{cfg.height}
                              </span>
                            )}
                          </div>
                          <div className="mt-1.5 flex w-full items-center justify-between gap-1">
                            <span className="truncate text-sm font-semibold text-[#141B24] group-hover:text-[#2357B8]">
                              {cfg.name}
                            </span>
                            {rec?.completed && (
                              <Check className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
