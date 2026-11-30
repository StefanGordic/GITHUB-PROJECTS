import { BlendFunction, Effect, EffectAttribute } from "postprocessing";
import { Uniform } from "three";

/** Contrast adaptive sharpening: restores edge crispness without halos or noise. */
export class SharpenEffect extends Effect {
  constructor({ strength = 0.5 }: { strength?: number } = {}) {
    super(
      "SharpenEffect",
      /* glsl */ `
        uniform float strength;
        void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
          vec3 a = texture2D(inputBuffer, uv + vec2(0.0, -texelSize.y)).rgb;
          vec3 b = texture2D(inputBuffer, uv + vec2(-texelSize.x, 0.0)).rgb;
          vec3 c = inputColor.rgb;
          vec3 d = texture2D(inputBuffer, uv + vec2(texelSize.x, 0.0)).rgb;
          vec3 e = texture2D(inputBuffer, uv + vec2(0.0, texelSize.y)).rgb;
          vec3 lo = min(min(min(min(a, b), c), d), e);
          vec3 hi = max(max(max(max(a, b), c), d), e);
          vec3 amount = sqrt(clamp(min(lo, 1.0 - hi) / max(hi, vec3(0.0001)), 0.0, 1.0));
          vec3 w = amount * -mix(0.125, 0.2, strength);
          vec3 sharpened = (c + (a + b + d + e) * w) / (1.0 + 4.0 * w);
          outputColor = vec4(clamp(sharpened, 0.0, 1.0), inputColor.a);
        }
      `,
      {
        blendFunction: BlendFunction.NORMAL,
        attributes: EffectAttribute.CONVOLUTION,
        uniforms: new Map([["strength", new Uniform(strength)]]),
      },
    );
  }
}
