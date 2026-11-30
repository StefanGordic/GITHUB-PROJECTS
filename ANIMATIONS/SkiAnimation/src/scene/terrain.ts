import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Mesh,
  MeshStandardMaterial,
  type Vector3,
} from "three";

import { smoothstep } from "./noise";
import { RELIEF_GLSL } from "./shading";
import { GROOMED_HALF_WIDTH, LIGHT_DIRECTION, pathX, terrainHeight, valleyAxis } from "./world-shape";
import type { Quality } from "./quality";

const LATERAL_EXTENT = 1500;

/**
 * Bakes mountain-scale light into the vertices: cast shadows by marching toward
 * the key light across a height grid, and ambient occlusion from the surroundings.
 * The realtime shadow map only covers the area around the rider.
 */
function bakeLighting(positions: Float32Array, spacing: number) {
  const minX = -1800;
  const minZ = -1800;
  const nx = Math.ceil(3600 / spacing) + 1;
  const nz = Math.ceil(3200 / spacing) + 1;
  const heights = new Float32Array(nx * nz);
  for (let z = 0; z < nz; z++) {
    for (let x = 0; x < nx; x++) {
      heights[x + z * nx] = terrainHeight(minX + x * spacing, minZ + z * spacing);
    }
  }
  const sample = (wx: number, wz: number) => {
    const fx = Math.min(nx - 1.001, Math.max(0, (wx - minX) / spacing));
    const fz = Math.min(nz - 1.001, Math.max(0, (wz - minZ) / spacing));
    const ix = Math.floor(fx);
    const iz = Math.floor(fz);
    const tx = fx - ix;
    const tz = fz - iz;
    const a = heights[ix + iz * nx];
    const b = heights[ix + 1 + iz * nx];
    const c = heights[ix + (iz + 1) * nx];
    const d = heights[ix + 1 + (iz + 1) * nx];
    return (a + (b - a) * tx) * (1 - tz) + (c + (d - c) * tx) * tz;
  };

  const count = positions.length / 3;
  const sun = new Float32Array(count);
  const occlusion = new Float32Array(count);
  const flat = Math.hypot(LIGHT_DIRECTION.x, LIGHT_DIRECTION.z);
  const dirX = LIGHT_DIRECTION.x / flat;
  const dirZ = LIGHT_DIRECTION.z / flat;
  const tangent = LIGHT_DIRECTION.y / flat;

  for (let v = 0; v < count; v++) {
    const x = positions[v * 3];
    const y = positions[v * 3 + 1];
    const z = positions[v * 3 + 2];

    let blocked = -1;
    for (let distance = 14; distance < 1500; distance *= 1.2) {
      const clearance = (sample(x + dirX * distance, z + dirZ * distance) - y - distance * tangent) / distance;
      if (clearance > blocked) blocked = clearance;
    }
    // A soft edge a few degrees wide, like the penumbra of a low light.
    sun[v] = 1 - smoothstep(-0.05, 0.03, blocked);

    let cover = 0;
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      for (const radius of [28, 95]) {
        const rise = (sample(x + Math.cos(angle) * radius, z + Math.sin(angle) * radius) - y) / radius;
        cover += Math.max(0, rise);
      }
    }
    occlusion[v] = 1 - Math.min(0.72, (cover / 12) * 0.95);
  }
  return { sun, occlusion };
}

/**
 * Builds a grid that follows the ski line. Columns bunch up around the run, so
 * it gets fine geometry where the camera is, and `aLateral` stays exact for the
 * shader that draws corduroy and ski tracks.
 */
function buildGeometry(quality: Quality) {
  const columns = quality.terrainColumns;
  const rows = quality.terrainRows;
  const vertexCount = (columns + 1) * (rows + 1);
  const positions = new Float32Array(vertexCount * 3);
  const laterals = new Float32Array(vertexCount);

  const runRows = Math.floor(rows * 0.62);
  const backRows = Math.floor(rows * 0.3);
  const zAt = (row: number) => {
    if (row < backRows) return -1650 + (row / backRows) * (1650 - 520);
    if (row < backRows + runRows) return -520 + ((row - backRows) / runRows) * 980;
    return 460 + ((row - backRows - runRows) / (rows - backRows - runRows)) * 780;
  };

  let v = 0;
  for (let row = 0; row <= rows; row++) {
    const z = zAt(row);
    const center = pathX(z);
    const axis = valleyAxis(z);
    for (let column = 0; column <= columns; column++) {
      const u = (column / columns) * 2 - 1;
      const lateral = Math.sign(u) * LATERAL_EXTENT * Math.abs(u) ** 2.3;
      // Columns follow the ski line up close and relax to the valley axis further out,
      // so the grid does not shear across the far slopes.
      const follow = 1 - smoothstep(45, 240, Math.abs(lateral));
      const x = axis + (center - axis) * follow + lateral;
      positions[v * 3] = x;
      positions[v * 3 + 1] = terrainHeight(x, z);
      positions[v * 3 + 2] = z;
      laterals[v] = lateral;
      v++;
    }
  }

  const indices = new Uint32Array(columns * rows * 6);
  let i = 0;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const a = row * (columns + 1) + column;
      const b = a + 1;
      const c = a + columns + 1;
      const d = c + 1;
      indices[i++] = a;
      indices[i++] = c;
      indices[i++] = b;
      indices[i++] = b;
      indices[i++] = c;
      indices[i++] = d;
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("aLateral", new BufferAttribute(laterals, 1));
  geometry.setIndex(new BufferAttribute(indices, 1));
  geometry.computeVertexNormals();

  const baked = bakeLighting(positions, quality.tier === "low" ? 12 : 6);
  geometry.setAttribute("aSun", new BufferAttribute(baked.sun, 1));
  geometry.setAttribute("aOcclusion", new BufferAttribute(baked.occlusion, 1));
  return geometry;
}

const NOISE_GLSL = /* glsl */ `
  float kHash(vec2 p) {
    p = mod(p, 2048.0);
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float kNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(kHash(i), kHash(i + vec2(1, 0)), u.x),
               mix(kHash(i + vec2(0, 1)), kHash(i + vec2(1, 1)), u.x), u.y);
  }
  float kFbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * kNoise(p);
      p = p * 2.03 + vec2(13.1, 7.7);
      a *= 0.5;
    }
    return v;
  }
`;

export function createTerrain(quality: Quality) {
  const uniforms = {
    uTime: { value: 0 },
    uSkierZ: { value: -10000 },
    uSkierX: { value: 0 },
    uGroomed: { value: GROOMED_HALF_WIDTH },
    uRock: { value: new Color("#3a4859") },
    uSnowLit: { value: new Color("#dfe9f4") },
    uSnowDeep: { value: new Color("#aac4de") },
    uGlint: { value: new Color("#c9f1ff") },
  };

  const material = new MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.82,
    metalness: 0,
    envMapIntensity: 0.55,
  });

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
         attribute float aLateral;
         attribute float aSun;
         attribute float aOcclusion;
         varying float vSun;
         varying float vOcclusion;
         varying float vLateral;
         varying vec3 vWorldPos;
         varying vec3 vWorldNormal;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
         vLateral = aLateral;
         vSun = aSun;
         vOcclusion = aOcclusion;
         vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
         vWorldNormal = normalize(mat3(modelMatrix) * normal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform float uTime;
         uniform float uSkierZ;
         uniform float uSkierX;
         uniform float uGroomed;
         uniform vec3 uRock;
         uniform vec3 uSnowLit;
         uniform vec3 uSnowDeep;
         uniform vec3 uGlint;
         varying float vSun;
         varying float vOcclusion;
         varying float vLateral;
         varying vec3 vWorldPos;
         varying vec3 vWorldNormal;
         float gHeight;
         float gRockMask;
         float gGroomed;
         float gTrack;
         ${NOISE_GLSL}
         ${RELIEF_GLSL}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         vec3 wn = normalize(vWorldNormal);
         float viewDist = length(cameraPosition - vWorldPos);
         float steep = 1.0 - wn.y;
         vec2 xz = vWorldPos.xz;

         // Mountain relief per pixel: crests and gullies far sharper than the mesh.
         float farWeight = smoothstep(35.0, 240.0, viewDist) * smoothstep(40.0, 220.0, abs(vLateral) + max(0.0, -470.0 - vWorldPos.z));
         float relief = farWeight > 0.001 ? kRidged(xz * 0.0052 + vec2(5.1, 2.3), 5) : 0.0;

         // Rock breaks through on steep faces along the gullies, with a crisp edge.
         float rockSignal = steep + (relief - 0.42) * 0.46 + (kNoise(xz * 0.09) - 0.5) * 0.05;
         gRockMask = smoothstep(0.285, 0.325, rockSignal) * farWeight;
         float strata = kFbm(vec2(xz.x * 0.01, vWorldPos.y * 0.08 + xz.y * 0.01));

         // Fine sastrugi up close, carved along the wind.
         float nearDetail = smoothstep(120.0, 12.0, viewDist);
         float sastrugi = kFbm(vec2(xz.x * 0.9, xz.y * 0.32)) * 0.11 + kFbm(xz * 3.1) * 0.022;
         float grain = kNoise(xz * 26.0) * 0.0045 * smoothstep(16.0, 3.0, viewDist);

         // Large soft variation so the snow never reads as flat white.
         float drift = kFbm(xz * 0.035);
         vec3 snow = mix(uSnowDeep, uSnowLit, smoothstep(0.25, 0.75, drift));

         float lat = abs(vLateral);
         gGroomed = 1.0 - smoothstep(uGroomed - 2.5, uGroomed + 2.0, lat + (kNoise(xz * 0.22) - 0.5) * 3.0);

         // Corduroy left by the groomer, faded out before it can shimmer.
         float corduroyFade = gGroomed * smoothstep(95.0, 20.0, viewDist);
         float corduroy = 0.5 + 0.5 * sin(vLateral * 26.0);
         snow *= 1.0 - corduroyFade * corduroy * 0.095;

         // A soft, darker berm where the groomer turned around.
         float berm = smoothstep(uGroomed - 1.0, uGroomed + 1.5, lat) * (1.0 - smoothstep(uGroomed + 1.5, uGroomed + 6.0, lat));
         snow *= 1.0 - berm * 0.1;

         // Old carves wandering over the piste so the run reads from afar.
         float carve = 0.0;
         for (int i = 0; i < 4; i++) {
           float fi = float(i);
           float line = vLateral - (fi * 5.6 - 8.5) - 3.4 * sin(vWorldPos.z * (0.055 + fi * 0.013) + fi * 2.4);
           carve += 1.0 - smoothstep(0.03, 0.16 + viewDist * 0.002, abs(line));
         }
         snow *= 1.0 - gGroomed * clamp(carve, 0.0, 1.0) * 0.11;

         // The skier's own fresh pair of tracks, only where they have passed.
         float behind = smoothstep(uSkierZ + 0.2, uSkierZ - 0.6, vWorldPos.z);
         float trackA = 1.0 - smoothstep(0.018, 0.075, abs(vLateral - 0.13));
         float trackB = 1.0 - smoothstep(0.018, 0.075, abs(vLateral + 0.13));
         gTrack = behind * clamp(trackA + trackB, 0.0, 1.0);
         snow *= 1.0 - gTrack * 0.3;

         // Contact shadow grounds the rider, however low and long the key light is.
         vec2 toRider = (xz - vec2(uSkierX, uSkierZ)) * vec2(1.0, 0.42);
         snow *= 1.0 - 0.42 * exp(-dot(toRider, toRider) * 7.0);

         // Everything above feeds one height, turned into a normal further down.
         gHeight = farWeight * relief * 34.0
           + nearDetail * (1.0 - gGroomed * 0.86) * sastrugi
           + grain;

         diffuseColor.rgb = mix(snow, uRock * (0.55 + strata * 1.05), gRockMask);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `float roughnessFactor = roughness;
         roughnessFactor = mix(roughnessFactor, 0.62, gGroomed);
         roughnessFactor = mix(roughnessFactor, 0.34, gTrack);
         roughnessFactor = mix(roughnessFactor, 0.95, gRockMask);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
         normal = kBump(-vViewPosition, normal, gHeight);`,
      )
      .replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
         // Baked mountain shadows and occlusion, in cool shade rather than black.
         float baked = mix(0.1, 1.0, vSun);
         reflectedLight.directDiffuse *= baked;
         reflectedLight.directSpecular *= baked;
         reflectedLight.indirectDiffuse *= vOcclusion;`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
         {
           // Ice crystals: rare cells that flash as the camera passes.
           vec2 cell = mod(floor(xz * 24.0), 1024.0);
           float seed = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
           float twinkle = step(0.9985, seed) * smoothstep(26.0, 4.0, viewDist) * (1.0 - gRockMask);
           twinkle *= 0.5 + 0.5 * sin(seed * 900.0 + cameraPosition.x * 3.1 + cameraPosition.z * 2.3);
           totalEmissiveRadiance += uGlint * twinkle * 2.2;
         }`,
      );
  };

  const mesh = new Mesh(buildGeometry(quality), material);
  mesh.receiveShadow = quality.shadowSize > 0;
  mesh.frustumCulled = false;

  return {
    object: mesh,
    update(time: number, rider: Vector3) {
      uniforms.uTime.value = time;
      uniforms.uSkierZ.value = rider.z;
      uniforms.uSkierX.value = rider.x;
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}
