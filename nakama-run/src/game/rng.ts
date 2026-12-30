export interface Rng { (): number; range(a: number, b: number): number; pick<T>(a: readonly T[]): T; chance(p: number): boolean; weighted(o: Record<string, number>): string }
export function rng(seed: number): Rng {
  let a = seed >>> 0;
  const r = (() => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }) as Rng;
  r.range = (lo, hi) => lo + (hi - lo) * r();
  r.pick = (l) => l[Math.floor(r() * l.length)]!;
  r.chance = (p) => r() < p;
  r.weighted = (o) => { const e = Object.entries(o); let t = e.reduce((n, [, w]) => n + w, 0) * r(); for (const [k, w] of e) if ((t -= w) < 0) return k; return e[0]![0]; };
  return r;
}
export function hash(a: number, b = 0, c = 0) { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const damp = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);
export const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
