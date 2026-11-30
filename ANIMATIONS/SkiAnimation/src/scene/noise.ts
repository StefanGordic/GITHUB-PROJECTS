// Seeded 2D simplex noise with fractal helpers. Self-contained so the same
// mountain is produced on every load and the terrain height can be sampled
// from gameplay code (the skier follows the real surface).

const F2 = 0.5 * (Math.sqrt(3) - 1);
const G2 = (3 - Math.sqrt(3)) / 6;

const GRADIENTS = [
  [1, 1], [-1, 1], [1, -1], [-1, -1],
  [1, 0], [-1, 0], [0, 1], [0, -1],
];

/** Small deterministic generator, used for all procedural placement. */
export function createRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const perm = new Uint8Array(512);
{
  const random = createRandom(20261106);
  const source = Array.from({ length: 256 }, (_, index) => index);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [source[i], source[j]] = [source[j], source[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = source[i & 255];
}

/** Simplex noise in the range of roughly -1 to 1. */
export function simplex(x: number, y: number): number {
  const s = (x + y) * F2;
  const i = Math.floor(x + s);
  const j = Math.floor(y + s);
  const t = (i + j) * G2;
  const x0 = x - (i - t);
  const y0 = y - (j - t);
  const i1 = x0 > y0 ? 1 : 0;
  const j1 = 1 - i1;
  const x1 = x0 - i1 + G2;
  const y1 = y0 - j1 + G2;
  const x2 = x0 - 1 + 2 * G2;
  const y2 = y0 - 1 + 2 * G2;
  const ii = i & 255;
  const jj = j & 255;

  let n = 0;
  let a = 0.5 - x0 * x0 - y0 * y0;
  if (a > 0) {
    const g = GRADIENTS[perm[ii + perm[jj]] & 7];
    a *= a;
    n += a * a * (g[0] * x0 + g[1] * y0);
  }
  a = 0.5 - x1 * x1 - y1 * y1;
  if (a > 0) {
    const g = GRADIENTS[perm[ii + i1 + perm[jj + j1]] & 7];
    a *= a;
    n += a * a * (g[0] * x1 + g[1] * y1);
  }
  a = 0.5 - x2 * x2 - y2 * y2;
  if (a > 0) {
    const g = GRADIENTS[perm[ii + 1 + perm[jj + 1]] & 7];
    a *= a;
    n += a * a * (g[0] * x2 + g[1] * y2);
  }
  return 70 * n;
}

/** Fractal noise, about -1 to 1. Soft, rolling shapes. */
export function fbm(x: number, y: number, octaves: number): number {
  let amplitude = 0.5;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amplitude * simplex(x, y);
    norm += amplitude;
    amplitude *= 0.5;
    // Rotating each octave avoids visible grid alignment.
    const nx = 1.62 * x - 1.18 * y + 11.3;
    y = 1.18 * x + 1.62 * y - 7.1;
    x = nx;
  }
  return sum / norm;
}

/**
 * Ridged multifractal, 0 to about 1. Sharp crests with dendritic gullies, the
 * shape that keeps alpine peaks from looking like cones.
 */
export function ridged(x: number, y: number, octaves: number): number {
  let amplitude = 0.5;
  let weight = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    let signal = 1 - Math.abs(simplex(x, y));
    signal *= signal;
    signal *= weight;
    weight = Math.min(1, Math.max(0, signal * 1.9));
    sum += signal * amplitude;
    norm += amplitude;
    amplitude *= 0.55;
    const nx = 1.86 * x - 1.21 * y + 3.7;
    y = 1.21 * x + 1.86 * y + 9.2;
    x = nx;
  }
  return sum / norm;
}

export function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
