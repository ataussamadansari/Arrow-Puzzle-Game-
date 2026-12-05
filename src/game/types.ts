export interface Point {
  x: number;
  y: number;
}

export interface Direction {
  dx: number;
  dy: number;
}

export interface ArrowData {
  id: number;
  /** Ordered from tail (index 0) to head (index length - 1). Always length >= 2. */
  cells: Point[];
  /** Unit cardinal direction matching cells[len-1] - cells[len-2]. */
  dir: Direction;
  /** Graph-colored ink index (0..4). */
  colorIndex: number;
}

export type BoardShape =
  | 'square'
  | 'diamond'
  | 'frame'
  | 'pillars'
  | 'heart'
  | 'hourglass'
  | 'plus'
  | 'chevron'
  | 'fortress'
  | 'compass';

export type ChapterName =
  | 'First Vectors'
  | 'Interlock'
  | 'Labyrinth'
  | 'Masterwork';

export interface LevelConfig {
  levelNumber: number;
  name: string;
  chapter: ChapterName;
  width: number;
  height: number;
  shape: BoardShape;
  seed: number;
  minLen: number;
  maxLen: number;
  bendChance: number;
  maxArrows?: number;
}

export interface LevelData {
  levelNumber: number;
  name: string;
  chapter: ChapterName | 'Endless';
  width: number;
  height: number;
  /** Valid playable cells for visual dot-grid rendering */
  mask: boolean[][];
  arrows: ArrowData[];
  isEndless?: boolean;
  endlessSize?: 'small' | 'medium' | 'large';
}

export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_SELECT'
  | 'VICTORY'
  | 'GAME_OVER';

export type InkMode = 'swiss' | 'monochrome';

export interface HintState {
  arrowId: number;
  /** Tier 1 highlights the arrow; Tier 2 draws its unobstructed exit ray to the border. */
  tier: 1 | 2;
}

export interface LevelProgress {
  completed: boolean;
  bestStars: number; // 1..3
  bestMoves: number;
}

export interface SavedProgress {
  highestUnlocked: number;
  levels: Record<number, LevelProgress>;
  endlessSolved: number;
  inkMode: InkMode;
  muted: boolean;
  showSightline: boolean;
}

export interface MoveRecord {
  arrow: ArrowData;
}
