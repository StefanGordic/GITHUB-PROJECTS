import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  type Vector3,
} from "three";

import { fbm, ridged, smoothstep } from "./noise";
import { RELIEF_GLSL } from "./shading";

type LayerSpec = {
  inner: number;
  outer: number;
  height: number;
  frequency: number;
  seed: number;
  snowline: number;
  /** How strongly the layer answers the pointer. Near layers move most. */
  parallax: number;
  /** How much it follows the camera. Far layers keep their place on the horizon. */
  follow: number;
};

const LAYERS: LayerSpec[] = [
  { inner: 1500, outer: 3300, height: 720, frequency: 0.00085, seed: 11, snowline: 60, parallax: 26, follow: 0.82 },
  { inner: 2700, outer: 5000, height: 1120, frequency: 0.00056, seed: 37, snowline: 90, parallax: 13, follow: 0.92 },
  { inner: 4300, outer: 6800, height: 1600, frequency: 0.00038, seed: 83, snowline: 130, parallax: 5, follow: 0.98 },
];

const RINGS = 96;
const SNOW = new Color("#dfe9f4");
const ROCK = new Color("#2d3a4c");

function buildLayer(spec: LayerSpec, segments: number) {
  const vertexCount = (segments + 1) * (RINGS + 1);
  const positions = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 3);
  const color = new Color();

  let v = 0;
  for (let ring = 0; ring <= RINGS; ring++) {
    const t = ring / RINGS;
    const radius = spec.inner + (spec.outer - spec.inner) * t;
    // A ridge line through the middle of the band, lower toward both edges.
    const envelope = Math.sin(Math.PI * t ** 0.85) ** 1.9;
    for (let segment = 0; segment <= segments; segment++) {
      const angle = (segment / segments) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      // Few octaves on purpose: finer ones alias on this grid into needle-like spikes.
      const crest = ridged(x * spec.frequency + spec.seed, z * spec.frequency - spec.seed, 5);
      const massing = 0.55 + 0.45 * fbm(x * spec.frequency * 0.3 + spec.seed, z * spec.frequency * 0.3, 2);
      const y = envelope * massing * spec.height * (0.3 + Math.pow(crest, 1.35) * 1.05) - 120;

      positions[v * 3] = x;
      positions[v * 3 + 1] = y;
      positions[v * 3 + 2] = z;

      // Snow above the snowline, with rock showing in the gully pattern.
      const snowAmount = smoothstep(spec.snowline - 120, spec.snowline + 160, y + (crest - 0.5) * 260);
      color.copy(ROCK).lerp(SNOW, snowAmount);
      colors[v * 3] = color.r;
      colors[v * 3 + 1] = color.g;
      colors[v * 3 + 2] = color.b;
      v++;
    }
  }

  const indices = new Uint32Array(segments * RINGS * 6);
  let i = 0;
  for (let ring = 0; ring < RINGS; ring++) {
    for (let segment = 0; segment < segments; segment++) {
      const a = ring * (segments + 1) + segment;
      const b = a + 1;
      const c = a + segments + 1;
      const d = c + 1;
      indices[i++] = a;
      indices[i++] = b;
      indices[i++] = c;
      indices[i++] = b;
      indices[i++] = d;
      indices[i++] = c;
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  geometry.setIndex(new BufferAttribute(indices, 1));
  geometry.computeVertexNormals();
  return geometry;
}

/** Concentric, layered mountain ranges that surround the valley on all sides. */
export function createRanges(segments: number) {
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    envMapIntensity: 0.25,
  });

  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRangePos;\nvarying vec3 vRangeNormal;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvRangePos = position;\nvRangeNormal = normal;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vRangePos;\nvarying vec3 vRangeNormal;\nfloat gRangeHeight;\n${RELIEF_GLSL}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         // Sharp gullies and exposed rock on every face, computed per pixel.
         float rangeRelief = kRidged(vRangePos.xz * 0.0026 + vec2(1.7, 8.2), 5);
         gRangeHeight = rangeRelief * 90.0;
         float rangeSteep = 1.0 - normalize(vRangeNormal).y;
         float rangeRock = smoothstep(0.27, 0.32, rangeSteep + (rangeRelief - 0.44) * 0.55);
         diffuseColor.rgb = mix(vec3(0.82, 0.88, 0.95), vec3(0.05, 0.068, 0.095), rangeRock);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        "#include <normal_fragment_maps>\nnormal = kBump(-vViewPosition, normal, gRangeHeight);",
      );
  };

  const group = new Group();
  const layers = LAYERS.map((spec) => {
    const mesh = new Mesh(buildLayer(spec, segments), material);
    mesh.frustumCulled = false;
    group.add(mesh);
    return { mesh, spec };
  });

  return {
    object: group,
    update(cameraPosition: Vector3, pointerX: number, pointerY: number) {
      for (const { mesh, spec } of layers) {
        mesh.position.x = cameraPosition.x * spec.follow - pointerX * spec.parallax;
        mesh.position.z = cameraPosition.z * spec.follow;
        mesh.position.y = cameraPosition.y * 0.25 + pointerY * spec.parallax * 0.25;
      }
    },
    dispose() {
      layers.forEach(({ mesh }) => mesh.geometry.dispose());
      material.dispose();
    },
  };
}
