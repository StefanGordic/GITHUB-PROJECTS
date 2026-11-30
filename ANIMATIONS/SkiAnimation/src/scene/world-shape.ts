import { CatmullRomCurve3, Vector3 } from "three";

import { createRandom, fbm, ridged, smoothstep } from "./noise";

// World units are meters. The fall line runs toward +Z, so a camera below the
// skier looks uphill at the peaks.

export const RUN_START_Z = -470;
export const RUN_END_Z = 420;
export const GROOMED_HALF_WIDTH = 15;

/** Direction toward the key light. Baked mountain shadows use it too. */
export const LIGHT_DIRECTION = new Vector3(-0.72, 0.36, 0.2).normalize();

function buildPathCurve() {
  const random = createRandom(77);
  const points: Vector3[] = [];
  let side = 1;
  for (let z = RUN_START_Z; z <= RUN_END_Z; z += 44) {
    const swing = 11 + random() * 9;
    // A slow drift makes the run wander instead of repeating a perfect sine.
    points.push(new Vector3(valleyAxis(z) + side * swing, 0, z));
    side = -side;
  }
  const curve = new CatmullRomCurve3(points, false, "centripetal");
  curve.arcLengthDivisions = 2400;
  return curve;
}

/** The ski line as a spline. Its Y is ignored: heights come from the terrain. */
export const skiPath = buildPathCurve();
export const skiPathLength = skiPath.getLength();

const TABLE_SIZE = 1024;
const pathTable = new Float32Array(TABLE_SIZE);
{
  // The spline is monotonic in Z, so a lookup table gives a fast x = f(z).
  const samples = 6000;
  const sample = new Vector3();
  let cursor = 0;
  let previous = skiPath.getPoint(0);
  for (let i = 1; i <= samples; i++) {
    skiPath.getPoint(i / samples, sample);
    while (cursor < TABLE_SIZE) {
      const z = RUN_START_Z + ((RUN_END_Z - RUN_START_Z) * cursor) / (TABLE_SIZE - 1);
      if (z > sample.z) break;
      const span = sample.z - previous.z || 1;
      pathTable[cursor] = previous.x + (sample.x - previous.x) * ((z - previous.z) / span);
      cursor++;
    }
    previous = sample.clone();
  }
  while (cursor < TABLE_SIZE) pathTable[cursor++] = previous.x;
}

/** The straight-ish axis of the valley. The ski line swings around it. */
export function valleyAxis(z: number): number {
  return Math.sin(z * 0.006) * 26;
}

/** Center of the ski run at a given Z. */
export function pathX(z: number): number {
  const position = ((z - RUN_START_Z) / (RUN_END_Z - RUN_START_Z)) * (TABLE_SIZE - 1);
  const clamped = Math.min(TABLE_SIZE - 1.001, Math.max(0, position));
  const index = Math.floor(clamped);
  return pathTable[index] + (pathTable[index + 1] - pathTable[index]) * (clamped - index);
}

/** Terrain height at a world position. Shared by the mesh, trees, skier and camera. */
export function terrainHeight(x: number, z: number): number {
  const distance = Math.abs(x - pathX(z));
  // Large forms follow the valley axis. Measuring them from the swinging ski line
  // would print every turn into the slopes as a washboard of vertical stripes.
  const axisDistance = Math.abs(x - valleyAxis(z));

  // The fall line, steepening a little toward the top of the run.
  // Above the run the base levels out; the crests up there come from the massif.
  const baseZ = Math.max(z, RUN_START_Z - 60);
  let height = -0.255 * baseZ + 0.00003 * Math.min(baseZ, 0) * baseZ;

  // Gentle rollers on the run itself; bigger drifts further away from it.
  height += fbm(x * 0.011 + 40, z * 0.015, 3) * 2.2;
  const shoulder = smoothstep(GROOMED_HALF_WIDTH - 2, 75, distance);
  if (shoulder > 0) height += shoulder * fbm(x * 0.024, z * 0.024, 4) * 11;

  // Valley walls that rise into jagged side ridges.
  const wall = smoothstep(70, 800, axisDistance);
  if (wall > 0) {
    // Kept to real mountain proportions, about 1:1 at most. Steeper forms read as
    // draped curtains. Finer gullies come from the shader, not from this mesh.
    const crest = ridged(x * 0.0013 + 3.1, z * 0.0013 - 1.4, 3);
    height += wall * wall * (70 + 300 * crest);
  }

  // The massif at the head of the valley, the backdrop of the hero shot.
  const massif = smoothstep(RUN_START_Z + 60, -1350, z);
  if (massif > 0) {
    const crest = ridged(x * 0.00078 + 7.3, z * 0.00078 + 2.2, 3);
    const summit = Math.exp(-((x + 190) ** 2) / 260000);
    // Detail grows with the square of the ramp, so the foot of the massif blends
    // into the slope and gullies only cut in higher up.
    const upper = massif * massif;
    height += massif * 55 + upper * (300 * crest * crest + 170 * summit * crest);
    height += upper * ridged(x * 0.0065, z * 0.0065, 1) * 18;

    // One dominant horn, the focal point of the shot. Noise breaks up its symmetry.
    const hornDistance = Math.hypot(x - 60, (z + 1180) * 0.8);
    const warp = 1 + 0.32 * ridged(x * 0.0058 + 2.2, z * 0.0058 - 4.1, 4);
    height += massif * 400 * Math.exp(-((hornDistance / (380 * warp)) ** 1.3));
  }

  return height;
}
