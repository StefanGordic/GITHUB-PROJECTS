# Nikon Z 8 — Exploded View

An interactive 3D animation that takes the **Nikon Z 8** camera apart as you scroll.
At the start the camera is assembled, and as you scroll down, the parts separate one by one
and float in space until they reach a full *exploded view* — like on service
drawings, with numbered labels and a parts legend.

> 🤖 **Made with Claude AI.** The whole project — researching the camera, the 3D model,
> the animation and the code — was made by [Claude](https://claude.ai) (Anthropic) through
> [Claude Code](https://claude.com/claude-code), based on the author's requests and feedback.

## What it does

- **Scrolling drives the animation.** The section is 600vh tall and the scene is "stuck" to the screen;
  the scroll position determines how far the camera is taken apart (0–100%).
- **46 real parts.** The parts and the disassembly order follow the real camera: the mount
  cap, screws and the mount, washers, the front housing with the grip, rubber covers,
  the sensor shield, the sensor with VR stabilization, the support plate, the mainboard
  (EXPEED 7, card slots, ports), the RF shield, the back cover, the screen bracket and the screen,
  the top cover with the viewfinder, the EVF assembly, the bottom cover, the EN-EL15c battery, cards and more.
- **Labels like on a service drawing.** At the end of the animation each part gets a number, and below
  the model there is a legend; hovering over an item highlights the part.
- **Realistic rendering.** Studio lighting with softboxes, ambient occlusion
  (GTAO), soft shadows, a grainy rubber texture, a procedural mainboard texture,
  button labels and a readout on the top LCD.

## Measurements and sources

The outer dimensions and the layout of the controls were taken from official Nikon drawings and photos,
and the internal parts from photos of a real teardown:

- [Z 8 Reference Guide — Camera Body](https://onlinemanual.nikonimglib.com/z8/en/camera_body_9.html) (top and back view)
- [Nikon Z 8 — official product page](https://imaging.nikon.com/imaging/lineup/mirrorless/z_8/)
- [Kolari Vision — Nikon Z8 teardown](https://kolarivision.com/nikon-z8-teardown/)
- [Kolari Vision — Nikon Z9 teardown](https://kolarivision.com/nikon-z9-disassembly-and-teardown/)

The model was built in code from basic shapes, so it is not a millimeter-exact copy of the original:
the exterior follows the official drawings, and the shapes of the internal parts are estimated from photos.

## Technologies

- [Next.js](https://nextjs.org) (App Router, static export)
- [Tailwind CSS](https://tailwindcss.com) v4
- [three.js](https://threejs.org) — 3D scene, materials and post-processing
- TypeScript

There are no external 3D files or images: the whole model, the textures and the labels are generated in code.

## Optimization

- The scene is rendered **only while the scroll position changes** — when idle, not a single frame is drawn.
- Movement is smoothed and tied to the actual elapsed time, so it does not depend on the screen's refresh rate.
- **Quality adjustment:** if frames are consistently slow, the resolution is lowered first,
  and then ambient occlusion is turned off.
- The small components on the mainboard (around 600) are drawn with a single `InstancedMesh`,
  and all button labels share one texture.
- On narrow screens (phones) the labels and the legend are not shown.
- The `prefers-reduced-motion` setting is respected.

## Running

Node.js 18.18 or newer is required.

```bash
npm install
npm run dev
```

Then open `http://localhost:3000` and scroll.

### Build

```bash
npm run build
```

The static site is generated in the `out/` folder and can be deployed to any static hosting.
The page cannot be opened directly as a file (`file://`) because it uses absolute paths to the scripts.

## Structure

```
app/
  layout.tsx            base HTML, font and metadata
  page.tsx              page with the animation
  globals.css           Tailwind theme, part labels and the legend
components/
  ExplodedCamera.tsx    sticky section, scroll binding and labels over the scene
lib/z8/
  camera.ts             procedural 3D model: geometry, materials, textures and parts
  viewer.ts             renderer, lighting, framing, animation and part labels
```

### How to add or change a part

Each part is created by calling `part(...)` in [`lib/z8/camera.ts`](lib/z8/camera.ts):

```ts
const add = part(
  "battery",            // id
  [-5.2, -1.75, 3.3],   // position in the assembled camera (cm)
  [0, -6.3, 5],         // offset in the exploded view (cm)
  0.2,                  // delay: when during the scroll the part starts moving (0–0.5)
  "Baterija EN-EL15c",  // name in the legend (without it the part has no label)
  [0, 0, 0.1],          // optional final rotation (radians)
);
add(mesh(geometrija, M.battery), x, y, z);
```

The framing adjusts itself so that all parts fit on the screen, so after changing an offset
there is no need to adjust the camera manually.

## Note

This is an unofficial, educational project and is not affiliated with Nikon.
"Nikon", "Z 8", "NIKKOR" and "EXPEED" are trademarks of Nikon Corporation.

---

Made with **Claude AI** · [Anthropic](https://www.anthropic.com)
