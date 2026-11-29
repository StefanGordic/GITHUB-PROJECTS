import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { buildCamera, type Part } from "./camera";

export interface Viewer {
  /** Ciljni progres 0..1 (0 = sklopljena, 1 = exploded view). */
  setProgress: (p: number) => void;
  dispose: () => void;
}

export interface ViewerOptions {
  canvas: HTMLCanvasElement;
  /** Element u koji se ubacuju natpisi delova. */
  labelLayer: HTMLElement;
  /** Poziva se samo kada se prikazani progres promeni. */
  onProgress?: (p: number) => void;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Trajanje kretanja jednog dela, kao udeo ukupnog skrola. */
const SPAN = 0.5;
const FOV = 26;

// Ugao kamere: [sklopljeno, rastavljeno]
const AZ = [-0.58, -1.2];
const EL = [0.16, 0.34];
// Koliki deo ekrana model sme da zauzme
const FILL = [0.62, 0.74];

interface Fit {
  target: THREE.Vector3;
  dist: number;
}

/** Foto-studio: tamna prostorija sa softboksovima - daje ciste odsjaje na tamnom kucistu. */
function studioEnvironment() {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(80, 80, 80), new THREE.MeshBasicMaterial({ color: 0x08080a, side: THREE.BackSide })));
  const panel = (w: number, h: number, pos: [number, number, number], intensity: number, color = 0xffffff) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  panel(30, 30, [0, 30, 8], 7); // gornji softboks
  panel(12, 34, [-32, 6, 12], 6, 0xfff1e0); // glavni, levo
  panel(8, 30, [30, 6, -16], 5, 0xbcd3ff); // kontra, desno pozadi
  panel(40, 14, [0, -8, 34], 2.2); // niska dopuna spreda
  panel(46, 22, [0, 10, -34], 3.0); // pozadina
  return s;
}

export function createViewer({ canvas, labelLayer, onProgress }: ViewerOptions): Viewer {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.55;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = studioEnvironment();
  const envRT = pmrem.fromScene(envScene, 0.015, 0.1, 200);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 1.45;
  envScene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
  });
  pmrem.dispose();

  // Studijsko svetlo: glavno (baca senke) + kontra + blaga dopuna
  const key = new THREE.DirectionalLight(0xfff4e6, 3.4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.04;
  key.shadow.radius = 4;
  const rim = new THREE.DirectionalLight(0xcfdcff, 1.4);
  const fill = new THREE.DirectionalLight(0xffffff, 0.9);
  scene.add(key, key.target, rim, fill);
  const KEY_DIR = new THREE.Vector3(-0.55, 0.75, 0.5).normalize();

  const model = buildCamera();
  scene.add(model.root);

  // Meka senka ispod sklopljene kamere
  const shadowTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, "rgba(0,0,0,0.8)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, -5.12, 0.8);
  scene.add(shadow);

  // Podloga koja prima pravu senku (vidljiva samo dok je kamera sklopljena)
  const floorMat = new THREE.ShadowMaterial({ opacity: 0.45 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -5.08;
  floor.receiveShadow = true;
  scene.add(floor);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 2, 500);

  // Post-procesiranje: MSAA + ambijentalna okluzija (GTAO) + tone mapping
  const composer = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }),
  );
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 1, 1);
  gtao.updateGtaoMaterial({ radius: 1.3, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: 16, screenSpaceRadius: false });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
  composer.addPass(gtao);
  composer.addPass(new OutputPass());
  const target = new THREE.Vector3();

  /* ---------------- Gabariti delova (za automatsko kadriranje) ---------------- */

  const localCorners = new Map<Part, THREE.Vector3[]>();
  {
    model.root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    for (const part of model.parts) {
      box.setFromObject(part.group);
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k < 8; k++) {
        pts.push(
          new THREE.Vector3(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).sub(
            part.pivot,
          ),
        );
      }
      localCorners.set(part, pts);
    }
  }

  const partT = (part: Part, p: number) => easeInOut(clamp01((p - part.delay * (1 - SPAN) * 2) / SPAN));

  /** Nalazi metu i rastojanje kamere tako da svi delovi stanu u kadar. */
  function computeFit(p: number, az: number, el: number, fillFrac: number, aspect: number, yShift = 0): Fit {
    const f = new THREE.Vector3(-Math.sin(az) * Math.cos(el), -Math.sin(el), -Math.cos(az) * Math.cos(el));
    const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
    const u = new THREE.Vector3().crossVectors(r, f);
    const c = new THREE.Vector3();
    const abd: [number, number, number][] = [];
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity, d0 = Infinity, d1 = -Infinity;
    for (const part of model.parts) {
      const t = partT(part, p);
      for (const lc of localCorners.get(part)!) {
        c.copy(part.pivot).addScaledVector(part.offset, t).add(lc);
        const a = c.dot(r), b = c.dot(u), d = c.dot(f);
        abd.push([a, b, d]);
        a0 = Math.min(a0, a); a1 = Math.max(a1, a);
        b0 = Math.min(b0, b); b1 = Math.max(b1, b);
        d0 = Math.min(d0, d); d1 = Math.max(d1, d);
      }
    }
    const ac = (a0 + a1) / 2, bc = (b0 + b1) / 2, dc = (d0 + d1) / 2;
    const tanV = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * fillFrac;
    const tanH = tanV * aspect;
    let dist = 0;
    for (const [a, b, d] of abd) {
      dist = Math.max(dist, Math.abs(a - ac) / tanH - (d - dc), Math.abs(b - bc) / tanV - (d - dc));
    }
    // yShift > 0 spusta model u kadru (ostavlja mesto za naslov)
    const lift = dist * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * yShift;
    return {
      target: new THREE.Vector3().addScaledVector(r, ac).addScaledVector(u, bc + lift).addScaledVector(f, dc),
      dist,
    };
  }

  let fitA: Fit = { target: new THREE.Vector3(), dist: 40 };
  let fitB: Fit = { target: new THREE.Vector3(), dist: 90 };

  /* ---------------- Natpisi ---------------- */

  // Kao na servisnim crtezima: numerisane oznake na delovima + legenda ispod.
  interface Label {
    part: Part;
    badge: HTMLElement;
  }
  const labels: Label[] = [];
  const badgeLayer = document.createElement("div");
  const legend = document.createElement("div");
  legend.className = "z8-legend";
  labelLayer.append(badgeLayer, legend);
  for (const part of model.parts) {
    if (!part.label) continue;
    const n = labels.length + 1;
    const badge = document.createElement("div");
    badge.className = "z8-badge";
    badge.textContent = String(n);
    badgeLayer.appendChild(badge);
    const item = document.createElement("div");
    item.className = "z8-legend-item";
    const num = document.createElement("b");
    num.textContent = String(n);
    item.append(num, part.label);
    item.addEventListener("mouseenter", () => badge.classList.add("is-active"));
    item.addEventListener("mouseleave", () => badge.classList.remove("is-active"));
    legend.appendChild(item);
    labels.push({ part, badge });
  }
  labelLayer.style.opacity = "0";

  /* ---------------- Stanje ---------------- */

  let width = 1;
  let height = 1;
  let targetP = 0;
  let shownP = -1;
  let currentP = 0;
  let raf = 0;
  let lastT = 0;
  let needsRender = true;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const v = new THREE.Vector3();

  function applyPose(p: number) {
    for (const part of model.parts) {
      const t = partT(part, p);
      part.group.position.copy(part.pivot).addScaledVector(part.offset, t);
      if (part.rot) part.group.rotation.set(part.rot[0] * t, part.rot[1] * t, part.rot[2] * t);
    }

    const e = easeInOut(p);
    const az = lerp(AZ[0], AZ[1], e);
    const el = lerp(EL[0], EL[1], e);
    const dist = lerp(fitA.dist, fitB.dist, e);
    target.lerpVectors(fitA.target, fitB.target, e);
    camera.position.set(
      target.x + dist * Math.sin(az) * Math.cos(el),
      target.y + dist * Math.sin(el),
      target.z + dist * Math.cos(az) * Math.cos(el),
    );
    camera.lookAt(target);

    // svetla prate kadar; frustum senke se siri kako se delovi razmicu
    key.target.position.copy(target);
    key.position.copy(target).addScaledVector(KEY_DIR, 90);
    rim.position.set(target.x + 40, target.y + 20, target.z - 50);
    fill.position.set(target.x - 30, target.y - 10, target.z + 60);
    const half = lerp(13, 38, e);
    const sc = key.shadow.camera;
    sc.left = -half;
    sc.right = half;
    sc.top = half;
    sc.bottom = -half;
    sc.near = 20;
    sc.far = 170;
    sc.updateProjectionMatrix();

    const ground = clamp01(1 - p * 5);
    shadowMat.opacity = ground * 0.6;
    shadow.visible = ground > 0.01;
    floorMat.opacity = ground * 0.45;
    floor.visible = ground > 0.01;
  }

  function updateLabels(p: number) {
    // na uskim ekranima nema mesta za oznake i legendu
    const o = width < 640 ? 0 : clamp01((p - 0.86) / 0.12);
    labelLayer.style.opacity = o.toFixed(3);
    labelLayer.style.visibility = o > 0 ? "visible" : "hidden";
    if (o <= 0) return;
    for (const { part, badge } of labels) {
      v.copy(part.group.position).project(camera);
      const x = (v.x * 0.5 + 0.5) * width;
      const y = (-v.y * 0.5 + 0.5) * height;
      badge.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
  }

  function render() {
    applyPose(currentP);
    composer.render();
    updateLabels(currentP);
    if (currentP !== shownP) {
      shownP = currentP;
      onProgress?.(currentP);
    }
    needsRender = false;
  }

  // Petlja radi samo dok se nesto menja; u mirovanju nema rAF-a ni crtanja.
  function tick(now: number) {
    raf = 0;
    // lastT === 0 znaci da petlja krece iz mirovanja. Proteklo vreme se racuna
    // iskljucivo iz rAF vremena i nikad ne sme biti negativno - inace bi se
    // model udaljavao od cilja umesto da mu se priblizava.
    const dt = lastT ? Math.min(0.25, Math.max(0.001, (now - lastT) / 1000)) : 1 / 60;
    if (lastT) trackFrameTime(now - lastT);
    lastT = now;
    const diff = targetP - currentP;
    if (Math.abs(diff) > 0.0004 && !reduceMotion) {
      currentP = clamp01(currentP + diff * (1 - Math.exp(-dt * 9)));
      needsRender = true;
    } else if (diff !== 0) {
      currentP = targetP;
      needsRender = true;
    }
    if (needsRender) render();
    if (currentP !== targetP) schedule();
    else lastT = 0;
  }

  function schedule() {
    if (!raf) raf = requestAnimationFrame(tick);
  }

  /* ---------------- Prilagodjavanje kvaliteta ---------------- */

  // 0 = pun kvalitet, 1 = bez povecane rezolucije, 2 = i bez ambijentalne okluzije
  let quality = 0;
  let slowFrames = 0;

  function applyQuality() {
    const dpr = Math.min(window.devicePixelRatio || 1, quality === 0 ? 2 : 1);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(dpr);
    composer.setSize(width, height);
    gtao.enabled = quality < 2;
  }

  /** Ako su slicice uporno spore, spusta kvalitet za jedan stepen. */
  function trackFrameTime(ms: number) {
    if (quality >= 2 || ms > 250) return;
    slowFrames = ms > 24 ? slowFrames + 1 : Math.max(0, slowFrames - 2);
    if (slowFrames >= 12) {
      quality++;
      slowFrames = 0;
      applyQuality();
      needsRender = true;
    }
  }

  function resize() {
    const parent = canvas.parentElement ?? canvas;
    width = Math.max(1, parent.clientWidth);
    height = Math.max(1, parent.clientHeight);
    applyQuality();
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    fitA = computeFit(0, AZ[0], EL[0], FILL[0], camera.aspect, camera.aspect < 1 ? 0.05 : 0.12);
    // legenda zauzima dno ekrana: model se smanjuje i podize da je ne prekrije
    const legendShare = width < 640 ? 0 : Math.min(0.4, (legend.offsetHeight + 24) / height);
    fitB = computeFit(1, AZ[1], EL[1], FILL[1] * (1 - legendShare) + 0.2, camera.aspect, -legendShare);
    needsRender = true;
    schedule();
  }

  const ro = new ResizeObserver(resize);
  ro.observe(canvas.parentElement ?? canvas);
  resize();

  return {
    setProgress(p: number) {
      targetP = clamp01(p);
      if (targetP !== currentP) schedule();
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      badgeLayer.remove();
      legend.remove();
      model.dispose();
      shadow.geometry.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      floor.geometry.dispose();
      floorMat.dispose();
      gtao.dispose();
      composer.dispose();
      key.shadow.map?.dispose();
      envRT.dispose();
      renderer.dispose();
    },
  };
}
