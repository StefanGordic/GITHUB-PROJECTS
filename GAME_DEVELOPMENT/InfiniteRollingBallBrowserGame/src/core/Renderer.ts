/**
 * WebGL renderer + optional bloom post-processing, driven by the Quality setting.
 *   low    → no bloom, no shadows, pixel ratio 1
 *   medium → bloom, no shadows
 *   high   → bloom + shadow maps, pixel ratio up to 2
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { QUALITY_PRESETS, type Quality, type QualityPreset } from '../utils/constants';

export class Renderer {
  readonly renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private renderPass: RenderPass;
  private bloom: UnrealBloomPass;
  preset: QualityPreset = QUALITY_PRESETS.medium;
  private onQuality: Array<(p: QualityPreset) => void> = [];

  constructor(canvas: HTMLCanvasElement, private scene: THREE.Scene, private camera: THREE.PerspectiveCamera) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(scene, camera);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.45, 0.4, 0.72);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  /** Register something that must react to quality changes (shadows, particles…). */
  onQualityChange(fn: (p: QualityPreset) => void): void {
    this.onQuality.push(fn);
    fn(this.preset);
  }

  setQuality(q: Quality): void {
    const prevShadows = this.preset.shadows;
    this.preset = QUALITY_PRESETS[q];
    this.renderer.shadowMap.enabled = this.preset.shadows;
    if (prevShadows !== this.preset.shadows) {
      // Materials must be recompiled when the shadow map toggles.
      this.scene.traverse((o: THREE.Object3D) => {
        const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(m)) m.forEach((x) => (x.needsUpdate = true));
        else if (m) m.needsUpdate = true;
      });
    }
    this.onQuality.forEach((fn) => fn(this.preset));
    this.resize();
  }

  setBloomStrength(s: number): void {
    this.bloom.strength = s;
  }

  resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const pr = Math.min(window.devicePixelRatio || 1, this.preset.pixelRatio);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  get height(): number {
    return this.renderer.domElement.height;
  }

  render(): void {
    if (this.preset.bloom) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }
}
