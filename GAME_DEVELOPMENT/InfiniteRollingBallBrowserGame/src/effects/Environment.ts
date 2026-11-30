/**
 * Sky dome (gradient + synthwave sun + twinkling stars), fog, lights, floating background
 * shapes and the distance-based colour theme ("zones" that change every 1000 m).
 */
import * as THREE from 'three';
import { SLOPE_RAD } from '../utils/constants';
import { smoothstep } from '../utils/math';

export interface Theme {
  name: string;
  grid: string;
  accent: string;
  skyTop: string;
  horizon: string;
  bottom: string;
  sunA: string;
  sunB: string;
}


export const THEMES: Theme[] = [
  {
    name: 'NEON CITY',
    grid: '#00D9FF',
    accent: '#FF2BD6',
    skyTop: '#050713',
    horizon: '#35104F',
    bottom: '#03040B',
    sunA: '#FFD1F7',
    sunB: '#FF2BD6',
  },
  {
    name: 'CYBER',
    grid: '#00F0FF',
    accent: '#9D4EDD',
    skyTop: '#040815',
    horizon: '#142B63',
    bottom: '#02050C',
    sunA: '#B9F7FF',
    sunB: '#00B8FF',
  },
  {
    name: 'TOXIC',
    grid: '#39FFB6',
    accent: '#00D9FF',
    skyTop: '#030C0B',
    horizon: '#103F38',
    bottom: '#020706',
    sunA: '#C8FFE8',
    sunB: '#39FFB6',
  },
  {
    name: 'AFTERGLOW',
    grid: '#FF5EAE',
    accent: '#FF8A4C',
    skyTop: '#100516',
    horizon: '#54204F',
    bottom: '#06020A',
    sunA: '#FFE0A6',
    sunB: '#FF5EAE',
  },
  {
    name: 'ULTRAVIOLET',
    grid: '#B967FF',
    accent: '#00D9FF',
    skyTop: '#070414',
    horizon: '#30145C',
    bottom: '#03020A',
    sunA: '#E6C7FF',
    sunB: '#B967FF',
  },
];

export const THEME_LENGTH = 1000;

const skyVert = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = p.xyww; // always on the far plane
  }
`;
const skyFrag = /* glsl */ `
  uniform vec3 topColor, horizonColor, bottomColor, sunA, sunB;
  uniform vec3 sunDir;
  uniform float time;
  varying vec3 vDir;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 col = h > 0.0
      ? mix(horizonColor, topColor, pow(smoothstep(0.0, 0.55, h), 0.7))
      : mix(horizonColor, bottomColor, smoothstep(0.0, 0.25, -h));

    // synthwave sun with horizontal cut stripes on its lower half
    float sd = dot(d, sunDir);
    float disc = smoothstep(0.9915, 0.9930, sd);
    float v = (d.y - sunDir.y) / 0.13;               // -1 (bottom) … 1 (top) inside the disc
    float stripes = v < 0.15 ? step(0.22 + (0.15 - v) * 0.35, fract(v * 7.0 + time * 0.25)) : 1.0;
    vec3 sun = mix(sunB, sunA, clamp(v * 0.5 + 0.6, 0.0, 1.0)) * 1.2;
    col = mix(col, sun, disc * stripes);
    col += sunB * pow(max(sd, 0.0), 40.0) * 0.25;    // soft glow (kept low – less shimmer)
    col += sunB * pow(max(sd, 0.0), 6.0) * 0.06;

    // stars
    vec3 cell = floor(d * 220.0);
    float n = hash(cell);
    float star = step(0.9965, n) * smoothstep(0.04, 0.35, h) * (1.0 - disc);
    col += vec3(star) * (0.35 + 0.15 * sin(time * 1.5 + n * 400.0)); // dimmer, calmer twinkle

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const SHAPES = 26;

export class Environment {
  readonly sky: THREE.Mesh;
  readonly fog: THREE.Fog;
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  private readonly skyMat: THREE.ShaderMaterial;
  private readonly shapes: THREE.Mesh[] = [];
  private readonly shapeSpin: number[] = [];
  private readonly shapeMat: THREE.MeshBasicMaterial;
  private readonly shapeMat2: THREE.MeshBasicMaterial;

  /** Current blended theme colours – read by other systems every frame. */
  readonly grid = new THREE.Color();
  readonly accent = new THREE.Color();
  private readonly tmpA = new THREE.Color();
  private readonly tmpB = new THREE.Color();
  private time = 0;
  themeIndex = 0;

  constructor(scene: THREE.Scene, worldGroup: THREE.Group) {
    // Sky dome lives in the scene root (not tilted) so the horizon stays level.
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: skyVert,
      fragmentShader: skyFrag,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color() },
        horizonColor: { value: new THREE.Color() },
        bottomColor: { value: new THREE.Color() },
        sunA: { value: new THREE.Color() },
        sunB: { value: new THREE.Color() },
        // just above the horizon, straight down the slope
        sunDir: { value: new THREE.Vector3(0, 0.07, -1).normalize() },
        time: { value: 0 },
      },
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), this.skyMat);
    this.sky.renderOrder = -10;
    this.sky.frustumCulled = false;
    scene.add(this.sky);

    this.fog = new THREE.Fog(0x2a0838, 45, 210);
    scene.fog = this.fog;

    this.hemi = new THREE.HemisphereLight(
      0x7b61ff,
      0x080014,
      1.0
    );
    scene.add(this.hemi);
    scene.add(new THREE.AmbientLight(0xffffff, 0.15));

    // Directional "sun" lives in the ramp frame so its shadow box can follow the ball.
    this.sun = new THREE.DirectionalLight(0xffffff, 1.7);
    this.sun.position.set(-8, 18, 10);
    this.sun.shadow.camera.left = -18;
    this.sun.shadow.camera.right = 18;
    this.sun.shadow.camera.top = 26;
    this.sun.shadow.camera.bottom = -26;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 60;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.mapSize.set(2048, 2048); // only used on High quality
    worldGroup.add(this.sun);
    worldGroup.add(this.sun.target);

    // Floating wireframe geometry far from the track – cheap but adds a lot of depth.
    this.shapeMat = new THREE.MeshBasicMaterial({
      color: 0xff2bd6,
      wireframe: true,
      transparent: true,
      opacity: 0.3
    });

    this.shapeMat2 = new THREE.MeshBasicMaterial({
      color: 0x00d9ff,
      wireframe: true,
      transparent: true,
      opacity: 0.25
    });
    const geos = [new THREE.IcosahedronGeometry(1, 0), new THREE.OctahedronGeometry(1, 0), new THREE.TorusGeometry(1, 0.25, 6, 12), new THREE.TetrahedronGeometry(1, 0)];
    for (let i = 0; i < SHAPES; i++) {
      const m = new THREE.Mesh(geos[i % geos.length], i % 2 ? this.shapeMat : this.shapeMat2);
      this.placeShape(m, -Math.random() * 420);
      this.shapes.push(m);
      this.shapeSpin.push((Math.random() - 0.5) * 1.2);
      worldGroup.add(m);
    }
    this.setTheme(0);
  }

  private placeShape(m: THREE.Mesh, z: number): void {
    const side = Math.random() < 0.5 ? -1 : 1;
    m.position.set(side * (24 + Math.random() * 70), -6 + Math.random() * 40, z);
    m.scale.setScalar(2 + Math.random() * 7);
    m.rotation.set(Math.random() * 6, Math.random() * 6, 0);
  }

  /** Blend palette for a logical distance: 150 m cross-fade at every theme boundary. */
  setTheme(distance: number): void {
    const len = THEME_LENGTH;
    const idx = Math.floor(distance / len);
    const local = distance - idx * len;
    const t = smoothstep(len - 150, len, local);
    const a = THEMES[idx % THEMES.length];
    const b = THEMES[(idx + 1) % THEMES.length];
    this.themeIndex = idx % THEMES.length;
    const u = this.skyMat.uniforms;
    const mix = (out: THREE.Color, ka: keyof Theme): THREE.Color =>
      out.copy(this.tmpA.set(a[ka])).lerp(this.tmpB.set(b[ka]), t);
    mix(this.grid, 'grid');
    mix(this.accent, 'accent');
    mix(u.topColor.value as THREE.Color, 'skyTop');
    mix(u.horizonColor.value as THREE.Color, 'horizon');
    mix(u.bottomColor.value as THREE.Color, 'bottom');
    mix(u.sunA.value as THREE.Color, 'sunA');
    mix(u.sunB.value as THREE.Color, 'sunB');
    // fog = darker horizon so the track dissolves into the sky
    this.fog.color
  .copy(u.horizonColor.value as THREE.Color)
  .multiplyScalar(0.72);
    this.shapeMat.color.copy(this.accent);
    this.shapeMat2.color.copy(this.grid);
    this.hemi.color.copy(this.grid).lerp(this.tmpA.set(0xffffff), 0.5);
  }

  themeName(distance: number): string {
    return THEMES[Math.floor(distance / THEME_LENGTH) % THEMES.length].name;
  }

  /**
   * @param camWorld camera position in scene space (sky dome follows it)
   * @param focusZ ball z in the ramp frame (shapes recycle around it, light follows it)
   */
  update(dt: number, camWorld: THREE.Vector3, focusX: number, focusZ: number, shadows: boolean): void {
    this.time += dt;
    this.skyMat.uniforms.time.value = this.time;
    this.sky.position.copy(camWorld);

    this.sun.position.set(focusX - 8, 18, focusZ + 6);
    this.sun.target.position.set(focusX, 0, focusZ - 10);
    this.sun.castShadow = shadows;

    for (let i = 0; i < SHAPES; i++) {
      const m = this.shapes[i];
      m.rotation.x += this.shapeSpin[i] * dt;
      m.rotation.y += this.shapeSpin[i] * 0.7 * dt;
      if (m.position.z > focusZ + 40) this.placeShape(m, focusZ - 380 - Math.random() * 60);
    }
  }

  shift(dz: number): void {
    for (const m of this.shapes) m.position.z += dz;
  }

  /** Camera pitch helper so other code can reason in world-space if needed. */
  static readonly slope = SLOPE_RAD;
}
