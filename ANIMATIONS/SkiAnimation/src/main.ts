import "./style.css";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  BloomEffect,
  BrightnessContrastEffect,
  EffectComposer,
  EffectPass,
  HueSaturationEffect,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from "postprocessing";
import {
  ACESFilmicToneMapping,
  HalfFloatType,
  NoToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { createDirector } from "./scene/director";
import { detectQuality, hasWebGL, type Quality } from "./scene/quality";
import { SharpenEffect } from "./scene/sharpen";
import { createHeroState } from "./scene/state";

gsap.registerPlugin(ScrollTrigger);

const section = document.querySelector<HTMLElement>("[data-hero]");
const canvas = document.querySelector<HTMLCanvasElement>("[data-canvas]");
const cover = document.querySelector<HTMLElement>("[data-cover]");
const cut = document.querySelector<HTMLElement>("[data-cut]");
const loader = document.querySelector<HTMLElement>("[data-loader]");

if (!section || !canvas || !cover || !cut || !loader) {
  throw new Error("SkiAnimation: the markup in index.html is incomplete.");
}

const motion = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const state = createHeroState(motion);

/** Fixed point of the page: what scrolling the section does. */
function setUpScroll() {
  gsap
    .timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        scrub: motion ? 0.9 : true,
      },
    })
    // The camera pushes in and swings round the rider over the whole section...
    .to(state, { scroll: 1, duration: 1 }, 0)
    // ...while the animation is slowly covered over its second half.
    .fromTo(cover, { opacity: 0 }, { opacity: 1, duration: 0.45 }, 0.5);
}

function showUnsupported() {
  loader?.remove();
  section?.classList.add("is-unsupported");
  setUpScroll();
}

function createRenderer(quality: Quality) {
  const renderer = new WebGLRenderer({
    canvas: canvas!,
    antialias: !quality.postProcessing,
    powerPreference: "high-performance",
    stencil: false,
    alpha: false,
  });
  // With post-processing, tone mapping happens in the effect chain instead.
  renderer.toneMapping = quality.postProcessing ? NoToneMapping : ACESFilmicToneMapping;
  renderer.shadowMap.enabled = quality.shadowSize > 0;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setPixelRatio(Math.min(quality.maxDpr, Math.max(window.devicePixelRatio, quality.supersample)));
  return renderer;
}

function createComposer(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, quality: Quality) {
  if (!quality.postProcessing) return null;
  const composer = new EffectComposer(renderer, {
    frameBufferType: HalfFloatType,
    multisampling: quality.multisampling,
  });
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(
    new EffectPass(
      camera,
      // Bloom is soft by nature, so half resolution looks the same at a quarter of the cost.
      new BloomEffect({ mipmapBlur: true, intensity: 0.26, luminanceThreshold: 1.15, luminanceSmoothing: 0.12, radius: 0.6, resolutionScale: 0.5 }),
      new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
      new BrightnessContrastEffect({ contrast: 0.09 }),
      new HueSaturationEffect({ saturation: 0.05 }),
      new VignetteEffect({ offset: 0.3, darkness: 0.5 }),
    ),
  );
  // Sharpening samples neighbouring pixels, so it needs a pass of its own.
  composer.addPass(new EffectPass(camera, new SharpenEffect({ strength: 0.65 })));
  return composer;
}

async function start() {
  if (!hasWebGL()) {
    showUnsupported();
    return;
  }

  const quality = detectQuality();
  const renderer = createRenderer(quality);
  const scene = new Scene();
  const camera = new PerspectiveCamera(31, 1, 0.4, 16000);
  const composer = createComposer(renderer, scene, camera, quality);

  const resize = () => {
    const width = canvas!.clientWidth;
    const height = canvas!.clientHeight;
    camera.aspect = width / Math.max(height, 1);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    composer?.setSize(width, height, false);
  };
  resize();
  window.addEventListener("resize", resize);

  const gltf = await new GLTFLoader().loadAsync(quality.modelUrl);
  const director = createDirector(scene, renderer, quality, state, { altitude: null, speed: null, curtain: cut! }, gltf.scene);

  let last = performance.now();
  let running = false;
  let visible = true;
  let firstFrame = true;
  // Adaptive resolution: lowers the pixel ratio if the frame rate cannot be held.
  const budget = { frames: -90, time: 0 };
  const stats = createStats(renderer, quality);

  const renderFrame = (now: number) => {
    const delta = Math.min((now - last) / 1000, 0.1);
    last = now;
    director.update(camera, delta, renderer.getPixelRatio());
    stats?.begin();
    if (composer) composer.render(delta);
    else renderer.render(scene, camera);
    stats?.end(now);

    if (firstFrame) {
      firstFrame = false;
      playIntro();
    }

    budget.frames += 1;
    if (budget.frames > 0) budget.time += delta;
    if (budget.frames >= 45) {
      const average = budget.time / budget.frames;
      budget.frames = 0;
      budget.time = 0;
      const dpr = renderer.getPixelRatio();
      if (average > 1 / 42 && dpr > 1) {
        renderer.setPixelRatio(Math.max(1, dpr * 0.84));
        resize();
      }
    }
  };

  // Frame pacing. Rendering on every display refresh is what drives a fast GPU to
  // 100%: on a 144 Hz screen that is 144 frames a second. Instead the loop learns
  // the refresh interval and draws on every Nth refresh, which keeps motion even.
  const pacing = { previous: 0, intervals: [] as number[], every: 1, tick: 0 };

  const learnRefreshRate = (now: number) => {
    if (pacing.previous) pacing.intervals.push(now - pacing.previous);
    pacing.previous = now;
    if (pacing.intervals.length === 40) {
      const sorted = [...pacing.intervals].sort((a, b) => a - b);
      const refreshInterval = sorted[20];
      pacing.every = Math.max(1, Math.round(1000 / quality.maxFps / refreshInterval));
    }
  };

  const loop = (now: number) => {
    if (!running) return;
    requestAnimationFrame(loop);
    if (pacing.intervals.length < 40) learnRefreshRate(now);
    pacing.tick = (pacing.tick + 1) % pacing.every;
    if (pacing.tick === 0) renderFrame(now);
  };

  const play = () => {
    if (running || !visible || !motion) return;
    running = true;
    last = performance.now();
    // Measured fresh each time: the window may have moved to another monitor.
    pacing.previous = 0;
    pacing.intervals = [];
    pacing.every = 1;
    requestAnimationFrame(loop);
  };

  // Reduced motion: a still frame, redrawn only when scrolling changes it.
  const renderStill = () => requestAnimationFrame(renderFrame);
  if (motion) {
    play();
  } else {
    let settle = 30;
    const settleLoop = (now: number) => {
      renderFrame(now);
      if (--settle > 0) requestAnimationFrame(settleLoop);
    };
    requestAnimationFrame(settleLoop);
    window.addEventListener("scroll", renderStill, { passive: true });
  }

  // Stop rendering entirely while the animation is off screen.
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible) play();
      else running = false;
    },
    { rootMargin: "120px" },
  ).observe(section!);

  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      state.pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      state.pointerY = 1 - (event.clientY / window.innerHeight) * 2;
    },
    { passive: true },
  );

  setUpScroll();
}

/**
 * Performance readout, shown when the address ends in ?stats. GPU time needs the
 * EXT_disjoint_timer_query_webgl2 extension, which some browsers hide; the rest
 * always works.
 */
function createStats(renderer: WebGLRenderer, quality: Quality) {
  if (!new URLSearchParams(window.location.search).has("stats")) return null;

  const panel = document.createElement("pre");
  panel.className = "stats";
  document.body.append(panel);

  const gl = renderer.getContext() as WebGL2RenderingContext;
  const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2") as { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
  const pending: WebGLQuery[] = [];
  let active: WebGLQuery | null = null;
  let gpuMs = Number.NaN;
  let frames = 0;
  let windowStart = performance.now();
  let fps = 0;

  return {
    begin() {
      if (!timer || active) return;
      active = gl.createQuery();
      if (active) gl.beginQuery(timer.TIME_ELAPSED_EXT, active);
    },
    end(now: number) {
      if (timer && active) {
        gl.endQuery(timer.TIME_ELAPSED_EXT);
        pending.push(active);
        active = null;
      }
      // Query results arrive a few frames later; read the ones that are ready.
      while (timer && pending.length > 0) {
        const query = pending[0];
        if (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) break;
        pending.shift();
        if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) {
          const ms = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
          gpuMs = Number.isNaN(gpuMs) ? ms : gpuMs * 0.9 + ms * 0.1;
        }
        gl.deleteQuery(query);
      }

      frames += 1;
      if (now - windowStart >= 1000) {
        fps = (frames * 1000) / (now - windowStart);
        frames = 0;
        windowStart = now;
        const canvas = renderer.domElement;
        panel.textContent = [
          `fps      ${fps.toFixed(0)} (cap ${quality.maxFps})`,
          `gpu      ${Number.isNaN(gpuMs) ? "n/a in this browser" : `${gpuMs.toFixed(1)} ms per frame`}`,
          `pixels   ${canvas.width} x ${canvas.height} @ ${renderer.getPixelRatio().toFixed(2)}x`,
          `quality  ${quality.tier}`,
        ].join("\n");
      }
    },
  };
}

/** The entrance: fog lifts, snow starts, the camera settles and the rider skis in. */
function playIntro() {
  if (!motion) {
    gsap.set(loader, { autoAlpha: 0 });
    return;
  }
  gsap
    .timeline({ defaults: { ease: "power2.inOut" } })
    .to(loader, { autoAlpha: 0, duration: 0.8 }, 0)
    .to(state, { reveal: 1, duration: 3.6 }, 0.1)
    .to(state, { snow: 1, duration: 2.2, ease: "power1.inOut" }, 0.9)
    .to(state, { cameraIntro: 1, duration: 4.4 }, 0.5)
    .to(state, { skierEnter: 1, duration: 3.6, ease: "power2.out" }, 1.6);
}

start().catch((error: unknown) => {
  console.error(error);
  showUnsupported();
});
