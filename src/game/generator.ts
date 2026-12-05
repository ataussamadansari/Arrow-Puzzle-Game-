import {
  ArrowData,
  BoardShape,
  Direction,
  LevelConfig,
  LevelData,
  Point,
} from './types';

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
function generateSolvableArrows(
  width: number,
  height: number,
  mask: boolean[][],
  seed: number,
  minLen: number,
  maxLen: number,
  bendChance: number,
  maxArrows?: number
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
    // First body step must be directly behind head so arrow tip matches dir cleanly
    const neckX = head.x - dir.dx;
    const neckY = head.y - dir.dy;
    if (!isFreeMaskCell(neckX, neckY)) return null;

    // Exclude ray cells so snake never curls into its own line of fire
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

      // Prefer turning according to bendChance for intriguing interlocking shapes
      const wantTurn = rng() < bendChance;
      const preferred = options.filter((o) => o.isTurn === wantTurn);
      const pool = preferred.length > 0 ? preferred : options;
      const pick = pool[Math.floor(rng() * pool.length)];

      revPath.push(pick.pt);
      localUsed.add(cellKey(pick.pt.x, pick.pt.y));
      prevDir = pick.d;
    }

    if (revPath.length < 2) return null;
    // Reverse so index 0 = tail, last = head
    return revPath.reverse();
  };

  // Multi-pass placement: Pass 0 = longer interlocking arrows, Pass 1 = medium/short filler
  const passes = [
    { minL: minLen, maxL: maxLen, attempts: validCells.length * 4 },
    { minL: 2, maxL: Math.max(3, Math.floor(maxLen * 0.7)), attempts: validCells.length * 5 },
  ];

  for (let passIdx = 0; passIdx < passes.length; passIdx++) {
    const pass = passes[passIdx];
    const candidatesPool = [...validCells];
    shuffleInPlace(candidatesPool);

    let tries = 0;
    for (let i = 0; i < pass.attempts; i++) {
      if (maxArrows && arrows.length >= maxArrows) break;
      tries++;

      const head =
        candidatesPool[i % candidatesPool.length];
      if (occupied.has(cellKey(head.x, head.y))) continue;

      const dirs = [...CARDINAL_DIRS];
      shuffleInPlace(dirs);

      // Score valid directions to prefer interlocking (pointing inward / crossing other arrows)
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

        // Calculate interlocking score: reward arrows that interact with existing arrows
        // and bend cleanly rather than trivially facing immediate border edge
        const rayLen = getRayCells(head, dir, width, height).length;
        const interactionBonus =
          (check.depsOfCand.size > 0 ? 12 : 0) +
          (check.dependentsOfCand.size > 0 ? 14 : 0);
        const inwardBonus = rayLen >= 2 ? 4 : 0;
        const lengthBonus = cells.length * 1.6;
        const score = interactionBonus + inwardBonus + lengthBonus + rng() * 3;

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
        for (const c of arrow.cells) {
          occupied.set(cellKey(c.x, c.y), id);
        }
        deps.set(id, bestChoice.depsOfCand);
        for (const dependentId of bestChoice.dependentsOfCand) {
          const set = deps.get(dependentId);
          if (set) set.add(id);
        }
      }
      if (tries > 2600) break;
    }
  }

  assignInkColors(arrows, rng);
  return arrows;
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

  // Chapter 3: Labyrinth (13–18)
  { levelNumber: 13, name: 'Atrium', chapter: 'Labyrinth', width: 9, height: 9, shape: 'frame', seed: 1381, minLen: 3, maxLen: 6, bendChance: 0.68 },
  { levelNumber: 14, name: 'Starburst', chapter: 'Labyrinth', width: 9, height: 9, shape: 'plus', seed: 1489, minLen: 3, maxLen: 6, bendChance: 0.68 },
  { levelNumber: 15, name: 'Cascade', chapter: 'Labyrinth', width: 9, height: 9, shape: 'square', seed: 1597, minLen: 3, maxLen: 7, bendChance: 0.74 },
  { levelNumber: 16, name: 'Chevron', chapter: 'Labyrinth', width: 9, height: 9, shape: 'chevron', seed: 1699, minLen: 3, maxLen: 6, bendChance: 0.7 },
  { levelNumber: 17, name: 'Braided', chapter: 'Labyrinth', width: 10, height: 10, shape: 'square', seed: 1801, minLen: 4, maxLen: 7, bendChance: 0.75 },
  { levelNumber: 18, name: 'Citadel', chapter: 'Labyrinth', width: 10, height: 10, shape: 'fortress', seed: 1907, minLen: 3, maxLen: 7, bendChance: 0.72 },

  // Chapter 4: Masterwork (19–24)
  { levelNumber: 19, name: 'Monolith', chapter: 'Masterwork', width: 10, height: 10, shape: 'square', seed: 2029, minLen: 4, maxLen: 8, bendChance: 0.76 },
  { levelNumber: 20, name: 'Compass', chapter: 'Masterwork', width: 11, height: 11, shape: 'compass', seed: 2143, minLen: 3, maxLen: 7, bendChance: 0.74 },
  { levelNumber: 21, name: 'Tessera', chapter: 'Masterwork', width: 11, height: 11, shape: 'square', seed: 2267, minLen: 4, maxLen: 8, bendChance: 0.78 },
  { levelNumber: 22, name: 'Vortex', chapter: 'Masterwork', width: 11, height: 11, shape: 'diamond', seed: 2381, minLen: 4, maxLen: 8, bendChance: 0.78 },
  { levelNumber: 23, name: 'Grand Gallery', chapter: 'Masterwork', width: 12, height: 12, shape: 'fortress', seed: 2503, minLen: 4, maxLen: 8, bendChance: 0.78 },
  { levelNumber: 24, name: 'Apex', chapter: 'Masterwork', width: 12, height: 12, shape: 'square', seed: 2633, minLen: 4, maxLen: 9, bendChance: 0.8 },
];

const levelCache = new Map<number, LevelData>();

const INFINITE_SHAPES: BoardShape[] = [
  'square',
  'diamond',
  'frame',
  'pillars',
  'heart',
  'hourglass',
  'plus',
  'chevron',
  'fortress',
  'compass',
];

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
    data = buildLevel1();
  } else if (num === 2) {
    data = buildLevel2();
  } else if (num <= LEVEL_CONFIGS.length) {
    const cfg = LEVEL_CONFIGS[num - 1];
    const mask = buildMask(cfg.width, cfg.height, cfg.shape);
    const arrows = generateSolvableArrows(
      cfg.width,
      cfg.height,
      mask,
      cfg.seed,
      cfg.minLen,
      cfg.maxLen,
      cfg.bendChance,
      cfg.maxArrows
    );
    data = {
      levelNumber: cfg.levelNumber,
      name: cfg.name,
      chapter: cfg.chapter,
      width: cfg.width,
      height: cfg.height,
      mask,
      arrows,
      isBoss,
      bossTier,
    };
  } else {
    // Infinite deterministic procedural levels for 25, 26, 27 ... ∞
    const seed = 3100 + num * 173;
    const shape = INFINITE_SHAPES[(num - 25) % INFINITE_SHAPES.length];
    const sizeCycle = [9, 10, 10, 11, 11, 12];
    const baseDim = sizeCycle[(num - 25) % sizeCycle.length];
    const dim = isBoss ? Math.min(12, baseDim + 1) : baseDim;
    const mask = buildMask(dim, dim, shape);
    const minLen = 3 + ((num % 2 === 0) ? 1 : 0);
    const maxLen = Math.min(9, 6 + (num % 4) + (bossTier === 'super' ? 1 : 0));
    const bendChance = Math.min(0.84, 0.72 + ((num % 3) * 0.03) + (isBoss ? 0.04 : 0));
    const arrows = generateSolvableArrows(
      dim,
      dim,
      mask,
      seed,
      minLen,
      maxLen,
      bendChance
    );
    data = {
      levelNumber: num,
      name: bossTier === 'super' ? `Super Boss ${num}` : isBoss ? `Boss Stage ${num}` : `Stage ${num}`,
      chapter: 'Masterwork',
      width: dim,
      height: dim,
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
  const shapes: BoardShape[] = ['diamond', 'heart', 'compass', 'fortress', 'hourglass'];
  const shape = shapes[Math.floor(rng() * shapes.length)];
  const width = 8;
  const height = 8;
  const mask = buildMask(width, height, shape);
  const arrows = generateSolvableArrows(width, height, mask, seed, 3, 6, 0.72);
  return {
    levelNumber: 0,
    name: 'Daily Challenge',
    chapter: 'Daily Challenge',
    width,
    height,
    mask,
    arrows,
    isDaily: true,
  };
}

