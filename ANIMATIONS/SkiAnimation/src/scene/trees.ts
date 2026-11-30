import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Object3D,
} from "three";

import { createRandom, fbm, simplex, smoothstep } from "./noise";
import { GROOMED_HALF_WIDTH, pathX, RUN_END_Z, RUN_START_Z, terrainHeight, valleyAxis } from "./world-shape";

const NEEDLE_DARK = new Color("#040c0e");
const NEEDLE_LIT = new Color("#0c1f20");
const SNOW = new Color("#dbe6f2");
const TRUNK = new Color("#14100e");

/** A spruce of unit height: a trunk and whorls of individual, snow-loaded boughs. */
function buildSpruce(levels: number, perLevel: number, serrated: boolean, seed: number) {
  const random = createRandom(seed);
  const positions: number[] = [];
  const colors: number[] = [];

  const triangle = (a: number[], b: number[], c: number[], tint: Color) => {
    positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(tint.r, tint.g, tint.b);
  };

  for (let level = 0; level < levels; level++) {
    const t = level / (levels - 1);
    const y = 0.11 + t * 0.87;
    const length = 0.235 * (1 - t) ** 0.82 + 0.022;
    const count = Math.max(3, Math.round(perLevel * (1 - t * 0.55)));
    const start = random() * Math.PI * 2;

    for (let i = 0; i < count; i++) {
      const angle = start + (i / count) * Math.PI * 2 + (random() - 0.5) * 0.5;
      const reach = length * (0.78 + random() * 0.34);
      const droop = reach * (0.3 + random() * 0.26);
      const cx = Math.cos(angle);
      const cz = Math.sin(angle);
      const point = (along: number, across: number, lift: number) => [
        cx * along - cz * across,
        y - (droop * along * along) / (reach * reach) + lift,
        cz * along + cx * across,
      ];
      const halfWidth = reach * (0.26 + random() * 0.1);
      const base = point(0, 0, 0.012);
      const left = point(reach * 0.46, halfWidth, 0);
      const right = point(reach * 0.46, -halfWidth, 0);
      const ridge = point(reach * 0.46, 0, reach * 0.09);
      const under = point(reach * 0.42, 0, -reach * 0.14);
      const tip = point(reach, 0, 0);

      // Snow settles on top of each bough, patchy and heavier on the upper tree.
      const snowAmount = smoothstep(0.1, 0.72, random() * 0.75 + t * 0.2 + 0.08);
      const snowTop = NEEDLE_LIT.clone().lerp(SNOW, snowAmount);
      const snowEdge = NEEDLE_LIT.clone().lerp(SNOW, snowAmount * 0.72);
      const needles = NEEDLE_DARK.clone().lerp(NEEDLE_LIT, random());

      triangle(base, ridge, left, snowTop);
      triangle(base, right, ridge, snowTop);
      triangle(under, base, left, needles);
      triangle(under, right, base, needles);

      if (serrated) {
        // Two side shoots break up the silhouette into something branch-like.
        const leftTip = point(reach * 0.82, halfWidth * 0.82, -reach * 0.02);
        const rightTip = point(reach * 0.82, -halfWidth * 0.82, -reach * 0.02);
        triangle(left, ridge, leftTip, snowEdge);
        triangle(ridge, right, rightTip, snowEdge);
        triangle(ridge, tip, leftTip, snowTop);
        triangle(ridge, rightTip, tip, snowTop);
        triangle(under, left, leftTip, needles);
        triangle(under, rightTip, right, needles);
        triangle(under, leftTip, tip, needles);
        triangle(under, tip, rightTip, needles);
      } else {
        triangle(left, ridge, tip, snowEdge);
        triangle(ridge, right, tip, snowEdge);
        triangle(under, left, tip, needles);
        triangle(under, tip, right, needles);
      }
    }
  }

  // Trunk.
  const sides = 6;
  for (let i = 0; i < sides; i++) {
    const a0 = (i / sides) * Math.PI * 2;
    const a1 = ((i + 1) / sides) * Math.PI * 2;
    const r0 = 0.024;
    const r1 = 0.004;
    const low0 = [Math.cos(a0) * r0, 0, Math.sin(a0) * r0];
    const low1 = [Math.cos(a1) * r0, 0, Math.sin(a1) * r0];
    const high0 = [Math.cos(a0) * r1, 0.98, Math.sin(a0) * r1];
    const high1 = [Math.cos(a1) * r1, 0.98, Math.sin(a1) * r1];
    triangle(low0, high0, low1, TRUNK);
    triangle(low1, high0, high1, TRUNK);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  geometry.computeVertexNormals();
  return geometry;
}

const BAND_COUNT = 9;

/** Forest placed by noise, instanced per Z band so bands behind the camera get culled. */
export function createForest(treeCount: number, castShadow: boolean, detail: "high" | "low") {
  const random = createRandom(4242);
  const closeGeometry = detail === "high" ? buildSpruce(13, 8, true, 3) : buildSpruce(9, 6, false, 3);
  const nearGeometry = buildSpruce(8, 6, false, 7);
  const farGeometry = buildSpruce(5, 5, false, 5);
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    envMapIntensity: 0.4,
  });

  type Placement = { x: number; y: number; z: number; scale: number; yaw: number; tone: number };
  const close: Placement[][] = Array.from({ length: BAND_COUNT }, () => []);
  const near: Placement[][] = Array.from({ length: BAND_COUNT }, () => []);
  const far: Placement[][] = Array.from({ length: BAND_COUNT }, () => []);

  const span = RUN_END_Z + 420 - (RUN_START_Z - 340);
  let attempts = 0;
  let placed = 0;
  while (placed < treeCount && attempts < treeCount * 40) {
    attempts++;
    const z = RUN_START_Z - 340 + random() * span;
    // Far more candidates near the run, thinning out across the valley walls.
    const side = random() < 0.5 ? -1 : 1;
    const lateral = side * (GROOMED_HALF_WIDTH + 5 + random() ** 1.7 * 620);
    const x = pathX(z) + lateral;

    // The valley axis stays open, so the massif is visible from anywhere on the run.
    const corridor = Math.abs(x - valleyAxis(z));
    if (corridor < 50 + simplex(x * 0.02, z * 0.02) * 10) continue;

    // Stands and clearings, with denser tree lines close to the piste edge.
    const stand = fbm(x * 0.012, z * 0.012, 3);
    const edgeBonus = 1 - smoothstep(0, 60, Math.abs(lateral) - GROOMED_HALF_WIDTH);
    if (stand + edgeBonus * 0.3 < 0.02 + simplex(x * 0.09, z * 0.09) * 0.1) continue;

    const y = terrainHeight(x, z);
    const slopeX = terrainHeight(x + 4, z) - y;
    const slopeZ = terrainHeight(x, z + 4) - y;
    const steepness = Math.hypot(slopeX, slopeZ) / 4;
    if (steepness > 0.95) continue;
    // Tree line. Above it the mountain stays bare.
    if (y > 620 + stand * 60) continue;

    const band = Math.min(BAND_COUNT - 1, Math.floor(((z - (RUN_START_Z - 340)) / span) * BAND_COUNT));
    const target = Math.abs(lateral) < 80 ? close : Math.abs(lateral) < 180 ? near : far;
    target[band].push({
      x,
      y: y - 0.25,
      z,
      scale: 6 + random() ** 1.5 * 9,
      yaw: random() * Math.PI * 2,
      tone: 0.62 + random() * 0.38,
    });
    placed++;
  }

  const group = new Group();
  const meshes: InstancedMesh[] = [];
  const dummy = new Object3D();
  const matrix = new Matrix4();
  const tint = new Color();

  const addBands = (bands: Placement[][], geometry: BufferGeometry, shadows: boolean) => {
    for (const band of bands) {
      if (band.length === 0) continue;
      const mesh = new InstancedMesh(geometry, material, band.length);
      band.forEach((tree, index) => {
        dummy.position.set(tree.x, tree.y, tree.z);
        dummy.rotation.set(0, tree.yaw, 0);
        dummy.scale.set(tree.scale * (0.88 + tree.tone * 0.2), tree.scale, tree.scale * (0.88 + tree.tone * 0.2));
        dummy.updateMatrix();
        mesh.setMatrixAt(index, matrix.copy(dummy.matrix));
        mesh.setColorAt(index, tint.setScalar(tree.tone));
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.castShadow = shadows;
      mesh.receiveShadow = false;
      group.add(mesh);
      meshes.push(mesh);
    }
  };

  // Only the trees the rider passes close to cast realtime shadows.
  addBands(close, closeGeometry, castShadow);
  addBands(near, nearGeometry, false);
  addBands(far, farGeometry, false);

  return {
    object: group,
    dispose() {
      meshes.forEach((mesh) => mesh.dispose());
      closeGeometry.dispose();
      nearGeometry.dispose();
      farGeometry.dispose();
      material.dispose();
    },
  };
}

/** Slalom-style markers along both piste edges; they also sell the speed. */
export function createPisteMarkers() {
  const geometry = new CylinderGeometry(0.016, 0.022, 1.55, 6);
  geometry.translate(0, 0.77, 0);
  const material = new MeshStandardMaterial({ color: "#ffffff", roughness: 0.45 });

  const placements: { x: number; y: number; z: number; accent: boolean }[] = [];
  for (let z = RUN_START_Z + 10; z < RUN_END_Z; z += 34) {
    const x = pathX(z);
    for (const side of [-1, 1]) {
      const px = x + side * (GROOMED_HALF_WIDTH + 1.2);
      placements.push({ x: px, y: terrainHeight(px, z), z, accent: side > 0 });
    }
  }

  const mesh = new InstancedMesh(geometry, material, placements.length);
  const dummy = new Object3D();
  const color = new Color();
  placements.forEach((placement, index) => {
    dummy.position.set(placement.x, placement.y, placement.z);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    mesh.setColorAt(index, color.set(placement.accent ? "#42c8ff" : "#f4f8fc"));
  });
  mesh.frustumCulled = false;

  return {
    object: mesh,
    dispose() {
      mesh.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
