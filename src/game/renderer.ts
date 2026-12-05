import {
  cellKey,
  findBlocker,
  findFreeArrows,
  MONOCHROME_INK,
  SWISS_INK_PALETTE,
} from './generator';
import { ArrowData, Direction, HintState, InkMode, LevelData, Point } from './types';

interface EscapingAnim {
  arrow: ArrowData;
  dist: number; // grid units advanced
  speed: number; // grid units / sec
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

const MAX_PARTICLES = 120;

export class ArrowBoardEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private rafId: number = 0;
  private resizeObserver: ResizeObserver | null = null;
  private lastTime: number = 0;
  private clock: number = 0;

  // Logical state synced from React
  private level: LevelData | null = null;
  private activeArrows: ArrowData[] = [];
  private inkMode: InkMode = 'swiss';
  private showSightline: boolean = false;
  private hint: HintState | null = null;
  private interactive: boolean = true;
  private demoMode: boolean = false;
  private demoTimer: number = 0;
  private demoRespawnCallback: (() => void) | null = null;

  // Animation pools
  private escaping: EscapingAnim[] = [];
  private blockedAnims: Map<number, BlockedAnim> = new Map();
  private impactFlashes: ImpactFlash[] = [];
  private particles: Particle[] = [];
  private boardSpawnTime: number = 0;

  // Camera & micro-shake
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

  // Pointer state
  private hoveredArrowId: number | null = null;
  private pointerDown: boolean = false;
  private isDragging: boolean = false;
  private downClientX: number = 0;
  private downClientY: number = 0;
  private lastDragX: number = 0;
  private lastDragY: number = 0;

  // Layout cache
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
    // Clear hover if hovered arrow is gone
    if (
      this.hoveredArrowId !== null &&
      !activeArrows.some((a) => a.id === this.hoveredArrowId)
    ) {
      this.hoveredArrowId = null;
    }
  }

  public setVisualOptions(options: {
    inkMode: InkMode;
    showSightline: boolean;
    hint: HintState | null;
    interactive: boolean;
    demoMode?: boolean;
    onDemoComplete?: () => void;
  }) {
    this.inkMode = options.inkMode;
    this.showSightline = options.showSightline;
    this.hint = options.hint;
    this.interactive = options.interactive;
    this.demoMode = Boolean(options.demoMode);
    this.demoRespawnCallback = options.onDemoComplete ?? null;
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
      speed: this.reducedMotion ? 36 : 16,
      exitThreshold: distToEdge + totalLen + 3.5,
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
    const padX = this.demoMode ? 48 : 36;
    const padY = this.demoMode ? 48 : 36;
    const availW = Math.max(180, this.widthCss - padX * 2);
    const availH = Math.max(180, this.heightCss - padY * 2);

    const baseCell = Math.min(
      availW / (this.level.width + 0.8),
      availH / (this.level.height + 0.8),
      78
    );

    this.cellSize = baseCell * this.zoom;
    const boardW = this.level.width * this.cellSize;
    const boardH = this.level.height * this.cellSize;

    // On wide desktop Title Screen, offset live board gently to the right so title lockup has calm negative space
    const demoShiftX =
      this.demoMode && this.widthCss >= 960 ? this.widthCss * 0.2 : 0;

    this.boardOriginX = (this.widthCss - boardW) / 2 + demoShiftX + this.panX;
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

    // 1. Direct cell hit
    for (const a of this.activeArrows) {
      for (const c of a.cells) {
        if (c.x === cellX && c.y === cellY) {
          return a.id;
        }
      }
    }

    // 2. Generous proximity tolerance (within 0.42 cells of any segment center) for smooth touch tapping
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
    if (!this.interactive && !this.demoMode) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.pointerDown = true;
    this.isDragging = false;
    this.downClientX = e.clientX;
    this.downClientY = e.clientY;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.pointerDown && !this.demoMode) {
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

    if (!this.interactive && !this.demoMode) {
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

    if (!this.interactive && !this.demoMode) return;
    const hit = this.hitTestArrow(e.clientX, e.clientY);
    if (hit !== null) {
      if (this.demoMode) {
        // Allow playful interactive clicks right on the Title Screen live backdrop!
        const arrow = this.activeArrows.find((a) => a.id === hit);
        if (arrow && this.level) {
          const blocker = findBlocker(
            arrow,
            this.activeArrows,
            this.level.width,
            this.level.height
          );
          if (!blocker) {
            this.activeArrows = this.activeArrows.filter((a) => a.id !== hit);
            this.triggerEscapeAnimation(arrow);
            this.demoTimer = 0.25;
          } else {
            this.triggerBlockedAnimation(arrow, blocker.cell, blocker.emptySteps);
          }
        }
      } else {
        this.callbacks.onArrowTap(hit);
      }
    }
  };

  private onPointerLeave = () => {
    this.hoveredArrowId = null;
  };

  private onWheel = (e: WheelEvent) => {
    if (this.demoMode || !this.interactive) return;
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
    // Smooth camera zoom interpolation
    this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * 14);
    this.computeLayout();

    // Title screen gentle auto-solving showcase
    if (this.demoMode && this.level) {
      this.demoTimer += dt;
      if (this.activeArrows.length === 0 && this.escaping.length === 0) {
        if (this.demoTimer > 0.75) {
          this.demoTimer = 0;
          this.demoRespawnCallback?.();
        }
      } else if (this.demoTimer > 0.62 && this.activeArrows.length > 0) {
        this.demoTimer = 0;
        const free = findFreeArrows(
          this.activeArrows,
          this.level.width,
          this.level.height
        );
        if (free.length > 0) {
          const pick = free[Math.floor(Math.random() * free.length)];
          this.activeArrows = this.activeArrows.filter((a) => a.id !== pick.id);
          this.triggerEscapeAnimation(pick);
        }
      }
    }

    // Update escaping snake arrows
    for (let i = this.escaping.length - 1; i >= 0; i--) {
      const anim = this.escaping[i];
      anim.speed += dt * 44; // crisp acceleration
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
        anim.opacity = Math.max(
          0,
          (anim.exitThreshold - anim.dist) / 2.2
        );
      }
      if (anim.dist >= anim.exitThreshold) {
        this.escaping.splice(i, 1);
      }
    }

    // Update blocked lunge + recoil animations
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

    // Update impact flashes
    for (let i = this.impactFlashes.length - 1; i >= 0; i--) {
      this.impactFlashes[i].elapsed += dt;
      if (this.impactFlashes[i].elapsed >= this.impactFlashes[i].duration) {
        this.impactFlashes.splice(i, 1);
      }
    }

    // Update shake
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }

    // Update particles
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

  private getArrowInk(arrow: ArrowData): string {
    if (this.inkMode === 'monochrome') return MONOCHROME_INK;
    return SWISS_INK_PALETTE[arrow.colorIndex % SWISS_INK_PALETTE.length];
  }

  private spawnExitParticles(arrow: ArrowData, edgeDist: number) {
    if (this.reducedMotion) return;
    const head = arrow.cells[arrow.cells.length - 1];
    const ex =
      this.boardOriginX + (head.x + 0.5 + arrow.dir.dx * edgeDist) * this.cellSize;
    const ey =
      this.boardOriginY + (head.y + 0.5 + arrow.dir.dy * edgeDist) * this.cellSize;
    const color = this.getArrowInk(arrow);

    const count = 9;
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) break;
      const spread = (Math.random() - 0.5) * 1.4;
      const baseAngle = Math.atan2(arrow.dir.dy, arrow.dir.dx);
      const angle = baseAngle + spread;
      const speed = 70 + Math.random() * 140;
      this.particles.push({
        x: ex,
        y: ey,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 3.5,
        color,
        alpha: 0.9,
        life: 0,
        maxLife: 0.36 + Math.random() * 0.22,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 8,
      });
    }
  }

  private spawnImpactSparks(cell: Point) {
    if (this.reducedMotion) return;
    const cx = this.boardOriginX + (cell.x + 0.5) * this.cellSize;
    const cy = this.boardOriginY + (cell.y + 0.5) * this.cellSize;

    for (let i = 0; i < 8; i++) {
      if (this.particles.length >= MAX_PARTICLES) break;
      const angle = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.4;
      const speed = 60 + Math.random() * 90;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 2.5,
        color: '#DC2626',
        alpha: 0.95,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.14,
        rot: angle,
        vrot: 4,
      });
    }
  }

  /**
   * Samples a continuous polyline along the arrow's cells + straight exit ray
   * over arc-length interval [sStart, sEnd] in grid cell units.
   */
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

    // Clear with clean architectural paper canvas
    ctx.clearRect(0, 0, this.widthCss, this.heightCss);

    if (!this.level) {
      ctx.restore();
      return;
    }

    // Subtle micro-shake offset on blocked impact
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

    // 1. Draw architectural drafting board plate
    this.drawBoardPlate(ctx);

    // 2. Draw Sightline helper or Hint Tier 2 corridor (underneath arrows)
    this.drawSightlinesAndHintRays(ctx);

    // 3. Draw impact flash cells
    this.drawImpactFlashes(ctx);

    // 4. Draw resting & recoiling arrows
    const spawnElapsed = this.clock - this.boardSpawnTime;
    for (let idx = 0; idx < this.activeArrows.length; idx++) {
      const arrow = this.activeArrows[idx];
      const blocked = this.blockedAnims.get(arrow.id);
      let displacement = 0;
      let isErrorTint = false;

      if (blocked) {
        if (blocked.elapsed < blocked.lungeDuration) {
          const t = blocked.elapsed / blocked.lungeDuration;
          // Fast ease-in lunge
          displacement = blocked.maxLunge * (t * t);
        } else {
          const t =
            (blocked.elapsed - blocked.lungeDuration) / blocked.returnDuration;
          // Crisp ease-out recoil
          const easeOut = 1 - Math.pow(1 - Math.min(1, t), 3);
          displacement = blocked.maxLunge * (1 - easeOut);
          isErrorTint = t < 0.72;
        }
      }

      // Subtle staggered entrance fade/scale
      const entryDelay = Math.min(0.28, idx * 0.014);
      const entryT = this.reducedMotion
        ? 1
        : Math.max(0, Math.min(1, (spawnElapsed - entryDelay) / 0.22));
      const easedEntry = 1 - Math.pow(1 - entryT, 3);

      const isHovered = this.hoveredArrowId === arrow.id && !this.demoMode;
      const isHinted = this.hint !== null && this.hint.arrowId === arrow.id;

      this.drawArrow(ctx, arrow, displacement, {
        opacity: easedEntry * (this.demoMode ? 0.88 : 1),
        isHovered,
        isHinted,
        isErrorTint,
      });
    }

    // 5. Draw escaping arrows (can fly smoothly outside board plate!)
    for (const anim of this.escaping) {
      this.drawArrow(ctx, anim.arrow, anim.dist, {
        opacity: anim.opacity * (this.demoMode ? 0.88 : 1),
        isHovered: false,
        isHinted: false,
        isErrorTint: false,
        isEscaping: true,
      });
    }

    // 6. Draw Hint Tier 1 focus beacon ring on top
    if (this.hint && !this.demoMode) {
      const hintedArrow = this.activeArrows.find(
        (a) => a.id === this.hint!.arrowId
      );
      if (hintedArrow) {
        this.drawHintBeacon(ctx, hintedArrow);
      }
    }

    // 7. Draw exit & impact geometric particles
    this.drawParticles(ctx);

    ctx.restore();
    ctx.restore();
  }

  private drawBoardPlate(ctx: CanvasRenderingContext2D) {
    if (!this.level) return;
    const pad = Math.max(14, this.cellSize * 0.34);
    const x = this.boardOriginX - pad;
    const y = this.boardOriginY - pad;
    const w = this.level.width * this.cellSize + pad * 2;
    const h = this.level.height * this.cellSize + pad * 2;
    const radius = Math.min(24, Math.max(14, this.cellSize * 0.34));

    ctx.save();
    // Single-elevation clean architectural board plate
    ctx.shadowColor = 'rgba(15, 23, 42, 0.065)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = this.demoMode ? 'rgba(255, 255, 255, 0.82)' : '#FFFFFF';
    this.roundRectPath(ctx, x, y, w, h, radius);
    ctx.fill();

    // Crisp 1px drafting border
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 1;
    ctx.strokeStyle = this.demoMode ? 'rgba(203, 213, 225, 0.65)' : '#DDE3EC';
    ctx.stroke();

    // Subtle drafted cell grid dots (and faint crosshair lines when Sightline mode is active)
    const dotRadius = Math.max(1.5, Math.min(2.4, this.cellSize * 0.04));

    if (this.showSightline && !this.demoMode) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.17)';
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

    for (let gy = 0; gy < this.level.height; gy++) {
      for (let gx = 0; gx < this.level.width; gx++) {
        if (!this.level.mask[gy][gx]) continue;
        const cx = this.boardOriginX + (gx + 0.5) * this.cellSize;
        const cy = this.boardOriginY + (gy + 0.5) * this.cellSize;
        ctx.fillStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.arc(cx, cy, dotRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawSightlinesAndHintRays(ctx: CanvasRenderingContext2D) {
    if (!this.level || this.demoMode) return;

    // 1. Neutral Drafting Sightline on hovered arrow when toggled ON
    if (this.showSightline && this.hoveredArrowId !== null) {
      const arrow = this.activeArrows.find((a) => a.id === this.hoveredArrowId);
      if (arrow) {
        this.drawRayLine(ctx, arrow, 'rgba(37, 99, 235, 0.32)', false);
      }
    }

    // 2. Tier 2 Hint: unmistakable emerald exit corridor
    if (this.hint && this.hint.tier === 2) {
      const arrow = this.activeArrows.find((a) => a.id === this.hint!.arrowId);
      if (arrow) {
        this.drawRayLine(ctx, arrow, '#059669', true);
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
      // Soft emerald corridor band
      ctx.strokeStyle = 'rgba(5, 150, 105, 0.14)';
      ctx.lineWidth = this.cellSize * 0.44;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // Animated dashed exit guide
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(2.5, this.cellSize * 0.065);
      ctx.setLineDash([8, 7]);
      ctx.lineDashOffset = -this.clock * 38;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // Crisp exit chevron at board edge
      ctx.setLineDash([]);
      const angle = Math.atan2(arrow.dir.dy, arrow.dir.dx);
      const chevSize = Math.max(7, this.cellSize * 0.16);
      ctx.translate(endX, endY);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(-chevSize, -chevSize * 0.75);
      ctx.lineTo(0, 0);
      ctx.lineTo(-chevSize, chevSize * 0.75);
      ctx.stroke();
    } else {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.75, this.cellSize * 0.045);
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
      const radius = this.cellSize * (0.28 + t * 0.34);

      ctx.save();
      ctx.fillStyle = `rgba(220, 38, 38, ${alpha * 0.24})`;
      ctx.beginPath();
      ctx.arc(cx, cy, this.cellSize * 0.44, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(220, 38, 38, ${alpha * 0.85})`;
      ctx.lineWidth = Math.max(2, this.cellSize * 0.06);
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

    const strokeW = Math.max(4.5, this.cellSize * 0.19);
    const ink = style.isErrorTint
      ? '#DC2626'
      : style.isHinted
      ? '#D97706'
      : this.getArrowInk(arrow);

    ctx.save();
    ctx.globalAlpha = style.opacity;

    // Hover / Hint glow under-stroke for unmistakable tactile affordance
    if (style.isHovered || style.isHinted) {
      ctx.save();
      ctx.strokeStyle = style.isHinted
        ? 'rgba(217, 119, 6, 0.22)'
        : 'rgba(37, 99, 235, 0.16)';
      ctx.lineWidth = strokeW + Math.max(8, this.cellSize * 0.22);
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

    // Contact shadow
    ctx.shadowColor = style.isHovered
      ? 'rgba(15, 23, 42, 0.22)'
      : 'rgba(15, 23, 42, 0.11)';
    ctx.shadowBlur = style.isHovered ? 12 : 5;
    ctx.shadowOffsetY = style.isHovered ? 4 : 2;

    // Draw continuous rounded arrow body
    ctx.strokeStyle = ink;
    ctx.lineWidth = style.isHovered ? strokeW * 1.12 : strokeW;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Stop spine slightly behind the arrowhead tip so the crisp triangular point doesn't get blunted
    const lastIdx = pts.length - 1;
    const tip = pts[lastIdx];
    const prev = pts[lastIdx - 1];
    const segAngle = Math.atan2(tip.y - prev.y, tip.x - prev.x);
    const headLen = Math.max(10, this.cellSize * 0.34);
    const headHalfW = Math.max(7.5, this.cellSize * 0.24);
    const spineEndX = tip.x - Math.cos(segAngle) * (headLen * 0.45);
    const spineEndY = tip.y - Math.sin(segAngle) * (headLen * 0.45);

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < lastIdx; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.lineTo(spineEndX, spineEndY);
    ctx.stroke();

    // Draw crisp geometric dart arrowhead at tip
    ctx.save();
    ctx.translate(tip.x, tip.y);
    ctx.rotate(segAngle);
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(headLen * 0.42, 0); // crisp forward tip
    ctx.lineTo(-headLen * 0.62, -headHalfW);
    ctx.lineTo(-headLen * 0.38, 0); // subtle architectural dart notch
    ctx.lineTo(-headLen * 0.62, headHalfW);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Subtle crisp tail dot for visual anchor
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = style.opacity * 0.45;
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, Math.max(1.5, strokeW * 0.22), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawHintBeacon(ctx: CanvasRenderingContext2D, arrow: ArrowData) {
    const head = arrow.cells[arrow.cells.length - 1];
    const cx = this.boardOriginX + (head.x + 0.5) * this.cellSize;
    const cy = this.boardOriginY + (head.y + 0.5) * this.cellSize;
    const pulse = (this.clock * 1.4) % 1;
    const radius = this.cellSize * (0.34 + pulse * 0.44);
    const alpha = (1 - pulse) * 0.78;

    ctx.save();
    ctx.strokeStyle = `rgba(217, 119, 6, ${alpha})`;
    ctx.lineWidth = Math.max(2, this.cellSize * 0.055);
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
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
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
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
