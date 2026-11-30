/**
 * GameScene – owns the physics world and every gameplay system.
 *
 * Frames of reference
 *   Physics and all entities live in the "ramp frame" (flat track, -Z = downhill). The slope
 *   is created by tilting gravity: g = (0, -g·cos15°, -g·sin15°). The visual `worldGroup`
 *   is rotated by -15° around X so the flat track LOOKS like a downhill ramp.
 *
 * Loop contract (driven by Game.ts)
 *   handleInput()  once per frame, before physics
 *   fixedUpdate()  0..N times per frame at exactly 1/60 s (accumulator)
 *   update(dt, α)  once per frame: interpolation (α), camera, effects, audio
 *
 * Phases: idle (menu backdrop) → countdown → running → dying → over
 */
import * as THREE from 'three';
import RAPIER, { type World, type EventQueue } from '@dimforge/rapier3d-compat';
import { Ball } from '../entities/Ball';
import { Ramp } from '../entities/Ramp';
import { ObstacleSpawner } from '../entities/ObstacleSpawner';
import type { Gem } from '../entities/Obstacle';
import { Particles } from '../effects/Particles';
import { Trail } from '../effects/Trail';
import { Environment } from '../effects/Environment';
import type { AudioManager } from '../core/AudioManager';
import type { Input } from '../core/Input';
import {
  BONUS, CAMERA, COUNTDOWN_TIME, DEATH_DELAY, FALL_LIMIT, GRAVITY_ALONG, GRAVITY_NORMAL,
  PHYSICS_STEP, REBASE_DISTANCE, SLOPE_RAD, SPEED, QUALITY_PRESETS, type QualityPreset,
} from '../utils/constants';
import { MECHANICS, speedAtTime, type ObstacleKind } from '../utils/difficulty';
import { clamp, damp } from '../utils/math';

export type Phase = 'idle' | 'countdown' | 'running' | 'dying' | 'over';
export type BonusKind = 'good' | 'great' | 'gem' | 'warn' | 'boost';

export interface RunStats {
  distance: number;
  bonus: number;
  score: number;
  obstacles: number;
  nearMisses: number;
  gems: number;
  jumps: number;
  maxSpeed: number;
  time: number;
  cause: 'crash' | 'fall';
}

export interface GameEvents {
  onCountdown(text: string | null): void;
  onBonus(label: string, points: number, kind: BonusKind): void;
  onToast(title: string, sub: string): void;
  onFlash(color: string, strength: number): void;
  onGameOver(stats: RunStats): void;
}

const GEN_AHEAD = 190;

export class GameScene {
  readonly worldGroup = new THREE.Group();
  readonly camera: THREE.PerspectiveCamera;
  readonly world: World;
  readonly ball: Ball;
  readonly ramp: Ramp;
  readonly spawner: ObstacleSpawner;
  readonly particles: Particles;
  readonly trail: Trail;
  readonly env: Environment;
  private readonly eventQueue: EventQueue;

  phase: Phase = 'idle';
  originS = 0; // logical s of ramp-frame z = 0 (floating origin)
  simTime = 0;
  runTime = 0;
  timeScale = 1;
  sensitivity = 1;
  viewportHeight = 800;
  preset: QualityPreset = QUALITY_PRESETS.medium;

  private countdown = 0;
  private lastCount = -1;
  private deathTimer = 0;
  private crashed = false;
  private boostTimer = 0;
  private slowTimer = 0;
  combo = 0;
  private comboTimer = 0;
  private nextMechanic = 1;
  private shake = 0;
  private time = 0;
  private dustAcc = 0;
  private moteAcc = 0;
  rebases = 0;

  readonly stats: RunStats = this.freshStats();

  // camera state (ramp frame)
  private readonly camPos = new THREE.Vector3(0, 3, 8);
  private readonly camTarget = new THREE.Vector3(0, 1, -10);
  private readonly deathPos = new THREE.Vector3();
  private readonly _tmp = new THREE.Vector3();
  private readonly _col = new THREE.Color();
  private readonly _white = new THREE.Color(0xffffff);
  private readonly _gold = new THREE.Color(0xffd23f);
  private readonly _boost = new THREE.Color(0x3dff9a);

  constructor(scene: THREE.Scene, private audio: AudioManager, private input: Input, envMap: THREE.Texture | null, private events: GameEvents) {
    // Gravity tilted into the ramp frame – this IS the 15° slope.
    this.world = new RAPIER.World({ x: 0, y: -GRAVITY_NORMAL, z: -GRAVITY_ALONG });
    this.world.timestep = PHYSICS_STEP;
    this.eventQueue = new RAPIER.EventQueue(true);

    this.worldGroup.rotation.x = -SLOPE_RAD;
    scene.add(this.worldGroup);

    this.camera = new THREE.PerspectiveCamera(CAMERA.fovMin, window.innerWidth / window.innerHeight, 0.1, 1200);
    this.worldGroup.add(this.camera); // camera moves in ramp coordinates

    this.env = new Environment(scene, this.worldGroup);
    this.ramp = new Ramp(this.world, this.worldGroup);
    this.spawner = new ObstacleSpawner(this.world, this.worldGroup, this.ramp, {
      onPass: (b, n, k) => this.onPass(b, n, k),
      onGem: (g) => this.onGem(g),
      onPad: (k) => this.onPad(k),
      onHoleCleared: () => this.addBonus(BONUS.hole, 'CLEARED!', 'good'),
    });
    this.ball = new Ball(this.world, this.worldGroup, envMap);
    this.particles = new Particles(this.worldGroup);
    this.trail = new Trail(this.worldGroup);
    this.reset();
  }

  private freshStats(): RunStats {
    return { distance: 0, bonus: 0, score: 0, obstacles: 0, nearMisses: 0, gems: 0, jumps: 0, maxSpeed: 0, time: 0, cause: 'crash' };
  }

  setQuality(p: QualityPreset): void {
    this.preset = p;
    this.particles.limit = p.particles;
  }

  /** Build a fresh, empty run (also used as the menu backdrop). */
  reset(): void {
    this.phase = 'idle';
    this.originS = 0;
    this.simTime = 0;
    this.runTime = 0;
    this.timeScale = 1;
    this.crashed = false;
    this.boostTimer = 0;
    this.slowTimer = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.nextMechanic = 1;
    this.shake = 0;
    Object.assign(this.stats, this.freshStats());

    this.ball.reset(0);
    this.spawner.reset((Math.random() * 1e9) | 0);
    this.ramp.reset(0);
    this.ramp.updateColliders(0, false);
    this.spawner.generateUntil(GEN_AHEAD, 0, 0);
    this.ramp.ensure(0, 0);
    this.eventQueue.drainCollisionEvents(() => undefined);
    this.particles.clear();
    this.trail.reset(0, 0.5, 0);
    this.env.setTheme(0);
  }

  startCountdown(): void {
    // Coming back from far down the track (game over / restart)? Start the swoop near the top.
    if (Math.abs(this.camPos.z) > 30 || this.camPos.y > 12) {
      this.camPos.set(0, 7, 16);
      this.camTarget.set(0, 0.5, -10);
    }
    this.reset();
    this.phase = 'countdown';
    this.countdown = COUNTDOWN_TIME;
    this.lastCount = -1;
  }

  get ballS(): number {
    return this.originS - this.ball.z;
  }

  get score(): number {
    return Math.floor(this.stats.distance) + this.stats.bonus;
  }

  get comboMultiplier(): number {
    return this.combo > 0 ? Math.min(4, 1 + Math.floor((this.combo - 1) / 4)) : 1;
  }

  get boosting(): boolean {
    return this.boostTimer > 0;
  }

  get slowed(): boolean {
    return this.slowTimer > 0;
  }

  /** Next mechanic for the HUD ("NEXT: HOLES in 120 m"). */
  nextMechanicInfo(): { title: string; remaining: number } | null {
    const m = MECHANICS[this.nextMechanic];
    return m ? { title: m.title, remaining: m.start - this.stats.distance } : null;
  }

  // ───────────────────────────── input ─────────────────────────────

  handleInput(): void {
    if (this.phase === 'running' && this.input.consumeJump()) this.ball.requestJump();
  }

  // ───────────────────────────── fixed step ─────────────────────────────

  private onCollision = (h1: number, h2: number, started: boolean): void => {
    if (!started) return;
    const ballH = this.ball.collider.handle;
    const other = h1 === ballH ? h2 : h2 === ballH ? h1 : -1;
    if (other >= 0 && this.spawner.isDeadly(other)) this.crashed = true;
  };

  fixedUpdate(dt: number): void {
    const falling = this.phase === 'dying' && this.stats.cause === 'fall';
    if (this.phase !== 'running' && !falling) return;
    const running = this.phase === 'running';

    // 1. control (forces/velocities for this step)
    if (running) {
      let target = speedAtTime(this.runTime);
      if (this.boostTimer > 0) target *= SPEED.boostMult;
      if (this.slowTimer > 0) target *= SPEED.slowMult;
      const decel = this.slowTimer > 0 ? SPEED.slowDecel : SPEED.overspeedDecel;
      this.ball.control(dt, this.input.axis(), this.sensitivity, target, decel);
      if (this.ball.justJumped) this.onJump();
      if (this.ball.justLanded) this.onLand(this.ball.lastAirTime);
    } else {
      this.ball.passive();
    }

    // 2. floor follower (drops away above holes) + kinematic obstacle targets
    const s = this.ballS;
    this.ramp.updateColliders(this.ball.z, falling || this.ramp.holeAt(s, this.ball.x));
    this.spawner.fixedUpdate(this.simTime + dt, this.originS);

    // 3. step physics
    this.world.step(this.eventQueue);
    this.simTime += dt;
    if (running) this.runTime += dt;
    this.ball.afterStep();
    this.eventQueue.drainCollisionEvents(this.onCollision);
    if (!running) return;

    // 4. game rules
    const ns = this.ballS;
    if (this.crashed) return this.die('crash');
    if ((this.ball.y < 0.12 && this.ramp.holeAt(ns, this.ball.x)) || this.ball.y < FALL_LIMIT) return this.die('fall');

    this.spawner.checkPickups(ns, this.ball.x, this.ball.y);
    this.spawner.checkProgress(ns, this.ball.x, this.ball.y);
    this.stats.distance = Math.max(this.stats.distance, ns);
    this.stats.maxSpeed = Math.max(this.stats.maxSpeed, this.ball.forwardSpeed);
    this.stats.time = this.runTime;
    this.stats.score = this.score;

    this.boostTimer -= dt;
    this.slowTimer -= dt;
    this.comboTimer -= dt;
    if (this.comboTimer <= 0) this.combo = 0;

    const m = MECHANICS[this.nextMechanic];
    if (m && ns >= m.start) {
      this.nextMechanic++;
      this.events.onToast(`NEW: ${m.title}`, m.hint);
      this.audio.play('unlock');
    }

    // 5. streaming world
    this.spawner.generateUntil(ns + GEN_AHEAD, this.originS, this.simTime);
    this.ramp.ensure(ns, this.originS);

    // 6. floating origin: keep coordinates small for float precision
    if (this.ball.z < -REBASE_DISTANCE) this.rebase(REBASE_DISTANCE);
  }

  /**
   * Floating-origin rebase. Everything in the ramp frame is translated by +dz so the ball
   * returns to z ≈ 0. Logical distance (originS - z) is unchanged, so score is unaffected.
   */
  private rebase(dz: number): void {
    this.originS += dz;
    this.ball.shift(dz);
    this.trail.shift(dz);
    this.particles.shift(dz);
    this.env.shift(dz);
    this.camPos.z += dz;
    this.camTarget.z += dz;
    this.deathPos.z += dz;
    this.camera.position.z += dz;
    this.ramp.rebuildAll(this.originS);
    this.ramp.updateColliders(this.ball.z, false);
    this.spawner.rebase(this.originS, this.simTime);
    this.rebases++;
    console.info(`[Rebase] origin moved to s=${this.originS} m (rebase #${this.rebases})`);
  }

  private die(cause: 'crash' | 'fall'): void {
    this.phase = 'dying';
    this.stats.cause = cause;
    this.stats.score = this.score;
    this.deathTimer = DEATH_DELAY;
    this.deathPos.copy(this.ball.curr);
    this.audio.updateLoops(0, false, false);
    if (cause === 'crash') {
      const p = this.ball.curr;
      this.particles.burst(p.x, p.y, p.z, 160, 13, this.ball.glowColor, 0.38, 1.4);
      this.particles.burst(p.x, p.y, p.z, 90, 9, this.env.accent, 0.3, 1.1);
      this.particles.burst(p.x, p.y, p.z, 50, 18, this._white, 0.18, 0.7);
      this.ball.hide();
      this.ball.park();
      this.shake = 1.2;
      this.audio.play('crash');
      this.events.onFlash('#ffffff', 0.85);
    } else {
      this.timeScale = 0.6;
      this.audio.play('fall');
      this.events.onFlash('#ff2e55', 0.35);
    }
  }

  // ───────────────────────────── scoring events ─────────────────────────────

  private addBonus(points: number, label: string, kind: BonusKind): void {
    const prevMult = this.comboMultiplier;
    this.combo = this.comboTimer > 0 ? this.combo + 1 : 1;
    this.comboTimer = 2.6;
    const mult = this.comboMultiplier;
    const pts = points * mult;
    this.stats.bonus += pts;
    this.events.onBonus(label, pts, kind);
    if (mult > prevMult) this.audio.play('combo', mult);
  }

  private onPass(bonus: number, near: boolean, kind: ObstacleKind): void {
    this.stats.obstacles++;
    if (bonus > 0) this.addBonus(bonus, kind === 'rotor' ? 'TIMING!' : kind === 'hurdle' ? 'HURDLE!' : 'DODGE', 'good');
    if (near) {
      this.stats.nearMisses++;
      this.addBonus(BONUS.nearMiss, 'NEAR MISS!', 'great');
      this.audio.play('nearmiss');
      this.shake = Math.max(this.shake, 0.15);
    }
  }

  private onGem(g: Gem): void {
    this.stats.gems++;
    this.addBonus(BONUS.gem, 'GEM', 'gem');
    this.audio.play('gem', this.combo);
    this.particles.burst(g.x, g.y, -(g.s - this.originS), 26, 5, this._gold, 0.22, 0.6);
  }

  private onPad(kind: 'boost' | 'slow'): void {
    if (kind === 'boost') {
      this.boostTimer = SPEED.boostTime;
      this.slowTimer = 0;
      const v = this.ball.body.linvel();
      this.ball.body.setLinvel({ x: v.x, y: v.y, z: v.z - 7 }, true);
      this.audio.play('boost');
      this.events.onFlash('#3dff9a', 0.25);
      this.addBonus(BONUS.boost, 'BOOST!', 'boost');
      this.shake = Math.max(this.shake, 0.25);
    } else {
      this.slowTimer = SPEED.slowTime;
      this.boostTimer = 0;
      this.audio.play('slow');
      this.events.onFlash('#ff7a1a', 0.25);
      this.events.onBonus('SLOWED', 0, 'warn');
    }
  }

  private onJump(): void {
    this.stats.jumps++;
    this.audio.play('jump');
    const p = this.ball.curr;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      this.particles.emit(p.x, 0.05, p.z, Math.cos(a) * 3, 0.6, Math.sin(a) * 3, 0.45, 0.22, 0.6, 0.7, 1, 0.2, 2);
    }
  }

  private onLand(airTime: number): void {
    if (airTime < 0.25) return;
    const k = clamp(airTime / 1.5, 0.2, 1);
    this.audio.play('land', k);
    this.shake = Math.max(this.shake, 0.12 + k * 0.35);
    const p = this.ball.curr;
    for (let i = 0; i < 24 * k + 6; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 4 * k;
      this.particles.emit(p.x, 0.05, p.z, Math.cos(a) * sp, 0.5 + Math.random() * 2, Math.sin(a) * sp, 0.6, 0.25, this.env.grid.r, this.env.grid.g, this.env.grid.b, 0.5, 2.5);
    }
    if (airTime > 0.9) this.addBonus(Math.round(airTime * 10), `AIR ${airTime.toFixed(1)}s`, 'great');
  }

  // ───────────────────────────── per frame ─────────────────────────────

  update(dt: number, alpha: number, controlCamera: boolean): void {
    this.time += dt;

    if (this.phase === 'countdown') {
      this.countdown -= dt;
      const n = Math.ceil(this.countdown / (COUNTDOWN_TIME / 3));
      if (n !== this.lastCount && n > 0) {
        this.lastCount = n;
        this.events.onCountdown(String(n));
        this.audio.play('tick');
      }
      if (this.countdown <= 0) {
        this.phase = 'running';
        this.events.onCountdown('GO!');
        this.audio.play('go');
      }
    } else if (this.phase === 'dying') {
      this.deathTimer -= dt;
      if (this.deathTimer <= 0) {
        this.phase = 'over';
        this.timeScale = 1;
        this.events.onGameOver({ ...this.stats });
      }
    }

    // interpolated render state
    this.ball.interpolate(alpha);
    const tRender = this.simTime - (1 - alpha) * PHYSICS_STEP;
    this.spawner.update(tRender, this.originS, this.time);
    const b = this.ball.render;
    const visDist = this.phase === 'idle' ? 0 : this.stats.distance;
    this.env.setTheme(visDist);
    this.ramp.update(b.z, this.env.grid, this.env.accent, this.time);
    // The ball keeps its own purple look (not tinted by the themes); trail matches it.
    this.trail.color.copy(this.boostTimer > 0 ? this._boost : this.ball.glowColor);

    const fwd = Math.max(0, this.ball.forwardSpeed);
    const speedN = clamp((fwd - SPEED.start) / (SPEED.max - SPEED.start), 0, 1);
    this.ball.updateGlow(dt, speedN);
    this.spawnEffects(dt, fwd);
    this.particles.update(dt);
    this.trail.opacity = this.ball.mesh.visible ? 1 : Math.max(0, this.deathTimer);
    if (this.ball.mesh.visible) this.trail.update(b.x, b.y, b.z, dt, clamp(fwd / 25, 0, 1));

    if (controlCamera) this.updateCamera(dt, fwd, speedN);
    this.camera.updateMatrixWorld();
    this._tmp.setFromMatrixPosition(this.camera.matrixWorld);
    this.env.update(dt, this._tmp, b.x, b.z, this.preset.shadows);
    this.particles.setScale(this.viewportHeight, this.camera.fov);

    const playing = this.phase === 'running';
    this.audio.updateLoops(fwd, this.ball.grounded, playing);
  }

  private spawnEffects(dt: number, fwd: number): void {
    if (this.phase !== 'running') return;
    const b = this.ball.render;
    const g = this.env.grid;
    // rolling dust
    if (this.ball.grounded) {
      this.dustAcc += dt * (8 + fwd * 1.4) * this.preset.dustRate;
      while (this.dustAcc >= 1) {
        this.dustAcc -= 1;
        this.particles.emit(
          b.x + (Math.random() - 0.5) * 0.6, 0.04, b.z + 0.25,
          (Math.random() - 0.5) * 1.6, 0.4 + Math.random() * 1.2, Math.random() * 2,
          0.45 + Math.random() * 0.3, 0.16 + Math.random() * 0.1,
          0.35 + g.r * 0.4, 0.35 + g.g * 0.4, 0.4 + g.b * 0.4, 0.25, 1.5,
        );
      }
    }
    // speed motes – stationary sparkles ahead that whip past the camera
    this.moteAcc += dt * Math.max(0, fwd - 20) * 0.25 * this.preset.dustRate;
    while (this.moteAcc >= 1) {
      this.moteAcc -= 1;
      this.particles.emit(
        (Math.random() - 0.5) * 16, 0.4 + Math.random() * 6, b.z - 50 - Math.random() * 50,
        0, 0, 0, 2.4, 0.07 + Math.random() * 0.05, 0.35, 0.35, 0.45, 0, 0,
      );
    }
    // boost sparks
    if (this.boostTimer > 0) {
      for (let i = 0; i < 3; i++) {
        this.particles.emit(
          b.x + (Math.random() - 0.5) * 0.8, b.y + (Math.random() - 0.5) * 0.8, b.z + 0.4,
          (Math.random() - 0.5) * 3, Math.random() * 2, 4 + Math.random() * 4,
          0.4, 0.2, 0.25, 1, 0.6, 0, 1,
        );
      }
    }
  }

  private updateCamera(dt: number, fwd: number, speedN: number): void {
    const b = this.ball.render;
    const v = this.ball.velocity;
    if (this.phase === 'running' || this.phase === 'countdown') {
      const swoop = this.phase === 'countdown' ? 0.35 : 1;
      const dx = b.x * 0.75;
      const dy = Math.max(b.y, 0.5) * 0.7 + CAMERA.height + speedN * 0.5;
      const dz = b.z + CAMERA.distance + speedN * 1.2;
      this.camPos.x = damp(this.camPos.x, dx, 6 * swoop, dt);
      this.camPos.y = damp(this.camPos.y, dy, 5 * swoop, dt);
      this.camPos.z = damp(this.camPos.z, dz, 14 * swoop, dt);
      // look-ahead: aim down the track, slightly into the lateral motion
      this._tmp.set(b.x * 0.85 + v.x * 0.12, Math.max(b.y, 0.5) * 0.55 + CAMERA.lookHeight, b.z - CAMERA.lookAhead - speedN * 4);
      this.camTarget.x = damp(this.camTarget.x, this._tmp.x, CAMERA.targetLerp, dt);
      this.camTarget.y = damp(this.camTarget.y, this._tmp.y, CAMERA.targetLerp, dt);
      this.camTarget.z = damp(this.camTarget.z, this._tmp.z, CAMERA.targetLerp * 1.5 * swoop, dt);
      const fov = CAMERA.fovMin + (CAMERA.fovMax - CAMERA.fovMin) * speedN + (this.boostTimer > 0 ? CAMERA.boostFovKick : 0);
      this.setFov(damp(this.camera.fov, fov, 3, dt));
    } else if (this.phase === 'dying' || this.phase === 'over') {
      // stop following, keep looking at the point of death (or the falling ball)
      const focus = this.stats.cause === 'fall' ? this.ball.render : this.deathPos;
      this.camPos.y = damp(this.camPos.y, this.deathPos.y + 4.5, 1.2, dt);
      this.camPos.z = damp(this.camPos.z, this.deathPos.z + 9, 1.5, dt);
      this.camTarget.x = damp(this.camTarget.x, focus.x, 4, dt);
      this.camTarget.y = damp(this.camTarget.y, focus.y, 4, dt);
      this.camTarget.z = damp(this.camTarget.z, focus.z, 4, dt);
      this.setFov(damp(this.camera.fov, CAMERA.fovMin - 4, 2, dt));
    }

    this.shake = Math.max(0, this.shake - dt * 2.2);
    const sh = this.shake * this.shake * 0.6;
    this.camera.position.set(
      this.camPos.x + (Math.random() - 0.5) * sh,
      this.camPos.y + (Math.random() - 0.5) * sh,
      this.camPos.z,
    );
    this.worldGroup.updateMatrixWorld();
    this._tmp.copy(this.camTarget);
    this.worldGroup.localToWorld(this._tmp);
    this.camera.lookAt(this._tmp);
    // subtle roll into turns
    this.camera.rotateZ(clamp(-v.x * 0.006, -0.08, 0.08) * (this.phase === 'running' ? 1 : 0));
    void fwd;
  }

  /** Used by the menu scene to drive the camera directly. */
  placeCamera(pos: THREE.Vector3, target: THREE.Vector3): void {
    this.camPos.copy(pos);
    this.camTarget.copy(target);
    this.camera.position.copy(pos);
    this.worldGroup.updateMatrixWorld();
    this._tmp.copy(target);
    this.worldGroup.localToWorld(this._tmp);
    this.camera.lookAt(this._tmp);
    this.setFov(CAMERA.fovMin);
  }

  private setFov(f: number): void {
    if (Math.abs(f - this.camera.fov) > 0.01) {
      this.camera.fov = f;
      this.camera.updateProjectionMatrix();
    }
  }

  /** Make sure the colour of the dust etc. stays in sync (used by HUD speed colour). */
  get themeColor(): THREE.Color {
    return this._col.copy(this.env.grid);
  }
}
