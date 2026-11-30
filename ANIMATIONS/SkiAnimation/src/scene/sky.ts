import {
  BackSide,
  Color,
  Mesh,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type WebGLRenderer,
} from "three";

export const HAZE_COLOR = new Color("#1a3a5c");

function createSkyMaterial(lightDirection: Vector3) {
  return new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new Color("#050b16") },
      uMiddle: { value: new Color("#0a1628") },
      uHorizon: { value: HAZE_COLOR },
      uGlow: { value: new Color("#9fe8ff") },
      uLight: { value: lightDirection.clone().normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uMiddle;
      uniform vec3 uHorizon;
      uniform vec3 uGlow;
      uniform vec3 uLight;
      varying vec3 vDirection;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        vec3 dir = normalize(vDirection);
        float up = clamp(dir.y, -0.1, 1.0);

        vec3 color = mix(uHorizon, uMiddle, smoothstep(0.0, 0.2, up));
        color = mix(color, uTop, smoothstep(0.14, 0.62, up));

        // A low moon and the wide halo it throws into the thin air.
        float toLight = max(dot(dir, uLight), 0.0);
        color += uGlow * pow(toLight, 7.0) * 0.16;
        color += uGlow * pow(toLight, 70.0) * 0.32;
        float disc = smoothstep(0.99955, 0.99975, toLight);
        color += vec3(1.0, 0.98, 0.94) * disc * 5.0;

        // Faint stars, only high above the haze.
        vec3 cell = floor(dir * 340.0);
        float star = step(0.9975, hash(cell));
        color += vec3(0.8, 0.9, 1.0) * star * hash(cell + 3.0) * 0.5 * smoothstep(0.2, 0.55, up);

        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function createSky(lightDirection: Vector3) {
  const geometry = new SphereGeometry(7000, 48, 24);
  const material = createSkyMaterial(lightDirection);
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;

  return {
    object: mesh,
    update(cameraPosition: Vector3) {
      mesh.position.copy(cameraPosition);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/** Bakes the sky into an environment map so glossy gear has something to reflect. */
export function createEnvironment(renderer: WebGLRenderer, lightDirection: Vector3) {
  const scene = new Scene();
  const geometry = new SphereGeometry(50, 32, 16);
  const material = createSkyMaterial(lightDirection);
  material.uniforms.uHorizon.value = new Color("#3f6f99");
  const ground = new Mesh(geometry, material);
  scene.add(ground);

  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(scene, 0.04);
  generator.dispose();
  geometry.dispose();
  material.dispose();
  return target;
}
