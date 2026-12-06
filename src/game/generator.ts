import {
  ArrowData,
  BoardShape,
  Direction,
  LevelConfig,
  LevelData,
  LevelDifficulty,
  Point,
} from './types';

export const BOARD_SHAPE_LABELS: Record<BoardShape, string> = {
  square: 'Classic',
  diamond: 'Diamond',
  frame: 'Courtyard',
  pillars: 'Twin Pillars',
  heart: 'Heart',
  hourglass: 'Hourglass',
  plus: 'Cross',
  chevron: 'Arrowhead',
  fortress: 'Fortress',
  compass: 'Compass',
  star: 'Star',
  crown: 'Royal Crown',
  butterfly: 'Butterfly',
  shield: 'Knight Shield',
  skull: 'Boss Skull',
  spiral: 'Labyrinth Spiral',
};

export const CARDINAL_DIRS: Direction[] = [
  { dx: 1, dy: 0 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 0, dy: -1 },
];

export const SWISS_INK_PALETTE = [
  '#1C2534', // Obsidian Ink
  '#2357B8', // Drafting Cobalt
  '#0E766E', // Deep Teal
  '#B85D19', // Architectural Ochre
  '#5643B8', // Slate Indigo
];

export const MONOCHROME_INK = '#18202C';

/** Deterministic PRNG (Mulberry32) */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function cellKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function buildMask(width: number, height: number, shape: BoardShape): boolean[][] {
  const mask: boolean[][] = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => true)
  );
  const cx = (width - 1) / 2;
  const cy = (height - 1) / 2;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const nx = Math.abs(x - cx) / Math.max(1, cx);
      const ny = Math.abs(y - cy) / Math.max(1, cy);

      switch (shape) {
        case 'square':
          mask[y][x] = true;
          break;
        case 'diamond':
          mask[y][x] = nx + ny <= 1.28;
          break;
        case 'frame': {
          const isInner =
            x >= 2 && x <= width - 3 && y >= 2 && y <= height - 3;
          mask[y][x] = !isInner;
          break;
        }
        case 'pillars': {
          const mid = Math.floor(width / 2);
          const isGap = x === mid && y > 0 && y < height - 1;
          mask[y][x] = !isGap;
          break;
        }
        case 'heart': {
          // Normalized coords [-1.25, 1.25] for crisp symmetric heart
          const hx = ((x - cx) / (width / 2)) * 1.22;
          const hy = -((y - cy) / (height / 2)) * 1.22 + 0.14;
          const eq = Math.pow(hx * hx + hy * hy - 1, 3) - hx * hx * hy * hy * hy;
          mask[y][x] = eq <= 0.08;
          break;
        }
        case 'hourglass': {
          const distFromTopBottom = Math.abs(y - cy) / Math.max(1, cy);
          const allowedHalfWidth = 0.34 + 0.72 * distFromTopBottom;
          mask[y][x] = nx <= allowedHalfWidth;
          break;
        }
        case 'plus': {
          mask[y][x] = nx <= 0.42 || ny <= 0.42;
          break;
        }
        case 'chevron': {
          const tip = Math.abs(y - cy);
          const shift = Math.floor(tip * 0.65);
          mask[y][x] = x >= shift && x <= width - 1 - Math.max(0, Math.floor((cy - tip) * 0.55));
          break;
        }
        case 'fortress': {
          const cornerCut =
            (x === 0 || x === width - 1) && (y === 0 || y === height - 1);
          const innerMoat =
            (x === 2 || x === width - 3) &&
            y >= 2 &&
            y <= height - 3 &&
            y !== Math.floor(height / 2);
          mask[y][x] = !cornerCut && !innerMoat;
          break;
        }
        case 'compass': {
          mask[y][x] = nx + ny <= 1.25 || nx <= 0.28 || ny <= 0.28;
          break;
        }
        case 'star': {
          const dx = (x - cx) / Math.max(1, cx);
          const dy = (y - cy) / Math.max(1, cy);
          const r = Math.hypot(dx, dy);
          const ang = Math.atan2(dy, dx);
          const maxR = 0.72 + 0.34 * Math.cos(5 * (ang + Math.PI / 2));
          mask[y][x] = r <= maxR;
          break;
        }
        case 'crown': {
          const yNorm = y / Math.max(1, height - 1);
          const xNorm = x / Math.max(1, width - 1);
          if (yNorm >= 0.46) {
            const bottomTaper = yNorm > 0.82 ? 0.08 : 0;
            mask[y][x] = xNorm >= bottomTaper && xNorm <= 1 - bottomTaper;
          } else {
            const leftPeak = xNorm <= 0.22 + yNorm * 0.45;
            const rightPeak = xNorm >= 0.78 - yNorm * 0.45;
            const centerPeak = Math.abs(xNorm - 0.5) <= 0.1 + yNorm * 0.42;
            mask[y][x] = leftPeak || rightPeak || centerPeak;
          }
          break;
        }
        case 'butterfly': {
          const yNorm = (y - cy) / Math.max(1, cy);
          const isBody = nx <= 0.2 && Math.abs(yNorm) <= 0.72;
          const upperWing =
            yNorm <= 0.08 &&
            nx >= 0.12 &&
            Math.pow((nx - 0.58) / 0.52, 2) + Math.pow((yNorm + 0.44) / 0.62, 2) <= 1.05;
          const lowerWing =
            yNorm >= -0.05 &&
            nx >= 0.12 &&
            Math.pow((nx - 0.52) / 0.48, 2) + Math.pow((yNorm - 0.46) / 0.58, 2) <= 1.02;
          mask[y][x] = isBody || upperWing || lowerWing;
          break;
        }
        case 'shield': {
          const yNorm = y / Math.max(1, height - 1);
          if (yNorm <= 0.42) {
            const topNotch = y === 0 && (x === 0 || x === width - 1);
            mask[y][x] = !topNotch;
          } else {
            const t = (yNorm - 0.42) / 0.58;
            const maxHalf = 1.04 - Math.pow(t, 1.15) * 0.96;
            mask[y][x] = nx <= maxHalf;
          }
          break;
        }
        case 'skull': {
          const dx = (x - cx) / Math.max(1, cx);
          const dy = (y - cy) / Math.max(1, cy);
          const cranium =
            dy <= 0.18 && dx * dx * 1.08 + Math.pow((dy + 0.2) / 0.85, 2) <= 1.05;
          const jaw = dy > 0.18 && dy <= 0.98 && Math.abs(dx) <= 0.58 - Math.max(0, dy - 0.65) * 0.4;
          const eyeRow = Math.round(height * 0.42);
          const leftEyeX = Math.round(width * 0.31);
          const rightEyeX = width - 1 - leftEyeX;
          const isEyeHole =
            width >= 9 &&
            (y === eyeRow || (height >= 11 && y === eyeRow - 1)) &&
            (x === leftEyeX || x === rightEyeX);
          mask[y][x] = (cranium || jaw) && !isEyeHole;
          break;
        }
        case 'spiral': {
          const ring = Math.min(x, y, width - 1 - x, height - 1 - y);
          const isWallRing = ring === 2 && width >= 9;
          const isGate =
            (x === 2 && y === 3) ||
            (y === height - 3 && x === Math.floor(width / 2)) ||
            (x === width - 3 && y === Math.floor(height / 2));
          const isCenterCore =
            Math.abs(x - cx) <= 1.1 && Math.abs(y - cy) <= 1.1;
          mask[y][x] = (!isWallRing || isGate) && (!isCenterCore || width < 10);
          break;
        }
      }
    }
  }

  return mask;
}

/** Returns all grid cells strictly ahead of `head` along `dir` up to the grid edge. */
export function getRayCells(
  head: Point,
  dir: Direction,
  width: number,
  height: number
): Point[] {
  const ray: Point[] = [];
  let cx = head.x + dir.dx;
  let cy = head.y + dir.dy;
  while (cx >= 0 && cx < width && cy >= 0 && cy < height) {
    ray.push({ x: cx, y: cy });
    cx += dir.dx;
    cy += dir.dy;
  }
  return ray;
}

/**
 * Checks whether an arrow is blocked by any other active arrow (or itself).
 * Returns null if completely clear to escape, or the first blocking cell & distance.
 */
export function findBlocker(
  arrow: ArrowData,
  activeArrows: ArrowData[],
  width: number,
  height: number
): { cell: Point; blockerArrowId: number; emptySteps: number } | null {
  const occupied = new Map<string, number>();
  for (const a of activeArrows) {
    for (const c of a.cells) {
      occupied.set(cellKey(c.x, c.y), a.id);
    }
  }

  const head = arrow.cells[arrow.cells.length - 1];
  let cx = head.x + arrow.dir.dx;
  let cy = head.y + arrow.dir.dy;
  let steps = 0;

  while (cx >= 0 && cx < width && cy >= 0 && cy < height) {
    const occupant = occupied.get(cellKey(cx, cy));
    if (occupant !== undefined) {
      return {
        cell: { x: cx, y: cy },
        blockerArrowId: occupant,
        emptySteps: steps,
      };
    }
    cx += arrow.dir.dx;
    cy += arrow.dir.dy;
    steps++;
  }

  return null;
}

/** Returns all arrows currently unobstructed and free to escape. */
export function findFreeArrows(
  activeArrows: ArrowData[],
  width: number,
  height: number
): ArrowData[] {
  const occupied = new Map<string, number>();
  for (const a of activeArrows) {
    for (const c of a.cells) {
      occupied.set(cellKey(c.x, c.y), a.id);
    }
  }

  const free: ArrowData[] = [];
  for (const arrow of activeArrows) {
    const head = arrow.cells[arrow.cells.length - 1];
    let cx = head.x + arrow.dir.dx;
    let cy = head.y + arrow.dir.dy;
    let blocked = false;
    while (cx >= 0 && cx < width && cy >= 0 && cy < height) {
      if (occupied.has(cellKey(cx, cy))) {
        blocked = true;
        break;
      }
      cx += arrow.dir.dx;
      cy += arrow.dir.dy;
    }
    if (!blocked) {
      free.push(arrow);
    }
  }
  return free;
}

/**
 * Picks the highest-leverage free arrow for the Hint system:
 * prioritizes the free arrow that directly unblocks the most other arrows.
 */
export function pickBestHintArrow(
  activeArrows: ArrowData[],
  width: number,
  height: number
): ArrowData | null {
  const free = findFreeArrows(activeArrows, width, height);
  if (free.length === 0) return null;
  if (free.length === 1) return free[0];

  let best = free[0];
  let bestScore = -1;

  for (const candidate of free) {
    const remaining = activeArrows.filter((a) => a.id !== candidate.id);
    const nextFreeCount = findFreeArrows(remaining, width, height).length;
    const score = nextFreeCount * 10 + candidate.cells.length;
    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  return best;
}

/** Verifies 100% topological solvability of a board via greedy peeling. */
export function verifySolvable(
  arrows: ArrowData[],
  width: number,
  height: number
): { solvable: boolean; layers: number } {
  let remaining = [...arrows];
  let layers = 0;

  while (remaining.length > 0) {
    const free = findFreeArrows(remaining, width, height);
    if (free.length === 0) {
      return { solvable: false, layers };
    }
    const freeIds = new Set(free.map((a) => a.id));
    remaining = remaining.filter((a) => !freeIds.has(a.id));
    layers++;
  }

  return { solvable: true, layers };
}

/** Assigns Swiss Ink colors via greedy graph coloring so touching arrows contrast cleanly. */
function assignInkColors(arrows: ArrowData[], rng: () => number): void {
  const cellOwner = new Map<string, number>();
  for (const a of arrows) {
    for (const c of a.cells) {
      cellOwner.set(cellKey(c.x, c.y), a.id);
    }
  }

  const neighbors = new Map<number, Set<number>>();
  for (const a of arrows) {
    neighbors.set(a.id, new Set());
  }

  for (const a of arrows) {
    const adj = neighbors.get(a.id)!;
    for (const c of a.cells) {
      for (const d of CARDINAL_DIRS) {
        const other = cellOwner.get(cellKey(c.x + d.dx, c.y + d.dy));
        if (other !== undefined && other !== a.id) {
          adj.add(other);
        }
      }
    }
  }

  const paletteSize = SWISS_INK_PALETTE.length;
  const assigned = new Map<number, number>();
  const colorUsage = Array(paletteSize).fill(0);

  // Order by degree descending for clean graph coloring
  const sorted = [...arrows].sort(
    (a, b) => (neighbors.get(b.id)?.size ?? 0) - (neighbors.get(a.id)?.size ?? 0)
  );

  for (const a of sorted) {
    const usedByNeighbors = new Set<number>();
    for (const nbId of neighbors.get(a.id) ?? []) {
      const col = assigned.get(nbId);
      if (col !== undefined) usedByNeighbors.add(col);
    }

    let bestCol = Math.floor(rng() * paletteSize);
    let bestUsage = Infinity;
    for (let c = 0; c < paletteSize; c++) {
      if (!usedByNeighbors.has(c) && colorUsage[c] < bestUsage) {
        bestUsage = colorUsage[c];
        bestCol = c;
      }
    }
    assigned.set(a.id, bestCol);
    colorUsage[bestCol]++;
    a.colorIndex = bestCol;
  }
}

/** Checks if adding `candidate` maintains an acyclic dependency DAG. */
function checkAcyclicAddition(
  existingArrows: ArrowData[],
  existingDeps: Map<number, Set<number>>,
  occupied: Map<string, number>,
  candidateCells: Point[],
  candidateDir: Direction,
  width: number,
  height: number
): { valid: boolean; depsOfCand: Set<number>; dependentsOfCand: Set<number> } {
  const candSet = new Set(candidateCells.map((c) => cellKey(c.x, c.y)));
  const head = candidateCells[candidateCells.length - 1];
  const ray = getRayCells(head, candidateDir, width, height);

  const depsOfCand = new Set<number>();
  for (const r of ray) {
    const k = cellKey(r.x, r.y);
    // Self-blocking check
    if (candSet.has(k)) {
      return { valid: false, depsOfCand, dependentsOfCand: new Set() };
    }
    const occ = occupied.get(k);
    if (occ !== undefined) {
      depsOfCand.add(occ);
    }
  }

  // Find which existing arrows' rays hit any cell of candidate
  const dependentsOfCand = new Set<number>();
  for (const ex of existingArrows) {
    const exHead = ex.cells[ex.cells.length - 1];
    const exRay = getRayCells(exHead, ex.dir, width, height);
    for (const r of exRay) {
      if (candSet.has(cellKey(r.x, r.y))) {
        dependentsOfCand.add(ex.id);
        break;
      }
    }
  }

  // Direct 2-cycle check
  for (const depId of depsOfCand) {
    if (dependentsOfCand.has(depId)) {
      return { valid: false, depsOfCand, dependentsOfCand };
    }
  }

  // General cycle check: can we reach any node in dependentsOfCand starting from depsOfCand?
  if (depsOfCand.size > 0 && dependentsOfCand.size > 0) {
    const visited = new Set<number>();
    const queue = Array.from(depsOfCand);
    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (dependentsOfCand.has(curr)) {
        return { valid: false, depsOfCand, dependentsOfCand };
      }
      if (visited.has(curr)) continue;
      visited.add(curr);
      const nextDeps = existingDeps.get(curr);
      if (nextDeps) {
        for (const nxt of nextDeps) {
          if (!visited.has(nxt)) queue.push(nxt);
        }
      }
    }
  }

  return { valid: true, depsOfCand, dependentsOfCand };
}

/**
 * Generates a dense, interlocking, 100% mathematically guaranteed-solvable arrow board
 * using incremental DAG cycle-checking and bent snake growth.
 */
function generateSingleSolvableBoard(
  width: number,
  height: number,
  mask: boolean[][],
  seed: number,
  minLen: number,
  maxLen: number,
  bendChance: number,
  maxArrows?: number,
  difficulty: LevelDifficulty = 'normal'
): ArrowData[] {
  const rng = mulberry32(seed);
  const validCells: Point[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (mask[y][x]) validCells.push({ x, y });
    }
  }

  const arrows: ArrowData[] = [];
  const occupied = new Map<string, number>();
  const deps = new Map<number, Set<number>>();
  let nextId = 1;
  let initialExitCount = 0;

  const isHard = difficulty === 'hard' || difficulty === 'extreme';
  const isExtreme = difficulty === 'extreme';

  const isFreeMaskCell = (x: number, y: number, localSet?: Set<string>) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return false;
    if (!mask[y][x]) return false;
    const k = cellKey(x, y);
    if (occupied.has(k)) return false;
    if (localSet && localSet.has(k)) return false;
    return true;
  };

  const shuffleInPlace = <T,>(arr: T[]) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  };

  // Attempt to grow one snake arrow backward from a head cell
  const tryBuildCandidate = (
    head: Point,
    dir: Direction,
    targetLen: number
  ): Point[] | null => {
    const neckX = head.x - dir.dx;
    const neckY = head.y - dir.dy;
    if (!isFreeMaskCell(neckX, neckY)) return null;

    const rayKeys = new Set(
      getRayCells(head, dir, width, height).map((c) => cellKey(c.x, c.y))
    );

    const revPath: Point[] = [head, { x: neckX, y: neckY }];
    const localUsed = new Set<string>([
      cellKey(head.x, head.y),
      cellKey(neckX, neckY),
    ]);

    let prevDir: Direction = { dx: -dir.dx, dy: -dir.dy };

    while (revPath.length < targetLen) {
      const curr = revPath[revPath.length - 1];
      const options: { pt: Point; d: Direction; isTurn: boolean }[] = [];

      for (const d of CARDINAL_DIRS) {
        const nx = curr.x + d.dx;
        const ny = curr.y + d.dy;
        if (!isFreeMaskCell(nx, ny, localUsed)) continue;
        if (rayKeys.has(cellKey(nx, ny))) continue;
        const isTurn = d.dx !== prevDir.dx || d.dy !== prevDir.dy;
        options.push({ pt: { x: nx, y: ny }, d, isTurn });
      }

      if (options.length === 0) break;

      const wantTurn = rng() < bendChance;
      const preferred = options.filter((o) => o.isTurn === wantTurn);
      const pool = preferred.length > 0 ? preferred : options;
      const pick = pool[Math.floor(rng() * pool.length)];

      revPath.push(pick.pt);
      localUsed.add(cellKey(pick.pt.x, pick.pt.y));
      prevDir = pick.d;
    }

    if (revPath.length < 2) return null;
    return revPath.reverse();
  };

  // Multi-pass placement: Hard/Extreme packs 3 tight passes with longer serpentine arrows
  const passes = isHard
    ? [
        {
          minL: Math.max(minLen, isExtreme ? 5 : 4),
          maxL: Math.max(maxLen, isExtreme ? 11 : 9),
          attempts: validCells.length * 5,
        },
        {
          minL: 3,
          maxL: Math.max(5, Math.floor(maxLen * 0.78)),
          attempts: validCells.length * 5,
        },
        {
          minL: 2,
          maxL: 4,
          attempts: validCells.length * 4,
        },
      ]
    : [
        { minL: minLen, maxL: maxLen, attempts: validCells.length * 4 },
        {
          minL: 2,
          maxL: Math.max(3, Math.floor(maxLen * 0.7)),
          attempts: validCells.length * 5,
        },
      ];

  for (let passIdx = 0; passIdx < passes.length; passIdx++) {
    const pass = passes[passIdx];
    const candidatesPool = [...validCells];
    shuffleInPlace(candidatesPool);

    let tries = 0;
    const maxTries = isHard ? 3600 : 2600;
    for (let i = 0; i < pass.attempts; i++) {
      if (maxArrows && arrows.length >= maxArrows) break;
      tries++;

      const head = candidatesPool[i % candidatesPool.length];
      if (occupied.has(cellKey(head.x, head.y))) continue;

      const dirs = [...CARDINAL_DIRS];
      shuffleInPlace(dirs);

      let bestChoice: {
        cells: Point[];
        dir: Direction;
        depsOfCand: Set<number>;
        dependentsOfCand: Set<number>;
        score: number;
      } | null = null;

      for (const dir of dirs) {
        const targetLen =
          pass.minL + Math.floor(rng() * (pass.maxL - pass.minL + 1));
        const cells = tryBuildCandidate(head, dir, targetLen);
        if (!cells || cells.length < pass.minL) continue;

        const check = checkAcyclicAddition(
          arrows,
          deps,
          occupied,
          cells,
          dir,
          width,
          height
        );
        if (!check.valid) continue;

        const rayLen = getRayCells(head, dir, width, height).length;
        const hasDeps = check.depsOfCand.size > 0;
        const hasDependents = check.dependentsOfCand.size > 0;

        let score: number;
        if (isHard) {
          // Hard/Extreme: maximize deep multi-layer chains & choke points
          const chainBonus =
            (hasDeps ? 22 + check.depsOfCand.size * 5 : 0) +
            (hasDependents ? 24 + check.dependentsOfCand.size * 6 : 0) +
            (hasDeps && hasDependents ? 18 : 0);
          const inwardBonus = rayLen >= 3 ? 10 : rayLen >= 2 ? 4 : -8;
          const freePenalty =
            !hasDeps && initialExitCount >= (isExtreme ? 2 : 3) ? -20 : 0;
          const bendCount = cells.reduce((acc, c, idx) => {
            if (idx < 2) return acc;
            const prevDx = cells[idx - 1].x - cells[idx - 2].x;
            const prevDy = cells[idx - 1].y - cells[idx - 2].y;
            const curDx = c.x - cells[idx - 1].x;
            const curDy = c.y - cells[idx - 1].y;
            return acc + (prevDx !== curDx || prevDy !== curDy ? 1 : 0);
          }, 0);
          score =
            chainBonus +
            inwardBonus +
            freePenalty +
            cells.length * 2.2 +
            bendCount * 4.5 +
            rng() * 3;
        } else {
          const interactionBonus =
            (hasDeps ? 12 : 0) + (hasDependents ? 14 : 0);
          const inwardBonus = rayLen >= 2 ? 4 : 0;
          const lengthBonus = cells.length * 1.6;
          score = interactionBonus + inwardBonus + lengthBonus + rng() * 3;
        }

        if (!bestChoice || score > bestChoice.score) {
          bestChoice = {
            cells,
            dir,
            depsOfCand: check.depsOfCand,
            dependentsOfCand: check.dependentsOfCand,
            score,
          };
        }
      }

      if (bestChoice) {
        const id = nextId++;
        const arrow: ArrowData = {
          id,
          cells: bestChoice.cells,
          dir: bestChoice.dir,
          colorIndex: 0,
        };
        arrows.push(arrow);
        if (bestChoice.depsOfCand.size === 0) {
          initialExitCount++;
        }
        for (const c of arrow.cells) {
          occupied.set(cellKey(c.x, c.y), id);
        }
        deps.set(id, bestChoice.depsOfCand);
        for (const dependentId of bestChoice.dependentsOfCand) {
          const set = deps.get(dependentId);
          if (set) set.add(id);
        }
      }
      if (tries > maxTries) break;
    }
  }

  assignInkColors(arrows, rng);
  return arrows;
}

/**
 * Generates a dense, interlocking, 100% mathematically guaranteed-solvable arrow board.
 * For 'hard' and 'extreme' levels, evaluates multiple topological candidates and selects
 * the deepest, tightest-interlocking solvable puzzle.
 */
function generateSolvableArrows(
  width: number,
  height: number,
  mask: boolean[][],
  seed: number,
  minLen: number,
  maxLen: number,
  bendChance: number,
  maxArrows?: number,
  difficulty: LevelDifficulty = 'normal'
): ArrowData[] {
  if (difficulty === 'normal') {
    return generateSingleSolvableBoard(
      width,
      height,
      mask,
      seed,
      minLen,
      maxLen,
      bendChance,
      maxArrows,
      'normal'
    );
  }

  const candidateCount = difficulty === 'extreme' ? 5 : 3;
  let bestArrows: ArrowData[] | null = null;
  let bestScore = -Infinity;

  for (let c = 0; c < candidateCount; c++) {
    const candidateSeed = seed + c * 7919;
    const arrows = generateSingleSolvableBoard(
      width,
      height,
      mask,
      candidateSeed,
      minLen,
      maxLen,
      bendChance,
      maxArrows,
      difficulty
    );
    const check = verifySolvable(arrows, width, height);
    if (!check.solvable) continue;
    const initialFree = findFreeArrows(arrows, width, height).length;
    const totalCells = arrows.reduce((sum, a) => sum + a.cells.length, 0);
    const score =
      check.layers * 22 +
      totalCells * 1.4 +
      arrows.length * 2 -
      Math.max(0, initialFree - 3) * 14;
    if (score > bestScore) {
      bestScore = score;
      bestArrows = arrows;
    }
  }

  return (
    bestArrows ??
    generateSingleSolvableBoard(
      width,
      height,
      mask,
      seed,
      minLen,
      maxLen,
      bendChance,
      maxArrows,
      difficulty
    )
  );
}

/** Handcrafted Intro Level 1 — crystal-clear 4-arrow chain teaching escape & unblocking. */
function buildLevel1(): LevelData {
  const width = 5;
  const height = 5;
  const mask = buildMask(width, height, 'square');
  const arrows: ArrowData[] = [
    {
      id: 1,
      cells: [
        { x: 1, y: 0 },
        { x: 2, y: 0 },
        { x: 3, y: 0 },
      ],
      dir: { dx: 1, dy: 0 },
      colorIndex: 1,
    },
    {
      id: 2,
      cells: [
        { x: 2, y: 3 },
        { x: 2, y: 2 },
        { x: 2, y: 1 },
      ],
      dir: { dx: 0, dy: -1 },
      colorIndex: 0,
    },
    {
      id: 3,
      cells: [
        { x: 0, y: 2 },
        { x: 1, y: 2 },
      ],
      dir: { dx: 1, dy: 0 },
      colorIndex: 2,
    },
    {
      id: 4,
      cells: [
        { x: 4, y: 4 },
        { x: 4, y: 3 },
        { x: 3, y: 3 },
      ],
      dir: { dx: -1, dy: 0 },
      colorIndex: 3,
    },
  ];
  return {
    levelNumber: 1,
    name: 'First Step',
    chapter: 'First Vectors',
    width,
    height,
    mask,
    arrows,
  };
}

/** Handcrafted Intro Level 2 — 6-arrow interlocking pinwheel with a 5-step cascade. */
function buildLevel2(): LevelData {
  const width = 5;
  const height = 5;
  const mask = buildMask(width, height, 'square');
  const arrows: ArrowData[] = [
    {
      id: 1,
      cells: [
        { x: 3, y: 0 },
        { x: 4, y: 0 },
        { x: 4, y: 1 },
      ],
      dir: { dx: 0, dy: 1 },
      colorIndex: 2,
    },
    {
      id: 2,
      cells: [
        { x: 0, y: 1 },
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 2, y: 0 },
      ],
      dir: { dx: 1, dy: 0 },
      colorIndex: 1,
    },
    {
      id: 3,
      cells: [
        { x: 2, y: 2 },
        { x: 2, y: 1 },
        { x: 1, y: 1 },
      ],
      dir: { dx: -1, dy: 0 },
      colorIndex: 0,
    },
    {
      id: 4,
      cells: [
        { x: 0, y: 4 },
        { x: 1, y: 4 },
        { x: 2, y: 4 },
        { x: 2, y: 3 },
      ],
      dir: { dx: 0, dy: -1 },
      colorIndex: 3,
    },
    {
      id: 5,
      cells: [
        { x: 0, y: 2 },
        { x: 0, y: 3 },
        { x: 1, y: 3 },
      ],
      dir: { dx: 1, dy: 0 },
      colorIndex: 4,
    },
    {
      id: 6,
      cells: [
        { x: 3, y: 4 },
        { x: 3, y: 3 },
        { x: 3, y: 2 },
      ],
      dir: { dx: 0, dy: -1 },
      colorIndex: 1,
    },
  ];
  return {
    levelNumber: 2,
    name: 'Pinwheel',
    chapter: 'First Vectors',
    width,
    height,
    mask,
    arrows,
  };
}

export const LEVEL_CONFIGS: LevelConfig[] = [
  // Chapter 1: First Vectors (1–6)
  { levelNumber: 1, name: 'First Step', chapter: 'First Vectors', width: 5, height: 5, shape: 'square', seed: 101, minLen: 2, maxLen: 3, bendChance: 0.3 },
  { levelNumber: 2, name: 'Pinwheel', chapter: 'First Vectors', width: 5, height: 5, shape: 'square', seed: 102, minLen: 3, maxLen: 4, bendChance: 0.5 },
  { levelNumber: 3, name: 'Turn the Corner', chapter: 'First Vectors', width: 6, height: 6, shape: 'square', seed: 307, minLen: 3, maxLen: 4, bendChance: 0.55, maxArrows: 8 },
  { levelNumber: 4, name: 'Crosswind', chapter: 'First Vectors', width: 6, height: 6, shape: 'diamond', seed: 419, minLen: 2, maxLen: 4, bendChance: 0.5 },
  { levelNumber: 5, name: 'Domino Gate', chapter: 'First Vectors', width: 6, height: 6, shape: 'square', seed: 523, minLen: 3, maxLen: 5, bendChance: 0.6 },
  { levelNumber: 6, name: 'Courtyard', chapter: 'First Vectors', width: 7, height: 7, shape: 'frame', seed: 641, minLen: 3, maxLen: 5, bendChance: 0.58 },

  // Chapter 2: Interlock (7–12)
  { levelNumber: 7, name: 'Twin Pillars', chapter: 'Interlock', width: 7, height: 7, shape: 'pillars', seed: 733, minLen: 3, maxLen: 5, bendChance: 0.62 },
  { levelNumber: 8, name: 'Serpentine', chapter: 'Interlock', width: 7, height: 7, shape: 'square', seed: 829, minLen: 3, maxLen: 6, bendChance: 0.7 },
  { levelNumber: 9, name: 'Prism', chapter: 'Interlock', width: 8, height: 8, shape: 'diamond', seed: 911, minLen: 3, maxLen: 6, bendChance: 0.65 },
  { levelNumber: 10, name: 'Heartline', chapter: 'Interlock', width: 8, height: 8, shape: 'heart', seed: 1021, minLen: 2, maxLen: 5, bendChance: 0.65 },
  { levelNumber: 11, name: 'Switchback', chapter: 'Interlock', width: 8, height: 8, shape: 'square', seed: 1153, minLen: 3, maxLen: 6, bendChance: 0.72 },
  { levelNumber: 12, name: 'Hourglass', chapter: 'Interlock', width: 8, height: 8, shape: 'hourglass', seed: 1277, minLen: 3, maxLen: 5, bendChance: 0.66 },

  // Chapter 3: Labyrinth (13–18) — Shaped & Hard milestones
  { levelNumber: 13, name: 'Starlight', chapter: 'Labyrinth', width: 10, height: 10, shape: 'star', difficulty: 'hard', seed: 1381, minLen: 3, maxLen: 7, bendChance: 0.74 },
  { levelNumber: 14, name: 'Butterfly', chapter: 'Labyrinth', width: 10, height: 10, shape: 'butterfly', difficulty: 'normal', seed: 1489, minLen: 3, maxLen: 6, bendChance: 0.7 },
  { levelNumber: 15, name: 'Royal Crown', chapter: 'Labyrinth', width: 10, height: 10, shape: 'crown', difficulty: 'hard', seed: 1597, minLen: 4, maxLen: 8, bendChance: 0.78 },
  { levelNumber: 16, name: 'Knight Shield', chapter: 'Labyrinth', width: 10, height: 10, shape: 'shield', difficulty: 'normal', seed: 1699, minLen: 3, maxLen: 7, bendChance: 0.72 },
  { levelNumber: 17, name: 'Labyrinth Coil', chapter: 'Labyrinth', width: 11, height: 11, shape: 'spiral', difficulty: 'hard', seed: 1801, minLen: 4, maxLen: 8, bendChance: 0.78 },
  { levelNumber: 18, name: 'Citadel', chapter: 'Labyrinth', width: 11, height: 11, shape: 'fortress', difficulty: 'hard', seed: 1907, minLen: 4, maxLen: 8, bendChance: 0.78 },

  // Chapter 4: Masterwork (19–24) — Hard & Extreme Shaped Showpieces
  { levelNumber: 19, name: 'Heartbreak', chapter: 'Masterwork', width: 11, height: 11, shape: 'heart', difficulty: 'hard', seed: 2029, minLen: 4, maxLen: 9, bendChance: 0.8 },
  { levelNumber: 20, name: 'Skull Boss', chapter: 'Masterwork', width: 11, height: 11, shape: 'skull', difficulty: 'extreme', seed: 2143, minLen: 4, maxLen: 9, bendChance: 0.82 },
  { levelNumber: 21, name: 'Supernova', chapter: 'Masterwork', width: 11, height: 11, shape: 'star', difficulty: 'hard', seed: 2267, minLen: 4, maxLen: 9, bendChance: 0.8 },
  { levelNumber: 22, name: 'Vortex', chapter: 'Masterwork', width: 11, height: 11, shape: 'diamond', difficulty: 'hard', seed: 2381, minLen: 4, maxLen: 9, bendChance: 0.82 },
  { levelNumber: 23, name: 'Iron Crown', chapter: 'Masterwork', width: 12, height: 12, shape: 'crown', difficulty: 'extreme', seed: 2503, minLen: 4, maxLen: 10, bendChance: 0.84 },
  { levelNumber: 24, name: 'Apex Labyrinth', chapter: 'Masterwork', width: 12, height: 12, shape: 'spiral', difficulty: 'extreme', seed: 2633, minLen: 5, maxLen: 10, bendChance: 0.85 },
];

const levelCache = new Map<number, LevelData>();

const INFINITE_SHAPES: BoardShape[] = [
  'star',
  'heart',
  'crown',
  'butterfly',
  'skull',
  'shield',
  'spiral',
  'diamond',
  'hourglass',
  'fortress',
  'compass',
  'plus',
  'frame',
  'chevron',
  'pillars',
  'square',
];

export function getCampaignLevelMeta(levelNumber: number): {
  shape: BoardShape;
  difficulty: LevelDifficulty;
  name: string;
} {
  const num = Math.max(1, Math.floor(levelNumber));
  if (num <= LEVEL_CONFIGS.length) {
    const cfg = LEVEL_CONFIGS[num - 1];
    return {
      shape: cfg.shape,
      difficulty: cfg.difficulty ?? 'normal',
      name: cfg.name,
    };
  }
  const shape = INFINITE_SHAPES[(num - 25) % INFINITE_SHAPES.length];
  const isSuperBoss = num % 10 === 0;
  const isMiniBoss = !isSuperBoss && num % 5 === 0;
  const difficulty: LevelDifficulty =
    isSuperBoss || num % 7 === 0
      ? 'extreme'
      : isMiniBoss || num % 3 === 0
      ? 'hard'
      : 'normal';
  return {
    shape,
    difficulty,
    name: isSuperBoss
      ? `Super Boss · ${BOARD_SHAPE_LABELS[shape]}`
      : isMiniBoss
      ? `Boss · ${BOARD_SHAPE_LABELS[shape]}`
      : `${BOARD_SHAPE_LABELS[shape]} ${num}`,
  };
}

export function getCampaignLevel(levelNumber: number): LevelData {
  const num = Math.max(1, Math.floor(levelNumber));
  const cached = levelCache.get(num);
  if (cached) {
    return {
      ...cached,
      arrows: cached.arrows.map((a) => ({
        ...a,
        cells: a.cells.map((c) => ({ ...c })),
        dir: { ...a.dir },
      })),
    };
  }

  const bossTier: 'mini' | 'super' | undefined =
    num >= 5 && num % 5 === 0 ? (num % 10 === 0 ? 'super' : 'mini') : undefined;
  const isBoss = Boolean(bossTier);

  let data: LevelData;
  if (num === 1) {
    data = { ...buildLevel1(), shape: 'square', difficulty: 'normal' };
  } else if (num === 2) {
    data = { ...buildLevel2(), shape: 'square', difficulty: 'normal' };
  } else if (num <= LEVEL_CONFIGS.length) {
    const cfg = LEVEL_CONFIGS[num - 1];
    const difficulty: LevelDifficulty =
      cfg.difficulty ?? (bossTier === 'super' ? 'extreme' : isBoss ? 'hard' : 'normal');
    const mask = buildMask(cfg.width, cfg.height, cfg.shape);
    const arrows = generateSolvableArrows(
      cfg.width,
      cfg.height,
      mask,
      cfg.seed,
      cfg.minLen,
      cfg.maxLen,
      cfg.bendChance,
      cfg.maxArrows,
      difficulty
    );
    data = {
      levelNumber: cfg.levelNumber,
      name: cfg.name,
      chapter: cfg.chapter,
      width: cfg.width,
      height: cfg.height,
      shape: cfg.shape,
      difficulty,
      mask,
      arrows,
      isBoss,
      bossTier,
    };
  } else {
    // Infinite deterministic procedural shaped & hard levels for 25, 26, 27 ... ∞
    const meta = getCampaignLevelMeta(num);
    const seed = 3100 + num * 173;
    const sizeCycle = [10, 10, 11, 11, 12, 12];
    const baseDim = sizeCycle[(num - 25) % sizeCycle.length];
    const dim =
      meta.difficulty === 'extreme'
        ? Math.min(13, baseDim + 1)
        : isBoss
        ? Math.min(12, baseDim + 1)
        : baseDim;
    const mask = buildMask(dim, dim, meta.shape);
    const minLen =
      meta.difficulty === 'extreme' ? 4 : meta.difficulty === 'hard' ? 4 : 3;
    const maxLen =
      meta.difficulty === 'extreme'
        ? 10
        : meta.difficulty === 'hard'
        ? 9
        : Math.min(8, 6 + (num % 3));
    const bendChance =
      meta.difficulty === 'extreme'
        ? 0.85
        : meta.difficulty === 'hard'
        ? 0.8
        : 0.72;
    const arrows = generateSolvableArrows(
      dim,
      dim,
      mask,
      seed,
      minLen,
      maxLen,
      bendChance,
      undefined,
      meta.difficulty
    );
    data = {
      levelNumber: num,
      name: meta.name,
      chapter: 'Masterwork',
      width: dim,
      height: dim,
      shape: meta.shape,
      difficulty: meta.difficulty,
      mask,
      arrows,
      isBoss,
      bossTier,
    };
  }

  // Keep cache bounded so infinite scrolling never grows memory unboundedly
  if (levelCache.size > 120) {
    const firstKey = levelCache.keys().next().value;
    if (firstKey !== undefined) levelCache.delete(firstKey);
  }
  levelCache.set(num, data);

  return {
    ...data,
    arrows: data.arrows.map((a) => ({
      ...a,
      cells: a.cells.map((c) => ({ ...c })),
      dir: { ...a.dir },
    })),
  };
}

export interface HardShapedChallengeSpec {
  id: string;
  shape: BoardShape;
  title: string;
  subtitle: string;
  accent: string;
  baseSeed: number;
}

export const HARD_SHAPED_CHALLENGES: HardShapedChallengeSpec[] = [
  {
    id: 'heart',
    shape: 'heart',
    title: 'Crimson Heart',
    subtitle: 'Symmetric heart lock',
    accent: '#F43F5E',
    baseSeed: 8101,
  },
  {
    id: 'star',
    shape: 'star',
    title: 'Supernova Star',
    subtitle: '5-point star spikes',
    accent: '#F59E0B',
    baseSeed: 8209,
  },
  {
    id: 'crown',
    shape: 'crown',
    title: 'Royal Crown',
    subtitle: '3-peak golden fortress',
    accent: '#D97706',
    baseSeed: 8317,
  },
  {
    id: 'skull',
    shape: 'skull',
    title: 'Boss Skull',
    subtitle: 'Hollow-eye deadbolt',
    accent: '#DC2626',
    baseSeed: 8423,
  },
  {
    id: 'butterfly',
    shape: 'butterfly',
    title: 'Neon Butterfly',
    subtitle: 'Twin-wing bottleneck',
    accent: '#A855F7',
    baseSeed: 8539,
  },
  {
    id: 'shield',
    shape: 'shield',
    title: 'Knight Shield',
    subtitle: 'Crest armor puzzle',
    accent: '#0284C7',
    baseSeed: 8647,
  },
  {
    id: 'spiral',
    shape: 'spiral',
    title: 'Labyrinth Spiral',
    subtitle: 'Coiled multi-gate maze',
    accent: '#7C3AED',
    baseSeed: 8753,
  },
  {
    id: 'diamond',
    shape: 'diamond',
    title: 'Prism Diamond',
    subtitle: '4-edge diagonal trap',
    accent: '#06B6D4',
    baseSeed: 8861,
  },
  {
    id: 'hourglass',
    shape: 'hourglass',
    title: 'Time Hourglass',
    subtitle: 'Narrow waist choke',
    accent: '#EA580C',
    baseSeed: 8969,
  },
  {
    id: 'fortress',
    shape: 'fortress',
    title: 'Grand Fortress',
    subtitle: 'Double moat defense',
    accent: '#0F766E',
    baseSeed: 9091,
  },
  {
    id: 'compass',
    shape: 'compass',
    title: 'North Compass',
    subtitle: '4-axis vector knot',
    accent: '#2563EB',
    baseSeed: 9199,
  },
  {
    id: 'plus',
    shape: 'plus',
    title: 'Crossfire Plus',
    subtitle: 'Center intersection jam',
    accent: '#16A34A',
    baseSeed: 9311,
  },
];

export const HARD_SHAPED_REWARD: Record<'hard' | 'extreme', number> = {
  hard: 150,
  extreme: 250,
};

export function generateHardShapedLevel(
  shape: BoardShape,
  difficulty: 'hard' | 'extreme',
  seedOffset: number = 0
): LevelData {
  const spec =
    HARD_SHAPED_CHALLENGES.find((c) => c.shape === shape) ??
    HARD_SHAPED_CHALLENGES[0];
  const dim = difficulty === 'extreme' ? 12 : 10;
  const seed =
    spec.baseSeed +
    (difficulty === 'extreme' ? 50000 : 10000) +
    seedOffset * 3571;
  const mask = buildMask(dim, dim, shape);
  const arrows = generateSolvableArrows(
    dim,
    dim,
    mask,
    seed,
    difficulty === 'extreme' ? 4 : 4,
    difficulty === 'extreme' ? 11 : 9,
    difficulty === 'extreme' ? 0.86 : 0.8,
    undefined,
    difficulty
  );

  return {
    levelNumber: 0,
    name: `${spec.title}`,
    chapter: 'Hard & Shaped',
    width: dim,
    height: dim,
    shape,
    difficulty,
    mask,
    arrows,
    isHardShaped: true,
    shapedChallengeId: `${shape}_${difficulty}`,
  };
}

const ENDLESS_SHAPES: BoardShape[] = [
  'square',
  'diamond',
  'frame',
  'plus',
  'hourglass',
  'fortress',
  'compass',
];

export function generateEndlessLevel(
  size: 'small' | 'medium' | 'large',
  seed: number = Date.now()
): LevelData {
  const dims = size === 'small' ? 6 : size === 'medium' ? 8 : 10;
  const rng = mulberry32(seed);
  const shape = ENDLESS_SHAPES[Math.floor(rng() * ENDLESS_SHAPES.length)];
  const mask = buildMask(dims, dims, shape);
  const minLen = size === 'small' ? 2 : 3;
  const maxLen = size === 'small' ? 5 : size === 'medium' ? 6 : 8;
  const arrows = generateSolvableArrows(
    dims,
    dims,
    mask,
    seed,
    minLen,
    maxLen,
    0.7
  );

  return {
    levelNumber: 0,
    name: `Endless ${dims}×${dims}`,
    chapter: 'Endless',
    width: dims,
    height: dims,
    mask,
    arrows,
    isEndless: true,
    endlessSize: size,
  };
}

/** Generates a visually crisp demo board for the Title Screen live backdrop. */
export function generateTitleDemoBoard(seed: number): LevelData {
  const width = 8;
  const height = 8;
  const mask = buildMask(width, height, 'diamond');
  const arrows = generateSolvableArrows(width, height, mask, seed, 3, 6, 0.7);
  return {
    levelNumber: 0,
    name: 'Title Showcase',
    chapter: 'Endless',
    width,
    height,
    mask,
    arrows,
  };
}

/** Generates a deterministic daily challenge puzzle from YYYY-MM-DD. */
export function generateDailyChallengeLevel(dateKey: string): LevelData {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const seed = Math.abs(hash) + 991;
  const rng = mulberry32(seed);
  const shapes: BoardShape[] = [
    'star',
    'heart',
    'crown',
    'butterfly',
    'shield',
    'diamond',
    'compass',
    'fortress',
    'hourglass',
  ];
  const shape = shapes[Math.floor(rng() * shapes.length)];
  const width = 10;
  const height = 10;
  const mask = buildMask(width, height, shape);
  const arrows = generateSolvableArrows(
    width,
    height,
    mask,
    seed,
    3,
    7,
    0.76,
    undefined,
    'hard'
  );
  return {
    levelNumber: 0,
    name: `Daily · ${BOARD_SHAPE_LABELS[shape]}`,
    chapter: 'Daily Challenge',
    width,
    height,
    shape,
    difficulty: 'hard',
    mask,
    arrows,
    isDaily: true,
  };
}

