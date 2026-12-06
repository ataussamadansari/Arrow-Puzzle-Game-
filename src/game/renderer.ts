import { cellKey } from './generator';
import { getPremiumThemeSpec, PremiumThemeId } from './premiumThemes';
import {
  ArrowData,
  ArrowThemeId,
  Direction,
  GameMode,
  HintState,
  LevelData,
  Point,
} from './types';

export const ARROW_THEME_PALETTES: Record<ArrowThemeId, string[]> = {
  // Matches Screenshot 8 "Arrow Out": crisp royal violet + bright aqua highlights
  behance: ['#6B3DF5', '#00CCF5', '#7B4BFF', '#4F46E5', '#15B8E6'],
  candy: ['#FF3E9D', '#00D2FF', '#9B51E0', '#FF9F1C', '#1DD182'],
  sunset: ['#FF4D6D', '#FF8C42', '#9D4EDD', '#FF595E', '#FFB703'],
  lagoon: ['#00B4D8', '#06D6A0', '#118AB2', '#0CB89E', '#3A86FF'],
  ink: ['#1E293B', '#2357B8', '#0E766E', '#B85D19', '#5643B8'],
};

interface EscapingAnim {
  arrow: ArrowData;
  dist: number;
  speed: number;
  exitThreshold: number;
  burstSpawned: boolean;
  opacity: number;
}

interface BlockedAnim {
  arrowId: number;
  elapsed: number;
  lungeDuration: number;
  returnDuration: number;
  maxLunge: number;
  impactFired: boolean;
  blockerCell: Point;
}

interface ImpactFlash {
  cell: Point;
  elapsed: number;
  duration: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
}

export interface EngineCallbacks {
  onArrowTap: (arrowId: number) => void;
  onZoomChange?: (zoom: number) => void;
}

const MAX_PARTICLES = 130;

export class ArrowBoardEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private rafId: number = 0;
  private resizeObserver: ResizeObserver | null = null;
  private lastTime: number = 0;
  private clock: number = 0;

  private level: LevelData | null = null;
  private activeArrows: ArrowData[] = [];
  private arrowTheme: ArrowThemeId = 'behance';
  private customArrowPalette: string[] | null = null;
  private premiumTheme: PremiumThemeId | null = null;
  private gameMode: GameMode = 'arrow_out';
  private showSightline: boolean = false;
  private hint: HintState | null = null;
  private tutorialArrowId: number | null = null;
  private interactive: boolean = true;

  private escaping: EscapingAnim[] = [];
  private blockedAnims: Map<number, BlockedAnim> = new Map();
  private impactFlashes: ImpactFlash[] = [];
  private particles: Particle[] = [];
  private boardSpawnTime: number = 0;

  private widthCss: number = 800;
  private heightCss: number = 600;
  private dpr: number = 1;
  private zoom: number = 1;
  private targetZoom: number = 1;
  private panX: number = 0;
  private panY: number = 0;
  private shakeTime: number = 0;
  private shakeDuration: number = 0.24;
  private shakeAmp: number = 0;

  private hoveredArrowId: number | null = null;
  private pointerDown: boolean = false;
  private isDragging: boolean = false;
  private downClientX: number = 0;
  private downClientY: number = 0;
  private lastDragX: number = 0;
  private lastDragY: number = 0;

  private boardOriginX: number = 0;
  private boardOriginY: number = 0;
  private cellSize: number = 56;
  private reducedMotion: boolean = false;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.ctx = context;
    this.callbacks = callbacks;

    if (typeof window !== 'undefined' && window.matchMedia) {
      this.reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
    }

    this.bindEvents();
    this.handleResize();
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public setLevel(
    level: LevelData,
    activeArrows: ArrowData[],
    resetCamera: boolean = true
  ) {
    this.level = level;
    this.activeArrows = activeArrows;
    this.escaping = [];
    this.blockedAnims.clear();
    this.impactFlashes = [];
    this.hoveredArrowId = null;
    this.boardSpawnTime = this.clock;
    if (resetCamera) {
      this.zoom = 1;
      this.targetZoom = 1;
      this.panX = 0;
      this.panY = 0;
      this.callbacks.onZoomChange?.(1);
    }
  }

  public syncActiveArrows(activeArrows: ArrowData[]) {
    this.activeArrows = activeArrows;
    if (
      this.hoveredArrowId !== null &&
      !activeArrows.some((a) => a.id === this.hoveredArrowId)
    ) {
      this.hoveredArrowId = null;
    }
  }

  public setVisualOptions(options: {
    arrowTheme: ArrowThemeId;
    customArrowPalette?: string[] | null;
    premiumTheme?: PremiumThemeId | null;
    gameMode: GameMode;
    showSightline: boolean;
    hint: HintState | null;
    tutorialArrowId?: number | null;
    interactive: boolean;
  }) {
    this.arrowTheme = options.arrowTheme;
    if (options.customArrowPalette !== undefined) {
      this.customArrowPalette = options.customArrowPalette;
    }
    if (options.premiumTheme !== undefined) {
      this.premiumTheme = options.premiumTheme;
    }
    this.gameMode = options.gameMode;
    this.showSightline = options.showSightline;
    this.hint = options.hint;
    if (options.tutorialArrowId !== undefined) {
      this.tutorialArrowId = options.tutorialArrowId;
    }
    this.interactive = options.interactive;
  }

  public triggerEscapeAnimation(arrow: ArrowData) {
    if (!this.level) return;
    const head = arrow.cells[arrow.cells.length - 1];
    const distToEdge =
      arrow.dir.dx > 0
        ? this.level.width - head.x
        : arrow.dir.dx < 0
        ? head.x + 1
        : arrow.dir.dy > 0
        ? this.level.height - head.y
        : head.y + 1;

    const totalLen = arrow.cells.length - 1;
    this.escaping.push({
      arrow,
      dist: 0,
      speed: this.reducedMotion ? 36 : 16.5,
      exitThreshold: distToEdge + totalLen + 3.8,
      burstSpawned: false,
      opacity: 1,
    });
    this.blockedAnims.delete(arrow.id);
  }

  public triggerBlockedAnimation(
    arrow: ArrowData,
    blockerCell: Point,
    emptySteps: number
  ) {
    if (this.blockedAnims.has(arrow.id)) return;
    this.blockedAnims.set(arrow.id, {
      arrowId: arrow.id,
      elapsed: 0,
      lungeDuration: 0.085,
      returnDuration: 0.165,
      maxLunge: emptySteps + 0.3,
      impactFired: false,
      blockerCell,
    });
  }

  public isArrowRecoiling(arrowId: number): boolean {
    return this.blockedAnims.has(arrowId);
  }

  public setZoom(nextZoom: number) {
    const clamped = Math.max(0.75, Math.min(2.2, nextZoom));
    this.targetZoom = clamped;
    if (clamped <= 1.02) {
      this.panX = 0;
      this.panY = 0;
    }
    this.callbacks.onZoomChange?.(clamped);
  }

  public resetCamera() {
    this.targetZoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.callbacks.onZoomChange?.(1);
  }

  public destroy() {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
    this.canvas.removeEventListener('wheel', this.onWheel);
  }

  private bindEvents() {
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointerleave', this.onPointerLeave);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    if (this.canvas.parentElement) {
      this.resizeObserver.observe(this.canvas.parentElement);
    }
  }

  private handleResize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    this.widthCss = rect.width;
    this.heightCss = rect.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(rect.width * this.dpr);
    this.canvas.height = Math.round(rect.height * this.dpr);
    this.canvas.style.width = `${rect.width}px`;
    this.canvas.style.height = `${rect.height}px`;
  }

  private computeLayout() {
    if (!this.level) return;
    const padX = 28;
    const padY = 28;
    const availW = Math.max(180, this.widthCss - padX * 2);
    const availH = Math.max(180, this.heightCss - padY * 2);

    const baseCell = Math.min(
      availW / (this.level.width + 0.9),
      availH / (this.level.height + 0.9),
      74
    );

    this.cellSize = baseCell * this.zoom;
    const boardW = this.level.width * this.cellSize;
    const boardH = this.level.height * this.cellSize;

    this.boardOriginX = (this.widthCss - boardW) / 2 + this.panX;
    this.boardOriginY = (this.heightCss - boardH) / 2 + this.panY;
  }

  private clientToGrid(clientX: number, clientY: number): { gx: number; gy: number } {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    return {
      gx: (x - this.boardOriginX) / this.cellSize,
      gy: (y - this.boardOriginY) / this.cellSize,
    };
  }

  private hitTestArrow(clientX: number, clientY: number): number | null {
    if (!this.level || this.activeArrows.length === 0) return null;
    const { gx, gy } = this.clientToGrid(clientX, clientY);
    const cellX = Math.floor(gx);
    const cellY = Math.floor(gy);

    for (const a of this.activeArrows) {
      for (const c of a.cells) {
        if (c.x === cellX && c.y === cellY) {
          return a.id;
        }
      }
    }

    let bestId: number | null = null;
    let bestDistSq = 0.44 * 0.44;
    for (const a of this.activeArrows) {
      for (const c of a.cells) {
        const dx = gx - (c.x + 0.5);
        const dy = gy - (c.y + 0.5);
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestId = a.id;
        }
      }
    }
    return bestId;
  }

  private onPointerDown = (e: PointerEvent) => {
    if (!this.interactive) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.pointerDown = true;
    this.isDragging = false;
    this.downClientX = e.clientX;
    this.downClientY = e.clientY;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.pointerDown) {
      const totalDx = e.clientX - this.downClientX;
      const totalDy = e.clientY - this.downClientY;
      if (Math.hypot(totalDx, totalDy) > 7 && this.zoom > 1.02) {
        this.isDragging = true;
      }
      if (this.isDragging) {
        const stepX = e.clientX - this.lastDragX;
        const stepY = e.clientY - this.lastDragY;
        const maxPanX = this.widthCss * 0.42 * (this.zoom - 0.7);
        const maxPanY = this.heightCss * 0.42 * (this.zoom - 0.7);
        this.panX = Math.max(-maxPanX, Math.min(maxPanX, this.panX + stepX));
        this.panY = Math.max(-maxPanY, Math.min(maxPanY, this.panY + stepY));
        this.lastDragX = e.clientX;
        this.lastDragY = e.clientY;
        this.canvas.style.cursor = 'grabbing';
        return;
      }
    }

    if (!this.interactive) {
      this.hoveredArrowId = null;
      this.canvas.style.cursor = 'default';
      return;
    }

    const hit = this.hitTestArrow(e.clientX, e.clientY);
    this.hoveredArrowId = hit;
    this.canvas.style.cursor = hit !== null ? 'pointer' : this.zoom > 1.02 ? 'grab' : 'default';
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.pointerDown) return;
    const wasDragging = this.isDragging;
    this.pointerDown = false;
    this.isDragging = false;

    if (wasDragging) {
      this.canvas.style.cursor = this.zoom > 1.02 ? 'grab' : 'default';
      return;
    }

    if (!this.interactive) return;
    const hit = this.hitTestArrow(e.clientX, e.clientY);
    if (hit !== null) {
      this.callbacks.onArrowTap(hit);
    }
  };

  private onPointerLeave = () => {
    this.hoveredArrowId = null;
  };

  private onWheel = (e: WheelEvent) => {
    if (!this.interactive) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    this.setZoom(this.targetZoom * factor);
  };

  private loop = (now: number) => {
    const rawDt = (now - this.lastTime) / 1000;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);
    this.lastTime = now;
    this.clock += dt;

    this.update(dt);
    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number) {
    this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * 14);
    this.computeLayout();

    for (let i = this.escaping.length - 1; i >= 0; i--) {
      const anim = this.escaping[i];
      anim.speed += dt * 46;
      anim.dist += anim.speed * dt;

      if (!anim.burstSpawned && this.level) {
        const head = anim.arrow.cells[anim.arrow.cells.length - 1];
        const edgeDist =
          anim.arrow.dir.dx > 0
            ? this.level.width - head.x - 0.5
            : anim.arrow.dir.dx < 0
            ? head.x + 0.5
            : anim.arrow.dir.dy > 0
            ? this.level.height - head.y - 0.5
            : head.y + 0.5;
        if (anim.dist >= edgeDist) {
          anim.burstSpawned = true;
          this.spawnExitParticles(anim.arrow, edgeDist);
        }
      }

      if (anim.dist > anim.exitThreshold - 2.2) {
        anim.opacity = Math.max(0, (anim.exitThreshold - anim.dist) / 2.2);
      }
      if (anim.dist >= anim.exitThreshold) {
        this.escaping.splice(i, 1);
      }
    }

    for (const [arrowId, anim] of this.blockedAnims.entries()) {
      anim.elapsed += dt;
      if (!anim.impactFired && anim.elapsed >= anim.lungeDuration) {
        anim.impactFired = true;
        this.impactFlashes.push({
          cell: anim.blockerCell,
          elapsed: 0,
          duration: 0.44,
        });
        if (!this.reducedMotion) {
          this.shakeTime = this.shakeDuration;
          this.shakeAmp = 5.5;
        }
        this.spawnImpactSparks(anim.blockerCell);
      }
      if (anim.elapsed >= anim.lungeDuration + anim.returnDuration) {
        this.blockedAnims.delete(arrowId);
      }
    }

    for (let i = this.impactFlashes.length - 1; i >= 0; i--) {
      this.impactFlashes[i].elapsed += dt;
      if (this.impactFlashes[i].elapsed >= this.impactFlashes[i].duration) {
        this.impactFlashes.splice(i, 1);
      }
    }

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.08, dt);
      p.vy *= Math.pow(0.08, dt);
      p.rot += p.vrot * dt;
      p.alpha = 1 - p.life / p.maxLife;
    }
  }

  private getArrowColor(arrow: ArrowData): string {
    const premiumSpec = getPremiumThemeSpec(this.premiumTheme);
    const palette =
      premiumSpec?.arrowPalette ??
      this.customArrowPalette ??
      ARROW_THEME_PALETTES[this.arrowTheme] ??
      ARROW_THEME_PALETTES.behance;
    return palette[arrow.colorIndex % palette.length];
  }

  private spawnExitParticles(arrow: ArrowData, edgeDist: number) {
    if (this.reducedMotion) return;
    const head = arrow.cells[arrow.cells.length - 1];
    const ex =
      this.boardOriginX + (head.x + 0.5 + arrow.dir.dx * edgeDist) * this.cellSize;
    const ey =
      this.boardOriginY + (head.y + 0.5 + arrow.dir.dy * edgeDist) * this.cellSize;
    const color = this.getArrowColor(arrow);

    for (let i = 0; i < 10; i++) {
      if (this.particles.length >= MAX_PARTICLES) break;
      const spread = (Math.random() - 0.5) * 1.5;
      const baseAngle = Math.atan2(arrow.dir.dy, arrow.dir.dx);
      const angle = baseAngle + spread;
      const speed = 75 + Math.random() * 145;
      this.particles.push({
        x: ex,
        y: ey,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 4 + Math.random() * 4,
        color: i % 3 === 0 ? '#FFE600' : color,
        alpha: 0.95,
        life: 0,
        maxLife: 0.38 + Math.random() * 0.24,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 9,
      });
    }
  }

  private spawnImpactSparks(cell: Point) {
    if (this.reducedMotion) return;
    const cx = this.boardOriginX + (cell.x + 0.5) * this.cellSize;
    const cy = this.boardOriginY + (cell.y + 0.5) * this.cellSize;

    for (let i = 0; i < 9; i++) {
      if (this.particles.length >= MAX_PARTICLES) break;
      const angle = (Math.PI * 2 * i) / 9 + (Math.random() - 0.5) * 0.4;
      const speed = 65 + Math.random() * 90;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 4 + Math.random() * 3,
        color: '#FF2E93',
        alpha: 0.95,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.14,
        rot: angle,
        vrot: 4,
      });
    }
  }

  private sampleExtendedPolyline(
    cells: Point[],
    dir: Direction,
    sStart: number,
    sEnd: number
  ): Point[] {
    const L = cells.length - 1;
    const pointAt = (s: number): Point => {
      if (s <= 0) return { x: cells[0].x + 0.5, y: cells[0].y + 0.5 };
      if (s < L) {
        const idx = Math.floor(s);
        const f = s - idx;
        return {
          x: cells[idx].x + 0.5 + (cells[idx + 1].x - cells[idx].x) * f,
          y: cells[idx].y + 0.5 + (cells[idx + 1].y - cells[idx].y) * f,
        };
      }
      const extra = s - L;
      const head = cells[L];
      return {
        x: head.x + 0.5 + dir.dx * extra,
        y: head.y + 0.5 + dir.dy * extra,
      };
    };

    const pts: Point[] = [pointAt(sStart)];
    const firstInt = Math.floor(sStart) + 1;
    const lastInt = Math.min(L, Math.ceil(sEnd) - 1);
    for (let k = firstInt; k <= lastInt; k++) {
      if (k > sStart && k < sEnd) {
        pts.push({ x: cells[k].x + 0.5, y: cells[k].y + 0.5 });
      }
    }
    pts.push(pointAt(sEnd));
    return pts;
  }

  private render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, this.widthCss, this.heightCss);

    if (!this.level) {
      ctx.restore();
      return;
    }

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTime > 0) {
      const progress = this.shakeTime / this.shakeDuration;
      const mag = this.shakeAmp * progress * progress;
      shakeX = Math.sin(this.clock * 78) * mag;
      shakeY = Math.cos(this.clock * 64) * mag * 0.65;
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    this.drawBoardPlate(ctx);
    this.drawSightlinesAndHintRays(ctx);
    this.drawImpactFlashes(ctx);

    const spawnElapsed = this.clock - this.boardSpawnTime;
    for (let idx = 0; idx < this.activeArrows.length; idx++) {
      const arrow = this.activeArrows[idx];
      const blocked = this.blockedAnims.get(arrow.id);
      let displacement = 0;
      let isErrorTint = false;

      if (blocked) {
        if (blocked.elapsed < blocked.lungeDuration) {
          const t = blocked.elapsed / blocked.lungeDuration;
          displacement = blocked.maxLunge * (t * t);
        } else {
          const t =
            (blocked.elapsed - blocked.lungeDuration) / blocked.returnDuration;
          const easeOut = 1 - Math.pow(1 - Math.min(1, t), 3);
          displacement = blocked.maxLunge * (1 - easeOut);
          isErrorTint = t < 0.72;
        }
      }

      const entryDelay = Math.min(0.28, idx * 0.014);
      const entryT = this.reducedMotion
        ? 1
        : Math.max(0, Math.min(1, (spawnElapsed - entryDelay) / 0.22));
      const easedEntry = 1 - Math.pow(1 - entryT, 3);

      const isHovered = this.hoveredArrowId === arrow.id;
      const isHinted = this.hint !== null && this.hint.arrowId === arrow.id;

      this.drawArrow(ctx, arrow, displacement, {
        opacity: easedEntry,
        isHovered,
        isHinted,
        isErrorTint,
      });
    }

    for (const anim of this.escaping) {
      this.drawArrow(ctx, anim.arrow, anim.dist, {
        opacity: anim.opacity,
        isHovered: false,
        isHinted: false,
        isErrorTint: false,
        isEscaping: true,
      });
    }

    if (this.hint) {
      const hintedArrow = this.activeArrows.find(
        (a) => a.id === this.hint!.arrowId
      );
      if (hintedArrow) {
        this.drawHintBeacon(ctx, hintedArrow);
      }
    }

    this.drawParticles(ctx);

    if (this.tutorialArrowId !== null && this.interactive) {
      const tutorialArrow = this.activeArrows.find(
        (a) => a.id === this.tutorialArrowId
      );
      if (tutorialArrow) {
        this.drawTutorialHand(ctx, tutorialArrow);
      }
    }

    ctx.restore();
    ctx.restore();
  }

  private drawBoardPlate(ctx: CanvasRenderingContext2D) {
    if (!this.level) return;
    const pad = Math.max(16, this.cellSize * 0.36);
    const x = this.boardOriginX - pad;
    const y = this.boardOriginY - pad;
    const w = this.level.width * this.cellSize + pad * 2;
    const h = this.level.height * this.cellSize + pad * 2;
    const radius = Math.min(30, Math.max(18, this.cellSize * 0.42));

    const isBoss = Boolean(this.level.isBoss);
    const isSuperBoss = this.level.bossTier === 'super';
    const isExtreme = this.level.difficulty === 'extreme';
    const isHard = this.level.difficulty === 'hard';
    const premiumSpec = getPremiumThemeSpec(this.premiumTheme);

    let hasCutout = false;
    for (let gy = 0; gy < this.level.height && !hasCutout; gy++) {
      for (let gx = 0; gx < this.level.width; gx++) {
        if (!this.level.mask[gy][gx]) {
          hasCutout = true;
          break;
        }
      }
    }

    ctx.save();
    // Chunky 3D bottom lip (Super Boss / Extreme / Boss / Hard / Premium / Classic)
    ctx.fillStyle = isSuperBoss
      ? 'rgba(245, 158, 11, 0.95)'
      : isExtreme
      ? 'rgba(220, 38, 38, 0.94)'
      : isBoss
      ? 'rgba(251, 113, 133, 0.92)'
      : isHard
      ? 'rgba(139, 92, 246, 0.92)'
      : premiumSpec
      ? premiumSpec.boardLip
      : 'rgba(175, 224, 255, 0.92)';
    this.roundRectPath(ctx, x, y + 6, w, h, radius);
    ctx.fill();

    // Crisp glossy card face
    ctx.shadowColor = isSuperBoss
      ? 'rgba(217, 119, 6, 0.34)'
      : isExtreme
      ? 'rgba(220, 38, 38, 0.32)'
      : isBoss
      ? 'rgba(225, 29, 72, 0.28)'
      : isHard
      ? 'rgba(124, 58, 237, 0.26)'
      : premiumSpec
      ? premiumSpec.boardShadow
      : 'rgba(0, 74, 153, 0.22)';
    ctx.shadowBlur = premiumSpec?.isDarkBoard ? 30 : 24;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = premiumSpec
      ? premiumSpec.boardFace
      : isSuperBoss
      ? '#FFFDF5'
      : isExtreme
      ? '#FFF8F8'
      : isBoss
      ? '#FFF9FA'
      : isHard
      ? '#FAF7FF'
      : '#FFFFFF';
    this.roundRectPath(ctx, x, y, w, h, radius);
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.lineWidth = isBoss || isHard || isExtreme || premiumSpec ? 3.5 : 3;
    ctx.strokeStyle = isSuperBoss
      ? 'rgba(250, 204, 21, 0.95)'
      : isExtreme
      ? 'rgba(248, 113, 113, 0.92)'
      : isBoss
      ? 'rgba(251, 113, 133, 0.85)'
      : isHard
      ? 'rgba(167, 139, 250, 0.9)'
      : premiumSpec
      ? premiumSpec.boardBorder
      : 'rgba(255, 255, 255, 0.95)';
    ctx.stroke();

    // Sculpted Shaped-Board Silhouette (renders unmistakably crisp Heart/Star/Crown/Skull/Butterfly/etc.)
    if (hasCutout) {
      const shapeFill = premiumSpec?.isDarkBoard
        ? 'rgba(255, 255, 255, 0.065)'
        : isExtreme
        ? 'rgba(244, 63, 94, 0.09)'
        : isHard
        ? 'rgba(139, 92, 246, 0.09)'
        : 'rgba(56, 189, 248, 0.09)';
      const shapeStroke = premiumSpec?.isDarkBoard
        ? premiumSpec.boardBorder
        : isExtreme
        ? 'rgba(225, 29, 72, 0.42)'
        : isHard
        ? 'rgba(124, 58, 237, 0.38)'
        : 'rgba(2, 132, 199, 0.34)';

      ctx.fillStyle = shapeFill;
      for (let gy = 0; gy < this.level.height; gy++) {
        for (let gx = 0; gx < this.level.width; gx++) {
          if (!this.level.mask[gy][gx]) continue;
          const cellX = this.boardOriginX + gx * this.cellSize;
          const cellY = this.boardOriginY + gy * this.cellSize;
          ctx.fillRect(cellX, cellY, this.cellSize, this.cellSize);
        }
      }

      // Draw crisp continuous perimeter edges along active-to-inactive mask transitions
      ctx.strokeStyle = shapeStroke;
      ctx.lineWidth = Math.max(2, Math.min(3.2, this.cellSize * 0.065));
      ctx.lineCap = 'round';
      ctx.beginPath();
      const isActive = (gx: number, gy: number) =>
        gx >= 0 &&
        gx < this.level!.width &&
        gy >= 0 &&
        gy < this.level!.height &&
        Boolean(this.level!.mask[gy][gx]);

      for (let gy = 0; gy < this.level.height; gy++) {
        for (let gx = 0; gx < this.level.width; gx++) {
          if (!this.level.mask[gy][gx]) continue;
          const x0 = this.boardOriginX + gx * this.cellSize;
          const y0 = this.boardOriginY + gy * this.cellSize;
          const x1 = x0 + this.cellSize;
          const y1 = y0 + this.cellSize;
          if (!isActive(gx, gy - 1)) {
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y0);
          }
          if (!isActive(gx, gy + 1)) {
            ctx.moveTo(x0, y1);
            ctx.lineTo(x1, y1);
          }
          if (!isActive(gx - 1, gy)) {
            ctx.moveTo(x0, y0);
            ctx.lineTo(x0, y1);
          }
          if (!isActive(gx + 1, gy)) {
            ctx.moveTo(x1, y0);
            ctx.lineTo(x1, y1);
          }
        }
      }
      ctx.stroke();
    }

    // Dot matrix matching theme
    const dotRadius = Math.max(2, Math.min(3.2, this.cellSize * 0.055));

    if (this.showSightline) {
      ctx.strokeStyle = premiumSpec
        ? premiumSpec.gridLineColor
        : 'rgba(139, 92, 246, 0.14)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= this.level.width; gx++) {
        const px = this.boardOriginX + gx * this.cellSize;
        ctx.beginPath();
        ctx.moveTo(px, this.boardOriginY);
        ctx.lineTo(px, this.boardOriginY + this.level.height * this.cellSize);
        ctx.stroke();
      }
      for (let gy = 0; gy <= this.level.height; gy++) {
        const py = this.boardOriginY + gy * this.cellSize;
        ctx.beginPath();
        ctx.moveTo(this.boardOriginX, py);
        ctx.lineTo(this.boardOriginX + this.level.width * this.cellSize, py);
        ctx.stroke();
      }
    }

    const dotFill = premiumSpec ? premiumSpec.dotColor : '#D7E2FA';
    for (let gy = 0; gy < this.level.height; gy++) {
      for (let gx = 0; gx < this.level.width; gx++) {
        if (!this.level.mask[gy][gx]) continue;
        const cx = this.boardOriginX + (gx + 0.5) * this.cellSize;
        const cy = this.boardOriginY + (gy + 0.5) * this.cellSize;
        ctx.fillStyle = dotFill;
        ctx.beginPath();
        ctx.arc(cx, cy, dotRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawSightlinesAndHintRays(ctx: CanvasRenderingContext2D) {
    if (!this.level) return;

    if (this.showSightline && this.hoveredArrowId !== null) {
      const arrow = this.activeArrows.find((a) => a.id === this.hoveredArrowId);
      if (arrow) {
        this.drawRayLine(ctx, arrow, 'rgba(107, 61, 245, 0.36)', false);
      }
    }

    if (this.hint && this.hint.tier === 2) {
      const arrow = this.activeArrows.find((a) => a.id === this.hint!.arrowId);
      if (arrow) {
        this.drawRayLine(ctx, arrow, '#00C46A', true);
      }
    }
  }

  private drawRayLine(
    ctx: CanvasRenderingContext2D,
    arrow: ArrowData,
    color: string,
    isHintCorridor: boolean
  ) {
    if (!this.level) return;
    const head = arrow.cells[arrow.cells.length - 1];
    const startX =
      this.boardOriginX + (head.x + 0.5 + arrow.dir.dx * 0.35) * this.cellSize;
    const startY =
      this.boardOriginY + (head.y + 0.5 + arrow.dir.dy * 0.35) * this.cellSize;

    const edgeSteps =
      arrow.dir.dx > 0
        ? this.level.width - head.x - 0.1
        : arrow.dir.dx < 0
        ? head.x + 0.9
        : arrow.dir.dy > 0
        ? this.level.height - head.y - 0.1
        : head.y + 0.9;

    const endX =
      this.boardOriginX +
      (head.x + 0.5 + arrow.dir.dx * edgeSteps) * this.cellSize;
    const endY =
      this.boardOriginY +
      (head.y + 0.5 + arrow.dir.dy * edgeSteps) * this.cellSize;

    ctx.save();
    if (isHintCorridor) {
      ctx.strokeStyle = 'rgba(0, 196, 106, 0.16)';
      ctx.lineWidth = this.cellSize * 0.46;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(3, this.cellSize * 0.075);
      ctx.setLineDash([8, 7]);
      ctx.lineDashOffset = -this.clock * 42;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      ctx.setLineDash([]);
      const angle = Math.atan2(arrow.dir.dy, arrow.dir.dx);
      const chevSize = Math.max(8, this.cellSize * 0.18);
      ctx.translate(endX, endY);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(-chevSize, -chevSize * 0.75);
      ctx.lineTo(0, 0);
      ctx.lineTo(-chevSize, chevSize * 0.75);
      ctx.stroke();
    } else {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(2, this.cellSize * 0.05);
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawImpactFlashes(ctx: CanvasRenderingContext2D) {
    for (const flash of this.impactFlashes) {
      const t = flash.elapsed / flash.duration;
      const alpha = (1 - t) * (1 - t);
      const cx = this.boardOriginX + (flash.cell.x + 0.5) * this.cellSize;
      const cy = this.boardOriginY + (flash.cell.y + 0.5) * this.cellSize;
      const radius = this.cellSize * (0.28 + t * 0.36);

      ctx.save();
      ctx.fillStyle = `rgba(255, 46, 147, ${alpha * 0.25})`;
      ctx.beginPath();
      ctx.arc(cx, cy, this.cellSize * 0.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(255, 46, 147, ${alpha * 0.9})`;
      ctx.lineWidth = Math.max(2.5, this.cellSize * 0.065);
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawArrow(
    ctx: CanvasRenderingContext2D,
    arrow: ArrowData,
    displacement: number,
    style: {
      opacity: number;
      isHovered: boolean;
      isHinted: boolean;
      isErrorTint: boolean;
      isEscaping?: boolean;
    }
  ) {
    if (style.opacity <= 0.01) return;

    const L = arrow.cells.length - 1;
    const tailTrim = 0.14;
    const headTrim = 0.06;
    const sStart = displacement + tailTrim;
    const sEnd = displacement + L - headTrim;
    if (sEnd <= sStart) return;

    const spineGridPts = this.sampleExtendedPolyline(
      arrow.cells,
      arrow.dir,
      sStart,
      sEnd
    );
    const pts = spineGridPts.map((p) => ({
      x: this.boardOriginX + p.x * this.cellSize,
      y: this.boardOriginY + p.y * this.cellSize,
    }));

    const strokeW = Math.max(5.5, this.cellSize * 0.21);
    const ink = style.isErrorTint
      ? '#FF2E93'
      : style.isHinted
      ? '#FFB800'
      : this.getArrowColor(arrow);

    ctx.save();
    ctx.globalAlpha = style.opacity;

    if (style.isHovered || style.isHinted) {
      ctx.save();
      ctx.strokeStyle = style.isHinted
        ? 'rgba(255, 196, 0, 0.34)'
        : 'rgba(0, 204, 245, 0.25)';
      ctx.lineWidth = strokeW + Math.max(9, this.cellSize * 0.24);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Luminous neon/gold bloom for dark Premium Themes, or playful drop shadow for standard themes
    const premiumSpec = getPremiumThemeSpec(this.premiumTheme);
    if (premiumSpec?.arrowGlow) {
      ctx.shadowColor = ink;
      ctx.shadowBlur = style.isHovered ? 20 : 12;
      ctx.shadowOffsetY = 0;
    } else {
      ctx.shadowColor = style.isHovered
        ? 'rgba(74, 28, 136, 0.28)'
        : 'rgba(74, 28, 136, 0.15)';
      ctx.shadowBlur = style.isHovered ? 12 : 6;
      ctx.shadowOffsetY = style.isHovered ? 4 : 2.5;
    }

    ctx.strokeStyle = ink;
    ctx.lineWidth = style.isHovered ? strokeW * 1.12 : strokeW;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const lastIdx = pts.length - 1;
    const tip = pts[lastIdx];
    const prev = pts[lastIdx - 1];
    const segAngle = Math.atan2(tip.y - prev.y, tip.x - prev.x);
    const headLen = Math.max(11, this.cellSize * 0.36);
    const headHalfW = Math.max(8, this.cellSize * 0.26);
    const spineEndX = tip.x - Math.cos(segAngle) * (headLen * 0.42);
    const spineEndY = tip.y - Math.sin(segAngle) * (headLen * 0.42);

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < lastIdx; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.lineTo(spineEndX, spineEndY);
    ctx.stroke();

    // Subtle candy specular inner highlight along spine
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = Math.max(1.8, strokeW * 0.26);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y - strokeW * 0.14);
    for (let i = 1; i < lastIdx; i++) {
      ctx.lineTo(pts[i].x, pts[i].y - strokeW * 0.14);
    }
    ctx.lineTo(spineEndX, spineEndY - strokeW * 0.14);
    ctx.stroke();

    if (this.gameMode === 'bird_escape') {
      // Bird Escape mode: cute round bird head + beak + eyes + fluttering wings!
      ctx.save();
      ctx.translate(tip.x, tip.y);
      ctx.rotate(segAngle);
      const r = Math.max(8.5, this.cellSize * 0.24);
      const wingFlap = style.isEscaping ? Math.sin(this.clock * 32) * 0.45 : 0;

      // Tiny fluttering wings on sides
      ctx.fillStyle = ink;
      ctx.save();
      ctx.rotate(-0.35 + wingFlap);
      ctx.beginPath();
      ctx.ellipse(-r * 0.35, -r * 0.85, r * 0.55, r * 0.3, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.rotate(0.35 - wingFlap);
      ctx.beginPath();
      ctx.ellipse(-r * 0.35, r * 0.85, r * 0.55, r * 0.3, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Golden orange beak pointing in escape direction
      ctx.fillStyle = '#FF9F1C';
      ctx.beginPath();
      ctx.moveTo(r * 1.48, 0);
      ctx.lineTo(r * 0.62, -r * 0.45);
      ctx.lineTo(r * 0.62, r * 0.45);
      ctx.closePath();
      ctx.fill();

      // Plump bird head
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Cute bright white eyes + dark pupils
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(r * 0.25, -r * 0.36, r * 0.28, 0, Math.PI * 2);
      ctx.arc(r * 0.25, r * 0.36, r * 0.28, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1E1B4B';
      ctx.beginPath();
      ctx.arc(r * 0.34, -r * 0.36, r * 0.14, 0, Math.PI * 2);
      ctx.arc(r * 0.34, r * 0.36, r * 0.14, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    } else {
      // Classic Arrow Out crisp glossy chevron-dart head
      ctx.save();
      ctx.translate(tip.x, tip.y);
      ctx.rotate(segAngle);
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(headLen * 0.46, 0);
      ctx.lineTo(-headLen * 0.62, -headHalfW);
      ctx.lineTo(-headLen * 0.35, 0);
      ctx.lineTo(-headLen * 0.62, headHalfW);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Tail cap highlight dot
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = style.opacity * 0.55;
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, Math.max(1.8, strokeW * 0.22), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawHintBeacon(ctx: CanvasRenderingContext2D, arrow: ArrowData) {
    const head = arrow.cells[arrow.cells.length - 1];
    const cx = this.boardOriginX + (head.x + 0.5) * this.cellSize;
    const cy = this.boardOriginY + (head.y + 0.5) * this.cellSize;
    const pulse = (this.clock * 1.45) % 1;
    const radius = this.cellSize * (0.34 + pulse * 0.46);
    const alpha = (1 - pulse) * 0.85;

    ctx.save();
    ctx.strokeStyle = `rgba(255, 184, 0, ${alpha})`;
    ctx.lineWidth = Math.max(2.5, this.cellSize * 0.065);
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawTutorialHand(ctx: CanvasRenderingContext2D, arrow: ArrowData) {
    if (!this.level) return;
    const head = arrow.cells[arrow.cells.length - 1];
    const cx = this.boardOriginX + (head.x + 0.5) * this.cellSize;
    const cy = this.boardOriginY + (head.y + 0.5) * this.cellSize;

    // 1. Subtle animated escape direction ray so new players see where the arrow glides
    const rayLen = this.cellSize * 1.45;
    const endX = cx + arrow.dir.dx * rayLen;
    const endY = cy + arrow.dir.dy * rayLen;
    ctx.save();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.72)';
    ctx.lineWidth = Math.max(3, this.cellSize * 0.085);
    ctx.lineCap = 'round';
    ctx.setLineDash([this.cellSize * 0.16, this.cellSize * 0.14]);
    ctx.lineDashOffset = this.reducedMotion ? 0 : -this.clock * this.cellSize * 1.35;
    ctx.beginPath();
    ctx.moveTo(cx + arrow.dir.dx * this.cellSize * 0.28, cy + arrow.dir.dy * this.cellSize * 0.28);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.restore();

    // 2. Tap rhythm: smooth lift & crisp press down
    const cycle = this.reducedMotion ? 0.35 : (this.clock * 1.15) % 1;
    // Press peaks around cycle = 0.42
    let pressAmount = 0;
    if (cycle < 0.42) {
      const t = cycle / 0.42;
      pressAmount = Math.sin(t * Math.PI * 0.5);
    } else if (cycle < 0.72) {
      const t = (cycle - 0.42) / 0.3;
      pressAmount = 1 - Math.sin(t * Math.PI * 0.5);
    }
    const lift = 1 - pressAmount;

    // 3. Expanding emerald/gold tap ripples triggered right after finger contact
    const rippleT = this.reducedMotion ? 0.4 : (cycle - 0.35 + 1) % 1;
    if (rippleT < 0.65) {
      const p = rippleT / 0.65;
      const r1 = this.cellSize * (0.2 + p * 0.62);
      const a1 = (1 - p) * 0.85;
      ctx.save();
      ctx.strokeStyle = `rgba(16, 185, 129, ${a1})`;
      ctx.lineWidth = Math.max(2.5, this.cellSize * 0.065);
      ctx.beginPath();
      ctx.arc(cx, cy, r1, 0, Math.PI * 2);
      ctx.stroke();

      if (p > 0.18) {
        const p2 = (p - 0.18) / 0.82;
        const r2 = this.cellSize * (0.16 + p2 * 0.44);
        ctx.strokeStyle = `rgba(255, 200, 0, ${(1 - p2) * 0.8})`;
        ctx.lineWidth = Math.max(2, this.cellSize * 0.05);
        ctx.beginPath();
        ctx.arc(cx, cy, r2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Soft target dot directly under fingertip
    ctx.save();
    ctx.fillStyle = `rgba(16, 185, 129, ${0.22 + pressAmount * 0.3})`;
    ctx.beginPath();
    ctx.arc(cx, cy, this.cellSize * (0.18 + pressAmount * 0.08), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 4. Glossy cartoon white-gloved tapping hand pointing directly at (cx, cy)
    const handScale = Math.max(0.75, Math.min(1.25, this.cellSize / 54)) * (1 - pressAmount * 0.09);
    const offsetDist = (6 + lift * 13) * handScale;
    const handX = cx + offsetDist * 0.72;
    const handY = cy + offsetDist * 0.92;

    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(-0.34 - lift * 0.12);
    ctx.scale(handScale, handScale);

    ctx.shadowColor = 'rgba(15, 23, 42, 0.34)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 6 + lift * 4;

    // Glove silhouette (index finger pointing to (0, 0), palm + folded fingers below)
    ctx.beginPath();
    // Index finger tip near (0, 0)
    ctx.moveTo(-5, 6);
    ctx.quadraticCurveTo(-5, -2, 0, -2);
    ctx.quadraticCurveTo(5, -2, 5, 6);
    ctx.lineTo(5.5, 18);
    // Middle finger bump
    ctx.quadraticCurveTo(10.5, 16, 12.5, 20);
    // Ring finger bump
    ctx.quadraticCurveTo(16.5, 19, 18, 24);
    // Pinky bump
    ctx.quadraticCurveTo(21.5, 24, 21, 30);
    // Right palm edge down to wrist
    ctx.quadraticCurveTo(20.5, 40, 14, 44);
    ctx.lineTo(-4, 44);
    // Left palm + thumb tucked on left side
    ctx.quadraticCurveTo(-13, 39, -15, 31);
    ctx.quadraticCurveTo(-18, 24, -13, 21);
    ctx.quadraticCurveTo(-9, 19, -5.5, 23);
    ctx.closePath();

    const gloveGrad = ctx.createLinearGradient(-12, 0, 20, 44);
    gloveGrad.addColorStop(0, '#FFFFFF');
    gloveGrad.addColorStop(0.7, '#F1F7FF');
    gloveGrad.addColorStop(1, '#DCEBFF');
    ctx.fillStyle = gloveGrad;
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1E293B';
    ctx.stroke();

    // Subtle finger crease strokes
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(5.5, 19);
    ctx.lineTo(5.5, 27);
    ctx.moveTo(12, 21);
    ctx.lineTo(11.5, 28);
    ctx.moveTo(17.5, 25);
    ctx.lineTo(16.8, 30.5);
    ctx.stroke();

    // Vibrant arcade blue wristband cuff
    ctx.fillStyle = '#0EA5E9';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.4;
    this.roundRectPath(ctx, -6, 42, 22, 9.5, 4);
    ctx.fill();
    ctx.stroke();

    // Golden cuff button highlight
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(10.5, 46.8, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    if (this.particles.length === 0) return;
    ctx.save();
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.roundRect(-p.size / 2, -p.size / 2, p.size, p.size, 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  private roundRectPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}

export { cellKey };
