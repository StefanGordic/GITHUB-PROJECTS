# Infinite Rolling Ball

A 3D browser game (Vite + TypeScript + Three.js + Rapier). A ball rolls down an endless 15° ramp, its speed increases from 15 → 40 m/s during the first 60 s, and new mechanics are introduced based on distance.

## How to run the game

### Requirements

- [Node.js](https://nodejs.org) 18 or newer (npm is installed together with Node.js)
- A browser with WebGL2 + WebAssembly support (any recent Chrome, Edge or Firefox)

### Step by step

1. Download the project: clone the repository, or on GitHub click **Code → Download ZIP** and unzip it.
2. Open a terminal in the `InfiniteRollingBallBrowserGame` folder:

   ```bash
   cd GAME_DEVELOPMENT/InfiniteRollingBallBrowserGame
   ```

3. Install the dependencies (only needed the first time):

   ```bash
   npm install
   ```

4. Start the game:

   ```bash
   npm run dev
   ```

5. The browser opens the game automatically at `http://localhost:5173`. If it does not open, open that address manually.
6. To stop the game, press `Ctrl + C` in the terminal.

### Other commands

```bash
npm run dev        # opens http://localhost:5173
npm run build      # typecheck + production build in dist/
npm run preview    # serves dist/
```

**Debug URL parameters**
- `?fps` – FPS, number of draw calls and number of rebases
- `?rebase=500` – floating-origin rebase every 500 m instead of every 10 000 m (so you can see it working)

## Controls

| Key | Action |
|---|---|
| A / D, ← / → | steering (lateral force) |
| Space (or W / ↑) | jump (0.14 s buffer + 0.1 s coyote time) |
| Esc / P | pause |
| R | restart (in game, in the pause menu and on the game over screen) |

## Mechanics by distance

| Distance | Mechanic |
|---|---|
| 0–200 m | static obstacles (cubes, cones, pillars), walls with a single gap, slalom |
| 200 m+ | moving obstacles (sinusoidal left-right), "gates" |
| 500 m+ | holes (partial → go around or jump; full → you must jump), low obstacles to jump over |
| 900 m+ | jump ramps (Space on the ramp = bigger jump), ramp over a wall, ramp over a chasm |
| 1400 m+ | boost (green) and slow (orange) zones, boost → ramp combinations |
| 2000 m+ | rotating barriers (timing or jumping over an arm), combinations of everything |

Each mechanic first appears **on its own** (2 solo "intro" patterns with more space), and only then enters combinations. Everything is in tables in `src/utils/difficulty.ts` (`MECHANICS`, `PATTERNS`) – you change numbers, not code.

**Score** = meters traveled + bonuses: +10 per obstacle passed (a row/wall counts as one), +20 rotor, +15 near miss, +25 diamond, +10 hole passed, air-time bonus, +5 boost. Bonuses in a row (< 2.6 s apart) give a combo multiplier of up to x4. The highscore is saved in `localStorage`.

**Visual zones**: every 1000 m the palette changes (Neon Dusk → Toxic Grid → Inferno → Glacier → Ultraviolet) with a smooth transition.

## Structure

```
src/
  main.ts                 entry point
  core/
    Game.ts               main loop (fixed 1/60 s step + accumulator), state machine, UI wiring
    StateMachine.ts       generic FSM with whitelisted transitions
    Input.ts              keyboard (held + edge presses)
    AudioManager.ts       Web Audio: procedural music + all SFX + rolling/wind loops
    Renderer.ts           WebGL renderer, bloom, quality presets
    Settings.ts           localStorage (settings + highscore)
  scenes/
    GameScene.ts          physics world, game rules, camera, effects, rebase
    MenuScene.ts          "attract mode" camera behind the menu
  entities/
    Ball.ts               Rapier sphere (CCD) + control + interpolation
    Ramp.ts               track segments (pooling, InstancedMesh) + "follower" colliders + holes
    Obstacle.ts           Obstacle / Wedge / Pad / Gem + OBSTACLE_TYPES table
    ObstacleSpawner.ts    procedural spawner, intro logic, pools, bonuses
  effects/
    Particles.ts          GPU point sprite particles (pool, swap-remove)
    Trail.ts              glowing ribbon behind the ball
    Environment.ts        sky (gradient + synthwave sun + stars), fog, lights, themes
  ui/
    HUD.ts, MainMenu.ts, PauseMenu.ts, SettingsMenu.ts, GameOverScreen.ts, dom.ts
  utils/
    constants.ts          all game "feel" settings
    difficulty.ts         difficulty curves + data-driven pattern table
    math.ts               clamp/lerp/damp, seeded RNG
index.html                all UI markup + CSS
```

## Placeholders and how to replace them

**Audio** – there is not a single audio file; everything is synthesized in real time (`AudioManager.ts`): synthwave music (Am–F–C–G, arpeggio + pad + bass + drums, intensity rises during play, the music is "muffled" when paused), rolling (filtered noise + rumble, pitch/volume follow the speed), wind, jump, landing, crash, fall, boost, slow, diamond, combo, near miss, countdown, game over, highscore.

Replacing with real files:
1. Put the files in `public/audio/` (e.g. `public/audio/music.mp3`).
2. In `src/utils/constants.ts` fill in `AUDIO_FILES`, e.g. `music: '/audio/music.mp3'`, `crash: '/audio/crash.wav'`.
3. The file is decoded on the first click; if loading fails, the synthesized sound is kept. `music` and `roll` play in a loop, and `roll` changes its `playbackRate` with the speed.

**Fonts** – Orbitron and Rajdhani from Google Fonts (offline it falls back to a system font).

**Textures** – all are generated in code (canvas): tiles, the ball, arrows on ramps and zones.

## Deliberate simplifications (and why)

1. **The floor is a single "follower" collider, not a collider per tile.** At 40 m/s the ball catches on the internal edges where neighboring boxes meet (a known physics engine problem). That is why one long collider is moved under the ball every step, and the tiles are only visual. The same goes for the side walls (which are physically much taller than they look, so the ball does not fly off a jump ramp).
2. **Holes are analytical.** When the center of the ball is above a hole cell, the follower floor is lowered and the ball really falls through the Rapier simulation; game over is when the center drops below 0.12 m above the hole. Consequence: the fall starts when the *center* crosses the edge (slightly more forgiving than a "real" edge).
3. **Speed is "cruise control".** Gravity pulls downhill, but the longitudinal speed is corrected each step, within limits, towards the target curve (15 → 40 m/s), so that the curve from the specification is exact. Lateral movement is a pure impulse (force·dt). While the ball is on the ground, its angular velocity is set to the rolling-without-slipping value.
4. **Boost/slow zones and diamonds are analytical triggers** (rectangle/distance checks) instead of Rapier sensors – cheaper and deterministic.
5. **The Rapier JS API** (`linvel()`, `translation()`) internally allocates a small object per call; this cannot be avoided without WASM changes. All of our code in the hot loop reuses vectors.
6. **Floating origin**: when the ball passes `REBASE_DISTANCE` (10 000 m), everything (ball, obstacles, ramps, zones, particles, trail, camera, scenery) is translated back; the logical distance (`originS - z`) and the score stay untouched.

## Performance

- The whole floor/pillars/arches/scenery: ~6 InstancedMesh draw calls; pools are created in advance.
- Particles: a single `Points` draw call, preallocated buffers; the limit depends on quality (300/900/1800).
- Shadows only on High; bloom on Medium/High; Low = pixel ratio 1, no post-processing.
- Fixed physics step of 1/60 s, max 5 sub-steps per frame (protection against the "spiral of death"), interpolation for rendering.
