import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import {
  GameOverModal,
  LevelSelectModal,
  PauseModal,
  VictoryModal,
} from './components/Overlays';
import { TitleScreen } from './components/TitleScreen';
import { soundEngine } from './game/audio';
import {
  findBlocker,
  generateEndlessLevel,
  generateTitleDemoBoard,
  getCampaignLevel,
  LEVEL_CONFIGS,
  pickBestHintArrow,
} from './game/generator';
import { ArrowBoardEngine } from './game/renderer';
import {
  ArrowData,
  GameState,
  HintState,
  LevelData,
  MoveRecord,
  SavedProgress,
} from './game/types';

const STORAGE_KEY = 'arrow_escape_progress_v1';
const MAX_HEARTS = 3;

const DEFAULT_PROGRESS: SavedProgress = {
  highestUnlocked: 1,
  levels: {},
  endlessSolved: 0,
  inkMode: 'swiss',
  muted: false,
  showSightline: false,
};

function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      highestUnlocked:
        typeof parsed.highestUnlocked === 'number'
          ? parsed.highestUnlocked
          : 1,
      levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
      endlessSolved:
        typeof parsed.endlessSolved === 'number' ? parsed.endlessSolved : 0,
      inkMode: parsed.inkMode === 'monochrome' ? 'monochrome' : 'swiss',
      muted: Boolean(parsed.muted),
      showSightline: Boolean(parsed.showSightline),
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export default function App() {
  const [progress, setProgress] = useState<SavedProgress>(() => {
    const p = loadProgress();
    soundEngine.setMuted(p.muted);
    return p;
  });

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [returnStateFromLevels, setReturnStateFromLevels] = useState<
    'TITLE_MENU' | 'PLAYING'
  >('TITLE_MENU');

  const [level, setLevel] = useState<LevelData>(() =>
    generateTitleDemoBoard(881)
  );
  const [activeArrows, setActiveArrows] = useState<ArrowData[]>([]);
  const [hearts, setHearts] = useState<number>(MAX_HEARTS);
  const [movesCount, setMovesCount] = useState<number>(0);
  const [hintsUsed, setHintsUsed] = useState<number>(0);
  const [hint, setHint] = useState<HintState | null>(null);
  const [undoStack, setUndoStack] = useState<MoveRecord[]>([]);
  const [zoom, setZoom] = useState<number>(1);

  // Refs so Canvas engine callbacks always read the freshest state without recreating the loop
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ArrowBoardEngine | null>(null);
  const activeArrowsRef = useRef<ArrowData[]>(activeArrows);
  const levelRef = useRef<LevelData>(level);
  const heartsRef = useRef<number>(hearts);
  const gameStateRef = useRef<GameState>(gameState);
  const victoryTimerRef = useRef<number | null>(null);
  const demoSeedRef = useRef<number>(881);

  activeArrowsRef.current = activeArrows;
  levelRef.current = level;
  heartsRef.current = hearts;
  gameStateRef.current = gameState;

  // Persist progress changes
  useEffect(() => {
    soundEngine.setMuted(progress.muted);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors in sandboxed iframes
    }
  }, [progress]);

  const clearVictoryTimer = () => {
    if (victoryTimerRef.current !== null) {
      window.clearTimeout(victoryTimerRef.current);
      victoryTimerRef.current = null;
    }
  };

  const loadBoard = useCallback((nextLevel: LevelData, nextState: GameState) => {
    clearVictoryTimer();
    setLevel(nextLevel);
    setActiveArrows(nextLevel.arrows);
    setHearts(MAX_HEARTS);
    setMovesCount(0);
    setHintsUsed(0);
    setHint(null);
    setUndoStack([]);
    setGameState(nextState);
    engineRef.current?.setLevel(nextLevel, nextLevel.arrows, true);
  }, []);

  const startCampaignLevel = useCallback(
    (levelNumber: number) => {
      soundEngine.playClick();
      const next = getCampaignLevel(levelNumber);
      loadBoard(next, 'PLAYING');
    },
    [loadBoard]
  );

  const startEndlessLevel = useCallback(
    (size: 'small' | 'medium' | 'large') => {
      soundEngine.playClick();
      const next = generateEndlessLevel(size, Date.now());
      loadBoard(next, 'PLAYING');
    },
    [loadBoard]
  );

  const spawnFreshTitleDemo = useCallback(() => {
    demoSeedRef.current += 37;
    const demo = generateTitleDemoBoard(demoSeedRef.current);
    setLevel(demo);
    setActiveArrows(demo.arrows);
    engineRef.current?.setLevel(demo, demo.arrows, true);
  }, []);

  // Core tap handler invoked by the Canvas engine
  const handleArrowTap = useCallback((arrowId: number) => {
    if (gameStateRef.current !== 'PLAYING') return;
    const engine = engineRef.current;
    if (!engine || engine.isArrowRecoiling(arrowId)) return;

    const currentArrows = activeArrowsRef.current;
    const currentLevel = levelRef.current;
    const arrow = currentArrows.find((a) => a.id === arrowId);
    if (!arrow) return;

    const blocker = findBlocker(
      arrow,
      currentArrows,
      currentLevel.width,
      currentLevel.height
    );

    if (!blocker) {
      // Clear path! Escape smoothly
      soundEngine.playEscape();
      const remaining = currentArrows.filter((a) => a.id !== arrowId);
      setActiveArrows(remaining);
      setMovesCount((m) => m + 1);
      setUndoStack((prev) => [...prev, { arrow }]);
      setHint((prev) => (prev && prev.arrowId === arrowId ? null : prev));

      engine.syncActiveArrows(remaining);
      engine.triggerEscapeAnimation(arrow);

      if (remaining.length === 0) {
        // Record level completion
        const finalHearts = heartsRef.current;
        const earnedStars = Math.max(1, Math.min(3, finalHearts));
        clearVictoryTimer();
        victoryTimerRef.current = window.setTimeout(() => {
          soundEngine.playVictory();
          setProgress((prev) => {
            if (currentLevel.isEndless) {
              return { ...prev, endlessSolved: prev.endlessSolved + 1 };
            }
            const existing = prev.levels[currentLevel.levelNumber];
            const bestStars = Math.max(existing?.bestStars ?? 0, earnedStars);
            const nextUnlocked = Math.min(
              LEVEL_CONFIGS.length,
              Math.max(prev.highestUnlocked, currentLevel.levelNumber + 1)
            );
            return {
              ...prev,
              highestUnlocked: nextUnlocked,
              levels: {
                ...prev.levels,
                [currentLevel.levelNumber]: {
                  completed: true,
                  bestStars,
                  bestMoves: existing
                    ? Math.min(existing.bestMoves, currentLevel.arrows.length)
                    : currentLevel.arrows.length,
                },
              },
            };
          });
          setGameState('VICTORY');
        }, 420);
      }
    } else {
      // Blocked! Trigger tactile lunge + recoil + deduct 1 heart
      soundEngine.playBlocked();
      engine.triggerBlockedAnimation(arrow, blocker.cell, blocker.emptySteps);
      const nextHearts = Math.max(0, heartsRef.current - 1);
      setHearts(nextHearts);

      if (nextHearts === 0) {
        clearVictoryTimer();
        victoryTimerRef.current = window.setTimeout(() => {
          soundEngine.playGameOver();
          setGameState('GAME_OVER');
        }, 360);
      }
    }
  }, []);

  // Initialize isolated 60fps Canvas Engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new ArrowBoardEngine(canvas, {
      onArrowTap: handleArrowTap,
      onZoomChange: (z) => setZoom(z),
    });
    engineRef.current = engine;

    // Seed initial Title Screen live demo board
    const initialDemo = generateTitleDemoBoard(demoSeedRef.current);
    setLevel(initialDemo);
    setActiveArrows(initialDemo.arrows);
    engine.setLevel(initialDemo, initialDemo.arrows, true);

    return () => {
      clearVictoryTimer();
      engine.destroy();
      engineRef.current = null;
    };
  }, [handleArrowTap]);

  // Sync visual options (Ink, Sightline, Hint, Demo Mode) to Canvas engine
  useEffect(() => {
    engineRef.current?.setVisualOptions({
      inkMode: progress.inkMode,
      showSightline: progress.showSightline,
      hint,
      interactive: gameState === 'PLAYING',
      demoMode: gameState === 'TITLE_MENU',
      onDemoComplete: spawnFreshTitleDemo,
    });
  }, [
    progress.inkMode,
    progress.showSightline,
    hint,
    gameState,
    spawnFreshTitleDemo,
  ]);

  // Actions
  const handleHint = useCallback(() => {
    if (gameState !== 'PLAYING' || activeArrows.length === 0) return;

    // If Tier 1 hint is active on an existing arrow, escalate to Tier 2 (full clear corridor)
    if (
      hint &&
      hint.tier === 1 &&
      activeArrows.some((a) => a.id === hint.arrowId)
    ) {
      soundEngine.playHint();
      setHint({ arrowId: hint.arrowId, tier: 2 });
      return;
    }

    const best = pickBestHintArrow(activeArrows, level.width, level.height);
    if (!best) return;
    soundEngine.playHint();
    setHint({ arrowId: best.id, tier: 1 });
    setHintsUsed((h) => h + 1);
  }, [gameState, activeArrows, hint, level.width, level.height]);

  const handleUndo = useCallback(() => {
    if (gameState !== 'PLAYING' || undoStack.length === 0) return;
    soundEngine.playUndo();
    const last = undoStack[undoStack.length - 1];
    const nextStack = undoStack.slice(0, -1);
    const restored = [...activeArrows, last.arrow];
    setUndoStack(nextStack);
    setActiveArrows(restored);
    setHint(null);
    engineRef.current?.syncActiveArrows(restored);
  }, [gameState, undoStack, activeArrows]);

  const handleRestart = useCallback(() => {
    soundEngine.playClick();
    if (level.isEndless) {
      loadBoard(
        {
          ...level,
          arrows: level.arrows.map((a) => ({
            ...a,
            cells: a.cells.map((c) => ({ ...c })),
            dir: { ...a.dir },
          })),
        },
        'PLAYING'
      );
    } else {
      const fresh = getCampaignLevel(level.levelNumber);
      loadBoard(fresh, 'PLAYING');
    }
  }, [level, loadBoard]);

  const handleNextAfterVictory = useCallback(() => {
    if (level.isEndless) {
      startEndlessLevel(level.endlessSize ?? 'medium');
    } else if (level.levelNumber < LEVEL_CONFIGS.length) {
      startCampaignLevel(level.levelNumber + 1);
    } else {
      startEndlessLevel('large');
    }
  }, [level, startCampaignLevel, startEndlessLevel]);

  const handleReturnToTitle = useCallback(() => {
    soundEngine.playClick();
    clearVictoryTimer();
    setHint(null);
    setGameState('TITLE_MENU');
    spawnFreshTitleDemo();
  }, [spawnFreshTitleDemo]);

  const toggleMute = useCallback(() => {
    setProgress((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const toggleSightline = useCallback(() => {
    soundEngine.playClick();
    setProgress((prev) => ({ ...prev, showSightline: !prev.showSightline }));
  }, []);

  const toggleInkMode = useCallback(() => {
    soundEngine.playClick();
    setProgress((prev) => ({
      ...prev,
      inkMode: prev.inkMode === 'swiss' ? 'monochrome' : 'swiss',
    }));
  }, []);

  // Keyboard shortcuts across states
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();

      if (gameState === 'TITLE_MENU') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          startCampaignLevel(
            Math.min(LEVEL_CONFIGS.length, Math.max(1, progress.highestUnlocked))
          );
        }
        return;
      }

      if (gameState === 'PLAYING') {
        if (key === 'escape') {
          e.preventDefault();
          setGameState('PAUSED');
        } else if (key === 'h') {
          e.preventDefault();
          handleHint();
        } else if (key === 'z') {
          e.preventDefault();
          handleUndo();
        } else if (key === 'r') {
          e.preventDefault();
          handleRestart();
        } else if (key === 'g') {
          e.preventDefault();
          toggleSightline();
        } else if (key === 'm') {
          e.preventDefault();
          toggleMute();
        } else if (key === '=' || key === '+') {
          e.preventDefault();
          engineRef.current?.setZoom(zoom + 0.18);
        } else if (key === '-') {
          e.preventDefault();
          engineRef.current?.setZoom(zoom - 0.18);
        } else if (key === '0') {
          e.preventDefault();
          engineRef.current?.resetCamera();
        }
        return;
      }

      if (gameState === 'PAUSED' && key === 'escape') {
        e.preventDefault();
        setGameState('PLAYING');
      } else if (gameState === 'LEVEL_SELECT' && key === 'escape') {
        e.preventDefault();
        setGameState(returnStateFromLevels);
      } else if (gameState === 'VICTORY' && (key === 'enter' || key === ' ')) {
        e.preventDefault();
        handleNextAfterVictory();
      } else if (
        gameState === 'GAME_OVER' &&
        (key === 'enter' || key === ' ' || key === 'r')
      ) {
        e.preventDefault();
        handleRestart();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    gameState,
    progress.highestUnlocked,
    returnStateFromLevels,
    zoom,
    startCampaignLevel,
    handleHint,
    handleUndo,
    handleRestart,
    toggleSightline,
    toggleMute,
    handleNextAfterVictory,
  ]);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#F3F5F8]">
      {/* Subtle architectural drafting paper dot grid background */}
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(#CBD5E1 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
        aria-hidden="true"
      />

      {/* Isolated 60fps Canvas Container — React state updates never recreate the canvas loop */}
      <div
        className={`absolute inset-0 ${
          gameState === 'PLAYING' ? 'pt-16 pb-16 sm:pt-18 sm:pb-18' : ''
        }`}
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          aria-label="Arrow Escape puzzle board"
        />
      </div>

      {/* Title Screen Shell */}
      {gameState === 'TITLE_MENU' && (
        <TitleScreen
          progress={progress}
          onStartPrimary={() =>
            startCampaignLevel(
              Math.min(
                LEVEL_CONFIGS.length,
                Math.max(1, progress.highestUnlocked)
              )
            )
          }
          onOpenLevels={() => {
            soundEngine.playClick();
            setReturnStateFromLevels('TITLE_MENU');
            setGameState('LEVEL_SELECT');
          }}
          onStartEndless={(size) => startEndlessLevel(size)}
          onToggleMute={toggleMute}
        />
      )}

      {/* Active Gameplay Low-Occlusion HUD */}
      {(gameState === 'PLAYING' ||
        gameState === 'PAUSED' ||
        gameState === 'VICTORY' ||
        gameState === 'GAME_OVER') && (
        <GameHUD
          level={level}
          remainingCount={activeArrows.length}
          totalCount={level.arrows.length}
          hearts={hearts}
          maxHearts={MAX_HEARTS}
          canUndo={undoStack.length > 0}
          hint={hint}
          showSightline={progress.showSightline}
          inkMode={progress.inkMode}
          muted={progress.muted}
          zoom={zoom}
          onHint={handleHint}
          onUndo={handleUndo}
          onRestart={handleRestart}
          onToggleSightline={toggleSightline}
          onToggleInkMode={toggleInkMode}
          onToggleMute={toggleMute}
          onPause={() => {
            soundEngine.playClick();
            setGameState('PAUSED');
          }}
          onZoomIn={() => engineRef.current?.setZoom(zoom + 0.18)}
          onZoomOut={() => engineRef.current?.setZoom(zoom - 0.18)}
          onResetZoom={() => engineRef.current?.resetCamera()}
        />
      )}

      {/* Modals */}
      {gameState === 'PAUSED' && (
        <PauseModal
          level={level}
          onResume={() => {
            soundEngine.playClick();
            setGameState('PLAYING');
          }}
          onRestart={handleRestart}
          onOpenLevels={() => {
            soundEngine.playClick();
            setReturnStateFromLevels('PLAYING');
            setGameState('LEVEL_SELECT');
          }}
          onReturnTitle={handleReturnToTitle}
        />
      )}

      {gameState === 'VICTORY' && (
        <VictoryModal
          level={level}
          heartsRemaining={hearts}
          movesCount={movesCount}
          hintsUsed={hintsUsed}
          hasNextLevel={!level.isEndless && level.levelNumber < LEVEL_CONFIGS.length}
          onNextLevel={handleNextAfterVictory}
          onReplay={handleRestart}
          onOpenLevels={() => {
            soundEngine.playClick();
            setReturnStateFromLevels('PLAYING');
            setGameState('LEVEL_SELECT');
          }}
        />
      )}

      {gameState === 'GAME_OVER' && (
        <GameOverModal
          level={level}
          remainingCount={activeArrows.length}
          onRetry={handleRestart}
          onOpenLevels={() => {
            soundEngine.playClick();
            setReturnStateFromLevels('PLAYING');
            setGameState('LEVEL_SELECT');
          }}
        />
      )}

      {gameState === 'LEVEL_SELECT' && (
        <LevelSelectModal
          progress={progress}
          currentLevelNumber={
            returnStateFromLevels === 'PLAYING' && !level.isEndless
              ? level.levelNumber
              : null
          }
          onSelectLevel={(num) => startCampaignLevel(num)}
          onSelectEndless={(size) => startEndlessLevel(size)}
          onClose={() => {
            soundEngine.playClick();
            setGameState(returnStateFromLevels);
          }}
        />
      )}
    </main>
  );
}
