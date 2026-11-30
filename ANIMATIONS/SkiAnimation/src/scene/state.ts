/**
 * Shared, mutable state between GSAP (DOM side) and the render loop (WebGL side).
 * It changes every frame, so it is a plain object rather than any kind of store.
 */
export type HeroState = {
  /** 0 = scene hidden in dense fog, 1 = clear air. */
  reveal: number;
  /** 0 to 1, snow fading in. */
  snow: number;
  /** 0 = wide establishing shot, 1 = hero framing. */
  cameraIntro: number;
  /** 0 = skier still up the mountain, 1 = in the frame. */
  skierEnter: number;
  /** 0 to 1, scroll progress through the animation section. */
  scroll: number;
  pointerX: number;
  pointerY: number;
  /** False with prefers-reduced-motion: a composed, still frame. */
  motion: boolean;
};

export function createHeroState(motion: boolean): HeroState {
  // With reduced motion everything starts in its final state: no intro plays.
  const start = motion ? 0 : 1;
  return {
    reveal: start,
    snow: start,
    cameraIntro: start,
    skierEnter: start,
    scroll: 0,
    pointerX: 0,
    pointerY: 0,
    motion,
  };
}
