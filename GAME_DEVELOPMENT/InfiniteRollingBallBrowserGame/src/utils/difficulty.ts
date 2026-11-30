/**
 * Difficulty curve + data-driven obstacle/pattern configuration.
 *
 * The spawner never hard-codes "what comes when". Instead:
 *   - MECHANICS lists every mechanic and the distance at which it is introduced.
 *   - PATTERNS lists every spawnable pattern with its mechanic, the distance it becomes
 *     available, and a weight curve (weightStart → weightEnd over `rampIn` metres).
 *   - Each mechanic has one `intro` pattern that is forced (solo, with extra space) the
 *     first times the mechanic appears. Combination patterns unlock later (higher minDistance).
 *
 * To tweak the game, edit the tables below – no spawner code changes needed.
 */
import { SPEED, TRACK, WEDGE, GRAVITY_NORMAL, CONTROL } from './constants';
import { clamp01, lerp, type RNG } from './math';

// ───────────────────────────── speed model ─────────────────────────────

/** Target cruise speed (m/s) as a function of run time – linear 15 → 40 over 60 s, then constant. */
export function speedAtTime(t: number): number {
  return SPEED.start + (SPEED.max - SPEED.start) * clamp01(t / SPEED.rampTime);
}

/**
 * Expected speed at a logical distance (inverse of the time model). The spawner uses this
 * to size holes/landing zones so they stay fair at the speed the player will actually have.
 */
export function speedAtDistance(d: number): number {
  const a = (SPEED.max - SPEED.start) / (2 * SPEED.rampTime); // d(t) = v0 t + a t²
  const t = (-SPEED.start + Math.sqrt(SPEED.start * SPEED.start + 4 * a * Math.max(0, d))) / (2 * a);
  return speedAtTime(t);
}

// ───────────────────────────── scalar curves ─────────────────────────────

/** Free space (m) between two patterns. Shrinks from 30 m to 11 m over 3.5 km. */
export const gapAt = (d: number, rng: RNG): number => lerp(30, 11, clamp01(d / 3500)) + rng.range(0, 7);
/** Angular speed of sinusoidal movers (rad/s). */
export const moverOmega = (d: number): number => lerp(1.3, 2.8, clamp01((d - 200) / 2800));
/** Rotating barrier angular speed (rad/s). */
export const rotorOmega = (d: number): number => lerp(1.4, 2.5, clamp01((d - 2000) / 2500));
/** Chance to sprinkle gems into the empty space between patterns. */
export const gemChance = (d: number): number => lerp(0.55, 0.3, clamp01(d / 3000));

/**
 * Hole length in tile rows (4 m each), sized so that just rolling over at the expected speed
 * is NOT enough to skim across – you must jump (or steer around partial holes).
 */
export const holeRows = (d: number): number => Math.min(5, Math.ceil((speedAtDistance(d) * 0.32) / TRACK.tileLength) + 1);

/** Horizontal distance a jump-ramp throws the ball (used to keep the landing zone empty). */
export function rampFlight(speed: number): { vz: number; vy: number; time: number; distance: number } {
  const ang = Math.atan2(WEDGE.height, WEDGE.length);
  const vz = speed * Math.cos(ang);
  const vy = speed * Math.sin(ang);
  const h0 = WEDGE.height; // ball bottom height at take-off
  const time = (vy + Math.sqrt(vy * vy + 2 * GRAVITY_NORMAL * h0)) / GRAVITY_NORMAL;
  return { vz, vy, time, distance: vz * time };
}

/** Air time of a plain Space jump. */
export const jumpAirTime = (): number => (2 * CONTROL.jumpVelocity) / GRAVITY_NORMAL;

// ───────────────────────────── mechanics ─────────────────────────────

export type MechanicId = 'static' | 'moving' | 'holes' | 'ramps' | 'zones' | 'rotating';

export interface MechanicDef {
  id: MechanicId;
  start: number; // distance (m) of introduction
  title: string;
  hint: string;
  introRepeats: number; // how many solo intro patterns are forced
}

export const MECHANICS: readonly MechanicDef[] = [
  { id: 'static', start: 0, title: 'OBSTACLES', hint: 'Steer with A / D or ← →', introRepeats: 0 },
  { id: 'moving', start: 200, title: 'MOVING BLOCKS', hint: 'Watch their rhythm', introRepeats: 2 },
  { id: 'holes', start: 500, title: 'HOLES', hint: 'SPACE to jump – or go around', introRepeats: 2 },
  { id: 'ramps', start: 900, title: 'JUMP RAMPS', hint: 'Hit SPACE on the ramp for extra air', introRepeats: 2 },
  { id: 'zones', start: 1400, title: 'BOOST & SLOW ZONES', hint: 'Green = boost · Orange = slow', introRepeats: 2 },
  { id: 'rotating', start: 2000, title: 'ROTATING BARRIERS', hint: 'Time your pass – or jump the arm', introRepeats: 2 },
];

// ───────────────────────────── pattern API ─────────────────────────────

export type ObstacleKind = 'cube' | 'cone' | 'pillar' | 'hurdle' | 'mover' | 'rotor';

export interface ObstacleOpts {
  amp?: number;
  omega?: number;
  phase?: number;
  dir?: number;
  /** Obstacles placed in one row share one "+10" bonus. Pass the value returned by ctx.group(). */
  group?: number;
}

/** What a pattern can place. Implemented by ObstacleSpawner. All `s` values are logical metres. */
export interface SpawnContext {
  rng: RNG;
  /** Expected ball speed at the pattern start. */
  speed: number;
  obstacle(kind: ObstacleKind, s: number, x: number, opts?: ObstacleOpts): void;
  /** Jump ramp whose entry edge is at `s`. Returns the s of its top edge. */
  wedge(s: number, x: number): number;
  pad(kind: 'boost' | 'slow', s: number, x: number): void;
  gem(s: number, x: number, y?: number): void;
  /** Cut a hole (snapped to 4 m tile rows) starting at/after `s`. Returns the s where it ends. */
  hole(s: number, rows: number, laneMask: number): number;
  group(): number;
}

export interface PatternDef {
  id: string;
  mechanic: MechanicId;
  minDistance: number;
  weightStart: number;
  weightEnd: number;
  rampIn: number;
  /** The solo pattern used when the mechanic is first introduced. */
  intro?: boolean;
  /** Builds the pattern at `s`; returns its length in metres. */
  build(ctx: SpawnContext, s: number, d: number): number;
}

const L = TRACK.lanes; // [-4.8, -2.4, 0, 2.4, 4.8]
const SL = TRACK.slots; // [-4, 0, 4]
const ALL_LANES = 0b11111;
const STATIC_KINDS: readonly ObstacleKind[] = ['cube', 'cone', 'pillar'];

/** Line of gems along the track. */
function gemLine(ctx: SpawnContext, s: number, x: number, count: number, spacing = 2.5, y = 0.8): void {
  for (let i = 0; i < count; i++) ctx.gem(s + i * spacing, x, y);
}

/** Gems along the ballistic arc a ramp will throw the ball on – rewards taking the ramp. */
function gemArc(ctx: SpawnContext, topS: number, x: number, speed: number, count = 5): void {
  const f = rampFlight(speed);
  for (let i = 1; i <= count; i++) {
    const t = (f.time * 0.75 * i) / (count + 1);
    const y = WEDGE.height + 0.5 + f.vy * t - 0.5 * GRAVITY_NORMAL * t * t;
    ctx.gem(topS + f.vz * t, x, Math.max(0.8, y));
  }
}

/** Mask for `n` consecutive lanes starting at lane `start`. */
const laneRun = (start: number, n: number): number => ((1 << n) - 1) << start;

// ───────────────────────────── the pattern table ─────────────────────────────

export const PATTERNS: readonly PatternDef[] = [
  // ── 0–200 m: static obstacles ──────────────────────────────
  {
    id: 'static_single', mechanic: 'static', minDistance: 0, weightStart: 10, weightEnd: 2, rampIn: 1500,
    build(ctx, s) {
      const lane = ctx.rng.int(0, 4);
      ctx.obstacle(ctx.rng.pick(STATIC_KINDS), s, L[lane]);
      if (ctx.rng.chance(0.5)) gemLine(ctx, s - 6, L[(lane + 2) % 5], 3);
      return 3;
    },
  },
  {
    id: 'static_pair', mechanic: 'static', minDistance: 60, weightStart: 6, weightEnd: 3, rampIn: 1200,
    build(ctx, s) {
      const a = ctx.rng.int(0, 4);
      let b = ctx.rng.int(0, 4);
      if (Math.abs(a - b) < 2) b = (a + 2 + ctx.rng.int(0, 1)) % 5;
      ctx.obstacle(ctx.rng.pick(STATIC_KINDS), s, L[a]);
      ctx.obstacle(ctx.rng.pick(STATIC_KINDS), s + ctx.rng.range(0, 3), L[b]);
      return 5;
    },
  },
  {
    id: 'static_wall', mechanic: 'static', minDistance: 130, weightStart: 4, weightEnd: 4, rampIn: 800,
    build(ctx, s) {
      const gap = ctx.rng.int(0, 4);
      const g = ctx.group();
      for (let i = 0; i < 5; i++) if (i !== gap) ctx.obstacle('cube', s, L[i], { group: g });
      ctx.gem(s, L[gap], 0.8);
      return 3;
    },
  },
  {
    id: 'static_slalom', mechanic: 'static', minDistance: 110, weightStart: 4, weightEnd: 3, rampIn: 800,
    build(ctx, s) {
      const start = ctx.rng.chance(0.5) ? 1 : 3;
      for (let i = 0; i < 4; i++) {
        const lane = i % 2 === 0 ? start : 4 - start;
        ctx.obstacle(i % 2 ? 'pillar' : 'cone', s + i * 9, L[lane]);
        ctx.obstacle('cube', s + i * 9, L[lane === 1 ? 0 : 4]);
      }
      return 30;
    },
  },

  // ── 200–500 m: moving obstacles ────────────────────────────
  {
    id: 'moving_single', mechanic: 'moving', minDistance: 200, weightStart: 7, weightEnd: 3, rampIn: 600, intro: true,
    build(ctx, s, d) {
      ctx.obstacle('mover', s, 0, { amp: ctx.rng.range(3, 4.2), omega: moverOmega(d), phase: ctx.rng.range(0, 6.28) });
      return 3;
    },
  },
  {
    id: 'moving_pair', mechanic: 'moving', minDistance: 320, weightStart: 3, weightEnd: 5, rampIn: 800,
    build(ctx, s, d) {
      const w = moverOmega(d);
      const p = ctx.rng.range(0, 6.28);
      ctx.obstacle('mover', s, 0, { amp: 3.8, omega: w, phase: p });
      ctx.obstacle('mover', s + 9, 0, { amp: 3.8, omega: w, phase: p + Math.PI });
      return 12;
    },
  },
  {
    id: 'moving_gate', mechanic: 'moving', minDistance: 400, weightStart: 2, weightEnd: 5, rampIn: 800,
    build(ctx, s, d) {
      const g = ctx.group();
      ctx.obstacle('pillar', s, L[0], { group: g });
      ctx.obstacle('pillar', s, L[4], { group: g });
      ctx.obstacle('mover', s, 0, { amp: 2.2, omega: moverOmega(d) * 1.2, phase: ctx.rng.range(0, 6.28) });
      gemLine(ctx, s + 6, 0, 3);
      return 6;
    },
  },

  // ── 500–900 m: holes (and jumpable hurdles) ────────────────
  {
    id: 'hole_lanes', mechanic: 'holes', minDistance: 500, weightStart: 6, weightEnd: 3, rampIn: 700, intro: true,
    build(ctx, s, d) {
      const n = ctx.rng.int(3, 4);
      const start = ctx.rng.int(0, 5 - n);
      const end = ctx.hole(s, holeRows(d), laneRun(start, n));
      // gems hovering over the hole reward a jump
      const mid = (s + end) / 2;
      ctx.gem(mid, L[start + 1], 2.2);
      return end - s;
    },
  },
  {
    id: 'hole_full', mechanic: 'holes', minDistance: 620, weightStart: 3, weightEnd: 4, rampIn: 600,
    build(ctx, s, d) {
      const end = ctx.hole(s, holeRows(d), ALL_LANES);
      gemLine(ctx, s + 2, L[ctx.rng.int(1, 3)], 3, (end - s) / 3, 2.0);
      return end - s;
    },
  },
  {
    id: 'hurdle_row', mechanic: 'holes', minDistance: 680, weightStart: 3, weightEnd: 3, rampIn: 500,
    build(ctx, s) {
      const g = ctx.group();
      for (let i = 0; i < 5; i++) ctx.obstacle('hurdle', s, L[i], { group: g });
      ctx.gem(s, L[ctx.rng.int(0, 4)], 2.3);
      return 2;
    },
  },
  {
    id: 'hole_guarded', mechanic: 'holes', minDistance: 780, weightStart: 2, weightEnd: 4, rampIn: 600,
    build(ctx, s, d) {
      // Hole on 4 lanes, the free lane is guarded by an obstacle → jump or thread the needle.
      const free = ctx.rng.chance(0.5) ? 0 : 4;
      const mask = ALL_LANES & ~(1 << free);
      const end = ctx.hole(s, holeRows(d), mask);
      ctx.obstacle(ctx.rng.pick(STATIC_KINDS), (s + end) / 2, L[free]);
      return end - s;
    },
  },

  // ── 900–1400 m: jump ramps ─────────────────────────────────
  {
    id: 'ramp_single', mechanic: 'ramps', minDistance: 900, weightStart: 6, weightEnd: 2, rampIn: 700, intro: true,
    build(ctx, s) {
      const x = ctx.rng.pick(SL);
      const top = ctx.wedge(s, x);
      gemArc(ctx, top, x, ctx.speed);
      return WEDGE.length + rampFlight(ctx.speed).distance * 0.85; // keep the landing zone clear
    },
  },
  {
    id: 'ramp_over_wall', mechanic: 'ramps', minDistance: 1000, weightStart: 3, weightEnd: 4, rampIn: 600,
    build(ctx, s) {
      // Full-width ramp followed by a full-width wall – the ramp is the only way over.
      let top = 0;
      for (const x of SL) top = ctx.wedge(s, x);
      const g = ctx.group();
      for (let i = 0; i < 5; i++) ctx.obstacle('cube', top + 5, L[i], { group: g });
      gemArc(ctx, top, 0, ctx.speed, 4);
      return WEDGE.length + rampFlight(ctx.speed).distance * 0.9;
    },
  },
  {
    id: 'ramp_chasm', mechanic: 'ramps', minDistance: 1100, weightStart: 2, weightEnd: 4, rampIn: 600,
    build(ctx, s) {
      let top = 0;
      for (const x of SL) top = ctx.wedge(s, x);
      const flight = rampFlight(ctx.speed).distance;
      const rows = Math.max(3, Math.min(6, Math.floor((flight * 0.6) / TRACK.tileLength)));
      const end = ctx.hole(top + 1, rows, ALL_LANES);
      gemArc(ctx, top, SL[ctx.rng.int(0, 2)], ctx.speed, 6);
      return Math.max(end - s, WEDGE.length + flight) + 4;
    },
  },
  {
    id: 'ramp_choice', mechanic: 'ramps', minDistance: 1200, weightStart: 1, weightEnd: 3, rampIn: 600,
    build(ctx, s, d) {
      // One slot has a ramp (with gems), the other slots are guarded by cubes. A mover patrols past the landing.
      const slot = ctx.rng.int(0, 2);
      const top = ctx.wedge(s, SL[slot]);
      const g = ctx.group();
      for (let i = 0; i < 3; i++) if (i !== slot) ctx.obstacle('cube', s + 2, SL[i], { group: g });
      ctx.obstacle('mover', top + rampFlight(ctx.speed).distance + 6, 0, { amp: 3.8, omega: moverOmega(d), phase: ctx.rng.range(0, 6.28) });
      gemArc(ctx, top, SL[slot], ctx.speed, 4);
      return WEDGE.length + rampFlight(ctx.speed).distance + 10;
    },
  },

  // ── 1400–2000 m: boost & slow zones ────────────────────────
  {
    id: 'boost_single', mechanic: 'zones', minDistance: 1400, weightStart: 5, weightEnd: 2, rampIn: 600, intro: true,
    build(ctx, s) {
      const x = ctx.rng.pick(SL);
      ctx.pad('boost', s, x);
      gemLine(ctx, s + 10, x, 4, 4);
      return 12;
    },
  },
  {
    id: 'slow_trap', mechanic: 'zones', minDistance: 1460, weightStart: 4, weightEnd: 3, rampIn: 600,
    build(ctx, s) {
      // Slow pads on two slots; the free slot is guarded a bit later.
      const free = ctx.rng.int(0, 2);
      for (let i = 0; i < 3; i++) if (i !== free) ctx.pad('slow', s, SL[i]);
      ctx.obstacle(ctx.rng.pick(STATIC_KINDS), s + 12, SL[free]);
      return 16;
    },
  },
  {
    id: 'boost_ramp', mechanic: 'zones', minDistance: 1600, weightStart: 2, weightEnd: 3, rampIn: 600,
    build(ctx, s) {
      const x = ctx.rng.pick(SL);
      ctx.pad('boost', s, x);
      const top = ctx.wedge(s + 8, x);
      const boosted = ctx.speed * 1.3;
      gemArc(ctx, top, x, boosted, 7);
      return 8 + WEDGE.length + rampFlight(boosted).distance * 0.95;
    },
  },
  {
    id: 'zone_slalom', mechanic: 'zones', minDistance: 1750, weightStart: 1, weightEnd: 3, rampIn: 600,
    build(ctx, s, d) {
      ctx.pad('slow', s, SL[1]);
      ctx.pad('boost', s, SL[0]);
      ctx.pad('boost', s, SL[2]);
      ctx.obstacle('mover', s + 14, 0, { amp: 4, omega: moverOmega(d), phase: ctx.rng.range(0, 6.28) });
      return 18;
    },
  },

  // ── 2000 m+: rotating barriers and mixes ───────────────────
  {
    id: 'rotor_single', mechanic: 'rotating', minDistance: 2000, weightStart: 6, weightEnd: 3, rampIn: 600, intro: true,
    build(ctx, s, d) {
      ctx.obstacle('rotor', s, 0, { omega: rotorOmega(d), phase: ctx.rng.range(0, 6.28), dir: ctx.rng.sign() });
      return 8;
    },
  },
  {
    id: 'rotor_double', mechanic: 'rotating', minDistance: 2150, weightStart: 2, weightEnd: 4, rampIn: 600,
    build(ctx, s, d) {
      const w = rotorOmega(d);
      const p = ctx.rng.range(0, 6.28);
      ctx.obstacle('rotor', s, 0, { omega: w, phase: p, dir: 1 });
      ctx.obstacle('rotor', s + 14, 0, { omega: w, phase: p + 1.2, dir: -1 });
      return 20;
    },
  },
  {
    id: 'mix_hole_rotor', mechanic: 'rotating', minDistance: 2300, weightStart: 1, weightEnd: 3, rampIn: 700,
    build(ctx, s, d) {
      const n = 3;
      const start = ctx.rng.int(0, 2);
      const end = ctx.hole(s, holeRows(d), laneRun(start, n));
      ctx.obstacle('rotor', end + 8, 0, { omega: rotorOmega(d), phase: ctx.rng.range(0, 6.28), dir: ctx.rng.sign() });
      return end - s + 14;
    },
  },
  {
    id: 'mix_hurdle_movers', mechanic: 'rotating', minDistance: 2450, weightStart: 1, weightEnd: 3, rampIn: 700,
    build(ctx, s, d) {
      const w = moverOmega(d);
      ctx.obstacle('mover', s, 0, { amp: 4, omega: w, phase: ctx.rng.range(0, 6.28) });
      const g = ctx.group();
      for (let i = 0; i < 5; i++) ctx.obstacle('hurdle', s + 12, L[i], { group: g });
      ctx.obstacle('mover', s + 22, 0, { amp: 4, omega: w * 1.1, phase: ctx.rng.range(0, 6.28) });
      return 25;
    },
  },
  {
    id: 'mix_boost_rotor', mechanic: 'rotating', minDistance: 2600, weightStart: 1, weightEnd: 2, rampIn: 700,
    build(ctx, s, d) {
      ctx.pad('boost', s, SL[1]);
      ctx.obstacle('rotor', s + 18, 0, { omega: rotorOmega(d) * 0.9, phase: ctx.rng.range(0, 6.28), dir: ctx.rng.sign() });
      ctx.obstacle('cube', s + 8, SL[0]);
      ctx.obstacle('cube', s + 8, SL[2]);
      return 24;
    },
  },
];

/** Weight of a pattern at distance d (0 = unavailable). */
export function patternWeight(p: PatternDef, d: number): number {
  if (d < p.minDistance) return 0;
  const t = clamp01((d - p.minDistance) / p.rampIn);
  return lerp(p.weightStart, p.weightEnd, t);
}
