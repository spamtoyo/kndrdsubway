// Collision shapes, separate from the art. Offsets run forward (+) from the object's front face.
export type Kind = 'hurdle' | 'crates' | 'noren' | 'banner' | 'dolly' | 'truck' | 'ramp' | 'float' | 'planks' | 'scooter' | 'van' | 'tuner' | 'daruma';
export interface Part { z0: number; z1: number; y0: number; y1: number; /** can be run on */ walk?: boolean; /** height at z1; the part is a slope from 0 */ rise?: number }
export interface Shape { cls: 'low' | 'bar' | 'solid' | 'slope'; halfW: number; len: number; parts: Part[]; /** moves toward the runner: metres per runner metre, once within `wake` */ move?: { ratio: number; wake: number }; breakable?: boolean }
export const SHAPES: Record<Kind, Shape> = {
  hurdle:  { cls: 'low', halfW: 0.95, len: 0.25, parts: [{ z0: 0, z1: 0.25, y0: 0, y1: 0.72 }] },
  crates:  { cls: 'low', halfW: 0.9, len: 0.8, parts: [{ z0: 0, z1: 0.8, y0: 0, y1: 0.85 }], breakable: true },
  noren:   { cls: 'bar', halfW: 1.1, len: 0.25, parts: [{ z0: 0, z1: 0.25, y0: 0.86, y1: 1.96 }] },
  banner:  { cls: 'bar', halfW: 1.1, len: 0.25, parts: [{ z0: 0, z1: 0.25, y0: 0.86, y1: 1.96 }] },
  dolly:   { cls: 'solid', halfW: 0.65, len: 1, parts: [{ z0: 0, z1: 1, y0: 0, y1: 2 }] },
  // Cab collider sits a little inside the 1.95 m art so a jump from the bed clears it at every speed.
  truck:   { cls: 'solid', halfW: 0.95, len: 3.4, parts: [{ z0: 0, z1: 2, y0: 0, y1: 0.85, walk: true }, { z0: 2, z1: 3.25, y0: 0, y1: 1.7, walk: true }] },
  ramp:    { cls: 'slope', halfW: 0.925, len: 4, parts: [{ z0: 0, z1: 4, y0: 0, y1: 0.85, rise: 0.85 }] },
  float:   { cls: 'solid', halfW: 1.05, len: 3.1, parts: [{ z0: 0, z1: 3.1, y0: 0, y1: 2.55, walk: true }] },
  planks:  { cls: 'slope', halfW: 0.925, len: 12, parts: [{ z0: 0, z1: 12, y0: 0, y1: 2.55, rise: 2.55 }] },
  scooter: { cls: 'solid', halfW: 0.45, len: 1.8, parts: [{ z0: 0, z1: 1.8, y0: 0, y1: 1.5 }], move: { ratio: 0.5, wake: 60 } },
  van:     { cls: 'solid', halfW: 0.95, len: 3.6, parts: [{ z0: 0, z1: 3.6, y0: 0, y1: 2 }], move: { ratio: 0.5, wake: 60 } },
  tuner:   { cls: 'solid', halfW: 0.95, len: 3.8, parts: [{ z0: 0, z1: 3.8, y0: 0, y1: 1.3, walk: true }] },
  daruma:  { cls: 'low', halfW: 0.38, len: 0.76, parts: [{ z0: 0, z1: 0.76, y0: 0, y1: 0.76 }], move: { ratio: 0.25, wake: 40 }, breakable: true },
};
export interface Obstacle { id: number; kind: Kind; shape: Shape; lane: number; s: number; /** 0..1 art variation */ v: number; dead: boolean; /** sim time it was struck, for the art */ struck: number; warned: boolean; passed: boolean }
export type PickupKind = 'coin' | 'omamori' | 'card' | 'koi' | 'geta' | 'paw' | 'foil';
export interface Pickup { id: number; kind: PickupKind; s: number; x: number; y: number; got: boolean; sky: boolean; pull: number }
/** Moving objects are a pure function of the runner's distance, so replays and look-ahead agree exactly. */
export const frontOf = (o: Obstacle, runnerS: number) => { const m = o.shape.move; return m ? o.s - m.ratio * Math.max(0, runnerS - (o.s - m.wake)) : o.s; };
export const sweepOf = (sh: Shape) => (sh.move ? (sh.move.ratio / (1 + sh.move.ratio)) * sh.move.wake : 0);
