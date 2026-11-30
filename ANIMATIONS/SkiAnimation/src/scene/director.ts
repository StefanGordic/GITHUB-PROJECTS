import {
  AmbientLight,
  Color,
  DirectionalLight,
  FogExp2,
  Group,
  HemisphereLight,
  MathUtils,
  Vector3,
  type Object3D,
  type PerspectiveCamera,
  type Scene,
  type WebGLRenderer,
} from "three";

import type { HeroState } from "./state";
import type { Quality } from "./quality";
import { createRanges } from "./ranges";
import { createSkier } from "./skier";
import { createEnvironment, createSky, HAZE_COLOR } from "./sky";
import { createSnowfall, createSpray } from "./snowfall";
import { createTerrain } from "./terrain";
import { createForest, createPisteMarkers } from "./trees";
import { LIGHT_DIRECTION, skiPathLength, terrainHeight } from "./world-shape";

const MOON_DIRECTION = new Vector3(0.3, 0.42, -0.86).normalize();

const SKI_SPEED = 13.5;
const START_DISTANCE = 290;
const END_DISTANCE = skiPathLength - 70;
/** Fades through black to restart the run, like a cut in a film. */
const CUT_DURATION = 1.1;
const CAMERA_FOV = 35;

const FOG_CLEAR = 0.00038;
const FOG_DENSE = 0.018;

function damp(current: number, target: number, lambda: number, delta: number) {
  return MathUtils.lerp(current, target, 1 - Math.exp(-lambda * delta));
}

function smoother(value: number) {
  const t = MathUtils.clamp(value, 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export type HudElements = {
  altitude: HTMLElement | null;
  speed: HTMLElement | null;
  curtain: HTMLElement | null;
};

/** Owns the whole 3D world and advances it each frame, outside React rendering. */
export function createDirector(
  scene: Scene,
  renderer: WebGLRenderer,
  quality: Quality,
  state: HeroState,
  hud: HudElements,
  skierModel: Object3D,
) {
  const castShadows = quality.shadowSize > 0;
  const world = new Group();

  scene.background = new Color("#050b16");
  scene.fog = new FogExp2(HAZE_COLOR.getHex(), FOG_DENSE);
  const fog = scene.fog;

  const environment = createEnvironment(renderer, MOON_DIRECTION);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.32;

  const sky = createSky(MOON_DIRECTION);
  const ranges = createRanges(quality.rangeSegments);
  const terrain = createTerrain(quality);
  const forest = createForest(quality.trees, castShadows, quality.treeDetail);
  const markers = createPisteMarkers();
  const skier = createSkier(skierModel, castShadows);
  const snowfall = createSnowfall(quality.snow);
  const spray = createSpray(quality.spray);
  world.add(sky.object, ranges.object, terrain.object, forest.object, markers.object, skier.object, snowfall.object, spray.object);
  scene.add(world);

  // Cold, low key light rakes across the slope and draws long shadows.
  const key = new DirectionalLight("#e6f0ff", 6.3);
  key.castShadow = castShadows;
  if (castShadows) {
    key.shadow.mapSize.set(quality.shadowSize, quality.shadowSize);
    const range = 34;
    key.shadow.camera.left = -range;
    key.shadow.camera.right = range;
    key.shadow.camera.top = range;
    key.shadow.camera.bottom = -range;
    key.shadow.camera.near = 10;
    key.shadow.camera.far = 460;
    key.shadow.bias = -0.00025;
    key.shadow.normalBias = 0.012;
    key.shadow.radius = 1.4;
  }
  // Icy rim from the moon, so the rider separates from the slope and the peaks.
  const rim = new DirectionalLight("#7fd4ff", 2.2);
  rim.position.copy(MOON_DIRECTION).multiplyScalar(500);
  // Soft fill from the far side keeps faces turned from the key out of flat blue.
  const fill = new DirectionalLight("#a9c4e2", 1.5);
  fill.position.set(0.7, 0.5, 0.25).multiplyScalar(500);
  const hemisphere = new HemisphereLight("#5f8fc4", "#1a3656", 0.85);
  const ambient = new AmbientLight("#0a1628", 0.5);
  scene.add(key, key.target, rim, fill, hemisphere, ambient);

  const cameraPosition = new Vector3();
  const cameraTarget = new Vector3();
  const focus = new Vector3();
  const desiredPosition = new Vector3();
  const desiredTarget = new Vector3();
  const offset = new Vector3();

  let distance = START_DISTANCE;
  let time = 0;
  let pointerX = 0;
  let pointerY = 0;
  let initialized = false;
  let lastCurtain = -1;
  let lastAltitude = -1;
  let lastSpeed = -1;

  const emit = (x: number, y: number, z: number, vx: number, vy: number, vz: number) =>
    spray.emit(x, y, z, vx, vy, vz);

  return {
    update(camera: PerspectiveCamera, rawDelta: number, pixelRatio: number) {
      // A long stall (hidden tab) must not teleport anything.
      const delta = state.motion ? Math.min(rawDelta, 0.05) : 0;
      time += delta;

      // Constant speed. Scrolling moves only the camera, never the rider.
      const entering = state.skierEnter;
      distance += delta * SKI_SPEED;

      if (distance > END_DISTANCE) {
        distance = START_DISTANCE;
        initialized = false;
      }

      // While entering, the rider starts up the mountain and skis into the shot.
      const riderDistance = distance - (1 - smoother(entering)) * 42;
      // In a still frame the pose gets a large step, so it settles into a full carve.
      skier.update(riderDistance, SKI_SPEED, state.motion ? delta : 0.2, time, state.motion && quality.spray > 0 ? emit : undefined);
      spray.update(delta, pixelRatio);
      const rider = skier.object.position;

      terrain.update(time, rider);

      // Composition: the rider on the right third on wide screens, lower on tall ones.
      const aspect = camera.aspect;
      const portrait = MathUtils.smoothstep(aspect, 0.8, 1.35);
      const scroll = smoother(state.scroll);
      const intro = smoother(state.cameraIntro);

      offset.set(
        MathUtils.lerp(-1.6, -3.4, portrait),
        MathUtils.lerp(-0.6, -0.9, portrait),
        MathUtils.lerp(13.5, 10.2, portrait),
      );
      // Scrolling pushes in and swings around, so the valley opens behind the rider.
      offset.x = MathUtils.lerp(offset.x, 4.1, scroll);
      offset.y = MathUtils.lerp(offset.y, -0.7, scroll);
      offset.z = MathUtils.lerp(offset.z, 7.6, scroll);

      if (!initialized) {
        focus.copy(rider);
      }
      focus.x = damp(focus.x, rider.x, 3.2, rawDelta);
      focus.y = damp(focus.y, rider.y, 7, rawDelta);
      focus.z = damp(focus.z, rider.z, 12, rawDelta);

      pointerX = damp(pointerX, state.pointerX, 2.6, rawDelta);
      pointerY = damp(pointerY, state.pointerY, 2.6, rawDelta);

      desiredPosition.copy(focus).add(offset);
      desiredPosition.x += pointerX * 0.9;
      desiredPosition.y += pointerY * 0.35 + Math.sin(time * 0.31) * 0.05;

      const lookBias = MathUtils.lerp(0, -1.75, portrait) * (1 - scroll);
      desiredTarget.set(
        rider.x + lookBias + pointerX * 0.15,
        rider.y + MathUtils.lerp(2.6, 2.05, portrait) * (1 - scroll * 0.66) + pointerY * 0.08,
        rider.z,
      );

      // Establishing shot: high and far, looking up at the massif.
      if (intro < 1) {
        const wideX = focus.x - 52;
        const wideY = focus.y + 30;
        const wideZ = focus.z + 165;
        desiredPosition.set(
          MathUtils.lerp(wideX, desiredPosition.x, intro),
          MathUtils.lerp(wideY, desiredPosition.y, intro),
          MathUtils.lerp(wideZ, desiredPosition.z, intro),
        );
        desiredTarget.y = MathUtils.lerp(focus.y + 150, desiredTarget.y, intro);
        desiredTarget.z = MathUtils.lerp(focus.z - 200, desiredTarget.z, intro);
      }

      const ground = terrainHeight(desiredPosition.x, desiredPosition.z);
      desiredPosition.y = Math.max(desiredPosition.y, ground + 2.2);

      if (!initialized) {
        cameraPosition.copy(desiredPosition);
        cameraTarget.copy(desiredTarget);
        initialized = true;
      } else {
        const positionLambda = state.motion ? 7 : 40;
        cameraPosition.x = damp(cameraPosition.x, desiredPosition.x, positionLambda, rawDelta);
        cameraPosition.y = damp(cameraPosition.y, desiredPosition.y, positionLambda, rawDelta);
        cameraPosition.z = damp(cameraPosition.z, desiredPosition.z, MathUtils.lerp(16, 30, scroll), rawDelta);
        // The lens locks on harder the closer it gets, keeping the rider in the frame.
        const lock = Math.max(MathUtils.lerp(26, 9, portrait), MathUtils.lerp(9, 22, scroll));
        cameraTarget.x = damp(cameraTarget.x, desiredTarget.x, lock, rawDelta);
        cameraTarget.y = damp(cameraTarget.y, desiredTarget.y, lock, rawDelta);
        cameraTarget.z = damp(cameraTarget.z, desiredTarget.z, MathUtils.lerp(16, 30, scroll), rawDelta);
      }

      camera.position.copy(cameraPosition);
      camera.lookAt(cameraTarget);
      const fov = MathUtils.lerp(CAMERA_FOV, 30, scroll) + (1 - intro) * 6;
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }

      // Shadow frustum tracks the rider, so the crisp shadows stay where they count.
      key.position.copy(rider).addScaledVector(LIGHT_DIRECTION, 200);
      key.target.position.copy(rider);

      sky.update(cameraPosition);
      ranges.update(cameraPosition, pointerX, pointerY);
      snowfall.update(time, cameraPosition, state.snow, pixelRatio);

      fog.density = MathUtils.lerp(FOG_DENSE, FOG_CLEAR, smoother(state.reveal));

      // HUD and the cut are written straight to the DOM, without any React update.
      if (hud.altitude) {
        const altitude = Math.round(3883 - riderDistance * 0.26);
        if (altitude !== lastAltitude) {
          lastAltitude = altitude;
          hud.altitude.textContent = altitude.toLocaleString("en-GB");
        }
      }
      if (hud.speed) {
        const kmh = state.motion ? Math.round(SKI_SPEED * 3.6 + Math.abs(Math.sin(time * 0.55)) * 6) : 0;
        if (kmh !== lastSpeed) {
          lastSpeed = kmh;
          hud.speed.textContent = String(kmh);
        }
      }
      if (hud.curtain) {
        const toEnd = (END_DISTANCE - distance) / SKI_SPEED;
        const fromStart = (distance - START_DISTANCE) / SKI_SPEED;
        const curtain =
          time > 3 ? Math.max(1 - toEnd / CUT_DURATION, 1 - fromStart / CUT_DURATION, 0) : 0;
        if (Math.abs(curtain - lastCurtain) > 0.004) {
          lastCurtain = curtain;
          hud.curtain.style.opacity = curtain.toFixed(3);
        }
      }
    },
    dispose() {
      world.removeFromParent();
      scene.remove(key, key.target, rim, fill, hemisphere, ambient);
      key.dispose();
      rim.dispose();
      fill.dispose();
      hemisphere.dispose();
      ambient.dispose();
      scene.environment = null;
      environment.dispose();
      sky.dispose();
      ranges.dispose();
      terrain.dispose();
      forest.dispose();
      markers.dispose();
      skier.dispose();
      snowfall.dispose();
      spray.dispose();
    },
  };
}
