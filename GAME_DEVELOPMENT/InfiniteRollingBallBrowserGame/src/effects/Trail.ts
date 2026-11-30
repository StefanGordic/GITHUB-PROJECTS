/**
 * Glowing ribbon trail behind the ball. A fixed ring of N history points is turned into a
 * triangle strip every frame (pre-allocated buffers, no allocations).
 */
import * as THREE from 'three';

const N = 28;

const vert = /* glsl */ `
  attribute float alpha;
  attribute float side;
  varying float vAlpha;
  varying float vSide;
  void main() {
    vAlpha = alpha;
    vSide = side;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const frag = /* glsl */ `
  uniform vec3 color;
  uniform float opacity;
  varying float vAlpha;
  varying float vSide;
  void main() {
    float edge = 1.0 - vSide * vSide;
    gl_FragColor = vec4(color * 1.6, vAlpha * edge * opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class Trail {
  readonly mesh: THREE.Mesh;
  private readonly hist = new Float32Array(N * 3);
  private readonly positions = new Float32Array(N * 2 * 3);
  private readonly alphas = new Float32Array(N * 2);
  private readonly geo = new THREE.BufferGeometry();
  private readonly mat: THREE.ShaderMaterial;
  private timer = 0;

  constructor(parent: THREE.Object3D, private width = 0.42) {
    const sides = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      sides[i * 2] = -1;
      sides[i * 2 + 1] = 1;
    }
    const idx: number[] = [];
    for (let i = 0; i < N - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    this.geo.setIndex(idx);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('alpha', new THREE.BufferAttribute(this.alphas, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('side', new THREE.BufferAttribute(sides, 1));
    this.mat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: { color: { value: new THREE.Color(0x00e5ff) }, opacity: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    parent.add(this.mesh);
  }

  get color(): THREE.Color {
    return this.mat.uniforms.color.value as THREE.Color;
  }

  set opacity(v: number) {
    this.mat.uniforms.opacity.value = v;
  }

  reset(x: number, y: number, z: number): void {
    for (let i = 0; i < N; i++) {
      this.hist[i * 3] = x;
      this.hist[i * 3 + 1] = y;
      this.hist[i * 3 + 2] = z;
    }
    this.rebuild(0);
  }

  /** Push the current ball position (sampled at ~90 Hz so length is frame-rate independent). */
  update(x: number, y: number, z: number, dt: number, speedNorm: number): void {
    this.timer += dt;
    if (this.timer >= 1 / 90) {
      this.timer %= 1 / 90;
      this.hist.copyWithin(3, 0, (N - 1) * 3);
    }
    this.hist[0] = x;
    this.hist[1] = y;
    this.hist[2] = z;
    this.rebuild(speedNorm);
  }

  private rebuild(speedNorm: number): void {
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      const w = this.width * (1 - t * 0.85);
      const h3 = i * 3;
      const x = this.hist[h3];
      const y = this.hist[h3 + 1] - 0.15;
      const z = this.hist[h3 + 2];
      const p = i * 6;
      this.positions[p] = x - w;
      this.positions[p + 1] = y;
      this.positions[p + 2] = z;
      this.positions[p + 3] = x + w;
      this.positions[p + 4] = y;
      this.positions[p + 5] = z;
      const a = Math.pow(1 - t, 1.6) * (0.25 + 0.75 * speedNorm);
      this.alphas[i * 2] = a;
      this.alphas[i * 2 + 1] = a;
    }
    (this.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.geo.attributes.alpha as THREE.BufferAttribute).needsUpdate = true;
  }

  shift(dz: number): void {
    for (let i = 0; i < N; i++) this.hist[i * 3 + 2] += dz;
  }
}
