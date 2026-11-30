/**
 * Track entities, all pooled by ObstacleSpawner:
 *   Obstacle – deadly. Kinematic Rapier body; touching it = game over (collision event).
 *   Wedge    – jump ramp ("skakaonica"). Fixed convex-hull collider, NOT deadly.
 *   Pad      – boost / slow zone. Pure trigger, checked analytically (no physics).
 *   Gem      – collectible bonus. Pure trigger.
 *
 * Every entity stores its LOGICAL track position `s` and derives its ramp-frame z from
 * `z = -(s - originS)`, which makes floating-origin rebasing trivial.
 *
 * OBSTACLE_TYPES is the data-driven table describing each obstacle kind.
 */
import * as THREE from 'three';
import RAPIER, { type World, type RigidBody, type Collider, type ColliderDesc } from '@dimforge/rapier3d-compat';
import { GROUP_WORLD, PAD, TRACK, WEDGE } from '../utils/constants';
import type { ObstacleKind } from '../utils/difficulty';

export interface ObstacleType {
  kind: ObstacleKind;
  color: number;
  edge: number;
  halfWidth: number; // lateral half extent (near-miss maths)
  halfDepth: number;
  height: number;
  bonus: number;
  nearMiss: boolean;
  colliders: () => ColliderDesc[];
  mesh: () => THREE.Object3D;
}

// ── shared geometries/materials (created once) ──
const geo = {
  cube: new THREE.BoxGeometry(1.6, 1.6, 1.6),
  cone: new THREE.ConeGeometry(0.85, 1.8, 6),
  pillar: new THREE.CylinderGeometry(0.55, 0.55, 2.8, 12),
  hurdle: new THREE.BoxGeometry(TRACK.laneWidth, 0.6, 0.5),
  mover: new THREE.BoxGeometry(2.2, 1.4, 1.0),
  post: new THREE.CylinderGeometry(0.4, 0.5, 2.4, 12),
  arm: new THREE.BoxGeometry(10.4, 0.6, 0.5),
  cap: new THREE.SphereGeometry(0.45, 16, 12),
};
const edgeGeo = new Map<THREE.BufferGeometry, THREE.EdgesGeometry>();
const edges = (g: THREE.BufferGeometry): THREE.EdgesGeometry => {
  let e = edgeGeo.get(g);
  if (!e) {
    e = new THREE.EdgesGeometry(g, 25);
    edgeGeo.set(g, e);
  }
  return e;
};
const matCache = new Map<number, THREE.MeshStandardMaterial>();
const solidMat = (color: number): THREE.MeshStandardMaterial => {
  let m = matCache.get(color);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.2, roughness: 0.6, metalness: 0.0 });
    matCache.set(color, m);
  }
  return m;
};
const lineCache = new Map<number, THREE.LineBasicMaterial>();
const lineMat = (color: number): THREE.LineBasicMaterial => {
  let m = lineCache.get(color);
  if (!m) {
    m = new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.2), transparent: true, opacity: 0.9 });
    lineCache.set(color, m);
  }
  return m;
};

/**
 * Glow around objects, built from two cheap additive parts (works on every quality level,
 * independent of bloom):
 *   1. a soft radial-gradient sprite behind the object (camera-facing halo), and
 *   2. a glow "pool" decal on the floor under the object.
 * Tune with GLOW below.
 */
export const GLOW = {
  halo: 0.55, // opacity of the halo around the object
  haloSize: 2.1, // halo size relative to the object
  floor: 0.6, // opacity of the glow on the floor
  floorSize: 2.6, // floor glow size relative to the footprint
} as const;

let glowTex: THREE.CanvasTexture | null = null;
function glowTexture(): THREE.CanvasTexture {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  grad.addColorStop(0.6, 'rgba(255,255,255,0.15)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}

const spriteMats = new Map<string, THREE.SpriteMaterial>();
function haloMaterial(color: number, opacity: number): THREE.SpriteMaterial {
  const key = `${color}:${opacity}`;
  let m = spriteMats.get(key);
  if (!m) {
    m = new THREE.SpriteMaterial({
      map: glowTexture(), color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    spriteMats.set(key, m);
  }
  return m;
}

const floorMats = new Map<string, THREE.MeshBasicMaterial>();
const floorGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
function floorMaterial(color: number, opacity: number): THREE.MeshBasicMaterial {
  const key = `${color}:${opacity}`;
  let m = floorMats.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({
      map: glowTexture(), color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    floorMats.set(key, m);
  }
  return m;
}

/** Camera-facing halo of size w × h centred at height y. */
export function haloSprite(color: number, w: number, h: number, y: number, opacity: number = GLOW.halo): THREE.Sprite {
  const sp = new THREE.Sprite(haloMaterial(color, opacity));
  sp.scale.set(w, h, 1);
  sp.position.y = y;
  sp.renderOrder = 3;
  return sp;
}

/** Glow pool on the floor (w × d). */
export function floorGlow(color: number, w: number, d: number, opacity: number = GLOW.floor): THREE.Mesh {
  const m = new THREE.Mesh(floorGeo, floorMaterial(color, opacity));
  m.scale.set(w, 1, d);
  m.position.y = 0.03;
  m.renderOrder = 2;
  return m;
}

const _box = new THREE.Box3();
const _size = new THREE.Vector3();

function part(g: THREE.BufferGeometry, color: number, edge: number, y: number, glow: number | null = color): THREE.Group {
  const grp = new THREE.Group();
  const mesh = new THREE.Mesh(g, solidMat(color));
  mesh.castShadow = true;
  mesh.position.y = y;
  const line = new THREE.LineSegments(edges(g), lineMat(edge));
  line.position.y = y;
  grp.add(mesh, line);
  if (glow !== null) {
    if (!g.boundingBox) g.computeBoundingBox();
    _box.copy(g.boundingBox!).getSize(_size);
    const wide = Math.max(_size.x, _size.z);
    grp.add(haloSprite(glow, wide * GLOW.haloSize + 0.6, _size.y * GLOW.haloSize + 0.6, y));
    grp.add(floorGlow(glow, _size.x * GLOW.floorSize + 1, _size.z * GLOW.floorSize + 1));
  }
  return grp;
}

const qY = (a: number): { x: number; y: number; z: number; w: number } => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });

/** Data-driven obstacle definitions. Add a new kind here + use it in a pattern. */
export const OBSTACLE_TYPES: Record<ObstacleKind, ObstacleType> = {
  cube: {
    kind: 'cube', color: 0xff3b6b, edge: 0xffd0dc, halfWidth: 0.8, halfDepth: 0.8, height: 1.6, bonus: 10, nearMiss: true,
    colliders: () => [RAPIER.ColliderDesc.cuboid(0.8, 0.8, 0.8).setTranslation(0, 0.8, 0)],
    mesh: () => part(geo.cube, 0xff3b6b, 0xffd0dc, 0.8),
  },
  cone: {
    kind: 'cone', color: 0xffb020, edge: 0xfff0c0, halfWidth: 0.85, halfDepth: 0.85, height: 1.8, bonus: 10, nearMiss: true,
    colliders: () => [RAPIER.ColliderDesc.cone(0.9, 0.85).setTranslation(0, 0.9, 0)],
    mesh: () => part(geo.cone, 0xffb020, 0xfff0c0, 0.9),
  },
  pillar: {
    kind: 'pillar', color: 0x9b5cff, edge: 0xe2d0ff, halfWidth: 0.55, halfDepth: 0.55, height: 2.8, bonus: 10, nearMiss: true,
    colliders: () => [RAPIER.ColliderDesc.cylinder(1.4, 0.55).setTranslation(0, 1.4, 0)],
    mesh: () => part(geo.pillar, 0x9b5cff, 0xe2d0ff, 1.4),
  },
  hurdle: {
    kind: 'hurdle', color: 0xff5a1f, edge: 0xffe0a0, halfWidth: TRACK.laneWidth / 2, halfDepth: 0.25, height: 0.6, bonus: 15, nearMiss: false,
    colliders: () => [RAPIER.ColliderDesc.cuboid(TRACK.laneWidth / 2, 0.3, 0.25).setTranslation(0, 0.3, 0)],
    mesh: () => part(geo.hurdle, 0xff5a1f, 0xffe0a0, 0.3),
  },
  mover: {
    kind: 'mover', color: 0x00ffa3, edge: 0xd0fff0, halfWidth: 1.1, halfDepth: 0.5, height: 1.4, bonus: 10, nearMiss: true,
    colliders: () => [RAPIER.ColliderDesc.cuboid(1.1, 0.7, 0.5).setTranslation(0, 0.7, 0)],
    mesh: () => part(geo.mover, 0x00ffa3, 0xd0fff0, 0.7),
  },
  rotor: {
    kind: 'rotor', color: 0xff2bd6, edge: 0xffd0f6, halfWidth: 5.2, halfDepth: 0.25, height: 2.4, bonus: 20, nearMiss: false,
    colliders: () => [
      RAPIER.ColliderDesc.cylinder(1.2, 0.45).setTranslation(0, 1.2, 0),
      RAPIER.ColliderDesc.cuboid(5.2, 0.3, 0.25).setTranslation(0, 0.6, 0),
    ],
    mesh: () => {
      const g = new THREE.Group();
      g.add(part(geo.post, 0x2a2f55, 0xffd0f6, 1.2, 0xff2bd6));
      const arm = part(geo.arm, 0xff2bd6, 0xffd0f6, 0.6, null);
      g.add(floorGlow(0xff2bd6, 12, 12, 0.45)); // shows the area the arm sweeps
      arm.name = 'arm';
      g.add(arm);
      const cap = new THREE.Mesh(geo.cap, new THREE.MeshBasicMaterial({ color: 0xff6be6 }));
      cap.position.y = 2.5;
      g.add(cap);
      return g;
    },
  },
};

const _t = { x: 0, y: 0, z: 0 };
const _r = { x: 0, y: 0, z: 0, w: 1 };

// ───────────────────────────── Obstacle ─────────────────────────────

export class Obstacle {
  readonly body: RigidBody;
  readonly colliders: Collider[] = [];
  readonly root: THREE.Object3D;
  private readonly arm: THREE.Object3D | null;
  readonly def: ObstacleType;
  active = false;
  passed = false;
  // spawn params
  s = 0;
  baseX = 0;
  amp = 0;
  omega = 0;
  phase = 0;
  dir = 1;
  bonus = 0;
  // current pose
  x = 0;
  angle = 0;

  constructor(readonly kind: ObstacleKind, world: World, parent: THREE.Object3D) {
    this.def = OBSTACLE_TYPES[kind];
    // Kinematic position-based: we drive the pose, Rapier computes the implied velocity
    // so contacts with the ball are resolved correctly even for moving / rotating ones.
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -200, 0));
    for (const d of this.def.colliders()) {
      d.setRestitution(0.3).setFriction(0.4).setCollisionGroups(GROUP_WORLD).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
      this.colliders.push(world.createCollider(d, this.body));
    }
    this.root = this.def.mesh();
    this.root.visible = false;
    this.arm = this.root.getObjectByName('arm') ?? null;
    parent.add(this.root);
  }

  spawn(s: number, x: number, amp: number, omega: number, phase: number, dir: number, bonus: number, t: number, originS: number): void {
    this.active = true;
    this.passed = false;
    this.s = s;
    this.baseX = x;
    this.amp = amp;
    this.omega = omega;
    this.phase = phase;
    this.dir = dir;
    this.bonus = bonus;
    this.root.visible = true;
    this.pose(t);
    this.teleport(originS);
    this.applyMesh(originS);
  }

  despawn(): void {
    this.active = false;
    this.root.visible = false;
    _t.x = 0; _t.y = -200; _t.z = 0;
    this.body.setTranslation(_t, false);
  }

  /** Analytic motion: sinusoidal slide for movers, constant spin for rotors. */
  pose(t: number): void {
    if (this.kind === 'mover') {
      const lim = TRACK.halfWidth - this.def.halfWidth - 0.05;
      this.x = Math.max(-lim, Math.min(lim, this.baseX + this.amp * Math.sin(this.omega * t + this.phase)));
    } else {
      this.x = this.baseX;
    }
    if (this.kind === 'rotor') this.angle = this.phase + this.dir * this.omega * t;
  }

  get moving(): boolean {
    return this.kind === 'mover' || this.kind === 'rotor';
  }

  /** Set the kinematic target for the NEXT physics step (smooth, velocity-aware). */
  setKinematicTarget(originS: number): void {
    _t.x = this.x; _t.y = 0; _t.z = -(this.s - originS);
    this.body.setNextKinematicTranslation(_t);
    if (this.kind === 'rotor') {
      _r.x = 0; _r.y = Math.sin(this.angle / 2); _r.z = 0; _r.w = Math.cos(this.angle / 2);
      this.body.setNextKinematicRotation(_r);
    }
  }

  /** Hard teleport (spawn / rebase) – no implied velocity. */
  teleport(originS: number): void {
    _t.x = this.x; _t.y = 0; _t.z = -(this.s - originS);
    this.body.setTranslation(_t, true);
    if (this.kind === 'rotor') this.body.setRotation(qY(this.angle), true);
  }

  applyMesh(originS: number): void {
    this.root.position.set(this.x, 0, -(this.s - originS));
    if (this.arm) this.arm.rotation.y = this.angle;
  }
}

// ───────────────────────────── Wedge (jump ramp) ─────────────────────────────

const W = WEDGE.width / 2;
const HL = WEDGE.length / 2;
const H = WEDGE.height;
// Local points: entry edge at +z (uphill side, height 0), top edge at -z (height H).
const WEDGE_POINTS = new Float32Array([
  -W, 0, HL, W, 0, HL, W, H, -HL, -W, H, -HL, -W, 0, -HL, W, 0, -HL,
]);

function wedgeGeometry(): THREE.BufferGeometry {
  const A = [-W, 0, HL], B = [W, 0, HL], C = [W, H, -HL], D = [-W, H, -HL], E = [-W, 0, -HL], F = [W, 0, -HL];
  // non-indexed triangles with outward winding → flat normals
  const tris = [A, B, C, A, C, D, E, D, C, E, C, F, A, D, E, B, F, C];
  const pos = new Float32Array(tris.flat());
  // UVs: slope gets the full texture, other faces a dark corner
  const uv = new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, ...new Array(24).fill(0.02)]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function chevronTexture(colorA: string, colorB: string, bg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 4; i++) {
    const y = i * 64 + 16;
    g.fillStyle = i % 2 ? colorA : colorB;
    g.beginPath();
    g.moveTo(14, y + 40);
    g.lineTo(64, y);
    g.lineTo(114, y + 40);
    g.lineTo(114, y + 56);
    g.lineTo(64, y + 16);
    g.lineTo(14, y + 56);
    g.closePath();
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

let wedgeGeo: THREE.BufferGeometry | null = null;
let wedgeMat: THREE.MeshStandardMaterial | null = null;

export class Wedge {
  readonly collider: Collider;
  readonly mesh: THREE.Mesh;
  active = false;
  s = 0; // entry edge
  x = 0;

  constructor(world: World, parent: THREE.Object3D) {
    const desc = RAPIER.ColliderDesc.convexHull(WEDGE_POINTS);
    if (!desc) throw new Error('Wedge convex hull failed');
    desc.setFriction(0.4).setRestitution(0).setCollisionGroups(GROUP_WORLD).setTranslation(0, -200, 0);
    this.collider = world.createCollider(desc);
    if (!wedgeGeo) wedgeGeo = wedgeGeometry();
    if (!wedgeMat) {
      const tex = chevronTexture('#ffe14d', '#ff8a1f', '#2a1500');
      wedgeMat = new THREE.MeshStandardMaterial({
        color: 0xffffff, map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.45, roughness: 0.6, flatShading: true,
      });
    }
    this.mesh = new THREE.Mesh(wedgeGeo, wedgeMat);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(wedgeGeo), lineMat(0xffe14d));
    this.mesh.add(outline);
    this.mesh.visible = false;
    parent.add(this.mesh);
  }

  spawn(s: number, x: number, originS: number): void {
    this.active = true;
    this.s = s;
    this.x = x;
    this.mesh.visible = true;
    this.place(originS);
  }

  place(originS: number): void {
    const z = -(this.s + HL - originS); // collider centre = entry edge + half length
    _t.x = this.x; _t.y = 0; _t.z = z;
    this.collider.setTranslation(_t);
    this.mesh.position.set(this.x, 0, z);
  }

  despawn(): void {
    this.active = false;
    this.mesh.visible = false;
    _t.x = 0; _t.y = -200; _t.z = 0;
    this.collider.setTranslation(_t);
  }
}

// ───────────────────────────── Pad (boost / slow) ─────────────────────────────

const padGeo = new THREE.PlaneGeometry(PAD.width, PAD.length).rotateX(-Math.PI / 2);
let boostTex: THREE.CanvasTexture | null = null;
let slowTex: THREE.CanvasTexture | null = null;
let boostMat: THREE.MeshBasicMaterial | null = null;
let slowMat: THREE.MeshBasicMaterial | null = null;

export class Pad {
  readonly mesh: THREE.Mesh;
  active = false;
  used = false;
  kind: 'boost' | 'slow' = 'boost';
  s = 0;
  x = 0;

  constructor(parent: THREE.Object3D) {
    if (!boostTex) {
      boostTex = chevronTexture('#7dffb0', '#00ff88', '#003a22');
      slowTex = chevronTexture('#ff9a3c', '#ff4d1f', '#3a0d00');
      slowTex.rotation = Math.PI;
      slowTex.center.set(0.5, 0.5);
      boostMat = new THREE.MeshBasicMaterial({ map: boostTex, color: 0xb0b0b0, transparent: true, opacity: 0.95, depthWrite: false });
      slowMat = new THREE.MeshBasicMaterial({ map: slowTex, color: 0xb0b0b0, transparent: true, opacity: 0.95, depthWrite: false });
    }
    this.mesh = new THREE.Mesh(padGeo, boostMat!);
    this.mesh.visible = false;
    this.mesh.renderOrder = 2;
    parent.add(this.mesh);
  }

  spawn(kind: 'boost' | 'slow', s: number, x: number, originS: number): void {
    this.kind = kind;
    this.active = true;
    this.used = false;
    this.s = s;
    this.x = x;
    this.mesh.material = kind === 'boost' ? boostMat! : slowMat!;
    this.mesh.visible = true;
    this.place(originS);
  }

  place(originS: number): void {
    this.mesh.position.set(this.x, 0.02, -(this.s + PAD.length / 2 - originS));
  }

  /** Is the ball (centre) on this pad? */
  contains(s: number, x: number, y: number): boolean {
    return y < 1.3 && s >= this.s && s <= this.s + PAD.length && Math.abs(x - this.x) <= PAD.width / 2;
  }

  despawn(): void {
    this.active = false;
    this.mesh.visible = false;
  }

  /** Scroll chevrons (shared textures → one call per frame for all pads). */
  static animate(time: number): void {
    if (boostTex) boostTex.offset.y = -time * 2.5;
    if (slowTex) slowTex.offset.y = time * 0.8;
  }
}

// ───────────────────────────── Gem ─────────────────────────────

const gemGeo = new THREE.OctahedronGeometry(0.42, 0);
const gemMat = new THREE.MeshStandardMaterial({ color: 0xffc400, emissive: 0xff9d00, emissiveIntensity: 0.45, metalness: 0.1, roughness: 0.5, flatShading: true });

export class Gem {
  readonly mesh: THREE.Mesh;
  active = false;
  s = 0;
  x = 0;
  y = 0;
  private spin = Math.random() * 6;

  constructor(parent: THREE.Object3D) {
    this.mesh = new THREE.Mesh(gemGeo, gemMat);
    this.mesh.scale.set(1, 1.4, 1);
    const halo = haloSprite(0xffb000, 1.8, 1.3, 0, 0.7); // inside the mesh's 1×1.4 scale → ~round
    this.mesh.add(halo);
    this.mesh.visible = false;
    parent.add(this.mesh);
  }

  spawn(s: number, x: number, y: number, originS: number): void {
    this.active = true;
    this.s = s;
    this.x = x;
    this.y = y;
    this.mesh.visible = true;
    this.place(originS, 0);
  }

  place(originS: number, time: number): void {
    this.mesh.position.set(this.x, this.y + Math.sin(time * 3 + this.spin) * 0.15, -(this.s - originS));
    this.mesh.rotation.y = time * 2.4 + this.spin;
  }

  despawn(): void {
    this.active = false;
    this.mesh.visible = false;
  }
}
