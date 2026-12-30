# KNDRD: Nakama Run
## Game design document · First playable

Two friends carry a festival lantern through a Japanese hill town during cherry blossom season. A wave of living ink called the Sumi closes in behind them. Deliver the lantern at the hilltop shrine and set out again on a faster circuit. The run ends when the ink catches the pair.

**Creative direction.** Keep both KNDRD friends on screen, three readable lanes, the four districts, the Sumi and the cel-shaded look in the references. There are no unlockable characters. Sheet 19 is the target view during play.

**Proposed implementation.** The browser stack, control scheme, distances, collision dimensions, scoring and item behavior below are starting points for playtesting. The sheets establish appearance, not measured geometry. This package supplies PNG references. Models, rigs, textures, sound, effects and code still need production.

## What the player does

Pick the lead runner, then guide that friend between lanes. The partner follows safely. Read the road, choose between collecting coins and taking a ramp, and save a friend when the ink closes in. Both leads have identical stats. Swapping leads changes who the player steers, never the lane or collision rules.

**First playable moment.** Start on the shopping street with A in the left lane and B in the center. Place a bamboo hurdle on the left, a trail of coins down the center, and a ramp onto a cream truck on the right. Demonstrate the choice in Sheet 19 without freezing the action. Keep the first 30 m clear, begin coins at 32 m, place the hurdle and ramp entrance at 48 m. End the ramp at 52 m and the bed at 54 m. Leave a clear landing zone through 75 m. Keep the ink visible along the bottom edge.

### Controls

| Action | Keyboard | Touch |
|---|---|---|
| Start or retry | Enter | Start or Retry button |
| Move one lane | Left / Right or A / D | Horizontal swipe |
| Jump | Up, W or Space | Swipe up |
| Slide | Down or S | Swipe down |
| Swap lead during safe play | C | Swap button |
| Pause or resume | Escape | Pause or Resume button |

Use one action per gesture. Trigger on the dominant axis after 24 CSS pixels within 350 ms. Ignore touches that begin on a button. Confine scroll prevention to the play surface. Pause on loss of focus and require explicit resume. Provide optional on-screen direction buttons and a reduced-motion mode.

### One player, two visible runners

- Start with a bright ground chevron under the lead and a softer contact shadow under the partner. Keep the cue legible without color.
- Only the lead checks damage and pickups. The partner runs on a clear neighboring lane, moving into a trailing position 1.7 m back when space is tight. In trail mode replay the lead's safe path, including jumps and ramps, by distance. Look ahead before leaving formation. Do not let the partner walk through a blocked lane.
- Swap the character identities at a clear stretch using a quick crossover animation. Keep the logical lead path fixed. Disable swaps in the air, on a ramp, during rescue and near obstacles. Never swap automatically on a hit.
- On a full Link meter the friends briefly clasp hands on the next safe straight. If a rescue triggers, show the partner catching the lead's hand and pulling them upright. Use the poses from Sheet 04.

## Movement and scale

Use meters, seconds and a fixed 60 Hz simulation. World up is +Y, forward is −Z, right is +X. Track distance increases forward. Keep collision in track-local coordinates through bends. Center the road at x = 0. Lane centers are −2.4, 0 and +2.4 m, total road width 7.2 m. Start at 8 m/s and add 0.5 m/s per 200 m, capped at 16 m/s.

| Parameter | Starting value |
|---|---|
| Standing runner | Height 1.55 m, collision box 0.64 wide × 1.42 high × 0.58 deep |
| Sliding runner | 0.64 × 0.60 × 0.90 m, 0.72 s, feet anchored |
| Lane change | 0.20 s smooth interpolation, clamp to outer lanes, queue at most one move |
| Jump | Initial vertical speed 9 m/s, gravity 30 m/s², apex 1.35 m, 0.60 s level flight |
| Input forgiveness | Buffer jump 0.12 s before landing, allow 0.08 s after leaving an edge |
| Camera | Start 5.8 m behind and 3.1 m above track, aim 5 m ahead, 53° vertical field of view |

Permit lane changes in air. No double jump. A slide requires ground contact. Delay standing up until head clearance is safe. Test camera framing in portrait and landscape. Pull back in portrait until all three lanes are readable. Keep the camera near road center with mild lateral follow.

### Collision guide

Dimensions below are **width × height × depth** in meters. Use simple collision shapes separate from visual meshes. Test swept movement between frames. Check coin collection and damage only once per object.

| Object | Proposed shape | Rule |
|---|---|---|
| Bamboo hurdle / crates | 1.9 × 0.72 × 0.25 / 1.8 × 0.85 × 0.8 | Jump or dodge |
| Noren / banner | 2.2 × 1.1 × 0.25, lower edge 0.86 above road | Slide or dodge |
| Vending dolly | 1.3 × 2.0 × 1.0 | Move to another lane |
| Truck | 1.9 × 1.95 × 3.4, bed top 0.85 | Split bed and cab colliders. Keep cab solid |
| Ramp | 1.85 wide, 4 long, rises 0.85 | Sample linear surface height. Enter from low end |
| Festival float | 2.1 × 2.65 × 3.1 | Flat walkable roof reachable by connected uphill planks |
| Scooter / van | 0.9 × 1.5 × 1.8 / 1.9 × 2.0 × 3.6 | Telegraph moving blockers before entry |
| Daruma | Radius 0.38 | Jump or dodge. Play rolling and recovery poses |
| Coin / other pickup | Trigger radius 0.42 / 0.55 | Place center 0.9 above path, follow ramp height |

Provide a safe exit from the truck. In the introductory row give the cab a clear jump cue before the ramp crest and leave the neighboring lane open. A jump from the bed must clear the cab at every speed. Use multiples of the ramp module for taller platforms. Use continuous invisible slopes beneath stairs. Keep decorative posts, shops and trees outside the playable width.

## Chase, reward and recovery

Start with two steps of safety. At two, the Sumi stays low. At one, it surges after the runner. At zero, it engulfs the pair. Each unprotected collision costs one step, triggers a stumble, and grants 1.25 s of damage immunity. Move the player to a validated safe surface after impact. Recover one step after 120 clean meters, capped at two. Reset that interval on a hit.

Collect 20 coins to fill Kindred Link. At full charge, reserve one automatic rescue. On an otherwise fatal hit, consume the charge, restore one step and give 2 s of protection. A carried shield absorbs a hit before Link. Without a rescue, play the wipeout and freeze distance before showing results. Retry resets the run, never the local record.

| Reward | Behavior |
|---|---|
| Sakura coin | +1 coin and +1 Link progress, capped at 20 |
| Omamori | One-hit shield, maximum one. Show shield-break effect when consumed |
| Holo card | +100 points and a brief foil flash |
| Festival lantern | Carry one from the start. Deliver at shrine for +500 and take a fresh lantern |
| Koi glider | Fly above hazards for 5 s. Reserve a safe landing corridor |
| Spring geta | Multiply jump impulse by 1.25 for 6 s |
| Lucky paw | Pull coins within 3 m for 7 s. Never double count |
| Foil burst | Clear breakable crates and Daruma in the next 18 m. Preserve all landing surfaces |

Glider and geta are mutually exclusive. The latest replaces the other, with safe landing when flight ends. Duplicate timed powers refresh duration. Pause all timers when paused. Score = whole meters + 10 × coins + 100 × cards + 500 × deliveries. Track best score locally and continue if storage is unavailable.

## District loop and fairness

Each district lasts ten 30 m chunks. Use the final chunk for a safe transition. Complete one delivery every 1,200 m, then loop. Speed carries forward. Use a seeded random generator so bugs can be replayed.

| Distance within lap | District | Gameplay |
|---|---|---|
| 0–300 m | Shopping | Golden-hour arcade, storefronts, lanterns and alternating low hurdles |
| 300–600 m | Zen Garden | Stone lanes, red bridges, koi and jump timing. Keep all three lanes open across bridges |
| 600–900 m | Mountain | Moonlit bends, reflectors and parked tuners. Keep exits visible around curves |
| 900–1,200 m | Shrine | Torii, foxfire, stairs and shrine approach. Clear the final stretch for delivery |

Keep the tutorial arrangement only on the first lap. Generate at least 90 m ahead, recycle behind the camera. Space decisions by at least 1.4 s at current speed and show each hazard at least 2 s before contact. Treat a ramp and its platform as one designed sequence. Validate possible lane transitions, jump and slide timing, and recovery across chunk boundaries without assuming a power-up. Always retain a traversable path. Replace invalid patterns with a clear straight. Use trains as background scenery until crossing logic is tested.

## Presentation and feedback

Sheet 19 defines the rear camera, separation, golden-hour light and three-lane readability. Keep the screen center clear. Use a compact distance and score display, coin counter, Link gauge, active power timer and pause button in safe areas. Show distance, score breakdown, best score and retry after a run. Use a subtle coin chime, a distinct warning before impact and a rescue cue. Pair sounds with visual cues. Offer mute. Reduced motion removes shake, flashes and dense particles.

### Reference index

Open the originals below for modeling. Use Sheet 01 for color and materials, 02–03 for clothing details, 18 for relative proportions and 19 for composition. Where they differ, preserve gameplay clearance over apparent image scale.

- [01 Style Key](references/01-Style-Key.png)
- [02 Runner A](references/02-Runner-A.png)
- [03 Runner B](references/03-Runner-B.png)
- [04 Runner Poses](references/04-Runner-Poses.png)
- [05 Town Surroundings](references/05-Town-Surroundings.png)
- [06 Street Infrastructure](references/06-Street-Infrastructure.png)
- [07 Vehicles and Traffic](references/07-Vehicles-and-Traffic.png)
- [08 Obstacles and Ramps](references/08-Obstacles-and-Ramps.png)
- [09 Pickups and Power Ups](references/09-Pickups-and-Power-Ups.png)
- [10 Daruma Collection](references/10-Daruma-Collection.png)
- [11 The Sumi](references/11-The-Sumi.png)
- [12 Character Expressions](references/12-Character-Expressions.png)
- [13 Shopping District](references/13-Shopping-District.png)
- [14 Zen Garden](references/14-Zen-Garden.png)
- [15 Mountain Night Road](references/15-Mountain-Night-Road.png)
- [16 Shrine District](references/16-Shrine-District.png)
- [17 Nature and Effects](references/17-Nature-and-Effects.png)
- [18 Scale Check](references/18-Scale-Check.png)
- [19 Gameplay Preview](references/19-Gameplay-Preview.png)

### Material guide

Use chunky beveled silhouettes, three-tone cel shading, fine ink outlines and faint matte paper grain. Reserve gloss for the Sumi and pearlescence for foil. Keep distant details simple. Use the sakura shield if accurate badge artwork is unavailable. Leave prop signs blank.

| Role | Hex |
|---|---|
| Ink and soft ink | #1A1A1A, #3D3D3D |
| Cream, white, warm line grey | #FBF7F3, #FFFFFF, #E8E1DA |
| Sakura, pale and dark | #E8899A, #F7CDD3, #C9677A |
| Moss | #6F7F5C |
| Gold rewards | #C6A15B |
| Hanko stamps, torii and Daruma | #B83A32 |

Natural skin, hair and wood tones supplement this palette. Use an upper-left key light in model previews. Shift to sunset or moonlight in play while preserving silhouette contrast.
