# Build KNDRD: Nakama Run

You are the implementation engineer for this project. Work in the current project directory. Read CLAUDE.md and GAME_DESIGN.md, inspect the existing files and open the linked visual references before making visual decisions. Sheet 19 is the camera and composition target. The 19 PNGs are art references. Build a real, controllable 3D scene from original geometry.

Implement the game locally. Start coding after a short plan. If the directory contains only the handoff documents and references, scaffold the app alongside them without overwriting those files. Use the proposed defaults unless the existing project or the owner specifies otherwise. Preserve any surrounding website. Keep a runnable build after each milestone and continue through the remaining work in this session where possible.

## 1. Prove the first 75 meters

Build a responsive browser scene and a title screen with a lead choice. Render both friends running away from the camera through the lantern-lined shopping street. Place the left hurdle, center coin trail, right truck ramp and trailing ink as specified in GAME_DESIGN.md. Build distinct characters with articulated limbs, readable outfits and contact shadows. Arrange three genuinely playable routes. Provide a deterministic way to replay the opening.

Implement swipe and keyboard controls, lead and companion behavior, jump, slide, lane change, collisions, score, pause, Sumi catch, game over and retry. Test each opening route. Capture a gameplay screenshot and compare it against Sheet 19. Adjust framing, character scale and lane visibility before adding more decoration.

## 2. Make a full run playable

Add seeded segment recycling and validate reachable paths. Build the shopping district, garden, mountain road and shrine using Sheets 05–08 and 13–16. Make district transitions continuous and the shrine delivery repeatable. Use a development-only district selector and seed override for testing. Keep diagnostic controls out of normal play.

Implement Sheet 09 pickups and powers, Sheet 10 Daruma variants, Sheet 11 chase states, Kindred Link, partner rescue and all Sheet 04 poses. Use Sheet 12 expressions for results and feedback, Sheet 17 for restrained effects and Sheet 18 as a visual scale check. Preserve safe landings, clear sightlines and responsive input at maximum speed.

## 3. Verify and deliver

Run automated tests, type checking, production build and browser checks from CLAUDE.md. Fix failures you can reproduce. Test all four districts and at least one complete circuit with a recorded seed. Check that replaying does not create a second animation loop. Provide a concise README and a list of remaining art replacements or limitations.

At handoff, report exactly how to run the game, which commands passed, which browser sizes were tested and where screenshots are saved. Distinguish working features from planned ones. If an external dependency blocks a step, finish independent work and record the specific blocker. Leave publishing and remote deployment to the owner.
