# KNDRD: Nakama Run (仲間ラン)

An endless 3D runner through a Japanese hill town in cherry blossom season. Two friends race a festival lantern to the shrine before the Sumi, a wave of living brush ink, washes the colour out of the streets. **You never run alone.**

Everything you see and hear is made in code: no image, model or audio files. three.js is vendored, so there is nothing to build.

## Play it

ES modules need a web server, so opening `index.html` from disk will not work.

```bash
npm start
```

Then open http://localhost:5173. Any static host works too: upload the folder as it is.

| | Keyboard | Touch |
|---|---|---|
| Change lane | ← → or A D | swipe left / right |
| Jump | ↑ or W | swipe up |
| Slide, or drop fast in mid-air | ↓ or S | swipe down |
| Kindred Link (five petals full) | E | tap the blossom |
| Daruma (takes one crash) | Space | double tap |
| Pause | Esc or P | pause button |

URL options: `?demo=1` plays by itself for recordings, on a throwaway wallet, so your save is safe. `?seed=123` replays a track. They combine. `#demo` also works where a host strips the query.

## File map

```
index.html            page shell and fonts
css/style.css         layout and motion (colours come from brand.js)
src/data/             ← remix here
  brand.js            name, logo, colours, type, every on-screen word
  tuning.js           speeds, jump, sizes, timers, bond rates
  catalog.js          crew looks, power-ups, daruma finishes, 18 cards, prices
  missions.js         stamp cards and their rewards
  fixtures.js         starting wallet and the crew board
  districts.js        world colours, scenery and obstacle mix, in running order
src/core/             seeded random, saving
src/game/             the rules, with no drawing code
  track.js            seeded generator   body.js   runner physics
  sim.js              one run, 60 Hz     autopilot.js  looks ahead on copies of the runner
src/render/           toon shader, props, characters, world, effects, camera
src/audio/audio.js    music and sound effects, all WebAudio
src/ui/               HUD, screens, card art
src/input.js          keys, swipe, taps
src/main.js           flow between screens and the main loop
tests/sim.test.mjs    npm test: fairness, autopilot, saving
vendor/               three.js r186 (MIT), minified
```

## Remix ideas

- **New brand:** edit `COLORS`, `LOGO_SVG` and `WORDS` in `brand.js`. The hoodie badge and signs redraw themselves.
- **Your own logo SVG:** paste it into `LOGO_SVG`. Convert text to outlines first, because it is also used as a texture.
- **New friend:** add an entry to `CREW` in `catalog.js`. Hair: `tufts pony puff bob`. Hats: `bucket cap headband`. Tops: `hoodie bomber`.
- **Snowy town:** change `sky`, `mist` and `ground` in `districts.js`, and the petal colours in `fx.js`.
- **Gentler game:** lower `speed.cap` and raise `track.reactHard` in `tuning.js`.
- **New obstacle:** add its size to `KINDS` in `track.js`, its model to `props.js`, then its name to a district's `tall`, `low` or `bar` mix.

## Notes

- Progress is kept in the browser's localStorage. If storage is blocked the game still plays, without saving.
- The crew board is sample data; nothing is sent anywhere.
- `prefers-reduced-motion` turns off camera shake and speed lines and thins the petals.
- Resolution drops by itself if a device cannot hold its frame rate.
