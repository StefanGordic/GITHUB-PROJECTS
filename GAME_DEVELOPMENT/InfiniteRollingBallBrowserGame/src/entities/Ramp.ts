/**
 * The infinite ramp.
 *
 * VISUALS are built from pooled 20 m segments (5 rows × 5 lanes of floor tiles, rail posts,
 * an arch every other segment, scenery). Everything is drawn with a handful of InstancedMeshes,
 * so 9 live segments cost ~6 draw calls. A segment that falls behind the ball is recycled
 * to the front (object pooling – nothing is created or destroyed while playing).
 *
 * PHYSICS uses "follower" colliders: one long floor cuboid and two wall cuboids that are
 * re-centred under the ball every step. Because the ball always rolls on ONE flat collider
 * there are no seams between tiles to snag on at 40 m/s (a classic "internal edge" problem).
 * Holes are handled analytically: when the ball's centre is above a hole cell, the floor
 * follower is dropped away and the ball falls through. This is a deliberate simplification
 * (see README) – it is robust, cheap and visually indistinguishable.
 */
import * as THREE from 'three';
import RAPIER, { type World, type Collider } from '@dimforge/rapier3d-compat';
import { GROUP_WORLD, TRACK } from '../utils/constants';
import { hash01 } from '../utils/math';

const ROWS = TRACK.tileRows;
const LANES = TRACK.lanes.length;
const TILES_PER_SEG = ROWS * LANES;
const POSTS_PER_SEG = 10;
const ARCH_PARTS = 3;
const SCENERY_PER_SEG = 6;
const POOL = TRACK.segmentsAhead + TRACK.segmentsBehind + 2;
const FOLLOW_HALF_LEN = 90;

interface Segment {
  index: number; // -1 = free
  slot: number;
}

const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _e = new THREE.Euler();
const _c = new THREE.Color();
const _zero = new THREE.Matrix4().makeScale(0, 0, 0);
const _t = { x: 0, y: 0, z: 0 };

export class Ramp {
  private readonly segments: Segment[] = [];
  private readonly holes = new Map<number, number>(); // tile row → lane bitmask
  private readonly tiles: THREE.InstancedMesh;
  private readonly tileMat: THREE.MeshStandardMaterial;
  private readonly posts: THREE.InstancedMesh;
  private readonly postMat: THREE.MeshBasicMaterial;
  private readonly arches: THREE.InstancedMesh;
  private readonly scenery: THREE.InstancedMesh;
  private readonly sceneryWire: THREE.InstancedMesh;
  private readonly sceneryWireMat: THREE.MeshBasicMaterial;
  private readonly railMat: THREE.MeshBasicMaterial;
  private readonly panelMat: THREE.MeshBasicMaterial;
  private readonly rails = new THREE.Group();

  private readonly floor: Collider;
  private readonly wallL: Collider;
  private readonly wallR: Collider;
  floorDropped = false;

  readonly gridColor = new THREE.Color(0x00e5ff);
  readonly accentColor = new THREE.Color(0xff2bd6);
  private originS = 0;

  constructor(world: World, parent: THREE.Object3D) {
    // ── floor tiles ──
    const tex = Ramp.makeTileTextures();
    this.tileMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.base,
      emissive: this.gridColor,
      emissiveMap: tex.lines,
      emissiveIntensity: 1.0,
      roughness: 0.75, // matte – no glossy sheen
      metalness: 0.05,
    });
    const tileGeo = new THREE.BoxGeometry(TRACK.laneWidth - 0.06, 0.3, TRACK.tileLength - 0.06);
    this.tiles = new THREE.InstancedMesh(tileGeo, this.tileMat, POOL * TILES_PER_SEG);
    this.tiles.receiveShadow = true;
    this.tiles.frustumCulled = false;
    this.initInstances(this.tiles, true);
    parent.add(this.tiles);

    // ── rail posts ──
    this.postMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 1.25, 0.18), this.postMat, POOL * POSTS_PER_SEG);
    this.posts.frustumCulled = false;
    this.initInstances(this.posts, false);
    parent.add(this.posts);

    // ── neon arches (unlit, per-instance colour → picked up by bloom) ──
    this.arches = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), POOL * ARCH_PARTS);
    this.arches.frustumCulled = false;
    this.initInstances(this.arches, true);
    parent.add(this.arches);

    // ── scenery: low-poly pyramids below/beside the track + wireframe overlay ──
    const pyr = new THREE.ConeGeometry(1, 1.4, 4, 1);
    pyr.translate(0, 0.7, 0);
    this.scenery = new THREE.InstancedMesh(pyr, new THREE.MeshStandardMaterial({ color: 0x2a1450, flatShading: true, roughness: 0.95 }), POOL * SCENERY_PER_SEG);
    this.sceneryWireMat = new THREE.MeshBasicMaterial({ color: 0xff2bd6, wireframe: true, transparent: true, opacity: 0.25 });
    this.sceneryWire = new THREE.InstancedMesh(pyr, this.sceneryWireMat, POOL * SCENERY_PER_SEG);
    this.scenery.frustumCulled = false;
    this.sceneryWire.frustumCulled = false;
    this.initInstances(this.scenery, false);
    this.initInstances(this.sceneryWire, false);
    parent.add(this.scenery, this.sceneryWire);

    // ── continuous rails (they look identical everywhere, so they just follow the ball) ──
    this.railMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
    this.panelMat = new THREE.MeshBasicMaterial({ color: 0xff2bd6, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false });
    const railGeo = new THREE.BoxGeometry(0.16, 0.16, FOLLOW_HALF_LEN * 2);
    const edgeGeo = new THREE.BoxGeometry(0.1, 0.05, FOLLOW_HALF_LEN * 2);
    const panelGeo = new THREE.PlaneGeometry(FOLLOW_HALF_LEN * 2, 1.2);
    for (const side of [-1, 1]) {
      const top = new THREE.Mesh(railGeo, this.railMat);
      top.position.set(side * (TRACK.halfWidth + 0.1), 1.25, 0);
      const edge = new THREE.Mesh(edgeGeo, this.railMat);
      edge.position.set(side * (TRACK.halfWidth - 0.03), 0.02, 0);
      const panel = new THREE.Mesh(panelGeo, this.panelMat);
      panel.rotation.y = Math.PI / 2;
      panel.position.set(side * (TRACK.halfWidth + 0.1), 0.6, 0);
      this.rails.add(top, edge, panel);
    }
    parent.add(this.rails);

    // ── physics followers ──
    const mk = (hx: number, hy: number, hz: number): Collider =>
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(hx, hy, hz).setFriction(0.6).setRestitution(0.1).setCollisionGroups(GROUP_WORLD),
      );
    this.floor = mk(TRACK.halfWidth + 0.5, 0.5, FOLLOW_HALF_LEN);
    // walls are much taller than they look so a big ramp jump can never leave the track sideways
    this.wallL = mk(0.25, 8, FOLLOW_HALF_LEN);
    this.wallR = mk(0.25, 8, FOLLOW_HALF_LEN);
    this.updateColliders(0, false);

    for (let i = 0; i < POOL; i++) this.segments.push({ index: -1, slot: i });
  }

  private initInstances(mesh: THREE.InstancedMesh, colors: boolean): void {
    for (let i = 0; i < mesh.count; i++) {
      mesh.setMatrixAt(i, _zero);
      if (colors) mesh.setColorAt(i, _c.set(0xffffff));
    }
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }

  /** Dark glossy tile with a neon border (emissive map = white lines only). */
  private static makeTileTextures(): { base: THREE.Texture; lines: THREE.Texture } {
    const S = 256;
    const base = document.createElement('canvas');
    base.width = base.height = S;
    const g = base.getContext('2d')!;
    const grad = g.createLinearGradient(0, 0, S, S);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#c9c9d6');
    g.fillStyle = grad;
    g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(0,0,0,0.12)';
    g.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      g.beginPath(); g.moveTo((i * S) / 4, 0); g.lineTo((i * S) / 4, S); g.stroke();
      g.beginPath(); g.moveTo(0, (i * S) / 4); g.lineTo(S, (i * S) / 4); g.stroke();
    }
    const lines = document.createElement('canvas');
    lines.width = lines.height = S;
    const l = lines.getContext('2d')!;
    l.fillStyle = '#000';
    l.fillRect(0, 0, S, S);
    l.strokeStyle = '#fff';
    l.lineWidth = 5;
    l.strokeRect(3.5, 3.5, S - 7, S - 7);
    l.fillStyle = 'rgba(255,255,255,0.55)';
    l.beginPath();
    l.arc(S / 2, S / 2, 5, 0, Math.PI * 2);
    l.fill();
    const tb = new THREE.CanvasTexture(base);
    tb.colorSpace = THREE.SRGBColorSpace;
    tb.anisotropy = 8;
    const tl = new THREE.CanvasTexture(lines);
    tl.anisotropy = 8;
    return { base: tb, lines: tl };
  }

  // ───────────────────────────── holes ─────────────────────────────

  addHole(row: number, mask: number): void {
    this.holes.set(row, (this.holes.get(row) ?? 0) | mask);
  }

  holeMask(row: number): number {
    return this.holes.get(row) ?? 0;
  }

  /** Is the point (logical s, lateral x) above a hole cell? */
  holeAt(s: number, x: number): boolean {
    const row = Math.floor(s / TRACK.tileLength);
    const mask = this.holes.get(row);
    if (!mask) return false;
    const lane = Math.round((x - TRACK.lanes[0]) / TRACK.laneWidth);
    if (lane < 0 || lane >= LANES) return false;
    return (mask & (1 << lane)) !== 0;
  }

  // ───────────────────────────── segments ─────────────────────────────

  reset(originS: number): void {
    this.holes.clear();
    this.originS = originS;
    for (const seg of this.segments) {
      if (seg.index >= 0) this.clearSlot(seg.slot);
      seg.index = -1;
    }
    this.flush();
  }

  /** Keep `segmentsBehind` segments behind and `segmentsAhead` in front of the ball. */
  ensure(ballS: number, originS: number): void {
    this.originS = originS;
    const cur = Math.floor(ballS / TRACK.segmentLength);
    const first = Math.max(0, cur - TRACK.segmentsBehind);
    const last = cur + TRACK.segmentsAhead;
    let dirty = false;
    for (const seg of this.segments) {
      if (seg.index >= 0 && (seg.index < first || seg.index > last)) {
        this.clearSlot(seg.slot);
        seg.index = -1;
        dirty = true;
      }
    }
    for (let idx = first; idx <= last; idx++) {
      if (this.findSegment(idx)) continue;
      const free = this.findSegment(-1);
      if (!free) break;
      free.index = idx;
      this.buildSegment(free);
      dirty = true;
    }
    if (dirty) this.flush();
    // forget holes far behind
    if (dirty) {
      const minRow = first * ROWS - 2;
      for (const r of this.holes.keys()) if (r < minRow) this.holes.delete(r);
    }
  }

  /** Plain loop instead of .find() – this runs every frame, so no closures. */
  private findSegment(index: number): Segment | null {
    for (let i = 0; i < this.segments.length; i++) if (this.segments[i].index === index) return this.segments[i];
    return null;
  }

  /** Re-position every live segment (used after a floating-origin rebase). */
  rebuildAll(originS: number): void {
    this.originS = originS;
    for (const seg of this.segments) if (seg.index >= 0) this.buildSegment(seg);
    this.flush();
  }

  private z(s: number): number {
    return -(s - this.originS);
  }

  private clearSlot(slot: number): void {
    for (let i = 0; i < TILES_PER_SEG; i++) this.tiles.setMatrixAt(slot * TILES_PER_SEG + i, _zero);
    for (let i = 0; i < POSTS_PER_SEG; i++) this.posts.setMatrixAt(slot * POSTS_PER_SEG + i, _zero);
    for (let i = 0; i < ARCH_PARTS; i++) this.arches.setMatrixAt(slot * ARCH_PARTS + i, _zero);
    for (let i = 0; i < SCENERY_PER_SEG; i++) {
      this.scenery.setMatrixAt(slot * SCENERY_PER_SEG + i, _zero);
      this.sceneryWire.setMatrixAt(slot * SCENERY_PER_SEG + i, _zero);
    }
  }

  private buildSegment(seg: Segment): void {
    const s0 = seg.index * TRACK.segmentLength;
    _q.identity();

    // tiles
    for (let r = 0; r < ROWS; r++) {
      const row = seg.index * ROWS + r;
      const mask = this.holeMask(row);
      const nextMask = this.holeMask(row + 1);
      const sMid = s0 + r * TRACK.tileLength + TRACK.tileLength / 2;
      for (let l = 0; l < LANES; l++) {
        const i = seg.slot * TILES_PER_SEG + r * LANES + l;
        if (mask & (1 << l)) {
          this.tiles.setMatrixAt(i, _zero);
          continue;
        }
        _p.set(TRACK.lanes[l], -0.15, this.z(sMid));
        _s.set(1, 1, 1);
        this.tiles.setMatrixAt(i, _m.compose(_p, _q, _s));
        // warning tint on the row right before a hole
        // Full, saturated floor colour baked per tile (theme colour at build time);
        // the row right before a hole is tinted red as a warning.
        if (nextMask & (1 << l)) this.tiles.setColorAt(i, _c.setRGB(0.75, 0.04, 0.06));
        else this.tiles.setColorAt(i, _c.copy(this.gridColor).multiplyScalar(0.32));
      }
    }

    // posts every 4 m on both sides
    for (let k = 0; k < POSTS_PER_SEG / 2; k++) {
      const z = this.z(s0 + k * TRACK.tileLength);
      for (let side = 0; side < 2; side++) {
        _p.set((side ? 1 : -1) * (TRACK.halfWidth + 0.1), 0.62, z);
        _s.set(1, 1, 1);
        this.posts.setMatrixAt(seg.slot * POSTS_PER_SEG + k * 2 + side, _m.compose(_p, _q, _s));
      }
    }

    // arch every second segment, alternating colours
    const base = seg.slot * ARCH_PARTS;
    if (seg.index % 2 === 0 && seg.index > 0) {
      const z = this.z(s0 + 10);
      const col = (seg.index / 2) % 2 === 0 ? this.gridColor : this.accentColor;
      _c.copy(col).multiplyScalar(0.85);
      for (let side = 0; side < 2; side++) {
        _p.set((side ? 1 : -1) * 7.4, 4, z);
        _s.set(0.35, 8, 0.35);
        this.arches.setMatrixAt(base + side, _m.compose(_p, _q, _s));
        this.arches.setColorAt(base + side, _c);
      }
      _p.set(0, 8, z);
      _s.set(15.2, 0.35, 0.35);
      this.arches.setMatrixAt(base + 2, _m.compose(_p, _q, _s));
      this.arches.setColorAt(base + 2, _c);
    } else {
      for (let i = 0; i < ARCH_PARTS; i++) this.arches.setMatrixAt(base + i, _zero);
    }

    // scenery (deterministic per segment index)
    for (let j = 0; j < SCENERY_PER_SEG; j++) {
      const h = (k: number): number => hash01(seg.index * 131 + j * 17 + k * 7919);
      const side = j % 2 ? 1 : -1;
      const sc = 4 + h(1) * 16;
      _p.set(side * (16 + h(2) * 55), -14 - h(3) * 18, this.z(s0 + h(4) * TRACK.segmentLength));
      _e.set(0, h(5) * Math.PI, 0);
      _q.setFromEuler(_e);
      _s.set(sc, sc * (0.7 + h(6) * 1.6), sc);
      _m.compose(_p, _q, _s);
      this.scenery.setMatrixAt(seg.slot * SCENERY_PER_SEG + j, _m);
      this.sceneryWire.setMatrixAt(seg.slot * SCENERY_PER_SEG + j, _m);
    }
    _q.identity();
  }

  private flush(): void {
    this.tiles.instanceMatrix.needsUpdate = true;
    if (this.tiles.instanceColor) this.tiles.instanceColor.needsUpdate = true;
    this.posts.instanceMatrix.needsUpdate = true;
    this.arches.instanceMatrix.needsUpdate = true;
    if (this.arches.instanceColor) this.arches.instanceColor.needsUpdate = true;
    this.scenery.instanceMatrix.needsUpdate = true;
    this.sceneryWire.instanceMatrix.needsUpdate = true;
  }

  // ───────────────────────────── physics followers ─────────────────────────────

  /** Re-centre floor + walls under the ball. `drop` removes the floor (ball is over a hole). */
  updateColliders(ballZ: number, drop: boolean): void {
    this.floorDropped = drop;
    _t.x = 0; _t.y = drop ? -60 : -0.5; _t.z = ballZ;
    this.floor.setTranslation(_t);
    _t.x = -(TRACK.halfWidth + 0.25); _t.y = 7.5; _t.z = ballZ;
    this.wallL.setTranslation(_t);
    _t.x = TRACK.halfWidth + 0.25;
    this.wallR.setTranslation(_t);
  }

  /** Visual-only per-frame updates (rails follow the camera focus, theme colours). */
  update(focusZ: number, grid: THREE.Color, accent: THREE.Color, time: number): void {
    this.rails.position.z = focusZ - 40;
    this.gridColor.copy(grid);
    this.accentColor.copy(accent);
    this.tileMat.emissive.copy(grid);
    this.tileMat.emissiveIntensity = 1.0 + Math.sin(time * 2) * 0.08; // neon lines bright enough to bloom a little
    this.railMat.color.copy(grid).multiplyScalar(0.9);
    this.postMat.color.copy(accent).multiplyScalar(0.85);
    this.panelMat.color.copy(accent);
    this.sceneryWireMat.color.copy(accent);
  }
}
