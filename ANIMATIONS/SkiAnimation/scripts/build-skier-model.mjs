// Sculpts the KEPS skier from signed distance fields and writes a skinned GLB.
//
//   npm run build:skier   ->   public/models/keps-skier.glb
//
// Each garment is its own closed surface, meshed with naive surface nets, so
// layers really overlap (jacket hem over the pants, glove over the cuff). The
// body is sculpted in a skiing stance: that is also the bind pose, which keeps
// skinning deformation small during the animation.
//
// Space: +Z forward, +Y up, +X to the skier's left, ground at y = 0, meters.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// ---------------------------------------------------------------- vector math
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => mul(a, 1 / (len(a) || 1));
const lerp3 = (a, b, t) => add(a, mul(sub(b, a), t));
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mirror = (a) => [-a[0], a[1], a[2]];

// ---------------------------------------------------------------- SDF toolkit
const smin = (a, b, k) => {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return b + (a - b) * h - k * h * (1 - h);
};
const smax = (a, b, k) => -smin(-a, -b, k);

function cone(p, a, b, ra, rb) {
  const ab = sub(b, a);
  const t = clamp(dot(sub(p, a), ab) / dot(ab, ab), 0, 1);
  return len(sub(p, add(a, mul(ab, t)))) - (ra + (rb - ra) * t);
}

/** Ellipsoid, optionally tilted forward by `tilt` radians around X. */
function ell(p, c, r, tilt = 0) {
  let q = sub(p, c);
  if (tilt) {
    const cs = Math.cos(tilt);
    const sn = Math.sin(tilt);
    q = [q[0], q[1] * cs + q[2] * sn, -q[1] * sn + q[2] * cs];
  }
  const k0 = Math.hypot(q[0] / r[0], q[1] / r[1], q[2] / r[2]);
  const k1 = Math.hypot(q[0] / (r[0] * r[0]), q[1] / (r[1] * r[1]), q[2] / (r[2] * r[2]));
  return k1 === 0 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
}

function box(p, c, h, round = 0, tilt = 0) {
  let q = sub(p, c);
  if (tilt) {
    const cs = Math.cos(tilt);
    const sn = Math.sin(tilt);
    q = [q[0], q[1] * cs + q[2] * sn, -q[1] * sn + q[2] * cs];
  }
  const dx = Math.abs(q[0]) - h[0] + round;
  const dy = Math.abs(q[1]) - h[1] + round;
  const dz = Math.abs(q[2]) - h[2] + round;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dy, dz), 0) - round;
}

// Small value noise, used to keep cloth folds from looking procedural.
const hash3 = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise3(p) {
  const i = p.map(Math.floor);
  const f = p.map((v, k) => {
    const t = v - i[k];
    return t * t * (3 - 2 * t);
  });
  let total = 0;
  for (let a = 0; a < 2; a++)
    for (let b = 0; b < 2; b++)
      for (let c = 0; c < 2; c++) {
        const w = (a ? f[0] : 1 - f[0]) * (b ? f[1] : 1 - f[1]) * (c ? f[2] : 1 - f[2]);
        total += w * hash3(i[0] + a, i[1] + b, i[2] + c);
      }
  return total;
}

/** Fabric creases around a joint. Returns a displacement to subtract from the distance. */
function folds(p, center, axis, radius, wavelength, amount, seed) {
  const r = sub(p, center);
  const falloff = Math.exp(-dot(r, r) / (radius * radius));
  if (falloff < 0.02) return 0;
  const n = noise3([p[0] * 11 + seed, p[1] * 11, p[2] * 11]);
  const phase = (dot(r, axis) / wavelength) * Math.PI + n * 3.2 + seed;
  // Narrow valleys and broad ridges, the shape real creases have.
  return amount * falloff * (1 - 2 * Math.abs(Math.sin(phase)) ** 0.7);
}

// -------------------------------------------------------------------- skeleton
const J = {
  pelvis: [0, 0.86, -0.13],
  spine: [0, 0.99, -0.09],
  chest: [0, 1.13, -0.005],
  neck: [0, 1.315, 0.115],
  head: [0, 1.445, 0.2],
  shoulder: [0.195, 1.27, 0.065],
  elbow: [0.31, 1.035, 0.015],
  hand: [0.285, 0.975, 0.3],
  hip: [0.098, 0.82, -0.13],
  knee: [0.125, 0.52, 0.17],
  ankle: [0.125, 0.17, -0.03],
  foot: [0.125, 0, -0.04],
};

const TORSO_TILT = 0.52;
const torsoAxis = norm(sub(J.neck, J.pelvis));
const torsoFront = norm([0, -torsoAxis[2], torsoAxis[1]]);

const BONES = [
  ["pelvis", J.pelvis],
  ["spine", J.spine],
  ["chest", J.chest],
  ["head", J.head],
  ["upperArm_L", J.shoulder],
  ["foreArm_L", J.elbow],
  ["hand_L", J.hand],
  ["upperArm_R", mirror(J.shoulder)],
  ["foreArm_R", mirror(J.elbow)],
  ["hand_R", mirror(J.hand)],
  ["thigh_L", J.hip],
  ["shin_L", J.knee],
  ["foot_L", J.foot],
  ["thigh_R", mirror(J.hip)],
  ["shin_R", mirror(J.knee)],
  ["foot_R", mirror(J.foot)],
];
const boneIndex = Object.fromEntries(BONES.map(([name], index) => [name, index]));

/** Segments used to compute smooth skin weights: [bone, start, end]. */
const seg = (bone, a, b) => [boneIndex[bone], a, b];
const SIDES = [
  { tag: "L", s: (v) => v, sign: 1 },
  { tag: "R", s: mirror, sign: -1 },
];

// --------------------------------------------------------------------- garments
const wrist = (s) => lerp3(s(J.elbow), s(J.hand), 0.8);

function jacketField(p) {
  // Torso first, so the hem can cut it without touching the arms.
  let d = ell(p, lerp3(J.pelvis, J.spine, 0.45), [0.162, 0.135, 0.128], TORSO_TILT);
  d = smin(d, ell(p, add(J.chest, mul(torsoAxis, 0.05)), [0.19, 0.2, 0.138], TORSO_TILT), 0.07);
  d = smin(d, cone(p, J.shoulder, mirror(J.shoulder), 0.074, 0.074), 0.075);
  // Hood bunched at the back of the neck, the signature of a ski shell.
  d = smin(d, ell(p, add(J.neck, add(mul(torsoFront, -0.085), mul(torsoAxis, -0.02))), [0.11, 0.065, 0.075], TORSO_TILT), 0.04);
  // High standing collar.
  d = smin(d, cone(p, add(J.neck, mul(torsoAxis, -0.035)), add(J.neck, mul(torsoAxis, 0.05)), 0.088, 0.074), 0.03);

  // Hem, cut square and a little longer at the back.
  const hemPoint = add(J.pelvis, mul(torsoAxis, -0.005));
  const toHem = sub(p, hemPoint);
  const hem = -dot(toHem, torsoAxis) + dot(toHem, torsoFront) * -0.12;
  d = smax(d, hem, 0.012);

  d -= folds(p, lerp3(J.pelvis, J.spine, 0.75), torsoAxis, 0.15, 0.058, 0.0034, 1.3);
  d -= folds(p, add(J.chest, mul(torsoFront, 0.13)), torsoAxis, 0.12, 0.085, 0.002, 4.1);

  for (const { s, sign } of SIDES) {
    const shoulder = s(J.shoulder);
    const elbow = s(J.elbow);
    const end = wrist(s);
    let arm = cone(p, shoulder, elbow, 0.071, 0.06);
    arm = smin(arm, cone(p, elbow, end, 0.06, 0.051), 0.022);
    // Cuff with a slight flare, finished before the glove starts.
    arm = smin(arm, cone(p, lerp3(elbow, end, 0.9), end, 0.052, 0.056), 0.008);
    arm -= folds(p, elbow, norm(sub(end, shoulder)), 0.08, 0.04, 0.0036, 2.2 + sign);
    arm -= folds(p, lerp3(shoulder, elbow, 0.08), norm(sub(elbow, shoulder)), 0.08, 0.052, 0.0026, 5.2 + sign);
    d = smin(d, arm, 0.028);
  }
  return d;
}

function pantsField(p) {
  let d = ell(p, J.pelvis, [0.158, 0.125, 0.135], TORSO_TILT);
  for (const { s, sign } of SIDES) {
    const hip = s(J.hip);
    const knee = s(J.knee);
    const ankle = s(J.ankle);
    let leg = cone(p, hip, knee, 0.101, 0.077);
    leg = smin(leg, cone(p, knee, add(ankle, [0, 0.03, 0.005]), 0.075, 0.086), 0.022);
    // Square hem, worn over the boot.
    leg = smax(leg, ankle[1] + 0.052 - p[1], 0.008);
    leg -= folds(p, add(knee, [0, -0.02, -0.05]), norm(sub(ankle, hip)), 0.08, 0.036, 0.0038, 1.4 + sign);
    leg -= folds(p, add(hip, [0, -0.02, 0.09]), norm(sub(knee, hip)), 0.1, 0.06, 0.0034, 3.6 + sign);
    leg -= folds(p, lerp3(knee, ankle, 0.72), [0, 1, 0], 0.08, 0.06, 0.0024, 6.1 + sign);
    d = smin(d, leg, 0.035);
  }
  return d;
}

function glovesField(side) {
  const hand = side.s(J.hand);
  const elbow = side.s(J.elbow);
  const along = norm(sub(hand, elbow));
  // The fist closes around the pole grip, which leans back from the hand.
  const grip = norm([side.sign * 0.12, -0.5, -0.86]);
  const across = norm([along[0] * 0.3 + side.sign * 0.1, along[1], along[2]]);
  const side2 = norm([grip[1] * across[2] - grip[2] * across[1], grip[2] * across[0] - grip[0] * across[2], grip[0] * across[1] - grip[1] * across[0]]);

  return (p) => {
    let d = ell(p, add(hand, mul(along, -0.018)), [0.042, 0.04, 0.052]);
    // Gauntlet, wide enough to swallow the jacket cuff.
    const cuffEnd = add(hand, mul(along, -0.115));
    d = smin(d, cone(p, add(hand, mul(along, -0.035)), cuffEnd, 0.046, 0.062), 0.016);
    d = smax(d, dot(sub(cuffEnd, p), along), 0.004);
    // Four fingers stacked along the grip, wrapped over its front.
    for (let i = 0; i < 4; i++) {
      const base = add(hand, mul(grip, -0.037 + i * 0.024));
      const knuckle = add(add(base, mul(across, 0.036)), mul(side2, -0.024 * side.sign));
      const tip = add(add(base, mul(across, 0.022)), mul(side2, 0.03 * side.sign));
      d = smin(d, cone(p, knuckle, tip, 0.0135, 0.0115), 0.006);
      d = smin(d, cone(p, add(knuckle, mul(across, -0.03)), knuckle, 0.0145, 0.0135), 0.009);
    }
    d = smin(d, cone(p, add(hand, mul(side2, -0.03 * side.sign)), add(add(hand, mul(side2, 0.026 * side.sign)), mul(across, 0.03)), 0.015, 0.012), 0.008);
    return d;
  };
}

const headAt = (offset) => add(J.head, offset);

function gaiterField(p) {
  let d = cone(p, add(J.neck, mul(torsoAxis, -0.02)), headAt([0, -0.05, -0.005]), 0.073, 0.074);
  // Face covered by a balaclava: jaw, chin and the hint of a nose.
  d = smin(d, ell(p, headAt([0, -0.028, 0.012]), [0.083, 0.098, 0.094]), 0.018);
  d = smin(d, ell(p, headAt([0, -0.084, 0.052]), [0.05, 0.04, 0.05]), 0.03);
  d = smin(d, ell(p, headAt([0, -0.034, 0.102]), [0.016, 0.024, 0.02]), 0.018);
  return d;
}

function helmetField(p) {
  let d = ell(p, headAt([0, 0.03, -0.012]), [0.112, 0.108, 0.13]);
  // Rear drop and the low sides that protect the temples.
  d = smin(d, ell(p, headAt([0, -0.03, -0.05]), [0.103, 0.075, 0.082]), 0.03);
  // Crisp brow and the face opening.
  d = smax(d, -box(p, headAt([0, -0.052, 0.112]), [0.135, 0.058, 0.09], 0.018), 0.005);
  // Lower edge.
  d = smax(d, headAt([0, -0.092, 0])[1] - p[1] + (p[2] - J.head[2]) * 0.1, 0.006);
  // Vents, cut as long rounded slots along the shell.
  for (const x of [-0.052, -0.018, 0.018, 0.052]) {
    const front = headAt([x * 0.95, 0.102, 0.058]);
    const back = headAt([x, 0.122, -0.032]);
    d = smax(d, -cone(p, front, back, 0.0078, 0.0078), 0.003);
  }
  for (const x of [-0.083, 0.083]) {
    d = smax(d, -cone(p, headAt([x, 0.072, 0.03]), headAt([x, 0.08, -0.05]), 0.0065, 0.0065), 0.003);
  }
  return d;
}

function helmetTrimField(p) {
  // Ear covers and the rim that runs around the lower edge.
  let d = ell(p, headAt([0.106, -0.042, -0.012]), [0.012, 0.038, 0.042]);
  d = Math.min(d, ell(p, headAt([-0.106, -0.042, -0.012]), [0.012, 0.038, 0.042]));
  const shell = Math.abs(ell(p, headAt([0, -0.03, -0.05]), [0.106, 0.078, 0.085])) - 0.0035;
  const rim = smax(shell, Math.abs(p[1] - (J.head[1] - 0.09)) - 0.006, 0.002);
  d = Math.min(d, smax(rim, p[2] - (J.head[2] + 0.04), 0.002));
  return d;
}

const GOGGLE_CENTER = headAt([0, -0.002, -0.002]);
const GOGGLE_RADII = [0.1, 0.1, 0.122];

function goggleFrameField(p) {
  const shell = Math.abs(ell(p, GOGGLE_CENTER, GOGGLE_RADII)) - 0.0075;
  let d = smax(shell, Math.abs(p[1] - GOGGLE_CENTER[1]) - 0.0425, 0.004);
  d = smax(d, GOGGLE_CENTER[2] + 0.012 - p[2], 0.004);
  // Opening for the lens.
  const hole = smax(Math.abs(p[1] - GOGGLE_CENTER[1]) - 0.031, Math.abs(p[0]) - 0.083, 0.012);
  d = smax(d, -smax(hole, -p[2], 0.001), 0.003);
  // Nose notch.
  d = smax(d, -ell(p, add(GOGGLE_CENTER, [0, -0.052, 0.11]), [0.019, 0.026, 0.05]), 0.005);
  return d;
}

function goggleLensField(p) {
  const shell = Math.abs(ell(p, GOGGLE_CENTER, [0.0982, 0.0982, 0.1202])) - 0.0028;
  let d = smax(shell, smax(Math.abs(p[1] - GOGGLE_CENTER[1]) - 0.0335, Math.abs(p[0]) - 0.086, 0.012), 0.002);
  d = smax(d, GOGGLE_CENTER[2] + 0.018 - p[2], 0.002);
  d = smax(d, -ell(p, add(GOGGLE_CENTER, [0, -0.052, 0.11]), [0.018, 0.024, 0.05]), 0.004);
  return d;
}

function goggleStrapField(p) {
  const shell = Math.abs(ell(p, headAt([0, 0.018, -0.012]), [0.1165, 0.11, 0.135])) - 0.0028;
  const band = Math.abs(p[1] - (J.head[1] + 0.012 + (J.head[2] - p[2]) * -0.05)) - 0.0165;
  let d = smax(shell, band, 0.002);
  d = smax(d, p[2] - (J.head[2] + 0.036), 0.002);
  return d;
}

function packField(p) {
  const back = add(add(J.chest, mul(torsoAxis, -0.005)), mul(torsoFront, -0.137));
  let d = ell(p, back, [0.104, 0.168, 0.042], TORSO_TILT);
  // Shoulder straps over the jacket.
  for (const { s } of SIDES) {
    const top = add(s(J.shoulder), [-s([1, 0, 0])[0] * 0.075, 0.062, -0.012]);
    const front = add(add(s([0.125, 0, 0]), add(J.chest, mul(torsoFront, 0.128))), mul(torsoAxis, 0.03));
    d = smin(d, cone(p, top, front, 0.017, 0.015), 0.006);
    d = smin(d, cone(p, add(back, add(s([0.1, 0, 0]), mul(torsoAxis, 0.08))), top, 0.016, 0.015), 0.008);
  }
  return d;
}

function bootField(side) {
  const foot = side.s(J.foot);
  const ankle = side.s(J.ankle);
  return (p) => {
    let d = ell(p, add(foot, [0, 0.085, 0.09]), [0.053, 0.05, 0.128]);
    d = smin(d, ell(p, add(foot, [0, 0.09, -0.098]), [0.052, 0.065, 0.068]), 0.03);
    // Upper cuff, angled forward like an alpine boot.
    const cuffTop = add(ankle, [0, 0.105, 0.046]);
    d = smin(d, cone(p, add(foot, [0, 0.11, -0.062]), cuffTop, 0.058, 0.07), 0.03);
    d = smax(d, p[1] - (cuffTop[1] + 0.012), 0.006);
    return d;
  };
}

function bootSoleField(side) {
  const foot = side.s(J.foot);
  return (p) => {
    let d = box(p, add(foot, [0, 0.034, -0.005]), [0.05, 0.016, 0.158], 0.012);
    d = smin(d, box(p, add(foot, [0, 0.056, 0.13]), [0.042, 0.012, 0.03], 0.01), 0.004);
    return d;
  };
}

function bucklesField(side) {
  const foot = side.s(J.foot);
  const out = side.sign;
  const items = [
    [[0, 0.135, 0.075], [0.064, 0.0075, 0.012], 0.65],
    [[0, 0.178, 0.033], [0.067, 0.0075, 0.012], 0.42],
    [[0, 0.242, 0.01], [0.07, 0.0075, 0.013], 0.24],
    [[0, 0.305, 0.02], [0.074, 0.0065, 0.016], 0.24],
  ];
  return (p) => {
    let d = 1e9;
    for (const [offset, half, tilt] of items) {
      d = Math.min(d, box(p, add(foot, offset), half, 0.003, tilt));
    }
    // Levers on the outer side of the boot.
    d = Math.min(d, box(p, add(foot, [out * 0.066, 0.178, 0.04]), [0.006, 0.012, 0.024], 0.002, 0.42));
    return d;
  };
}

// ---------------------------------------------------------------- surface nets
function mesh(field, bounds, voxel) {
  const [min, max] = bounds;
  const nx = Math.ceil((max[0] - min[0]) / voxel) + 1;
  const ny = Math.ceil((max[1] - min[1]) / voxel) + 1;
  const nz = Math.ceil((max[2] - min[2]) / voxel) + 1;
  const values = new Float32Array(nx * ny * nz);
  const at = (x, y, z) => x + nx * (y + ny * z);

  let i = 0;
  for (let z = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++)
        values[i++] = field([min[0] + x * voxel, min[1] + y * voxel, min[2] + z * voxel]);

  const vertexOf = new Int32Array(nx * ny * nz).fill(-1);
  const positions = [];
  const CORNERS = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const EDGES = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];

  for (let z = 0; z < nz - 1; z++)
    for (let y = 0; y < ny - 1; y++)
      for (let x = 0; x < nx - 1; x++) {
        const sample = CORNERS.map(([a, b, c]) => values[at(x + a, y + b, z + c)]);
        let sum = [0, 0, 0];
        let count = 0;
        for (const [a, b] of EDGES) {
          if (sample[a] < 0 === sample[b] < 0) continue;
          const t = sample[a] / (sample[a] - sample[b]);
          sum = add(sum, lerp3(CORNERS[a], CORNERS[b], t));
          count++;
        }
        if (!count) continue;
        vertexOf[at(x, y, z)] = positions.length;
        const local = mul(sum, 1 / count);
        positions.push([min[0] + (x + local[0]) * voxel, min[1] + (y + local[1]) * voxel, min[2] + (z + local[2]) * voxel]);
      }

  const indices = [];
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) indices.push(a, b, c, a, c, d);
    else indices.push(a, c, b, a, d, c);
  };
  for (let z = 1; z < nz - 1; z++)
    for (let y = 1; y < ny - 1; y++)
      for (let x = 1; x < nx - 1; x++) {
        const v = values[at(x, y, z)];
        const inside = v < 0;
        if (inside !== values[at(x + 1, y, z)] < 0)
          quad(vertexOf[at(x, y - 1, z - 1)], vertexOf[at(x, y, z - 1)], vertexOf[at(x, y, z)], vertexOf[at(x, y - 1, z)], !inside);
        if (inside !== values[at(x, y + 1, z)] < 0)
          quad(vertexOf[at(x - 1, y, z - 1)], vertexOf[at(x - 1, y, z)], vertexOf[at(x, y, z)], vertexOf[at(x, y, z - 1)], !inside);
        if (inside !== values[at(x, y, z + 1)] < 0)
          quad(vertexOf[at(x - 1, y - 1, z)], vertexOf[at(x, y - 1, z)], vertexOf[at(x, y, z)], vertexOf[at(x - 1, y, z)], !inside);
      }

  // Triangles must face outward. A positive signed volume proves they do.
  let volume = 0;
  for (let t = 0; t < indices.length; t += 3) {
    const a = positions[indices[t]];
    const b = positions[indices[t + 1]];
    const c = positions[indices[t + 2]];
    volume +=
      a[0] * (b[1] * c[2] - b[2] * c[1]) -
      a[1] * (b[0] * c[2] - b[2] * c[0]) +
      a[2] * (b[0] * c[1] - b[1] * c[0]);
  }
  if (volume < 0) {
    for (let t = 0; t < indices.length; t += 3) {
      const swap = indices[t + 1];
      indices[t + 1] = indices[t + 2];
      indices[t + 2] = swap;
    }
  }

  // Normals from the field itself: smooth and exact, independent of the triangles.
  const eps = voxel * 0.55;
  const normals = positions.map((p) =>
    norm([
      field([p[0] + eps, p[1], p[2]]) - field([p[0] - eps, p[1], p[2]]),
      field([p[0], p[1] + eps, p[2]]) - field([p[0], p[1] - eps, p[2]]),
      field([p[0], p[1], p[2] + eps]) - field([p[0], p[1], p[2] - eps]),
    ]),
  );
  return { positions, normals, indices };
}

// ----------------------------------------------------------------- skin weights
function skinBySegments(positions, segments) {
  const joints = new Uint8Array(positions.length * 4);
  const weights = new Uint8Array(positions.length * 4);
  positions.forEach((p, v) => {
    const best = new Map();
    for (const [bone, a, b] of segments) {
      const ab = sub(b, a);
      const t = clamp(dot(sub(p, a), ab) / (dot(ab, ab) || 1), 0, 1);
      const d = len(sub(p, add(a, mul(ab, t)))) + 0.012;
      const w = 1 / d ** 5;
      best.set(bone, Math.max(best.get(bone) ?? 0, w));
    }
    const ranked = [...best.entries()].sort((x, y) => y[1] - x[1]).slice(0, 3);
    const total = ranked.reduce((sum, [, w]) => sum + w, 0);
    let rest = 255;
    ranked.forEach(([bone, w], k) => {
      const byte = k === ranked.length - 1 ? rest : Math.round((w / total) * 255);
      joints[v * 4 + k] = bone;
      weights[v * 4 + k] = byte;
      rest -= byte;
    });
  });
  return { joints, weights };
}

const rigid = (bone) => (positions) => {
  const joints = new Uint8Array(positions.length * 4);
  const weights = new Uint8Array(positions.length * 4);
  for (let v = 0; v < positions.length; v++) {
    joints[v * 4] = boneIndex[bone];
    weights[v * 4] = 255;
  }
  return { joints, weights };
};

const torsoSegments = [
  seg("pelvis", J.pelvis, J.spine),
  seg("spine", J.spine, J.chest),
  seg("chest", J.chest, J.neck),
];
const armSegments = SIDES.flatMap(({ s, tag }) => [
  seg(`upperArm_${tag}`, s(J.shoulder), s(J.elbow)),
  seg(`foreArm_${tag}`, s(J.elbow), s(J.hand)),
]);
const legSegments = SIDES.flatMap(({ s, tag }) => [
  seg(`thigh_${tag}`, s(J.hip), s(J.knee)),
  seg(`shin_${tag}`, s(J.knee), s(J.ankle)),
]);

// ------------------------------------------------------------------- the parts
const headBounds = [[-0.15, 1.3, 0.03], [0.15, 1.6, 0.36]];

const PARTS = [
  { name: "jacket", field: jacketField, bounds: [[-0.46, 0.76, -0.36], [0.46, 1.46, 0.46]], voxel: 0.0085, skin: (p) => skinBySegments(p, [...torsoSegments, ...armSegments]) },
  { name: "pants", field: pantsField, bounds: [[-0.33, 0.14, -0.34], [0.33, 1.02, 0.32]], voxel: 0.0085, skin: (p) => skinBySegments(p, [seg("pelvis", J.pelvis, J.spine), ...legSegments]) },
  { name: "gaiter", field: gaiterField, bounds: [[-0.13, 1.24, 0], [0.13, 1.52, 0.34]], voxel: 0.0065, skin: (p) => skinBySegments(p, [seg("chest", J.chest, J.neck), seg("head", J.head, headAt([0, 0.1, 0]))]) },
  { name: "helmet", field: helmetField, bounds: headBounds, voxel: 0.0042, skin: rigid("head") },
  { name: "helmet_trim", field: helmetTrimField, bounds: headBounds, voxel: 0.0052, skin: rigid("head") },
  { name: "goggle_frame", field: goggleFrameField, bounds: [[-0.13, 1.38, 0.15], [0.13, 1.51, 0.35]], voxel: 0.0032, skin: rigid("head") },
  { name: "goggle_lens", field: goggleLensField, bounds: [[-0.12, 1.39, 0.17], [0.12, 1.5, 0.34]], voxel: 0.0036, skin: rigid("head") },
  { name: "goggle_strap", field: goggleStrapField, bounds: headBounds, voxel: 0.0042, skin: rigid("head") },
  { name: "pack", field: packField, bounds: [[-0.27, 0.92, -0.32], [0.27, 1.44, 0.2]], voxel: 0.0105, skin: rigid("chest") },
  ...SIDES.flatMap((side) => {
    const hand = side.s(J.hand);
    const foot = side.s(J.foot);
    const boxAround = (c, h) => [sub(c, h), add(c, h)];
    return [
      { name: `glove_${side.tag}`, field: glovesField(side), bounds: boxAround(add(hand, [0, 0.01, -0.03]), [0.13, 0.15, 0.15]), voxel: 0.0055, skin: (p) => skinBySegments(p, [seg(`hand_${side.tag}`, hand, add(hand, [0, 0, 0.04])), seg(`foreArm_${side.tag}`, side.s(J.elbow), lerp3(side.s(J.elbow), hand, 0.45))]) },
      { name: `boot_${side.tag}`, field: bootField(side), bounds: boxAround(add(foot, [0, 0.19, 0.0]), [0.1, 0.22, 0.26]), voxel: 0.0062, skin: rigid(`foot_${side.tag}`) },
      { name: `boot_sole_${side.tag}`, field: bootSoleField(side), bounds: boxAround(add(foot, [0, 0.045, 0]), [0.08, 0.05, 0.2]), voxel: 0.0072, skin: rigid(`foot_${side.tag}`) },
      { name: `buckles_${side.tag}`, field: bucklesField(side), bounds: boxAround(add(foot, [0, 0.21, 0.03]), [0.1, 0.13, 0.08]), voxel: 0.0042, skin: rigid(`foot_${side.tag}`) },
    ];
  }),
];

// ------------------------------------------------------------------- GLB writer
function writeGlb(parts, file) {
  const chunks = [];
  let byteLength = 0;
  const bufferViews = [];
  const accessors = [];

  const pushView = (typed, target) => {
    const bytes = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength);
    const pad = (4 - (byteLength % 4)) % 4;
    if (pad) {
      chunks.push(Buffer.alloc(pad));
      byteLength += pad;
    }
    bufferViews.push({ buffer: 0, byteOffset: byteLength, byteLength: bytes.length, ...(target ? { target } : {}) });
    chunks.push(bytes);
    byteLength += bytes.length;
    return bufferViews.length - 1;
  };
  const pushAccessor = (typed, componentType, type, count, extra = {}, target) => {
    accessors.push({ bufferView: pushView(typed, target), componentType, count, type, ...extra });
    return accessors.length - 1;
  };

  const inverseBind = new Float32Array(BONES.length * 16);
  BONES.forEach(([, position], index) => {
    inverseBind.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -position[0], -position[1], -position[2], 1], index * 16);
  });
  const inverseBindAccessor = pushAccessor(inverseBind, 5126, "MAT4", BONES.length);

  const meshes = parts.map((part) => {
    const count = part.positions.length;
    const positions = new Float32Array(part.positions.flat());
    const normals = new Float32Array(part.normals.flat());
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (const p of part.positions)
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], p[k]);
        max[k] = Math.max(max[k], p[k]);
      }
    const indices = count < 65535 ? new Uint16Array(part.indices) : new Uint32Array(part.indices);
    return {
      name: part.name,
      primitives: [
        {
          attributes: {
            POSITION: pushAccessor(positions, 5126, "VEC3", count, { min, max }, 34962),
            NORMAL: pushAccessor(normals, 5126, "VEC3", count, {}, 34962),
            JOINTS_0: pushAccessor(part.joints, 5121, "VEC4", count, {}, 34962),
            WEIGHTS_0: pushAccessor(part.weights, 5121, "VEC4", count, { normalized: true }, 34962),
          },
          indices: pushAccessor(indices, count < 65535 ? 5123 : 5125, "SCALAR", part.indices.length, {}, 34963),
        },
      ],
    };
  });

  // A flat skeleton: every bone sits directly under the root, in root space.
  const boneNodes = BONES.map(([name, translation]) => ({ name, translation }));
  const meshNodes = parts.map((part, index) => ({ name: part.name, mesh: index, skin: 0 }));
  const nodes = [...boneNodes, ...meshNodes, { name: "keps_skier", children: [...boneNodes.keys(), ...meshNodes.map((_, i) => boneNodes.length + i)] }];

  const json = {
    asset: { version: "2.0", generator: "KEPS scripts/build-skier-model.mjs" },
    scene: 0,
    scenes: [{ nodes: [nodes.length - 1] }],
    nodes,
    meshes,
    skins: [{ name: "skeleton", joints: BONES.map((_, i) => i), inverseBindMatrices: inverseBindAccessor }],
    accessors,
    bufferViews,
    buffers: [{ byteLength }],
  };

  const bin = Buffer.concat(chunks);
  let jsonBytes = Buffer.from(JSON.stringify(json));
  jsonBytes = Buffer.concat([jsonBytes, Buffer.alloc((4 - (jsonBytes.length % 4)) % 4, 0x20)]);
  const binBytes = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]);

  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + jsonBytes.length + 8 + binBytes.length, 8);
  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonBytes.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4);
  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binBytes.length, 0);
  binHeader.writeUInt32LE(0x004e4942, 4);

  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, Buffer.concat([header, jsonHeader, jsonBytes, binHeader, binBytes]));
}

// ------------------------------------------------------------------------- run
const outputDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "models");

for (const [file, density] of [["keps-skier.glb", 1], ["keps-skier-lite.glb", 2.1]]) {
  const started = Date.now();
  const built = PARTS.map((part) => {
    const result = mesh(part.field, part.bounds, part.voxel * density);
    return { name: part.name, ...result, ...part.skin(result.positions) };
  }).filter((part) => part.indices.length > 0);

  writeGlb(built, join(outputDir, file));
  const totals = built.reduce((sum, part) => sum + part.indices.length / 3, 0);
  console.log(`${file}: ${built.length} parts, ${totals} triangles, ${((Date.now() - started) / 1000).toFixed(1)} s`);
}
