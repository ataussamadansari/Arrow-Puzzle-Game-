import React, { useMemo, useState } from 'react';
import { Check, Flame, Play, Shuffle, Skull, Sparkles } from 'lucide-react';
import {
  buildMask,
  HARD_SHAPED_CHALLENGES,
  HARD_SHAPED_REWARD,
} from '../game/generator';
import { BoardShape } from '../game/types';
import { BackCircleButton, CoinPill } from './Chrome';
import { GoldCoin } from './GameArt';

const STORAGE_KEY = 'arrow_escape_hard_shaped_v1';

export function loadCompletedShapedIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === 'string');
  } catch {
    return [];
  }
}

export function saveCompletedShapedIds(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Ignore storage errors
  }
}

const ShapeSilhouetteThumb: React.FC<{
  shape: BoardShape;
  accent: string;
  isExtreme: boolean;
}> = ({ shape, accent, isExtreme }) => {
  const dim = 11;
  const mask = useMemo(() => buildMask(dim, dim, shape), [shape]);
  const cell = 6;
  const pad = 5;
  const size = dim * cell + pad * 2;

  return (
    <div
      className={`relative flex h-24 w-full items-center justify-center overflow-hidden ${
        isExtreme
          ? 'bg-gradient-to-br from-[#1F102E] via-[#3B0F2E] to-[#1E1B4B]'
          : 'bg-gradient-to-br from-[#F5F3FF] via-[#EEF2FF] to-[#E0F2FE]'
      }`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="drop-shadow-sm"
        aria-hidden="true"
      >
        {mask.map((row, y) =>
          row.map((active, x) =>
            active ? (
              <rect
                key={`${x}-${y}`}
                x={pad + x * cell + 0.6}
                y={pad + y * cell + 0.6}
                width={cell - 1.2}
                height={cell - 1.2}
                rx={1.5}
                fill={accent}
                fillOpacity={isExtreme ? 0.92 : 0.88}
              />
            ) : null
          )
        )}
      </svg>
    </div>
  );
};

interface HardShapedScreenProps {
  coins: number;
  completedIds: string[];
  onPlayShaped: (shape: BoardShape, difficulty: 'hard' | 'extreme') => void;
  onPlayRandom: (difficulty: 'hard' | 'extreme') => void;
  onOpenRewards: () => void;
  onBack: () => void;
}

export const HardShapedScreen: React.FC<HardShapedScreenProps> = ({
  coins,
  completedIds,
  onPlayShaped,
  onPlayRandom,
  onOpenRewards,
  onBack,
}) => {
  const [difficulty, setDifficulty] = useState<'hard' | 'extreme'>('hard');
  const isExtreme = difficulty === 'extreme';
  const rewardCoins = HARD_SHAPED_REWARD[difficulty];
  const clearedForTier = HARD_SHAPED_CHALLENGES.filter((c) =>
    completedIds.includes(`${c.shape}_${difficulty}`)
  ).length;

  return (
    <div className="relative z-10 flex min-h-0 w-full flex-1 flex-col items-center overflow-hidden px-3 pb-3 pt-3 sm:px-4 sm:pb-4">
      {/* Top Bar */}
      <div className="mb-2.5 flex w-full max-w-md shrink-0 items-center justify-between">
        <BackCircleButton onClick={onBack} label="Back to Home" />
        <CoinPill coins={coins} onAddCoins={onOpenRewards} />
      </div>

      {/* Main Glossy Panel */}
      <div className="card-glossy relative flex min-h-0 w-full max-w-md flex-1 flex-col overflow-hidden rounded-[30px]">
        {/* Header */}
        <div
          className={`flex shrink-0 items-center justify-between px-4 pb-3 pt-3.5 shadow-[inset_0_3px_2px_rgba(255,255,255,0.4)] ${
            isExtreme
              ? 'bg-gradient-to-b from-[#F43F5E] via-[#DC2626] to-[#991B1B]'
              : 'bg-gradient-to-b from-[#9333EA] via-[#7C3AED] to-[#5B21B6]'
          }`}
        >
          <div className="flex items-center gap-2">
            {isExtreme ? (
              <Skull className="h-5 w-5 text-[#FDE047]" />
            ) : (
              <Flame className="h-5 w-5 fill-[#FDE047] text-[#FDE047]" />
            )}
            <div className="text-left">
              <h1 className="font-display text-lg font-extrabold leading-tight text-white sm:text-xl">
                Hard &amp; Shaped
              </h1>
              <p className="text-[11px] font-bold text-white/85">
                {clearedForTier}/{HARD_SHAPED_CHALLENGES.length} {difficulty}{' '}
                shapes cleared
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-1 font-display font-mono-num text-xs font-extrabold text-[#FDE047]">
            <GoldCoin size={14} />+{rewardCoins}
          </span>
        </div>

        {/* Difficulty Switcher (Fixed) */}
        <div className="shrink-0 px-3.5 pb-2.5 pt-3 sm:px-5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDifficulty('hard')}
              className={`flex h-10 items-center justify-center gap-1.5 rounded-full font-display text-xs font-extrabold transition-transform sm:text-sm ${
                !isExtreme
                  ? 'btn-candy-purple !border-2'
                  : 'border-2 border-[#DDD6FE] bg-[#F5F3FF] text-[#5B21B6]'
              }`}
            >
              <Flame className="h-4 w-4" />
              <span>Hard (10×10)</span>
            </button>

            <button
              type="button"
              onClick={() => setDifficulty('extreme')}
              className={`flex h-10 items-center justify-center gap-1.5 rounded-full font-display text-xs font-extrabold transition-transform sm:text-sm ${
                isExtreme
                  ? 'border-2 border-white bg-gradient-to-b from-[#FB7185] via-[#E11D48] to-[#9F1239] text-white shadow-[0_3px_0_#881337]'
                  : 'border-2 border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]'
              }`}
            >
              <Skull className="h-4 w-4" />
              <span>Extreme (12×12)</span>
            </button>
          </div>
          <p className="mt-1.5 text-center text-[11px] font-bold text-[#64748B]">
            {isExtreme
              ? 'Deep multi-layer interlocking snakes · 100% solvable · +250 coins'
              : 'Tight shaped boards with dense interlocks · 100% solvable · +150 coins'}
          </p>
        </div>

        {/* Scrollable 12-Shape Grid */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pb-4 pt-1 sm:px-5">
          <div className="grid grid-cols-2 gap-2.5">
            {HARD_SHAPED_CHALLENGES.map((spec) => {
              const cleared = completedIds.includes(
                `${spec.shape}_${difficulty}`
              );
              return (
                <button
                  key={spec.id}
                  type="button"
                  onClick={() => onPlayShaped(spec.shape, difficulty)}
                  className={`group relative flex flex-col overflow-hidden rounded-2xl border-[3px] bg-white text-left transition-transform hover:scale-[1.02] active:scale-[0.98] ${
                    cleared
                      ? 'border-[#34D399] shadow-[0_6px_14px_rgba(16,185,129,0.18)]'
                      : isExtreme
                      ? 'border-[#FDA4AF]'
                      : 'border-[#DDD6FE]'
                  }`}
                >
                  {/* Top Badges */}
                  <span
                    className={`absolute left-2 top-2 z-10 rounded-full px-2 py-0.5 font-display text-[9px] font-extrabold uppercase tracking-wide text-white shadow-xs ${
                      isExtreme ? 'bg-[#E11D48]' : 'bg-[#7C3AED]'
                    }`}
                  >
                    {isExtreme ? 'EXTREME' : 'HARD'}
                  </span>

                  {cleared && (
                    <span className="absolute right-2 top-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#10B981] text-white shadow">
                      <Check className="h-3.5 w-3.5 stroke-[3.5]" />
                    </span>
                  )}

                  <ShapeSilhouetteThumb
                    shape={spec.shape}
                    accent={spec.accent}
                    isExtreme={isExtreme}
                  />

                  <div className="flex flex-1 flex-col p-2.5">
                    <p className="font-display text-sm font-extrabold leading-tight text-[#1E1B4B]">
                      {spec.title}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] font-bold text-[#64748B]">
                      {spec.subtitle}
                    </p>

                    <div
                      className={`mt-2 flex h-7 w-full items-center justify-center gap-1 rounded-full font-display text-[11px] font-extrabold ${
                        cleared
                          ? 'bg-[#DCFCE7] text-[#166534]'
                          : isExtreme
                          ? 'bg-[#FFE4E6] text-[#9F1239] group-hover:bg-[#FECDD3]'
                          : 'bg-[#EDE9FE] text-[#5B21B6] group-hover:bg-[#DDD6FE]'
                      }`}
                    >
                      <Play className="h-3 w-3 fill-current" />
                      <span>{cleared ? 'Replay' : 'Play'}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sticky Footer: Random Hard / Extreme Shape CTA */}
        <div className="flex shrink-0 items-center justify-center border-t border-[#ECE4FA] bg-white/95 px-4 py-3 backdrop-blur-xs">
          <button
            type="button"
            onClick={() => onPlayRandom(difficulty)}
            className="btn-candy-gold flex h-11 w-full max-w-[270px] items-center justify-center gap-2 rounded-full font-display text-base font-extrabold sm:h-12"
          >
            <Shuffle className="h-4 w-4 stroke-[2.8]" />
            <span>
              Random {isExtreme ? 'Extreme' : 'Hard'} Shape
            </span>
            <Sparkles className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
