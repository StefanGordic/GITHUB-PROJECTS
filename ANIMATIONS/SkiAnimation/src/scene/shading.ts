// GLSL shared by the terrain and the distant ranges. Mountain detail is computed
// per pixel rather than stored in the mesh, so crests and gullies stay sharp at
// any distance and no vertex budget is spent on them.

export const RELIEF_GLSL = /* glsl */ `
  vec2 kGrad(vec2 p) {
    // Hash without sine: far cheaper, and it does not degrade at large coordinates.
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    float a = fract((q.x + q.y) * q.z) * 6.2831853;
    return vec2(cos(a), sin(a));
  }
  float kGradNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(
      mix(dot(kGrad(i), f), dot(kGrad(i + vec2(1, 0)), f - vec2(1, 0)), u.x),
      mix(dot(kGrad(i + vec2(0, 1)), f - vec2(0, 1)), dot(kGrad(i + vec2(1, 1)), f - vec2(1, 1)), u.x),
      u.y
    );
  }
  /**
   * Ridged multifractal, 0 to 1: sharp crests and branching gullies. Octaves too
   * fine for the current pixel are faded out, which is what prevents shimmer.
   */
  float kRidged(vec2 p, int octaves) {
    float footprint = max(length(dFdx(p)), length(dFdy(p)));
    float frequency = 1.0;
    float amplitude = 0.5;
    float weight = 1.0;
    float sum = 0.0;
    float norm = 0.0;
    for (int i = 0; i < octaves; i++) {
      float keep = 1.0 - smoothstep(0.3, 0.6, footprint * frequency);
      float signal = 1.0 - abs(kGradNoise(p) * 2.1);
      signal *= signal;
      signal *= weight;
      weight = clamp(signal * 1.9, 0.0, 1.0);
      sum += signal * amplitude * keep;
      norm += amplitude;
      amplitude *= 0.55;
      frequency *= 2.03;
      p = mat2(1.62, -1.18, 1.18, 1.62) * p / 1.0 + vec2(3.7, 9.2);
    }
    return sum / norm;
  }
  /** Tilts a view-space normal using a height written in the same fragment. */
  vec3 kBump(vec3 viewPosition, vec3 n, float height) {
    vec3 sx = dFdx(viewPosition);
    vec3 sy = dFdy(viewPosition);
    vec3 r1 = cross(sy, n);
    vec3 r2 = cross(n, sx);
    float det = dot(sx, r1);
    vec3 gradient = sign(det) * (dFdx(height) * r1 + dFdy(height) * r2);
    return normalize(abs(det) * n - gradient);
  }
`;
