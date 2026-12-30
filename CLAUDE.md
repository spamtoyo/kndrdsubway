# KNDRD: Nakama Run

Build an original mobile-first 3D endless runner for two friends pursued by living brush ink. The target is a browser game that can be hosted on the KNDRD website. The package contains design references and instructions. No engine project or runtime assets are bundled.

## Start here

1. Inspect the repository, local instructions, package scripts and working tree. Preserve existing work. In a new folder use TypeScript, Three.js, Vite and npm. In an existing application preserve the compatible toolchain, lockfile and site routes. Isolate the game in a dedicated module or subdirectory.
2. Read GAME_DESIGN.md. Start with references 01, 02, 03, 04, 08, 11 and 19. Load other sheets as needed. Use the numbered filenames in references/ and the linked index in the design document.
3. MASTER_PROMPT.md is the launch task. Keep implementation moving through working, testable increments. Record material changes to design defaults and any incomplete features.
4. Keep exactly two selectable leads. Do not introduce unlockable characters. Preserve the attached art and use original or authorized assets. Do not publish the site or push to a remote unless requested.

## Architecture

Keep simulation deterministic and independent of rendering. Suggested layout for a new app:

| Path | Responsibility |
|---|---|
| src/main.ts | Startup, loading, resize and disposal |
| src/game/config.ts | All tuning values, palette, dimensions and district definitions |
| src/game/sim/ | Run state, fixed tick, motion, collisions, partner, Sumi and scoring |
| src/game/world/ | Seeded chunks, lane graph, route validation and pooling |
| src/game/view/ | Three.js scene, camera, lighting, model factories, poses and effects |
| src/game/input/ | Unified keyboard, swipe and button actions |
| src/game/ui/ | Accessible menus, HUD, results and settings |
| public/assets/ | Runtime models, textures and authorized audio only |
| tests/ | Headless simulation, generator and browser smoke tests |

Use a single animation loop with a 1/60 s accumulator. Cap catch-up after stalls. Clear held input on blur. Keep track distance separate from world coordinates. Rebase long runs to avoid precision drift. Pause and retry must not duplicate listeners, timers, canvases or render loops.

## Asset contract

- Build recognizable procedural low-poly models first. Use separate articulated body parts for both runners. Include A's cap, cream hoodie and dark cargos, B's glasses, wavy hair, jacket and diagonal satchel. Preserve rear silhouettes during gameplay.
- Keep the PNG boards outside public assets and the runtime bundle. Never use an entire sheet or gameplay preview as the rendered scene.
- Use a stable asset registry keyed by logical name, with factory fallback, size, pivot, collider and optional GLB path. Example keys include runner-a, runner-b, kei-truck, sakura-coin, gate-noren and sumi-wave. No repeated requests for absent files.
- Use meters, Y up, track travel toward negative Z. Ground-center pivots for actors and props, center pivots for rotating pickups, entry-center pivots for road tiles. Normalize imported orientation once in the loader. Keep colliders independent of art.
- Support GLB replacement with named clips Run, Jump, Slide, LaneChange, Stumble, Wipeout, KindredLink and Rescue. Use procedural poses for missing clips. Model the Sumi as a moving surface with three intensity states. Pool droplets and petals.
- Share geometry and materials, batch repeated props, recycle chunks and bound active particles. Start with pixel ratio capped at 1.5. Target 60 fps and provide a reduced-quality option targeting 30 fps on slower phones. Measure before claiming a target is met.

## Verification

Provide documented scripts for dev, build, typecheck, test and preview. For a new npm project verify with npm run typecheck, npm test, npm run build and a local browser smoke test. Use the project's equivalents where needed.

- Assert lane bounds, center-to-side timing, buffered jump, slide clearance, ramp landing and collision during a lane change. Check high-speed tunneling at 16 m/s.
- Verify exactly-once pickup events, shield before rescue, charge consumption, power expiry, score arithmetic, pause and full retry reset.
- Run seeded route tests across all districts at minimum and maximum speeds. Check chunk seams, safe landing and transitions. Include the failing seed in errors.
- Exercise touch and keyboard at 390 × 844, 844 × 390 and 1440 × 900. Check focus handling, safe areas, first obstacle visibility and restart. Test a long run for unbounded scene growth. Record actual results and any tests unavailable locally.
- Document setup, commands, controls, tuning, seed reproduction and model replacement in README.md. Report remaining placeholders explicitly.
