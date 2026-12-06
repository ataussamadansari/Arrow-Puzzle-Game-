import React, { useEffect, useRef } from 'react';
import { Crown, Flame, Lock, Play, Trophy } from 'lucide-react';
import {
  BOARD_SHAPE_LABELS,
  getCampaignLevelMeta,
} from '../game/generator';
import { getBossTierForLevel } from '../game/streak';
import { SavedProgress } from '../game/types';
import { BackCircleButton, PinkRibbon } from './Chrome';
import { GlossyStar } from './GameArt';

interface JourneyScreenProps {
  progress: SavedProgress;
  onSelectLevel: (levelNumber: number) => void;
  onOpenLeaderboard: () => void;
  onBack: () => void;
}

/** S-curve horizontal offsets (%) matching the winding Journey path */
const X_PATTERN = [26, 68, 46, 22, 48, 68, 30, 62];

export const JourneyScreen: React.FC<JourneyScreenProps> = ({
  progress,
  onSelectLevel,
  onOpenLeaderboard,
  onBack,
}) => {
  const currentLevel = Math.max(1, progress.highestUnlocked);
  const currentRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);

  // Infinite Journey Window: always shows at least 12 levels ahead of your current unlocked frontier!
  const maxVisibleLevel = Math.max(24, currentLevel + 12);
  // Keep DOM crisp even at very high levels (e.g., Level 500+) by showing a generous 60-level rolling window around current
  const minVisibleLevel = Math.max(1, maxVisibleLevel - 59);
  const levelNumbers: number[] = [];
  for (let n = minVisibleLevel; n <= maxVisibleLevel; n++) {
    levelNumbers.push(n);
  }

  const stepY = 114;
  const totalHeight = levelNumbers.length * stepY + 130;
  const nodes = levelNumbers.map((levelNum, idx) => {
    const xPct = X_PATTERN[(levelNum - 1) % X_PATTERN.length];
    const yPx = totalHeight - 84 - idx * stepY;
    const meta = getCampaignLevelMeta(levelNum);
    return {
      levelNumber: levelNum,
      name: meta.name,
      shape: meta.shape,
      difficulty: meta.difficulty,
      xPct,
      yPx,
    };
  });

  const pathWidth = 360;
  const pathPoints = nodes.map((n) => ({
    x: (n.xPct / 100) * pathWidth,
    y: n.yPx,
  }));

  let svgPathD = '';
  if (pathPoints.length > 0) {
    svgPathD = `M ${pathPoints[0].x} ${pathPoints[0].y}`;
    for (let i = 1; i < pathPoints.length; i++) {
      const prev = pathPoints[i - 1];
      const curr = pathPoints[i];
      const midX = (prev.x + curr.x) / 2;
      const midY = (prev.y + curr.y) / 2;
      svgPathD += ` Q ${prev.x} ${midY}, ${midX} ${midY} T ${curr.x} ${curr.y}`;
    }
  }

  return (
    <div className="relative z-10 flex min-h-0 w-full flex-1 flex-col items-center">
      {/* Top Header with Back Circle + Curved Magenta Journey Ribbon + Leaderboard Shortcut */}
      <div className="relative flex w-full max-w-md items-center justify-center px-5 pb-2 pt-4">
        <div className="absolute left-5 top-4">
          <BackCircleButton onClick={onBack} label="Back to Home" />
        </div>
        <PinkRibbon title="Journey ∞" compact />
        <button
          type="button"
          onClick={onOpenLeaderboard}
          aria-label="Open Leaderboard"
          className="btn-circle-glossy absolute right-5 top-4 inline-flex h-11 w-11 items-center justify-center rounded-full text-[#D97706] hover:scale-105"
        >
          <Trophy className="h-5 w-5 stroke-[2.6]" />
        </button>
      </div>

      {/* Scrollable Winding Path Stage */}
      <div className="no-scrollbar relative w-full max-w-[380px] flex-1 overflow-y-auto px-2 pb-28 pt-2">
        <div
          className="relative mx-auto w-[360px]"
          style={{ height: `${totalHeight}px` }}
        >
          {/* Winding 3D Cream-Peach Path SVG */}
          <svg
            width={pathWidth}
            height={totalHeight}
            viewBox={`0 0 ${pathWidth} ${totalHeight}`}
            fill="none"
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            <path
              d={svgPathD}
              stroke="rgba(0, 72, 150, 0.18)"
              strokeWidth="40"
              strokeLinecap="round"
              strokeLinejoin="round"
              transform="translate(0, 8)"
            />
            <path
              d={svgPathD}
              stroke="#E6C3A5"
              strokeWidth="36"
              strokeLinecap="round"
              strokeLinejoin="round"
              transform="translate(0, 4)"
            />
            <path
              d={svgPathD}
              stroke="#FCE7D6"
              strokeWidth="32"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {/* Interactive 3D Level Pedestals */}
          {nodes.map(({ levelNumber, name, shape, difficulty, xPct, yPx }) => {
            const rec = progress.levels[levelNumber];
            const isCompleted = Boolean(rec?.completed);
            const isCurrent = levelNumber === currentLevel;
            // Strict progression: ONLY levels <= highestUnlocked are unlocked; next levels remain locked
            const isLocked = levelNumber > progress.highestUnlocked;
            const earnedStars = rec?.bestStars ?? 0;
            const bossTier = getBossTierForLevel(levelNumber);
            const isBoss = bossTier !== null;
            const isSuperBoss = bossTier === 'super';
            const isExtreme = difficulty === 'extreme';
            const isHard = difficulty === 'hard';

            const discClasses = isLocked
              ? isBoss
                ? 'from-[#9F1239] via-[#881337] to-[#4C0519] border-[#3B0712]'
                : 'from-[#D6DDE6] via-[#B4C0CE] to-[#94A3B8] border-[#7D8C9E]'
              : isSuperBoss && !isCompleted
              ? 'from-[#FDE047] via-[#F59E0B] to-[#B45309] border-[#78350F]'
              : (isBoss || isExtreme) && !isCompleted
              ? 'from-[#FB7185] via-[#E11D48] to-[#9F1239] border-[#881337]'
              : isHard && !isCompleted
              ? 'from-[#C084FC] via-[#9333EA] to-[#6B21A8] border-[#581C87]'
              : isCurrent && !isCompleted
              ? 'from-[#FFF04A] via-[#FFCA00] to-[#F59200] border-[#D97706]'
              : isCompleted
              ? isBoss
                ? 'from-[#FACC15] via-[#10B981] to-[#047857] border-[#065F46]'
                : 'from-[#3BF58D] via-[#0CD465] to-[#00A84C] border-[#009441]'
              : 'from-[#FFF04A] via-[#FFCA00] to-[#F59200] border-[#D97706]';

            return (
              <button
                key={levelNumber}
                ref={isCurrent ? currentRef : undefined}
                type="button"
                onClick={() => {
                  if (!isLocked) onSelectLevel(levelNumber);
                }}
                disabled={isLocked}
                style={{
                  left: `${xPct}%`,
                  top: `${yPx}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                aria-label={`Level ${levelNumber}${isSuperBoss ? ' Super Boss' : isBoss ? ' Boss' : isExtreme ? ' Extreme' : isHard ? ' Hard' : ''}: ${name} (${BOARD_SHAPE_LABELS[shape]})${
                  isLocked
                    ? ' (Locked)'
                    : isCompleted
                    ? ` (Completed, ${earnedStars} of 3 stars)`
                    : ' (Current unlocked level)'
                }`}
                className={`group absolute flex flex-col items-center focus-visible:rounded-full ${
                  isLocked ? 'cursor-not-allowed opacity-95' : 'cursor-pointer'
                }`}
              >
                {/* Boss / Hard / Extreme Tag */}
                {isBoss ? (
                  <span
                    className={`relative z-20 -mb-2.5 inline-flex items-center gap-1 rounded-full border-2 border-white px-2.5 py-0.5 font-display text-[10px] font-extrabold uppercase tracking-wide text-white shadow-md ${
                      isSuperBoss
                        ? 'bg-gradient-to-r from-[#D97706] via-[#EA580C] to-[#DC2626]'
                        : 'bg-gradient-to-r from-[#E11D48] to-[#BE123C]'
                    }`}
                  >
                    <Crown className="h-3 w-3 fill-[#FDE047] text-[#FDE047]" />
                    <span>{isSuperBoss ? 'Super Boss' : 'Boss'}</span>
                  </span>
                ) : isHard || isExtreme ? (
                  <span
                    className={`relative z-20 -mb-2.5 inline-flex items-center gap-0.5 rounded-full border-2 border-white px-2 py-0.5 font-display text-[9px] font-extrabold uppercase tracking-wide text-white shadow-md ${
                      isExtreme
                        ? 'bg-gradient-to-r from-[#E11D48] to-[#991B1B]'
                        : 'bg-gradient-to-r from-[#7C3AED] to-[#5B21B6]'
                    }`}
                  >
                    <Flame className="h-2.5 w-2.5 fill-[#FDE047] text-[#FDE047]" />
                    <span>
                      {isExtreme ? 'Extreme' : 'Hard'} · {BOARD_SHAPE_LABELS[shape]}
                    </span>
                  </span>
                ) : shape !== 'square' ? (
                  <span className="relative z-20 -mb-2 rounded-full border border-white/90 bg-[#0284C7]/90 px-2 py-0.5 font-display text-[9px] font-extrabold text-white shadow-xs">
                    {BOARD_SHAPE_LABELS[shape]}
                  </span>
                ) : null}

                {/* White 3D Rim Pedestal (z-0 so stars cleanly sit in front with z-10!) */}
                <div
                  className={`relative z-0 flex items-center justify-center rounded-[999px] border-[4px] bg-white shadow-[0_7px_0_#C7DDF2,0_12px_18px_rgba(0,68,140,0.25)] transition-transform ${
                    isBoss ? 'h-[66px] w-[92px] border-[#FDE047]' : 'h-[62px] w-[84px] border-white'
                  } ${
                    !isLocked
                      ? 'group-hover:scale-108 group-active:translate-y-1'
                      : ''
                  } ${isCurrent ? 'ring-4 ring-[#FFE600]/85' : ''}`}
                >
                  <div
                    className={`flex h-full w-full items-center justify-center rounded-[999px] border-b-[4px] bg-gradient-to-b shadow-[inset_0_3px_3px_rgba(255,255,255,0.65)] ${discClasses}`}
                  >
                    <span className="font-display text-2xl font-extrabold text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.28)]">
                      {levelNumber}
                    </span>
                  </div>

                  {/* Padlock badge strictly on all locked levels (> highestUnlocked) */}
                  {isLocked && (
                    <span className="absolute -bottom-1.5 -right-2 z-20 flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#334155] bg-[#E2ECF5] text-[#1E293B] shadow">
                      <Lock className="h-4 w-4 stroke-[2.8]" />
                    </span>
                  )}
                </div>

                {/* FIXED STAR UI: z-10 ensures all 3 glossy stars sit fully visible IN FRONT of pedestal rim! */}
                {isCompleted && (
                  <div className="relative z-10 -mt-3 flex flex-col items-center">
                    <div className="flex items-center gap-0.5 rounded-full border border-white/90 bg-white px-2 py-0.5 shadow-[0_3px_8px_rgba(0,68,140,0.22)]">
                      {[1, 2, 3].map((starIdx) => (
                        <GlossyStar
                          key={starIdx}
                          filled={earnedStars >= starIdx}
                          size={21}
                        />
                      ))}
                    </div>
                    <span className="font-display font-mono-num mt-0.5 rounded-full bg-[#0A539E]/85 px-2 py-0.5 text-[10px] font-bold leading-none text-white shadow-xs">
                      {earnedStars}/3 ★
                    </span>
                  </div>
                )}

                {isCurrent && !isCompleted && (
                  <div className="relative z-10 -mt-3 flex items-center gap-0.5 rounded-full border border-white/90 bg-white px-2 py-0.5 shadow-[0_3px_8px_rgba(0,68,140,0.2)]">
                    <GlossyStar filled={false} size={19} />
                    <GlossyStar filled={false} size={19} />
                    <GlossyStar filled={false} size={19} />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Gold CTA: Play Level N (or Boss Level N) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center bg-gradient-to-t from-[#008EFF] via-[#009BFF]/75 to-transparent px-5 pb-4 pt-8">
        <button
          type="button"
          onClick={() => onSelectLevel(currentLevel)}
          className="btn-candy-gold pointer-events-auto flex h-14 w-full max-w-[320px] items-center justify-center gap-3 rounded-full text-2xl font-extrabold whitespace-nowrap"
        >
          {getBossTierForLevel(currentLevel) ? (
            <Crown className="h-7 w-7 fill-[#B91C1C] text-[#7F1D1D]" />
          ) : (
            <Play className="h-7 w-7 fill-[#6B2D00] text-[#6B2D00]" />
          )}
          <span className="font-display">
            {getBossTierForLevel(currentLevel) === 'super'
              ? `Super Boss ${currentLevel}`
              : getBossTierForLevel(currentLevel) === 'mini'
              ? `Boss Level ${currentLevel}`
              : `Play Level ${currentLevel}`}
          </span>
        </button>
      </div>
    </div>
  );
};
