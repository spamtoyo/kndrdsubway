# KNDRD: Nakama Run · first playable

A mobile-first 3D endless runner: two friends carry a festival lantern up a Japanese hill town, one step ahead of living brush ink. TypeScript, three.js and Vite. Built from `GAME_DESIGN.md` and the 19 sheets in `references/` at the repository root. The earlier prototype at the repository root is untouched.

## Run it

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run typecheck` | TypeScript, strict |
| `npm test` | Headless simulation, generator, route and partner tests |
| `npm run build` | Type check and production build in `dist/` |
| `npm run build:single` | The whole game as one HTML file, `dist-single/index.html` |
| `npm run preview` | Serve the build |
| `npm run smoke` | Browser checks at 390×844, 844×390 and 1440×900. Run `build` first. Needs Playwright with Chromium |
| `node tools/sculpt/runners.mjs [a\|b]` | Re-bake a runner after editing it |
| `node tools/sculpt/props.mjs [name,…]` | Re-bake sculpted props |

`dist/` uses relative paths, so it can be dropped into any folder of a site. To embed instead, call `mountGame(element)` from `src/game/game.ts`; `dispose()` on the returned handle removes everything.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Start, retry | Enter | Button |
| Change lane | ← → or A D | Swipe sideways |
| Jump | ↑, W or Space | Swipe up |
| Slide | ↓ or S | Swipe down |
| Swap lead on a clear stretch | C | Swap button |
| Pause, resume | Escape | Button |

Settings hold sound, reduced motion, direction buttons and reduced quality.

## Tuning and layout

- `src/game/config.ts`: every speed, size, timer, colour and district.
- `src/game/sim/`: rules, with no rendering. `objects.ts` has the collision shapes, separate from the art.
- `src/game/world/generator.ts`: patterns. Each is proved passable from all three lanes by `routes.ts`, using the real runner physics, and replaced with a clear straight if not.
- `src/game/view/`: shader, props, runners, world, camera. `src/game/ui/ui.ts`: all words.

## Reproducing a run

Development builds only:

- `?seed=123` fixes the track. The opening 75 m is the same on every first lap.
- `?tools` adds a small panel with a district selector, seed and an autopilot.
- `/tools/viewer.html?m=runner-a:0,runner-b:180:Run,truck:25&cols=3&size=480` shows models on the sheet background for comparison. Format: `name:angle:pose:face`.

Failing route tests print the seed and distance.

## Replacing models

`src/game/view/registry.ts` lists each asset by logical name with its size, pivot and collider. Add `glb: 'assets/kei-truck.glb'` (file in `public/assets/`) and the loader recolours, scales and pivots it once. If the file is missing the built-in model stays. Prefer flat material colours or vertex colours; textures are ignored. Runners are not covered by this yet (see below).

The runners, vehicles, trees, koi, fox and paw are sculpted in code under `tools/sculpt/` and baked to `src/game/view/models/*.bin`. Everything else is built at load by `props.ts`.

## Phone performance

`DETAIL` in `config.ts` sets what desktop, phones and Reduced quality draw. Touch devices get the phone level automatically: distance models from 28 m, light runner meshes during play, a shorter street and a 60 fps cap. If frames still run long, `Stage.adapt` gives up resolution, then shadows, then distance, and undoes a step that did not help.

Measured at 390×844 over 660 m, with the CPU slowed 4×:

| | Before | Now |
|---|---|---|
| Triangles per frame, median / peak | 600k / 781k | 242k / 366k |
| Longest frame of script work | 48 ms | 15 ms |
| Frames over 16 ms of script work | 8 | 0 |

After changing `props.ts` or a sculpted prop, run `node tools/lod.mjs [name,…]` to refresh its distance version.

## Choices that differ from the design defaults

| Default | Now | Why |
|---|---|---|
| Camera 5.8 m back, 3.1 m up | 4.9 m, 2.75 m | Matches runner size in Sheet 19. Portrait pulls back to 9 m |
| Truck cab collider 1.95 m high | 1.7 m, art unchanged | At 8 m/s a jump from the bed cleared 1.95 m only within about 10 ms |
| Float 2.65 m high | 2.55 m | Exactly three ramp modules |
| Partner trails directly behind | 0.8 m to the side when the lane is clear, slightly see-through | They hid the lead from the camera |

## Known gaps

- Frame rate has not been measured on a real phone. See Phone performance for what has been measured.
- Replacing a *runner* with a rigged GLB and named clips is not implemented. Poses are procedural.
- Trains, rail track, level crossing and station from Sheets 05 and 07 are not built.
- Sound is synthesised and has not been reviewed by ear.
