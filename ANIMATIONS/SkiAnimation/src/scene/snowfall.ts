import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  NormalBlending,
  Points,
  ShaderMaterial,
  type Vector3,
} from "three";

import { createRandom } from "./noise";

const BOX = { x: 110, y: 60, z: 110 };

/**
 * Falling snow. All motion lives in the vertex shader: positions wrap inside a
 * box around the camera, so thousands of flakes cost one draw call and no CPU.
 */
export function createSnowfall(count: number) {
  const random = createRandom(909);
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = random() * BOX.x;
    positions[i * 3 + 1] = random() * BOX.y;
    positions[i * 3 + 2] = random() * BOX.z;
    seeds[i * 3] = random();
    seeds[i * 3 + 1] = random();
    // Mostly fine flakes, a few big ones that drift past the lens as bokeh.
    seeds[i * 3 + 2] = random() ** 4;
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("aSeed", new BufferAttribute(seeds, 3));

  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uCenter: { value: { x: 0, y: 0, z: 0 } },
      uBox: { value: { x: BOX.x, y: BOX.y, z: BOX.z } },
      uOpacity: { value: 0 },
      uPixelRatio: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aSeed;
      uniform float uTime;
      uniform vec3 uCenter;
      uniform vec3 uBox;
      uniform float uPixelRatio;
      uniform float uOpacity;
      varying float vAlpha;
      varying float vSoftness;

      void main() {
        float speed = 0.45 + aSeed.y * 0.85;
        vec3 p = position;
        p.y -= uTime * speed * 2.1;
        // Steady wind with slow gusts, plus each flake's own wander.
        p.x += uTime * (1.5 + aSeed.x * 1.3) + sin(uTime * 0.17 + aSeed.y * 3.0) * 2.0;
        p.x += sin(uTime * (0.5 + aSeed.x) + aSeed.y * 40.0) * 0.9;
        p.z += cos(uTime * (0.4 + aSeed.y) + aSeed.x * 40.0) * 0.9 - uTime * 0.4;

        vec3 wrapped = mod(p - uCenter + uBox * 0.5, uBox) - uBox * 0.5 + uCenter;
        vec4 mv = viewMatrix * vec4(wrapped, 1.0);
        float depth = max(-mv.z, 0.1);

        float size = (0.022 + aSeed.z * 0.085) * 620.0 * uPixelRatio / depth;
        gl_PointSize = clamp(size, 1.0, 26.0 * uPixelRatio);
        gl_Position = projectionMatrix * mv;

        // No flake pops at the edges of the box or right on the lens.
        float nearFade = smoothstep(0.6, 3.5, depth);
        float farFade = 1.0 - smoothstep(38.0, 56.0, depth);
        vAlpha = uOpacity * nearFade * farFade * (0.32 + aSeed.x * 0.5) * (1.0 - aSeed.z * 0.86);
        vSoftness = 0.1 + aSeed.z * 0.6;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      varying float vSoftness;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float disc = 1.0 - smoothstep(1.0 - vSoftness, 1.0, d);
        if (disc <= 0.001) discard;
        gl_FragColor = vec4(vec3(0.93, 0.97, 1.0), vAlpha * disc);
        #include <colorspace_fragment>
      }
    `,
  });

  const points = new Points(geometry, material);
  points.frustumCulled = false;

  return {
    object: points,
    update(time: number, center: Vector3, opacity: number, pixelRatio: number) {
      material.uniforms.uTime.value = time;
      material.uniforms.uCenter.value = center;
      material.uniforms.uOpacity.value = opacity;
      material.uniforms.uPixelRatio.value = pixelRatio;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/** Powder thrown off the ski edges. CPU-updated pool, so it stays small. */
export function createSpray(count: number) {
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const life = new Float32Array(count);
  const sizes = new Float32Array(count);
  positions.fill(-99999);
  let cursor = 0;

  const geometry = new BufferGeometry();
  const positionAttribute = new BufferAttribute(positions, 3);
  const lifeAttribute = new BufferAttribute(life, 1);
  geometry.setAttribute("position", positionAttribute);
  geometry.setAttribute("aLife", lifeAttribute);
  geometry.setAttribute("aSize", new BufferAttribute(sizes, 1));

  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uPixelRatio: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float aLife;
      attribute float aSize;
      uniform float uPixelRatio;
      varying float vLife;
      void main() {
        vLife = aLife;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * (1.3 - aLife * 0.7) * 300.0 * uPixelRatio / max(-mv.z, 0.1), 1.0, 90.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vLife;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float alpha = (1.0 - smoothstep(0.1, 1.0, d)) * vLife * vLife * 0.5;
        if (alpha <= 0.002) discard;
        gl_FragColor = vec4(vec3(0.88, 0.95, 1.0), alpha);
        #include <colorspace_fragment>
      }
    `,
  });

  const points = new Points(geometry, material);
  points.frustumCulled = false;
  const random = createRandom(55);

  return {
    object: points,
    emit(
      x: number,
      y: number,
      z: number,
      velocityX: number,
      velocityY: number,
      velocityZ: number,
    ) {
      const i = cursor;
      cursor = (cursor + 1) % count;
      positions[i * 3] = x + (random() - 0.5) * 0.12;
      positions[i * 3 + 1] = y + random() * 0.05;
      positions[i * 3 + 2] = z + (random() - 0.5) * 0.12;
      velocities[i * 3] = velocityX + (random() - 0.5) * 1.3;
      velocities[i * 3 + 1] = velocityY + random() * 1.1;
      velocities[i * 3 + 2] = velocityZ + (random() - 0.5) * 1.3;
      life[i] = 0.55 + random() * 0.45;
      sizes[i] = 0.05 + random() * 0.14;
      geometry.getAttribute("aSize").needsUpdate = true;
    },
    update(delta: number, pixelRatio: number) {
      material.uniforms.uPixelRatio.value = pixelRatio;
      for (let i = 0; i < count; i++) {
        if (life[i] <= 0) continue;
        life[i] = Math.max(0, life[i] - delta * 1.25);
        velocities[i * 3 + 1] -= 3.4 * delta;
        const drag = Math.exp(-delta * 2.6);
        velocities[i * 3] *= drag;
        velocities[i * 3 + 2] *= drag;
        positions[i * 3] += velocities[i * 3] * delta;
        positions[i * 3 + 1] += velocities[i * 3 + 1] * delta;
        positions[i * 3 + 2] += velocities[i * 3 + 2] * delta;
      }
      positionAttribute.needsUpdate = true;
      lifeAttribute.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
