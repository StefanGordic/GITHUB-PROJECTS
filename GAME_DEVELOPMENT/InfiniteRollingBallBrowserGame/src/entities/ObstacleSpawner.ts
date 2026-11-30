/**
 * ObstacleSpawner – procedural, distance-driven content generation with object pooling.
 *
 * How it works:
 *   1. A cursor walks ahead of the ball in LOGICAL track space (metres, never rebased).
 *   2. At every cursor position it checks whether a new mechanic was reached (MECHANICS table).
 *      If so, that mechanic's solo `intro` pattern is queued `introRepeats` times with extra
 *      breathing room → every mechanic first appears alone.
 *   3. Otherwise a pattern is chosen by weighted random from PATTERNS, using each pattern's
 *      weight curve at the current distance (combination patterns unlock later).
 *   4. The pattern places entities through the SpawnContext API; entities come from pools.
 *   5. Space between patterns shrinks with distance (gapAt) and may be sprinkled with gems.
 *
 * Collision → game over is detected through Rapier collision events: every obstacle collider
 * handle is registered in `deadly`, and GameScene asks `isDeadly(handle)`.
 */
import * as THREE from 'three';
import type { World } from '@dimforge/rapier3d-compat';
import { Obstacle, Wedge, Pad, Gem, OBSTACLE_TYPES } from './Obstacle';
import type { Ramp } from './Ramp';
import { TRACK, WEDGE } from '../utils/constants';
import { RNG } from '../utils/math';
import {
  MECHANICS, PATTERNS, patternWeight, gapAt, gemChance, speedAtDistance,
  type ObstacleKind, type ObstacleOpts, type PatternDef, type SpawnContext, type MechanicId,
} from '../utils/difficulty';

export interface SpawnerEvents {
  onPass(bonus: number, nearMiss: boolean, kind: ObstacleKind): void;
  onGem(gem: Gem): void;
  onPad(kind: 'boost' | 'slow'): void;
  onHoleCleared(): void;
}

interface HoleRecord {
  endS: number;
  passed: boolean;
}

const PREWARM: Record<ObstacleKind, number> = { cube: 14, cone: 8, pillar: 8, hurdle: 15, mover: 6, rotor: 4 };
const DESPAWN_BEHIND = 25;

export class ObstacleSpawner implements SpawnContext {
  readonly rng = new RNG();
  speed = 15;

  private readonly pools = new Map<ObstacleKind, Obstacle[]>();
  private readonly active: Obstacle[] = [];
  private readonly wedges: Wedge[] = [];
  private readonly pads: Pad[] = [];
  private readonly gems: Gem[] = [];
  private readonly deadly = new Map<number, Obstacle>();
  private holes: HoleRecord[] = [];

  private cursor = 0;
  private groupId = 0;
  private bonusGroup = -1;
  private readonly introduced = new Set<MechanicId>();
  private readonly introQueue: PatternDef[] = [];
  private lastPattern: PatternDef | null = null;

  // context for entity placement
  private originS = 0;
  private simTime = 0;

  constructor(private world: World, private parent: THREE.Object3D, private ramp: Ramp, private events: SpawnerEvents) {
    for (const kind of Object.keys(PREWARM) as ObstacleKind[]) {
      this.pools.set(kind, []);
      for (let i = 0; i < PREWARM[kind]; i++) this.createObstacle(kind);
    }
    for (let i = 0; i < 9; i++) this.wedges.push(new Wedge(world, parent));
    for (let i = 0; i < 9; i++) this.pads.push(new Pad(parent));
    for (let i = 0; i < 48; i++) this.gems.push(new Gem(parent));
  }

  private createObstacle(kind: ObstacleKind): Obstacle {
    const o = new Obstacle(kind, this.world, this.parent);
    for (const c of o.colliders) this.deadly.set(c.handle, o);
    this.pools.get(kind)!.push(o);
    return o;
  }

  isDeadly(handle: number): boolean {
    const o = this.deadly.get(handle);
    return !!o && o.active;
  }

  /** Clears everything and restarts generation (new random seed each run). */
  reset(seed: number): void {
    this.rng.reseed(seed);
    for (const o of this.active) o.despawn();
    this.active.length = 0;
    for (const w of this.wedges) w.despawn();
    for (const p of this.pads) p.despawn();
    for (const g of this.gems) g.despawn();
    this.holes = [];
    this.cursor = TRACK.startClear;
    this.groupId = 0;
    this.bonusGroup = -1;
    this.introduced.clear();
    this.introQueue.length = 0;
    this.lastPattern = null;
    this.originS = 0;
    this.simTime = 0;
  }

  // ───────────────────────────── generation ─────────────────────────────

  /** Generate patterns until the cursor passes `limitS` (logical metres). */
  generateUntil(limitS: number, originS: number, simTime: number): void {
    this.originS = originS;
    this.simTime = simTime;
    while (this.cursor < limitS) {
      const d = this.cursor;
      for (const m of MECHANICS) {
        if (!this.introduced.has(m.id) && d >= m.start) {
          this.introduced.add(m.id);
          const intro = PATTERNS.find((p) => p.mechanic === m.id && p.intro);
          if (intro) for (let k = 0; k < m.introRepeats; k++) this.introQueue.push(intro);
        }
      }
      const queued = this.introQueue.shift();
      const pattern = queued ?? this.choose(d);
      const lead = queued ? 12 : 0; // extra space before a solo intro
      this.speed = speedAtDistance(d);
      const start = d + lead;
      const len = pattern.build(this, start, start);
      this.lastPattern = pattern;
      const gap = gapAt(d, this.rng) + (queued ? 22 : 0);
      if (gap > 12 && this.rng.chance(gemChance(d))) {
        const x = this.rng.pick(TRACK.lanes);
        const n = this.rng.int(3, 5);
        for (let i = 0; i < n; i++) this.gem(start + len + gap * 0.3 + i * 2.4, x, 0.8);
      }
      this.cursor = start + len + gap;
    }
  }

  /** Weighted random pattern choice (two passes, no allocation). */
  private choose(d: number): PatternDef {
    let total = 0;
    for (const p of PATTERNS) total += this.weightOf(p, d);
    let r = this.rng.next() * total;
    for (const p of PATTERNS) {
      r -= this.weightOf(p, d);
      if (r <= 0) return p;
    }
    return PATTERNS[0];
  }

  private weightOf(p: PatternDef, d: number): number {
    const w = patternWeight(p, d);
    return p === this.lastPattern ? w * 0.35 : w; // discourage immediate repeats
  }

  // ───────────────────────────── SpawnContext API ─────────────────────────────

  group(): number {
    return ++this.groupId;
  }

  obstacle(kind: ObstacleKind, s: number, x: number, opts: ObstacleOpts = {}): void {
    if (this.ramp.holeAt(s, x)) return; // never float an obstacle over a hole
    const pool = this.pools.get(kind)!;
    let o: Obstacle | undefined;
    for (const p of pool) if (!p.active) { o = p; break; }
    if (!o) o = this.createObstacle(kind);
    let bonus = OBSTACLE_TYPES[kind].bonus;
    if (opts.group !== undefined) {
      if (opts.group === this.bonusGroup) bonus = 0; // only the first obstacle of a row pays out
      this.bonusGroup = opts.group;
    }
    o.spawn(s, x, opts.amp ?? 0, opts.omega ?? 0, opts.phase ?? 0, opts.dir ?? 1, bonus, this.simTime, this.originS);
    this.active.push(o);
  }

  wedge(s: number, x: number): number {
    let w = this.wedges.find((q) => !q.active);
    if (!w) {
      w = new Wedge(this.world, this.parent);
      this.wedges.push(w);
    }
    w.spawn(s, x, this.originS);
    return s + WEDGE.length;
  }

  pad(kind: 'boost' | 'slow', s: number, x: number): void {
    let p = this.pads.find((q) => !q.active);
    if (!p) {
      p = new Pad(this.parent);
      this.pads.push(p);
    }
    p.spawn(kind, s, x, this.originS);
  }

  gem(s: number, x: number, y = 0.8): void {
    if (y < 1.2 && this.ramp.holeAt(s, x)) y = 1.6; // lift gems that would sit inside a hole
    let g = this.gems.find((q) => !q.active);
    if (!g) {
      g = new Gem(this.parent);
      this.gems.push(g);
    }
    g.spawn(s, x, y, this.originS);
  }

  hole(s: number, rows: number, laneMask: number): number {
    const r0 = Math.ceil(s / TRACK.tileLength);
    for (let r = r0; r < r0 + rows; r++) this.ramp.addHole(r, laneMask);
    const endS = (r0 + rows) * TRACK.tileLength;
    this.holes.push({ endS, passed: false });
    return endS;
  }

  // ───────────────────────────── per-step / per-frame ─────────────────────────────

  /** Physics step: set kinematic targets of moving obstacles for time `tNext`. */
  fixedUpdate(tNext: number, originS: number): void {
    for (let i = 0; i < this.active.length; i++) {
      const o = this.active[i];
      if (!o.moving) continue;
      o.pose(tNext);
      o.setKinematicTarget(originS);
    }
  }

  /** Render: pose meshes at the interpolated physics time. */
  update(tRender: number, originS: number, time: number): void {
    for (let i = 0; i < this.active.length; i++) {
      const o = this.active[i];
      if (!o.moving) continue;
      o.pose(tRender);
      o.applyMesh(originS);
    }
    for (let i = 0; i < this.gems.length; i++) if (this.gems[i].active) this.gems[i].place(originS, time);
    Pad.animate(time);
  }

  /** Score passes / near misses / cleared holes, and recycle entities behind the ball. */
  checkProgress(ballS: number, ballX: number, ballY: number): void {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const o = this.active[i];
      if (!o.passed && ballS > o.s + o.def.halfDepth + 0.6) {
        o.passed = true;
        const gap = Math.abs(ballX - o.x) - o.def.halfWidth - 0.5;
        const near = o.def.nearMiss && gap > 0 && gap < 0.55 && ballY < o.def.height + 0.6;
        if (o.bonus > 0 || near) this.events.onPass(o.bonus, near, o.kind);
      }
      if (o.s < ballS - DESPAWN_BEHIND) {
        o.despawn();
        this.active[i] = this.active[this.active.length - 1];
        this.active.pop();
      }
    }
    for (const h of this.holes) {
      if (!h.passed && ballS > h.endS + 0.5 && ballY > -0.2) {
        h.passed = true;
        this.events.onHoleCleared();
      }
    }
    if (this.holes.length > 8) this.holes = this.holes.filter((h) => !h.passed || h.endS > ballS - 50);
    for (const w of this.wedges) if (w.active && w.s + WEDGE.length < ballS - DESPAWN_BEHIND) w.despawn();
    for (const p of this.pads) if (p.active && p.s + 6 < ballS - DESPAWN_BEHIND) p.despawn();
    for (const g of this.gems) if (g.active && g.s < ballS - DESPAWN_BEHIND) g.despawn();
  }

  /** Analytic triggers: gems and pads. */
  checkPickups(ballS: number, ballX: number, ballY: number): void {
    for (const g of this.gems) {
      if (!g.active) continue;
      const ds = g.s - ballS;
      if (ds > 2 || ds < -2) continue;
      const dx = g.x - ballX;
      const dy = g.y - ballY;
      if (ds * ds + dx * dx + dy * dy < 1.25 * 1.25) {
        g.despawn();
        this.events.onGem(g);
      }
    }
    for (const p of this.pads) {
      if (p.active && !p.used && p.contains(ballS, ballX, ballY)) {
        p.used = true;
        this.events.onPad(p.kind);
      }
    }
  }

  /** Floating-origin rebase: teleport every live entity to its new ramp-frame z. */
  rebase(originS: number, simTime: number): void {
    this.originS = originS;
    for (const o of this.active) {
      o.pose(simTime);
      o.teleport(originS);
      o.applyMesh(originS);
    }
    for (const w of this.wedges) if (w.active) w.place(originS);
    for (const p of this.pads) if (p.active) p.place(originS);
    for (const g of this.gems) if (g.active) g.place(originS, 0);
  }

  get activeCount(): number {
    return this.active.length;
  }
}
