export type QualityTier = "high" | "medium" | "low";

export type Quality = {
  tier: QualityTier;
  /**
   * Minimum device pixel ratio to render at. Above 1 renders more pixels than the
   * screen has (supersampling): sharper, but the cost grows with the square.
   */
  supersample: number;
  /** Upper limit for the pixel ratio, also on high-density (retina) screens. */
  maxDpr: number;
  /**
   * Frame rate ceiling. The loop draws on every Nth display refresh to stay near
   * it, so a 144 Hz monitor gets 72 fps instead of 144: about half the GPU work.
   */
  maxFps: number;
  treeDetail: "high" | "low";
  modelUrl: string;
  terrainColumns: number;
  terrainRows: number;
  rangeSegments: number;
  trees: number;
  snow: number;
  spray: number;
  shadowSize: number;
  postProcessing: boolean;
  multisampling: number;
};

const presets: Record<QualityTier, Quality> = {
  high: {
    tier: "high",
    supersample: 1,
    maxDpr: 1.5,
    maxFps: 60,
    treeDetail: "high",
    modelUrl: "models/keps-skier.glb",
    terrainColumns: 360,
    terrainRows: 560,
    rangeSegments: 1024,
    trees: 2400,
    snow: 5200,
    spray: 280,
    shadowSize: 2048,
    postProcessing: true,
    multisampling: 2,
  },
  medium: {
    tier: "medium",
    supersample: 1,
    maxDpr: 1.25,
    maxFps: 60,
    treeDetail: "low",
    modelUrl: "models/keps-skier-lite.glb",
    terrainColumns: 190,
    terrainRows: 400,
    rangeSegments: 420,
    trees: 1400,
    snow: 2800,
    spray: 160,
    shadowSize: 1024,
    postProcessing: true,
    multisampling: 0,
  },
  low: {
    tier: "low",
    supersample: 1,
    maxDpr: 1,
    maxFps: 30,
    treeDetail: "low",
    modelUrl: "models/keps-skier-lite.glb",
    terrainColumns: 120,
    terrainRows: 240,
    rangeSegments: 260,
    trees: 520,
    snow: 1100,
    spray: 70,
    shadowSize: 0,
    postProcessing: false,
    multisampling: 0,
  },
};

export function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2"));
  } catch {
    return false;
  }
}

export function detectQuality(): Quality {
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const isSmallScreen = window.innerWidth < 768;

  let renderer = "";
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    if (gl && info) renderer = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    // Without renderer information the core and memory checks still apply.
  }

  if (/swiftshader|llvmpipe|software|basic render/i.test(renderer)) return presets.low;
  if (cores <= 4 || memory <= 4) return isSmallScreen ? presets.low : presets.medium;
  if (isSmallScreen || /intel/i.test(renderer)) return presets.medium;
  return presets.high;
}
