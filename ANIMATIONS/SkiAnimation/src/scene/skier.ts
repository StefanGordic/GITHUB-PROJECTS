import {
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Euler,
  Group,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Quaternion,
  SRGBColorSpace,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
} from "three";

import { skiPath, skiPathLength, terrainHeight } from "./world-shape";

// The body comes from public/models/keps-skier.glb (see scripts/build-skier-model.mjs).
// This file adds the skis and poles, the materials and the animation.
//
// Local space: +Z forward, +Y up, +X to the skier's left. The skeleton is flat:
// every bone is a direct child of the root and holds its transform in root space,
// so posing is simply "where is this joint and how is it rotated from the bind pose".

const SKI_LENGTH = 1.74;
const POLE_LENGTH = 1.2;

const COMPRESSION_REST = 0.55;

/** Shared GLSL: crisp line helpers evaluated per pixel in bind-pose space. */
const CLOTH_COMMON = /* glsl */ `
  varying vec3 vBind;
  float kLine(float d, float width) {
    float w = fwidth(d) * 0.75 + 0.0001;
    return 1.0 - smoothstep(width - w, width + w, abs(d));
  }
  float kSegment(vec3 p, vec3 a, vec3 b) {
    vec3 ab = b - a;
    return clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
  }
  float kCell(vec2 p) {
    return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453);
  }
`;

type ClothOptions = {
  /** Fragment code that may edit diffuseColor.rgb and read `vBind`. */
  panels: string;
  /** Scale of the ripstop weave in cycles per meter. */
  weave: number;
};

function applyCloth(material: MeshStandardMaterial, { panels, weave }: ClothOptions) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vBind;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBind = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${CLOTH_COMMON}\nfloat gWeave;`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         ${panels}
         // Ripstop: a fine grid that catches the light up close.
         vec3 bw = abs(normalize(cross(dFdx(vBind), dFdy(vBind))));
         vec2 wv = bw.x > bw.y && bw.x > bw.z ? vBind.yz : (bw.y > bw.z ? vBind.xz : vBind.xy);
         float grid = max(kLine(fract(wv.x * ${weave.toFixed(1)}) - 0.5, 0.06), kLine(fract(wv.y * ${weave.toFixed(1)}) - 0.5, 0.06));
         gWeave = grid * smoothstep(0.01, 0.0015, fwidth(wv.x));
         diffuseColor.rgb *= 1.0 + gWeave * 0.16;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, roughnessFactor * 0.82, gWeave);",
      );
  };
}

/** Topsheet artwork: crisp lettering and a graphic, drawn once onto a canvas. */
function createSkiTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 1536;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const h = canvas.height;
    ctx.fillStyle = "#0a1628";
    ctx.fillRect(0, 0, 128, h);
    ctx.fillStyle = "#101f36";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.2);
    ctx.lineTo(128, h * 0.13);
    ctx.lineTo(128, h * 0.42);
    ctx.lineTo(0, h * 0.5);
    ctx.fill();
    ctx.fillStyle = "#42c8ff";
    ctx.fillRect(0, h * 0.06, 128, h * 0.012);
    ctx.fillRect(0, h * 0.083, 128, h * 0.004);
    ctx.fillStyle = "#f4f8fc";
    ctx.fillRect(0, h * 0.885, 128, h * 0.008);
    ctx.save();
    ctx.translate(64, h * 0.3);
    ctx.rotate(Math.PI / 2);
    ctx.font = "800 84px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f4f8fc";
    ctx.fillText("KEPS", 0, 0);
    ctx.restore();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 16;
  return texture;
}

function skiGeometry() {
  const geometry = new BoxGeometry(1, 1, SKI_LENGTH, 6, 1, 110);
  const position = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < position.count; i++) {
    const z = position.getZ(i);
    const t = z / (SKI_LENGTH / 2);
    const across = position.getX(i);
    // Sidecut: waisted underfoot, widest at the shovel and the tail.
    const width = 0.068 + 0.026 * Math.min(1, t * t * 1.3);
    // Rounded shovel and tail outlines.
    const tipRound = t > 0.86 ? Math.sqrt(Math.max(0, 1 - ((t - 0.86) / 0.14) ** 2)) : 1;
    const tailRound = t < -0.95 ? Math.sqrt(Math.max(0, 1 - ((-t - 0.95) / 0.05) ** 2)) : 1;
    const outline = Math.max(0.12, tipRound * tailRound);
    // Thin at the ends, thick underfoot, with a gentle camber and two rockers.
    const thickness = 0.018 - 0.011 * Math.abs(t) ** 1.5;
    let rise = (1 - t * t) * 0.007;
    if (t > 0.58) rise += (t - 0.58) ** 2 * 0.46;
    if (t < -0.82) rise += (-t - 0.82) ** 2 * 0.72;
    position.setXYZ(i, across * width * outline, (position.getY(i) + 0.5) * thickness + rise, z);
    // Lay the artwork along the ski on its top face.
    uv.setXY(i, across + 0.5, 0.5 - t * 0.5);
  }
  geometry.computeVertexNormals();
  return geometry;
}

const worldUp = new Vector3(0, 1, 0);

function damp(current: number, target: number, lambda: number, delta: number) {
  return MathUtils.lerp(current, target, 1 - Math.exp(-lambda * delta));
}

type Emitter = (x: number, y: number, z: number, vx: number, vy: number, vz: number) => void;

function solveTwoBone(
  start: Vector3,
  end: Vector3,
  pole: Vector3,
  upper: number,
  lower: number,
  out: Vector3,
  scratchA: Vector3,
  scratchB: Vector3,
) {
  const axis = scratchA.subVectors(end, start);
  const distance = Math.min(Math.max(axis.length(), Math.abs(upper - lower) + 0.002), upper + lower - 0.002);
  axis.normalize();
  const along = (upper * upper + distance * distance - lower * lower) / (2 * distance);
  const height = Math.sqrt(Math.max(0, upper * upper - along * along));
  const bend = scratchB.copy(pole).addScaledVector(axis, -pole.dot(axis)).normalize();
  out.copy(start).addScaledVector(axis, along).addScaledVector(bend, height);
}

type RestTransform = { position: Vector3; quaternion: Quaternion };

/**
 * Bind pose of each loaded model, captured the first time it is used. The loader
 * caches the model, so the same bones come back when the scene remounts (React
 * Strict Mode, navigating back to the page). Without this, a remount would read
 * the previous animation frame as its rest pose.
 */
const restPoses = new WeakMap<Object3D, Map<Object3D, RestTransform>>();

function restoreRestPose(modelRoot: Object3D) {
  let pose = restPoses.get(modelRoot);
  if (!pose) {
    const captured = new Map<Object3D, RestTransform>();
    // The bones sit one level down, under the model's own root node.
    modelRoot.traverse((child) => {
      if (child !== modelRoot && !(child instanceof Mesh)) {
        captured.set(child, { position: child.position.clone(), quaternion: child.quaternion.clone() });
      }
    });
    restPoses.set(modelRoot, captured);
    pose = captured;
  }
  for (const [bone, rest] of pose) {
    bone.position.copy(rest.position);
    bone.quaternion.copy(rest.quaternion);
  }
}

/** A limb bone: at its joint, rotated from the bind-pose direction to the new one. */
function createLimb(bone: Object3D, childRest: Vector3) {
  const rest = bone.position.clone();
  const restDirection = childRest.clone().sub(rest).normalize();
  const length = childRest.distanceTo(rest);
  return { bone, rest, restDirection, length };
}

export function createSkier(modelRoot: Object3D, castShadow: boolean) {
  const materials: Material[] = [];
  const geometries: BufferGeometry[] = [];

  const standard = (params: ConstructorParameters<typeof MeshStandardMaterial>[0]) => {
    const created = new MeshStandardMaterial(params);
    materials.push(created);
    return created;
  };
  const physical = (params: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) => {
    const created = new MeshPhysicalMaterial(params);
    materials.push(created);
    return created;
  };

  const jacket = physical({
    color: "#111c2e",
    roughness: 0.52,
    sheen: 0.18,
    sheenColor: new Color("#5a7da3"),
    sheenRoughness: 0.45,
    envMapIntensity: 0.9,
  });
  const pants = physical({
    color: "#080d17",
    roughness: 0.6,
    sheen: 0.14,
    sheenColor: new Color("#46627f"),
    sheenRoughness: 0.5,
    envMapIntensity: 0.8,
  });
  const helmet = physical({
    color: "#eaf0f6",
    roughness: 0.32,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.5,
  });
  const lens = physical({
    color: "#ffffff",
    metalness: 1,
    roughness: 0.06,
    iridescence: 1,
    iridescenceIOR: 1.7,
    iridescenceThicknessMinimum: 230,
    iridescenceThicknessMaximum: 420,
    envMapIntensity: 2.4,
    emissive: new Color("#1d7fb5"),
    emissiveIntensity: 0.22,
  });
  const bootShell = physical({
    color: "#dfe6ee",
    roughness: 0.3,
    clearcoat: 0.8,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.35,
  });
  const matteDark = standard({ color: "#0b1320", roughness: 0.74 });
  const softDark = standard({ color: "#111b2b", roughness: 0.9 });
  const glove = standard({ color: "#0e1827", roughness: 0.6, envMapIntensity: 1.1 });
  const pack = standard({ color: "#0d1828", roughness: 0.62, envMapIntensity: 1.1 });
  const metal = standard({ color: "#c6d0da", metalness: 1, roughness: 0.28, envMapIntensity: 1.8 });
  const strap = standard({ color: "#42c8ff", roughness: 0.55, emissive: new Color("#1477ad"), emissiveIntensity: 0.1 });

  // Panels are computed per pixel from bind-pose coordinates: sharp at any distance.
  applyCloth(jacket, {
    weave: 170,
    panels: /* glsl */ `
      float absX = abs(vBind.x);
      // Torso coordinates: leaning forward with the bind pose.
      vec3 tAxis = normalize(vec3(0.0, 0.455, 0.245));
      vec3 tFront = vec3(0.0, -tAxis.z, tAxis.y);
      vec3 tp = vBind - vec3(0.0, 0.86, -0.13);
      float up = dot(tp, tAxis);
      float front = dot(tp, tFront);

      // Two-tone: lighter yoke and sleeves over a deep body.
      float isSleeve = smoothstep(0.205, 0.215, absX);
      float yoke = smoothstep(0.0, fwidth(up) * 1.5, up - 0.34 + absX * 0.14);
      diffuseColor.rgb = mix(vec3(0.0035, 0.0065, 0.014), diffuseColor.rgb, max(isSleeve, yoke));

      // Forearm stripe, with a thin running partner.
      vec3 elbow = vec3(sign(vBind.x) * 0.31, 1.035, 0.015);
      vec3 hand = vec3(sign(vBind.x) * 0.285, 0.975, 0.3);
      float armT = kSegment(vBind, elbow, hand);
      float stripeMask = isSleeve * step(0.0, 1.0 - armT);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.56, 0.86, 1.0), stripeMask * kLine(armT - 0.42, 0.04) * step(0.001, armT));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.92, 1.0), stripeMask * kLine(armT - 0.52, 0.012) * step(0.001, armT));

      // Seams: yoke line, shoulder and raglan, read as thin dark grooves.
      float seam = kLine(up - 0.34 + absX * 0.14, 0.0016) * step(absX, 0.21);
      seam = max(seam, isSleeve * kLine(absX - 0.21, 0.0016) * step(0.0, up - 0.2));
      diffuseColor.rgb *= 1.0 - seam * 0.62;

      // Front zipper and its storm flap.
      float frontSide = step(0.02, front);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.88, 1.0), frontSide * kLine(vBind.x, 0.0042));
      diffuseColor.rgb *= 1.0 - frontSide * kLine(absX - 0.016, 0.0012) * 0.5;

      // Angled chest and hand pocket zips.
      float pocket = frontSide * step(absX, 0.15) * step(0.045, absX);
      float pocketA = kLine(up - 0.11 - (absX - 0.1) * 0.65, 0.0028) * pocket;
      float pocketB = kLine(up - 0.335 + (absX - 0.1) * 0.5, 0.0024) * pocket * step(absX, 0.12);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.05, 0.09), max(pocketA, pocketB));
    `,
  });

  applyCloth(pants, {
    weave: 150,
    panels: /* glsl */ `
      float absX = abs(vBind.x);
      // Articulated knee panel and an outer leg stripe.
      vec3 hip = vec3(sign(vBind.x) * 0.098, 0.82, -0.13);
      vec3 knee = vec3(sign(vBind.x) * 0.125, 0.52, 0.17);
      vec3 ankle = vec3(sign(vBind.x) * 0.125, 0.2, -0.03);
      float kneeDist = length(vBind - (knee + vec3(0.0, -0.005, 0.04)));
      float panel = 1.0 - smoothstep(0.0, fwidth(kneeDist) * 1.4, kneeDist - 0.066);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.019, 0.032), panel);
      diffuseColor.rgb *= 1.0 - kLine(kneeDist - 0.066, 0.0016) * 0.55;

      // The stripe runs down the outside of the leg.
      float legT = kSegment(vBind, hip, knee);
      vec3 legCenter = mix(hip, knee, legT);
      float outward = (vBind - legCenter).x * sign(vBind.x);
      float stripe = kLine(outward - 0.092 + legT * 0.022, 0.0034) * step(0.02, legT) * step(legT, 0.98);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.82, 1.0), stripe);
    `,
  });

  const materialFor: Record<string, Material> = {
    jacket,
    pants,
    gaiter: softDark,
    helmet,
    helmet_trim: matteDark,
    goggle_frame: matteDark,
    goggle_lens: lens,
    goggle_strap: strap,
    pack,
    glove_L: glove,
    glove_R: glove,
    boot_L: bootShell,
    boot_R: bootShell,
    boot_sole_L: matteDark,
    boot_sole_R: matteDark,
    buckles_L: metal,
    buckles_R: metal,
  };

  const root = new Group();
  restoreRestPose(modelRoot);
  modelRoot.position.set(0, 0, 0);
  root.add(modelRoot);

  // Skis and poles hang on bones of the shared model, so they must be taken off
  // again in dispose(), or every remount would add another pair.
  const attachments: Object3D[] = [];
  const attach = (bone: Object3D, object: Object3D) => {
    bone.add(object);
    attachments.push(object);
  };

  const bones: Record<string, Object3D> = {};
  modelRoot.traverse((child) => {
    if (child instanceof Mesh) {
      const assigned = materialFor[child.name];
      if (assigned) child.material = assigned;
      child.castShadow = castShadow;
      child.receiveShadow = castShadow;
      child.frustumCulled = false;
    } else if (child !== modelRoot) {
      bones[child.name] = child;
    }
  });

  const pelvis = bones.pelvis;
  const spine = bones.spine;
  const chest = bones.chest;
  const head = bones.head;

  const rest = {
    pelvis: pelvis.position.clone(),
    spine: spine.position.clone(),
    chest: chest.position.clone(),
    head: head.position.clone(),
  };

  type Leg = {
    side: 1 | -1;
    thigh: ReturnType<typeof createLimb>;
    shin: ReturnType<typeof createLimb>;
    foot: Object3D;
    footRest: Vector3;
    ankleOffset: Vector3;
    hipOffset: Vector3;
    edge: Euler;
  };

  const skiShape = skiGeometry();
  geometries.push(skiShape);
  const skiTexture = createSkiTexture();
  const skiMaterial = physical({ map: skiTexture, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.5 });
  const plateGeometry = new BoxGeometry(0.066, 0.02, 0.5);
  const heelGeometry = new BoxGeometry(0.058, 0.04, 0.075);
  const toeGeometry = new BoxGeometry(0.06, 0.036, 0.06);
  geometries.push(plateGeometry, heelGeometry, toeGeometry);

  const buildLeg = (side: 1 | -1): Leg => {
    const tag = side > 0 ? "L" : "R";
    const thighBone = bones[`thigh_${tag}`];
    const shinBone = bones[`shin_${tag}`];
    const foot = bones[`foot_${tag}`];
    // The ankle is not a separate bone in this rig; it sits just above the foot joint.
    const ankleRest = foot.position.clone().add(new Vector3(0, 0.17, 0.01));

    const ski = new Mesh(skiShape, skiMaterial);
    ski.castShadow = castShadow;
    attach(foot, ski);
    const addHardware = (geometry: BufferGeometry, mat: Material, y: number, z: number) => {
      const mesh = new Mesh(geometry, mat);
      mesh.position.set(0, y, z);
      mesh.castShadow = castShadow;
      attach(foot, mesh);
    };
    addHardware(plateGeometry, matteDark, 0.026, -0.005);
    addHardware(toeGeometry, metal, 0.05, 0.178);
    addHardware(heelGeometry, metal, 0.052, -0.2);

    return {
      side,
      thigh: createLimb(thighBone, shinBone.position),
      shin: createLimb(shinBone, ankleRest),
      foot,
      footRest: foot.position.clone(),
      ankleOffset: ankleRest.clone().sub(foot.position),
      hipOffset: thighBone.position.clone().sub(rest.pelvis),
      edge: new Euler(0, 0, 0, "YXZ"),
    };
  };

  type Arm = {
    side: 1 | -1;
    upper: ReturnType<typeof createLimb>;
    fore: ReturnType<typeof createLimb>;
    hand: Object3D;
    shoulderOffset: Vector3;
    handOffset: Vector3;
    pole: Group;
    plant: number;
  };

  const shaftGeometry = new CylinderGeometry(0.0078, 0.0042, POLE_LENGTH, 10);
  const gripGeometry = new CylinderGeometry(0.0165, 0.0135, 0.125, 12);
  const basketGeometry = new CylinderGeometry(0.038, 0.038, 0.006, 16);
  const tipGeometry = new CylinderGeometry(0.0045, 0.0008, 0.055, 8);
  const bandGeometry = new CylinderGeometry(0.0085, 0.0082, 0.06, 10);
  geometries.push(shaftGeometry, gripGeometry, basketGeometry, tipGeometry, bandGeometry);
  const poleMetal = standard({ color: "#20293a", metalness: 0.85, roughness: 0.26, envMapIntensity: 1.5 });

  const buildArm = (side: 1 | -1): Arm => {
    const tag = side > 0 ? "L" : "R";
    const upperBone = bones[`upperArm_${tag}`];
    const foreBone = bones[`foreArm_${tag}`];
    const hand = bones[`hand_${tag}`];

    const pole = new Group();
    const parts: [BufferGeometry, Material, number][] = [
      [shaftGeometry, poleMetal, -POLE_LENGTH / 2 + 0.02],
      [gripGeometry, matteDark, -0.01],
      [basketGeometry, matteDark, -POLE_LENGTH + 0.1],
      [tipGeometry, metal, -POLE_LENGTH - 0.005],
      [bandGeometry, strap, -0.2],
    ];
    for (const [geometry, mat, y] of parts) {
      const mesh = new Mesh(geometry, mat);
      mesh.position.y = y;
      mesh.castShadow = castShadow;
      pole.add(mesh);
    }
    attach(hand, pole);

    return {
      side,
      upper: createLimb(upperBone, foreBone.position),
      fore: createLimb(foreBone, hand.position),
      hand,
      shoulderOffset: upperBone.position.clone().sub(rest.chest),
      handOffset: hand.position.clone().sub(rest.chest),
      pole,
      plant: 0,
    };
  };

  const legs = [buildLeg(1), buildLeg(-1)];
  const arms = [buildArm(1), buildArm(-1)];
  materials.push(skiMaterial);

  // Working values, reused every frame so the loop never allocates.
  const pathPoint = new Vector3();
  const tangent = new Vector3();
  const normal = new Vector3();
  const pelvisPos = new Vector3();
  const spinePos = new Vector3();
  const chestPos = new Vector3();
  const hip = new Vector3();
  const footPos = new Vector3();
  const ankle = new Vector3();
  const knee = new Vector3();
  const shoulder = new Vector3();
  const handTarget = new Vector3();
  const elbow = new Vector3();
  const pole = new Vector3();
  const direction = new Vector3();
  const scratchA = new Vector3();
  const scratchB = new Vector3();
  const tuck = new Vector3();
  const plantDirection = new Vector3();
  const tail = new Vector3();
  const offset = new Vector3();
  const qPelvis = new Quaternion();
  const qSpine = new Quaternion();
  const qChest = new Quaternion();
  const qLocal = new Quaternion();
  const qFoot = new Quaternion();
  const qInverse = new Quaternion();
  const qHeading = new Quaternion();
  const qTilt = new Quaternion();
  const euler = new Euler(0, 0, 0, "YXZ");

  let lean = 0;
  let previousLean = 0;
  let leanRate = 0;
  let compression = COMPRESSION_REST;
  let emitDebt = 0;
  let emitSide = 0;

  const headingAt = (distance: number) => {
    const u = MathUtils.clamp(distance / skiPathLength, 0.0001, 0.9999);
    skiPath.getTangentAt(u, tangent);
    return Math.atan2(tangent.x, tangent.z);
  };

  const aim = (limb: ReturnType<typeof createLimb>, from: Vector3, to: Vector3) => {
    limb.bone.position.copy(from);
    direction.subVectors(to, from).normalize();
    limb.bone.quaternion.setFromUnitVectors(limb.restDirection, direction);
  };

  return {
    object: root,
    /** Places the rider on the path. `distance` is arc length along the spline. */
    update(distance: number, speed: number, delta: number, time: number, emit?: Emitter) {
      const safeDelta = Math.max(delta, 0.0001);
      const u = MathUtils.clamp(distance / skiPathLength, 0.0001, 0.9999);
      skiPath.getPointAt(u, pathPoint);
      root.position.set(pathPoint.x, terrainHeight(pathPoint.x, pathPoint.z), pathPoint.z);

      const heading = headingAt(distance);

      // Curvature from the spline gives the physically motivated lean.
      const ahead = headingAt(distance + 1.8);
      const behind = headingAt(distance - 1.8);
      const curvature = MathUtils.euclideanModulo(ahead - behind + Math.PI, Math.PI * 2) - Math.PI;
      const targetLean = MathUtils.clamp((speed * speed * curvature) / 3.6 / 9, -1, 1);
      lean = damp(lean, targetLean, 5.5, safeDelta);
      leanRate = damp(leanRate, (lean - previousLean) / safeDelta, 6, safeDelta);
      previousLean = lean;
      const absLean = Math.abs(lean);

      // Compress through the belly of each turn, extend through the transition.
      const targetCompression = 0.32 + absLean * 0.55 + Math.sin(time * 6.4) * 0.014 + Math.sin(time * 2.3) * 0.028;
      compression = damp(compression, targetCompression, 4.5, safeDelta);
      const crouch = compression - COMPRESSION_REST;

      // Root: heading along the line, tilted with the slope under the skis.
      const nx = terrainHeight(pathPoint.x - 0.8, pathPoint.z) - terrainHeight(pathPoint.x + 0.8, pathPoint.z);
      const nz = terrainHeight(pathPoint.x, pathPoint.z - 0.8) - terrainHeight(pathPoint.x, pathPoint.z + 0.8);
      normal.set(nx, 1.6, nz).normalize();
      qHeading.setFromAxisAngle(worldUp, heading);
      qTilt.setFromUnitVectors(worldUp, normal);
      root.quaternion.copy(qTilt).multiply(qHeading);

      // Pelvis drops and moves into the turn, the core of a carved turn.
      pelvisPos.copy(rest.pelvis);
      pelvisPos.x += lean * 0.27;
      pelvisPos.y -= crouch * 0.19 + absLean * 0.02;
      pelvisPos.z -= crouch * 0.07;
      qPelvis.setFromEuler(euler.set(crouch * 0.22, -lean * 0.19, -lean * 0.27));
      pelvis.position.copy(pelvisPos);
      pelvis.quaternion.copy(qPelvis);

      // Angulation: the spine curves back so the upper body stays quiet.
      spinePos.copy(rest.spine).sub(rest.pelvis).applyQuaternion(qPelvis).add(pelvisPos);
      qSpine.copy(qPelvis).multiply(qLocal.setFromEuler(euler.set(crouch * 0.1, -lean * 0.13, lean * 0.13)));
      spine.position.copy(spinePos);
      spine.quaternion.copy(qSpine);

      chestPos.copy(rest.chest).sub(rest.spine).applyQuaternion(qSpine).add(spinePos);
      qChest.copy(qSpine).multiply(
        qLocal.setFromEuler(euler.set(crouch * 0.12, -lean * 0.16 + Math.sin(time * 3.2) * 0.012, lean * 0.2)),
      );
      chest.position.copy(chestPos);
      chest.quaternion.copy(qChest);

      // The head ignores the body's rotation and keeps looking down the line.
      head.position.copy(rest.head).sub(rest.chest).applyQuaternion(qChest).add(chestPos);
      head.quaternion.setFromEuler(euler.set(-crouch * 0.1, lean * 0.28, -lean * 0.06));

      for (const leg of legs) {
        const inside = lean * leg.side > 0;
        // The outer leg stays long and loaded; the inner ski leads slightly.
        const lead = inside ? absLean * 0.12 : -absLean * 0.03;
        const stance = absLean * 0.035 * leg.side;
        const edge = -lean * 0.62;
        footPos.copy(leg.footRest);
        footPos.x += stance;
        footPos.y = 0.003 + Math.abs(Math.sin(edge)) * 0.05;
        footPos.z += lead;
        leg.edge.set(-0.015, -lean * 0.1, edge);
        qFoot.setFromEuler(leg.edge);
        leg.foot.position.copy(footPos);
        leg.foot.quaternion.copy(qFoot);

        hip.copy(leg.hipOffset).applyQuaternion(qPelvis).add(pelvisPos);
        ankle.copy(leg.ankleOffset).applyQuaternion(qFoot).add(footPos);

        pole.set(leg.side * 0.08 - lean * 0.25, 0.1, 1);
        solveTwoBone(hip, ankle, pole, leg.thigh.length, leg.shin.length, knee, scratchA, scratchB);
        aim(leg.thigh, hip, knee);
        aim(leg.shin, knee, ankle);
      }

      for (const arm of arms) {
        // Anticipate the next turn: the hand on its inside reaches forward and taps.
        const wantsPlant = MathUtils.clamp(arm.side * leanRate * 0.75 - 0.08, 0, 1);
        arm.plant = damp(arm.plant, wantsPlant, wantsPlant > arm.plant ? 7 : 3.2, safeDelta);
        const plant = arm.plant;

        shoulder.copy(arm.shoulderOffset).applyQuaternion(qChest).add(chestPos);
        offset.copy(arm.handOffset);
        offset.y += plant * 0.075 + Math.sin(time * 3.2 + arm.side) * 0.006;
        offset.z += plant * 0.12;
        offset.x -= arm.side * plant * 0.025;
        handTarget.copy(offset).applyQuaternion(qChest).add(chestPos);

        pole.set(arm.side * 1, -0.8, -0.5).applyQuaternion(qChest);
        solveTwoBone(shoulder, handTarget, pole, arm.upper.length, arm.fore.length, elbow, scratchA, scratchB);
        aim(arm.upper, shoulder, elbow);
        aim(arm.fore, elbow, handTarget);
        arm.hand.position.copy(handTarget);
        arm.hand.quaternion.copy(arm.fore.bone.quaternion);

        // Poles trail back under the arm, swinging forward to plant.
        tuck.set(arm.side * 0.12, -0.5, -0.86).normalize();
        plantDirection.set(arm.side * 0.13, -0.94, 0.3).normalize();
        direction.copy(tuck).lerp(plantDirection, plant).normalize();
        qInverse.copy(arm.hand.quaternion).invert();
        direction.applyQuaternion(qInverse);
        scratchA.set(0, -1, 0);
        arm.pole.quaternion.setFromUnitVectors(scratchA, direction);
      }

      // Powder thrown off the downhill edge of each ski, scaled by how hard it carves.
      if (emit) {
        emitDebt += safeDelta * absLean * 170;
        const outward = -Math.sign(lean || 1);
        while (emitDebt >= 1) {
          emitDebt -= 1;
          emitSide = (emitSide + 1) % 2;
          const leg = legs[emitSide];
          tail
            .set(leg.foot.position.x + outward * 0.05, 0.03, leg.foot.position.z + (Math.random() * 1.1 - 0.85))
            .applyQuaternion(root.quaternion)
            .add(root.position);
          scratchA.set(outward * (1.7 + absLean * 2.2), 1 + absLean * 1.6, -0.8).applyQuaternion(root.quaternion);
          emit(tail.x, tail.y, tail.z, scratchA.x, scratchA.y, scratchA.z);
        }
      }
    },
    dispose() {
      attachments.forEach((object) => object.removeFromParent());
      restoreRestPose(modelRoot);
      root.remove(modelRoot);
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((item) => item.dispose());
      skiTexture.dispose();
    },
  };
}
