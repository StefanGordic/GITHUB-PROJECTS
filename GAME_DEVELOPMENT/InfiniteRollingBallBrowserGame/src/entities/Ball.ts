/**
 * The player ball: Rapier dynamic rigid body (sphere, CCD on) + dark-purple metallic mesh
 * with a purple glow (fresnel halo + point light).
 *
 * Control model (per fixed physics step):
 *   - Lateral: A/D apply a sideways impulse (force · dt). Lateral speed is clamped and,
 *     when no key is held, damped so the ball doesn't drift forever.
 *   - Forward: "cruise control" – gravity pulls the ball downhill, and we nudge forward
 *     velocity toward the current target speed with bounded acceleration/deceleration.
 *     This is what enforces the 15 → 40 m/s speed curve.
 *   - Jump: buffered press + coyote time, only when grounded (ray-cast below the ball).
 *   - While grounded, angular velocity is set to the exact rolling value (v = ω × r) so the
 *     ball visually rolls and contact friction never fights the cruise control.
 */
import * as THREE from 'three';
import RAPIER, { type World, type RigidBody, type Collider, type Ray } from '@dimforge/rapier3d-compat';
import { BALL, CONTROL, GROUP_BALL, GROUND_QUERY, SPEED } from '../utils/constants';
import { clamp } from '../utils/math';

/**
 * Ball look – change these to recolour the ball. The ball keeps its own colours and is NOT
 * tinted by the distance themes.
 */
export const BALL_LOOK = {
  body: 0x35063e, // base colour (#35063e) – metal reflections take this tint
  emissive: 0x7a1a8c, // glowing equator line + dots (same hue as the body)
  emissiveIntensity: 1.0,
  glow: 0x8a1fa0, // halo + point light + trail (lighter #35063e so it can glow)
  haloStrength: 0.75,
  lightIntensity: 12,
} as const;

// Re-used objects (no allocations inside the physics loop)
const _v = { x: 0, y: 0, z: 0 };
const _imp = { x: 0, y: 0, z: 0 };
const _w = { x: 0, y: 0, z: 0 };

/** Fresnel halo: bright at the silhouette, transparent in the middle → soft glow around the ball. */
const haloVert = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const haloFrag = /* glsl */ `
  uniform vec3 color;
  uniform float strength;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    // back faces of a slightly larger sphere: normal points away from the viewer
    float f = clamp(dot(-vNormal, vView), 0.0, 1.0);
    float a = pow(f, 2.2) * strength;
    gl_FragColor = vec4(color * 1.4, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class Ball {
  readonly body: RigidBody;
  readonly collider: Collider;
  readonly mesh: THREE.Mesh;
  readonly glow: THREE.PointLight;
  readonly halo: THREE.Mesh;
  readonly glowColor = new THREE.Color(BALL_LOOK.glow);
  private readonly haloMat: THREE.ShaderMaterial;
  private readonly ray: Ray;
  private readonly material: THREE.MeshPhysicalMaterial;
  private pulse = 0;

  // interpolation state (ramp frame)
  readonly prev = new THREE.Vector3();
  readonly curr = new THREE.Vector3();
  readonly render = new THREE.Vector3();
  private readonly prevQ = new THREE.Quaternion();
  private readonly currQ = new THREE.Quaternion();

  readonly velocity = new THREE.Vector3();
  grounded = false;
  wasGrounded = false;
  airTime = 0;
  lastAirTime = 0;
  justLanded = false;
  justJumped = false;
  private coyote = 0;
  jumpBuffer = 0;

  constructor(private world: World, parent: THREE.Object3D, envMap: THREE.Texture | null) {
    const desc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(0, BALL.radius, 0)
      .setCcdEnabled(true) // continuous collision detection – essential at 40 m/s
      .setLinearDamping(0)
      .setAngularDamping(0.2);
    this.body = world.createRigidBody(desc);
    const cdesc = RAPIER.ColliderDesc.ball(BALL.radius)
      .setMass(BALL.mass)
      .setRestitution(BALL.restitution)
      .setFriction(BALL.friction)
      .setCollisionGroups(GROUP_BALL)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
    this.collider = world.createCollider(cdesc, this.body);
    this.ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });

    this.material = new THREE.MeshPhysicalMaterial({
      color: BALL_LOOK.body,
      // Pure metal: reflections are tinted by `color`. Clearcoat is kept low because a clear
      // coat reflects the environment UNtinted (grey/white) and washes the purple out.
      metalness: 0.45, // half metal: the purple base colour shows as real colour, not only in reflections
      roughness: 0.32,
      clearcoat: 0.1,
      clearcoatRoughness: 0.3,
      envMap,
      envMapIntensity: 1.1,
      map: Ball.makeTexture(),
      emissive: BALL_LOOK.emissive,
      emissiveIntensity: BALL_LOOK.emissiveIntensity,
      emissiveMap: Ball.makeEmissive(),
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(BALL.radius, 48, 32), this.material);
    this.mesh.castShadow = true;
    parent.add(this.mesh);

    // Glow halo – a slightly larger sphere rendered from the inside with additive fresnel.
    this.haloMat = new THREE.ShaderMaterial({
      vertexShader: haloVert,
      fragmentShader: haloFrag,
      uniforms: { color: { value: this.glowColor }, strength: { value: BALL_LOOK.haloStrength } },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.halo = new THREE.Mesh(new THREE.SphereGeometry(BALL.radius * 1.55, 32, 16), this.haloMat);
    this.halo.renderOrder = 3;
    parent.add(this.halo);

    // Purple light under the ball tints the floor around it.
    this.glow = new THREE.PointLight(BALL_LOOK.glow, BALL_LOOK.lightIntensity, 7, 2);
    parent.add(this.glow);
  }

  /**
   * Near-white "brushed" map: it MULTIPLIES the base colour, so it must stay light or the
   * ball turns black/grey. Darker band + faint stripes keep the rotation readable.
   */
  private static makeTexture(): THREE.Texture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; y += 2) {
      g.fillStyle = `rgba(0,0,0,${0.03 + Math.random() * 0.05})`;
      g.fillRect(0, y, 256, 1);
    }
    g.fillStyle = '#6a6a6a';
    g.fillRect(0, 58, 256, 12);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.1)';
      g.fillRect(i * 32, 0, 5, 128);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  /** Glowing equator line + dots (multiplied by the emissive colour). */
  private static makeEmissive(): THREE.Texture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#3a3a3a'; // faint overall self-light → the body itself reads as purple
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#fff';
    g.fillRect(0, 62, 256, 4);
    for (let i = 0; i < 8; i++) {
      g.beginPath();
      g.arc(i * 32 + 16, 30, 4, 0, Math.PI * 2);
      g.arc(i * 32 + 16, 98, 4, 0, Math.PI * 2);
      g.fill();
    }
    return new THREE.CanvasTexture(c);
  }

  setEnvMap(tex: THREE.Texture): void {
    this.material.envMap = tex;
    this.material.needsUpdate = true;
  }

  /** Optional manual recolour of the glow (not called by the themes anymore). */
  setColor(c: THREE.Color): void {
    this.glowColor.copy(c);
    this.material.emissive.copy(c);
    this.glow.color.copy(c);
  }

  /** Gentle breathing of the glow; slightly stronger with speed. */
  updateGlow(dt: number, speedNorm: number): void {
    this.pulse += dt * (2 + speedNorm * 3);
    const p = 0.5 + 0.5 * Math.sin(this.pulse);
    this.haloMat.uniforms.strength.value = BALL_LOOK.haloStrength * (0.8 + 0.25 * p + 0.3 * speedNorm);
    this.glow.intensity = BALL_LOOK.lightIntensity * (0.85 + 0.25 * p);
  }

  /** Place the ball at the start, at rest. */
  reset(z = 0): void {
    _v.x = 0; _v.y = BALL.radius; _v.z = z;
    this.body.setTranslation(_v, true);
    _v.x = 0; _v.y = 0; _v.z = 0;
    this.body.setLinvel(_v, true);
    this.body.setAngvel(_v, true);
    this.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    this.curr.set(0, BALL.radius, z);
    this.prev.copy(this.curr);
    this.render.copy(this.curr);
    this.currQ.identity();
    this.prevQ.identity();
    this.velocity.set(0, 0, 0);
    this.grounded = true;
    this.wasGrounded = true;
    this.airTime = 0;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.justLanded = false;
    this.justJumped = false;
    this.mesh.visible = true;
    this.glow.visible = true;
    this.halo.visible = true;
  }

  /** Ground probe: short ray straight down from the centre, ignoring the ball itself. */
  private probeGround(): boolean {
    const t = this.body.translation();
    this.ray.origin.x = t.x;
    this.ray.origin.y = t.y;
    this.ray.origin.z = t.z;
    const hit = this.world.castRay(this.ray, BALL.radius + 0.14, true, undefined, GROUND_QUERY);
    return hit !== null;
  }

  /**
   * Apply player control. Called BEFORE world.step().
   * @param axis -1..1   @param targetSpeed forward cruise speed   @param decel max deceleration
   */
  control(dt: number, axis: number, sensitivity: number, targetSpeed: number, decel: number): void {
    this.wasGrounded = this.grounded;
    this.grounded = this.probeGround();
    this.justLanded = false;
    this.justJumped = false;
    if (this.grounded) {
      if (!this.wasGrounded) {
        this.justLanded = true;
        this.lastAirTime = this.airTime;
      }
      this.airTime = 0;
      this.coyote = CONTROL.coyoteTime;
    } else {
      this.airTime += dt;
      this.coyote -= dt;
    }
    this.jumpBuffer -= dt;

    // ── lateral force (impulse = F·dt, F = m·a) ──
    const ctrl = this.grounded ? 1 : CONTROL.airControl;
    if (axis !== 0) {
      _imp.x = BALL.mass * axis * CONTROL.lateralAccel * sensitivity * ctrl * dt;
      _imp.y = 0;
      _imp.z = 0;
      this.body.applyImpulse(_imp, true);
    }

    const lv = this.body.linvel();
    let vx = lv.x;
    let vy = lv.y;
    let fwd = -lv.z;

    // damping: stronger when steering against the current drift (snappier direction change)
    if (axis === 0) vx *= Math.exp(-CONTROL.lateralDamping * dt * (this.grounded ? 1 : 0.3));
    else if (axis * vx < 0) vx *= Math.exp(-6 * dt);
    const maxLat = CONTROL.lateralMaxSpeed * (0.75 + 0.25 * sensitivity);
    vx = clamp(vx, -maxLat, maxLat);

    // ── forward cruise control ──
    const dv = clamp(targetSpeed - fwd, -decel * dt, SPEED.forwardAccel * dt);
    fwd += dv;

    // ── jump (buffered + coyote) ──
    if (this.jumpBuffer > 0 && this.coyote > 0) {
      vy = Math.max(vy, 0) + CONTROL.jumpVelocity;
      this.jumpBuffer = 0;
      this.coyote = 0;
      this.justJumped = true;
    }

    _v.x = vx; _v.y = vy; _v.z = -fwd;
    this.body.setLinvel(_v, true);

    if (this.grounded && !this.justJumped) {
      // rolling without slipping: ω = up × v / r
      _w.x = -fwd / BALL.radius;
      _w.y = 0;
      _w.z = -vx / BALL.radius;
      this.body.setAngvel(_w, true);
    }
  }

  /** No player input (falling into a hole after death). */
  passive(): void {
    this.justLanded = false;
    this.justJumped = false;
  }

  requestJump(): void {
    this.jumpBuffer = CONTROL.jumpBuffer;
  }

  /** Copy physics state into interpolation buffers. Called AFTER world.step(). */
  afterStep(): void {
    this.prev.copy(this.curr);
    this.prevQ.copy(this.currQ);
    const t = this.body.translation();
    const r = this.body.rotation();
    const v = this.body.linvel();
    this.curr.set(t.x, t.y, t.z);
    this.currQ.set(r.x, r.y, r.z, r.w);
    this.velocity.set(v.x, v.y, v.z);
  }

  /** Interpolate between the last two physics states for smooth rendering. */
  interpolate(alpha: number): void {
    this.render.lerpVectors(this.prev, this.curr, alpha);
    this.mesh.position.copy(this.render);
    this.mesh.quaternion.slerpQuaternions(this.prevQ, this.currQ, alpha);
    this.halo.position.copy(this.render);
    this.glow.position.set(this.render.x, this.render.y - 0.2, this.render.z);
  }

  get x(): number { return this.curr.x; }
  get y(): number { return this.curr.y; }
  get z(): number { return this.curr.z; }
  get speed(): number { return Math.hypot(this.velocity.x, this.velocity.z); }
  get forwardSpeed(): number { return -this.velocity.z; }

  /** Floating-origin rebase: teleport by dz without touching velocity. */
  shift(dz: number): void {
    const t = this.body.translation();
    _v.x = t.x; _v.y = t.y; _v.z = t.z + dz;
    this.body.setTranslation(_v, false);
    this.prev.z += dz;
    this.curr.z += dz;
    this.render.z += dz;
  }

  hide(): void {
    this.mesh.visible = false;
    this.glow.visible = false;
    this.halo.visible = false;
  }

  /** Park the body far away (after an explosion) so it stops interacting. */
  park(): void {
    _v.x = 0; _v.y = -500; _v.z = this.curr.z;
    this.body.setTranslation(_v, false);
    _v.x = 0; _v.y = 0; _v.z = 0;
    this.body.setLinvel(_v, false);
    this.body.sleep();
  }
}
