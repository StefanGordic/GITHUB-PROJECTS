/**
 * GPU point-sprite particle system with a fixed-size pool.
 * All buffers are pre-allocated; dead particles are swap-removed so the live ones stay
 * packed at the front and `drawRange` only covers live particles. Zero allocations per frame.
 */
import * as THREE from 'three';

const MAX = 2000;

const vert = /* glsl */ `
  attribute float size;
  attribute float alpha;
  attribute vec3 pcolor;
  uniform float scale;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = size * scale / max(0.1, -mv.z);
    gl_Position = projectionMatrix * mv;
    vColor = pcolor;
    vAlpha = alpha;
  }
`;
const frag = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.05, d) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class Particles {
  readonly points: THREE.Points;
  private readonly geo = new THREE.BufferGeometry();
  private readonly pos = new Float32Array(MAX * 3);
  private readonly vel = new Float32Array(MAX * 3);
  private readonly col = new Float32Array(MAX * 3);
  private readonly size = new Float32Array(MAX);
  private readonly size0 = new Float32Array(MAX);
  private readonly alpha = new Float32Array(MAX);
  private readonly life = new Float32Array(MAX);
  private readonly maxLife = new Float32Array(MAX);
  private readonly grav = new Float32Array(MAX);
  private readonly drag = new Float32Array(MAX);
  private count = 0;
  limit = 900;
  private readonly mat: THREE.ShaderMaterial;

  constructor(parent: THREE.Object3D) {
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('pcolor', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo.setDrawRange(0, 0);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: { scale: { value: 400 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false; // bounds change every frame
    this.points.renderOrder = 5;
    parent.add(this.points);
  }

  /** Converts world-unit size to pixels: viewportHeight / (2·tan(fov/2)). */
  setScale(viewportHeight: number, fovDeg: number): void {
    this.mat.uniforms.scale.value = viewportHeight / (2 * Math.tan((fovDeg * Math.PI) / 360));
  }

  emit(
    x: number, y: number, z: number, vx: number, vy: number, vz: number,
    life: number, size: number, r: number, g: number, b: number, gravity = 1, drag = 0.5,
  ): void {
    if (this.count >= this.limit) return;
    const i = this.count++;
    const i3 = i * 3;
    this.pos[i3] = x; this.pos[i3 + 1] = y; this.pos[i3 + 2] = z;
    this.vel[i3] = vx; this.vel[i3 + 1] = vy; this.vel[i3 + 2] = vz;
    this.col[i3] = r; this.col[i3 + 1] = g; this.col[i3 + 2] = b;
    this.life[i] = life; this.maxLife[i] = life;
    this.size[i] = size; this.size0[i] = size;
    this.alpha[i] = 1;
    this.grav[i] = gravity;
    this.drag[i] = drag;
  }

  /** Radial burst – used for the crash explosion. */
  burst(x: number, y: number, z: number, n: number, speed: number, color: THREE.Color, size = 0.35, life = 1.2): void {
    for (let k = 0; k < n; k++) {
      // random direction on a sphere (biased upward)
      const u = Math.random() * 2 - 1;
      const th = Math.random() * Math.PI * 2;
      const rr = Math.sqrt(1 - u * u);
      const sp = speed * (0.3 + Math.random() * 0.9);
      const tint = 0.6 + Math.random() * 0.8;
      this.emit(
        x, y, z,
        rr * Math.cos(th) * sp, Math.abs(u) * sp * 0.9 + 2, rr * Math.sin(th) * sp,
        life * (0.5 + Math.random() * 0.8), size * (0.5 + Math.random()),
        color.r * tint, color.g * tint, color.b * tint, 1.2, 1.2,
      );
    }
  }

  update(dt: number): void {
    const g = 9.81 * dt;
    let i = 0;
    while (i < this.count) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this.kill(i);
        continue; // the swapped-in particle now sits at i
      }
      const i3 = i * 3;
      const dragF = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[i3] *= dragF;
      this.vel[i3 + 1] = this.vel[i3 + 1] * dragF - g * this.grav[i];
      this.vel[i3 + 2] *= dragF;
      this.pos[i3] += this.vel[i3] * dt;
      this.pos[i3 + 1] += this.vel[i3 + 1] * dt;
      this.pos[i3 + 2] += this.vel[i3 + 2] * dt;
      const t = this.life[i] / this.maxLife[i];
      this.alpha[i] = t < 0.3 ? t / 0.3 : 1;
      this.size[i] = this.size0[i] * (0.4 + 0.6 * t);
      i++;
    }
    this.geo.setDrawRange(0, this.count);
    (this.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.attributes.pcolor as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.attributes.size as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.attributes.alpha as THREE.BufferAttribute).needsUpdate = true;
  }

  private kill(i: number): void {
    const last = --this.count;
    if (i === last) return;
    const i3 = i * 3;
    const l3 = last * 3;
    for (let k = 0; k < 3; k++) {
      this.pos[i3 + k] = this.pos[l3 + k];
      this.vel[i3 + k] = this.vel[l3 + k];
      this.col[i3 + k] = this.col[l3 + k];
    }
    this.size[i] = this.size[last];
    this.size0[i] = this.size0[last];
    this.alpha[i] = this.alpha[last];
    this.life[i] = this.life[last];
    this.maxLife[i] = this.maxLife[last];
    this.grav[i] = this.grav[last];
    this.drag[i] = this.drag[last];
  }

  /** Floating-origin support: move every live particle by dz. */
  shift(dz: number): void {
    for (let i = 0; i < this.count; i++) this.pos[i * 3 + 2] += dz;
  }

  clear(): void {
    this.count = 0;
    this.geo.setDrawRange(0, 0);
  }
}
