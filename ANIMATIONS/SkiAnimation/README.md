# Ski Animation

A real-time 3D alpine scene: a skier carving down a mountain at night, with falling snow, a forest, layered peaks and a low moon. Scrolling pushes the camera in around the rider while the animation is slowly covered, ready to hand over to the next section of a page.

It is the hero animation of the KEPS ski pass website, extracted into a standalone project with no text, navigation or framework. Plain TypeScript, [three.js](https://threejs.org), [postprocessing](https://github.com/pmndrs/postprocessing) and [GSAP](https://gsap.com), built with [Vite](https://vite.dev).

> **Made with AI.** This project was created with the help of artificial intelligence: the code, the procedural scene and the skier model were developed with Claude (Anthropic) through Claude Code, under the direction and review of the project author.

## Running it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
npm run dev
```

Then open the address Vite prints, usually http://localhost:5173.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Typecheck, then a production build in `dist/` |
| `npm run preview` | Serves the `dist/` build locally |
| `npm run typecheck` | TypeScript check only |
| `npm run build:model` | Regenerates the skier models in `public/models/` |

The build uses relative paths, so the contents of `dist/` can be hosted from any folder of a static server. Open it through a server rather than straight from the file system, because browsers block loading the 3D model from `file://`.

## What happens on screen

1. **Intro.** Fog clears from a dark screen, snow fades in, the camera settles from a wide shot and the skier skis into frame.
2. **Loop.** The skier follows a spline down the run, leaning into each turn, planting poles and throwing up snow. At the end of the run the picture cuts through black and the run starts again.
3. **Scroll.** The section is 2.4 screens tall and the scene stays pinned while you scroll through it. Over the whole scroll the camera pushes in and swings round the rider, and over the second half the animation is slowly covered in the page colour. The speed of the skier never changes with scrolling.
4. **Pointer.** The camera and the mountain layers follow the mouse slightly, each layer by a different amount.

## Accessibility and performance

- With **prefers-reduced-motion**, there is no intro and no movement: a composed still frame that only redraws while scrolling.
- Without **WebGL 2**, a short message is shown instead of the scene.
- The quality tier (detail, shadows, post-processing, model) is picked from the device. A lighter model loads on weaker hardware.
- **Frame rate cap.** The scene draws at about 60 frames a second (30 on the low tier), however fast the monitor is. It learns the display's refresh rate and draws on every Nth refresh, so motion stays even: 144 Hz gives 72 fps, 120 Hz and 240 Hz give 60. Without the cap a fast GPU renders every refresh and sits at 100%.
- The scene renders at the screen's own resolution, capped at 1.5x on high-density screens; a sharpening pass keeps edges crisp. If frames cannot be held, the resolution lowers itself automatically.
- Bloom runs at half resolution, and the shadow map is 2048 px (1024 on the medium tier).
- Rendering stops while the section is off screen or the tab is in the background.

### Measuring

Add `?stats` to the address, for example http://localhost:5173/?stats. A panel shows the frame rate, the render resolution, the quality tier and, where the browser allows it, the GPU time per frame. GPU time × frame rate gives the share of a second the GPU is busy: 4 ms at 60 fps is about a quarter.

To trade quality for a lighter GPU load, lower `maxFps`, `maxDpr` or `shadowSize` in `src/scene/quality.ts`.

## Customising

| To change | Where |
| --- | --- |
| Cover colour and page background | `--cover` in `src/style.css` |
| Scroll length | `.hero { height: 240svh }` in `src/style.css` |
| When the cover starts and how long it takes | `setUpScroll()` in `src/main.ts` |
| Intro timing | `playIntro()` in `src/main.ts` |
| Camera framing, skier speed, fog, lights | `src/scene/director.ts` |
| Mountain shape and the ski line | `src/scene/world-shape.ts` |
| Quality tiers, frame rate cap, resolution | `src/scene/quality.ts` |
| Skier clothing colours and details | `src/scene/skier.ts` |

To put the animation on another page, copy the `<section data-hero>` markup from `index.html`, the styles and the `src/` folder, and place your content where `<section class="after">` is now.

## Project structure

```
index.html            page markup: the pinned stage, the cover and the loader
src/main.ts           renderer, post-processing, render loop, intro and scroll
src/style.css         layout of the pinned stage and the cover
src/scene/            the 3D world, independent of any framework
  director.ts         builds the world and advances it each frame
  world-shape.ts      terrain height function and the ski line spline
  terrain.ts          terrain mesh, snow shader, baked mountain shadows
  ranges.ts, sky.ts   distant mountain ranges, sky, moon and environment light
  trees.ts            spruce forest and piste markers
  snowfall.ts         falling snow and powder spray
  skier.ts            skier animation, materials, skis and poles
  sharpen.ts          contrast adaptive sharpening effect
public/models/        the skier, as a normal and a lightweight GLB
scripts/              generator for the skier models
```

## The skier model

The skier is not a downloaded asset. `scripts/build-skier-model.mjs` sculpts it in code from signed distance fields, meshes every piece of clothing as its own surface and writes a skinned glTF file. Run `npm run build:model` after changing the script.

The photographs and brand of the original website are not part of this project. Everything on screen is generated procedurally.
