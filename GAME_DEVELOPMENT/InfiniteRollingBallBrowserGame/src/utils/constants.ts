/**
 * Global tuning constants – everything that changes the *feel* of the game lives here.
 *
 * Coordinate convention ("ramp frame", used by physics AND by the `worldGroup` in Three.js):
 *   +X = right, +Y = up (normal of the ramp surface), -Z = downhill / forward.
 *   Track coordinate `s` = -z  (metres travelled along the ramp).
 * The ramp itself is flat in this frame; the 15° slope is produced by
 *   (a) tilting the gravity vector for physics, and
 *   (b) rotating the visual `worldGroup` by -15° around X so it *looks* downhill.
 */

export const PHYSICS_STEP = 1 / 60;
export const MAX_SUBSTEPS = 5;

export const SLOPE_DEG = 15;
export const SLOPE_RAD = (SLOPE_DEG * Math.PI) / 180;
export const GRAVITY = 9.81;
/** Gravity component pressing into the ramp (used for jump / air-time maths). */
export const GRAVITY_NORMAL = GRAVITY * Math.cos(SLOPE_RAD);
/** Gravity component pulling the ball downhill (-Z). */
export const GRAVITY_ALONG = GRAVITY * Math.sin(SLOPE_RAD);

export const BALL = { radius: 0.5, mass: 1, restitution: 0.2, friction: 0.6 } as const;

export const SPEED = {
  start: 15, // m/s at t = 0
  max: 40, // m/s reached after `rampTime` seconds
  rampTime: 60,
  forwardAccel: 10, // "cruise control" acceleration toward the current target speed
  overspeedDecel: 6,
  slowDecel: 24,
  boostMult: 1.35,
  boostTime: 2.2,
  slowMult: 0.6,
  slowTime: 1.6,
} as const;

export const CONTROL = {
  lateralAccel: 44, // m/s² sideways while a key is held
  lateralMaxSpeed: 13,
  lateralDamping: 5, // auto-centering of sideways drift when no key is held
  airControl: 0.55,
  jumpVelocity: 6.5,
  jumpBuffer: 0.14, // seconds a jump press is remembered
  coyoteTime: 0.1, // seconds you can still jump after leaving the ground
} as const;

export const TRACK = {
  halfWidth: 6,
  segmentLength: 20,
  segmentsAhead: 6,
  segmentsBehind: 2,
  lanes: [-4.8, -2.4, 0, 2.4, 4.8] as readonly number[],
  /** Lateral slots for 3.6 m wide pads and jump ramps (gaps of 0.4 m – the 1 m ball can't slip through). */
  slots: [-4, 0, 4] as readonly number[],
  tileRows: 5, // rows per segment → 4 m per row
  tileLength: 4,
  laneWidth: 2.4,
  startClear: 70, // first metres without obstacles
  wallHalfThickness: 0.2,
  wallHeight: 1.2,
} as const;

/**
 * Floating-origin rebase distance. When the ball passes this many metres, every
 * object is translated back by this amount (logical distance is kept separately).
 * For testing you can open the game with `?rebase=500` to see it happen quickly.
 * Must be a multiple of 20 (segment length) so the floor grid pattern stays continuous.
 */
export const REBASE_DISTANCE: number = (() => {
  const raw = new URLSearchParams(location.search).get('rebase');
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) && n >= 200 ? Math.round(n / 20) * 20 : 10000;
})();

/** Jump-ramp ("skakaonica") wedge dimensions. */
export const WEDGE = { width: 3.6, length: 6, height: 1.2 } as const;
export const PAD = { width: 3.6, length: 6 } as const;

/**
 * Rapier collision groups: (memberships << 16) | filter.
 * The ball is in group 1, everything else in group 2. The ground ray-cast uses
 * GROUND_QUERY so it never hits the ball's own collider.
 */
export const GROUP_BALL = 0x0001ffff;
export const GROUP_WORLD = 0x0002ffff;
export const GROUND_QUERY = 0xffff0002;

export const FALL_LIMIT = -4;
export const COUNTDOWN_TIME = 2.4;
export const DEATH_DELAY = 1.5;

export const BONUS = { obstacle: 10, sweeper: 20, hole: 10, nearMiss: 15, gem: 25, boost: 5 } as const;

export const CAMERA = {
  distance: 7,
  height: 2.7,
  lookAhead: 14,
  lookHeight: 1.0,
  fovMin: 60,
  fovMax: 75,
  boostFovKick: 6,
  posLerp: 7,
  targetLerp: 12,
} as const;

export const STORAGE_KEYS = { highscore: 'irb.highscore', settings: 'irb.settings' } as const;

/**
 * Optional audio files. Leave `null` to use the built-in procedural synth.
 * Put files in /public/audio and set e.g. `music: '/audio/music.mp3'`.
 */
export const AUDIO_FILES: Record<string, string | null> = {
  music: null,
  roll: null,
  jump: null,
  land: null,
  crash: null,
  fall: null,
  boost: null,
  slow: null,
  gameover: null,
  gem: null,
  click: null,
  unlock: null,
  nearmiss: null,
  tick: null,
  go: null,
};

export type Quality = 'low' | 'medium' | 'high';

export interface QualityPreset {
  pixelRatio: number;
  shadows: boolean;
  shadowMapSize: number;
  bloom: boolean;
  particles: number;
  dustRate: number;
}

export const QUALITY_PRESETS: Record<Quality, QualityPreset> = {
  low: { pixelRatio: 1, shadows: false, shadowMapSize: 1024, bloom: false, particles: 300, dustRate: 0.35 },
  medium: { pixelRatio: 1.5, shadows: false, shadowMapSize: 1024, bloom: true, particles: 900, dustRate: 0.8 },
  high: { pixelRatio: 2, shadows: true, shadowMapSize: 2048, bloom: true, particles: 1800, dustRate: 1.2 },
};

export interface Settings {
  master: number; // 0..100
  music: number; // 0..100
  sfx: number; // 0..100
  quality: Quality;
  sensitivity: number; // 0.5..2
}

export const DEFAULT_SETTINGS: Settings = { master: 80, music: 60, sfx: 80, quality: 'medium', sensitivity: 1 };
