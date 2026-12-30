// TUNING — every number that changes how the game feels. Units: metres, seconds.
export const T = {
  hz: 60,
  lane: { w: 2.15, change: 0.15 },
  speed: { start: 13, cap: 27, ramp: 1900 },          // eased by distance, never exceeds cap
  body: { halfLen: 0.35, halfW: 0.42, tall: 1.62, low: 0.78 },
  jump: { v: 11.6, gravity: 34, drop: -27, buffer: 0.15 },
  geta: { v: 17.6 },                                   // jump speed while Spring Geta is on
  slide: { time: 0.66 },
  glide: { y: 9.2, rise: 3.2, landClear: 1.5 },
  district: { length: 480, gateClear: 14 },
  track: {
    ahead: 190, intro: 46,
    reactEasy: 1.2, reactHard: 0.82, hardAt: 2800,     // seconds of clear road between rows
    powerEvery: [230, 380], cardEvery: [900, 1700],
    oncoming: { wake: 55, ratio: 0.45 },               // starts moving `wake` m away, moves `ratio` m per runner metre
  },
  power: { koi: 6, geta: 9, paw: 9, foil: 9, daruma: 30, perLevel: { koi: 1, geta: 2, paw: 2, foil: 2, daruma: 5 } },
  magnet: { reach: 9, radius: 3.4 },
  bond: { petals: 5, nearMiss: 0.5, clean: 0.22, coinLine: 0.3, coinLineSize: 10, linkTime: 6, drainPerSec: 0 },
  sumi: { rest: 17, surge: 5.2, danger: 12, recover: 1.7, start: 5.5 },
  score: { perMetre: 5, coin: 10, nearMiss: 60, clean: 20, burst: 40 },
  rescue: { time: 5, clearSeconds: 2.0, invuln: 1.8 },
  invulnAfterDaruma: 1.3,
  camera: { back: 6.4, up: 3.5, look: 9, follow: 0.62 },
  pixelRatioCap: 2, petals: 110, petalsReduced: 24,
};
export const speedAt = s => T.speed.cap - (T.speed.cap - T.speed.start) * Math.exp(-Math.max(0, s) / T.speed.ramp);
export const laneX = l => l * T.lane.w;
