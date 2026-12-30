// Seeded, endless track. Each pattern keeps an open answer by construction, then is proved with the route search
// from all three lanes. A pattern that fails is replaced with a clear straight.
import { DISTRICTS, POWER, RUNNER, TRACK, districtAt, laneX, speedAt } from '../config';
import { clamp, lerp, rng, type Rng } from '../rng';
import { newBody } from '../sim/body';
import { SHAPES, frontOf, sweepOf, type Kind, type Obstacle, type Pickup, type PickupKind } from '../sim/objects';
import { searchSteps } from './routes';
const LANES = [-1, 0, 1];
export class Track {
  obstacles: Obstacle[] = []; pickups: Pickup[] = []; r: Rng; id = 1; cursor = 0; open = 0; rejected = 0; patterns = 0;
  /** start distance of every hazard decision, for tests */ decisions: { s: number; end: number; type: string }[] = [];
  private nextPower = 150; private nextCard = 210; private lastPower = ''; reserves: [number, number][] = [];
  constructor(readonly seed: number, readonly speed: (s: number) => number = speedAt, readonly start = 0) {
    this.r = rng(seed * 7919 + 13);
    if (start > 0) { this.cursor = start + 34; this.nextPower = start + 60; this.nextCard = start + 120; } else this.opening();
  }
  add(kind: Kind, lane: number, s: number): Obstacle { const o: Obstacle = { id: this.id++, kind, shape: SHAPES[kind], lane, s, v: this.r(), dead: false, struck: 0, warned: false, passed: false }; this.obstacles.push(o); return o; }
  pick(kind: PickupKind, s: number, x: number, y = 0.9, sky = false) { this.pickups.push({ id: this.id++, kind, s, x, y, got: false, sky, pull: 0 }); }
  coins(lane: number, a: number, b: number, h: (s: number) => number = () => 0, step = 2) { for (let s = a; s <= b + 1e-6; s += step) this.pick('coin', s, laneX(lane), 0.9 + h(s)); }

  /** The Sheet 19 choice: hurdle left, coins centre, truck ramp right. First lap only. */
  private opening() {
    this.add('hurdle', -1, 48); this.coins(0, 32, 66); this.add('ramp', 1, 48); this.add('truck', 1, 52);
    this.coins(1, 49, 53, (s) => Math.min(0.85, ((s - 48) / 4) * 0.85)); this.decisions.push({ s: 48, end: 55.4, type: 'opening' }); this.cursor = 78; this.open = 0;
  }
  gap(s: number) { const v = this.speed(s); return v * lerp(TRACK.gapSlow, TRACK.gapFast, clamp((v - 8) / 8)); }
  private job: Generator<void, void, void> | null = null;
  /** Finish the track up to `to` now. */
  extend(to: number) { while (this.job || this.cursor < to) this.work(1e9); }
  /** Advance the next pattern by a few steps. The result does not depend on how the work is sliced. */
  work(steps: number) { this.job ||= this.next(); while (steps-- > 0) if (this.job.next().done) { this.job = null; this.obstacles.sort((a, b) => a.s - b.s); this.pickups.sort((a, b) => a.s - b.s); return; } }
  prune(before: number) { const cut = <T extends { s: number }>(a: T[]) => { let i = 0; while (i < a.length && a[i]!.s < before) i++; if (i) a.splice(0, i); }; cut(this.obstacles); cut(this.pickups); while (this.decisions.length && this.decisions[0]!.end < before) this.decisions.shift(); this.reserves = this.reserves.filter((r) => r[1] > before); }

  /** If [a, b] touches a stretch that must stay clear, returns where that stretch ends. */
  private blocked(a: number, b: number): number {
    const L = TRACK.district, k0 = Math.floor(a / L), k1 = Math.floor(b / L); let e = 0;
    for (let k = k0; k <= k1; k++) { const o = k * L, z: [number, number][] = [[L - TRACK.chunk, L + 5], [-TRACK.chunk, 5], ...(DISTRICTS[k % 4]!.open || [])]; for (const [p, q] of z) if (a < o + q && b > o + p) e = Math.max(e, o + q); }
    for (const [p, q] of this.reserves) if (a < q && b > p) e = Math.max(e, q);
    return e;
  }
  private *next(): Generator<void, void, void> {
    const s = this.cursor, D = DISTRICTS[districtAt(s)]!, type = this.r.weighted(D.mix), v = this.speed(s), id0 = this.id, open0 = this.open;
    const plan = this.build(type, s, D.low as Kind[], D.bar as Kind[], v), clearTo = this.blocked(s - 1, plan.end + 1);
    const undo = () => { this.obstacles = this.obstacles.filter((o) => o.id < id0); this.pickups = this.pickups.filter((p) => p.id < id0); }; // by id: old ones may be pruned meanwhile
    if (clearTo) { undo(); this.open = open0; this.straight(s, clearTo + 1); return; }
    const from = s - v * 1.15, near = this.obstacles.filter((o) => o.s + o.shape.len > from - 2), starts = LANES.map((l) => newBody(l, from));
    const found = yield* searchSteps(starts, near, plan.end + v * 0.25, this.speed); if (found.mask !== 7) { undo(); this.rejected++; this.straight(s, s + 12); return; }
    this.patterns++; this.decisions.push({ s, end: plan.end, type });
    const g = this.gap(plan.end); this.extras(plan.end + g * 0.42); this.cursor = plan.end + g;
  }
  private straight(a: number, b: number) { const e = Math.min(b, a + 40); if (e - a > 8) this.coins(this.open, a + 2, e - 2); this.extras(a + 1); this.cursor = Math.max(b, a + 1); }

  private build(type: string, s: number, low: Kind[], bar: Kind[], v: number): { end: number } {
    const r = this.r, prev = this.open, path = (this.open = r.chance(0.3) ? prev : r.pick(LANES.filter((l) => Math.abs(l - prev) === 1))), rest = LANES.filter((l) => l !== path);
    const arc = (lane: number, mid: number) => { const air = (2 * RUNNER.jumpV) / RUNNER.gravity, half = (air / 2) * v; for (let i = -2; i <= 2; i++) { const t = air / 2 + (i * 0.4 * half) / v; this.pick('coin', mid + i * 0.4 * half, laneX(lane), 0.9 + RUNNER.jumpV * t - 0.5 * RUNNER.gravity * t * t); } };
    switch (type) {
      case 'low': { const n = r.chance(0.55) ? 1 : 2; for (const l of rest.slice(0, n)) this.add(r.pick(low), l, s); if (r.chance(0.45)) { const o = this.add(r.pick(low), path, s); arc(path, s + o.shape.len / 2); } else this.coins(path, s - 4, s + 4); return { end: s + 1 }; }
      case 'bar': { const k = r.pick(bar), all = r.chance(0.4); this.add(k, path, s); for (const l of rest) if (all || r.chance(0.5)) this.add(r.chance(0.7) ? k : r.pick(low), l, s); this.coins(path, s - 4, s + 4, () => -0.45); return { end: s + 1 }; }
      case 'wall': { for (const l of rest) this.add('dolly', l, s); this.coins(path, s - 4, s + 4); return { end: s + 1 }; }
      case 'tuner': { const n = r.chance(0.65) ? 2 : 1; for (const l of rest.slice(0, n)) this.add('tuner', l, s + (r.chance(0.5) ? 0 : 1.2)); this.coins(path, s - 3, s + 6); return { end: s + 5 }; }
      case 'truck': { // one designed sequence: ramp, bed, cab cue, landing. A neighbour always stays open.
        const side = r.pick(rest), other = rest.find((l) => l !== side)!; this.add('ramp', side, s); this.add('truck', side, s + 4); this.coins(side, s + 1, s + 5, (q) => Math.min(0.85, ((q - s) / 4) * 0.85));
        if (r.chance(0.6)) this.add(r.pick(low), other, s + 3); this.coins(path, s, s + 8); return { end: s + 7.4 + v * 0.25 }; }
      case 'float': { const side = r.pick(rest), other = rest.find((l) => l !== side)!, L = SHAPES.planks.len, F = SHAPES.float.len, n = r.chance(0.5) ? 2 : 1, top = 2.55; this.add('planks', side, s); for (let i = 0; i < n; i++) this.add('float', side, s + L + i * F); const e = s + L + n * F;
        this.coins(side, s + 2, e - 0.6, (q) => Math.min(top, ((q - s) / L) * top)); if (r.chance(0.6)) this.add(r.pick(low), other, s + 6); this.coins(path, s + 2, s + 10); return { end: e + v * 0.42 }; }
      case 'traffic': { const k: Kind = r.chance(0.5) ? 'scooter' : 'van', sw = sweepOf(SHAPES[k]), at = s + sw; this.add(k, rest[0]!, at); if (r.chance(0.35)) this.add('scooter', rest[1]!, at + 2.5); this.coins(path, s - 2, s + 8); return { end: at + 4.5 }; }
      default: { const sw = sweepOf(SHAPES.daruma), n = r.chance(0.5) ? 2 : 1; for (const l of (r.chance(0.35) ? [path, rest[0]!] : rest).slice(0, n)) this.add('daruma', l, s + sw + r.range(0, 1.5)); this.coins(path, s, s + 8); return { end: s + sw + 2.5 }; }
    }
  }
  /** Power-ups, shields and cards sit in the breathing space after a pattern, in the open lane. */
  private extras(s: number) {
    const x = laneX(this.open), room = () => { this.pickups = this.pickups.filter((p) => p.kind !== 'coin' || p.sky || Math.abs(p.s - s) >= 1.6 || Math.abs(p.x - x) > 0.5); };
    if (s > this.nextCard) { room(); this.pick('card', s, x); this.nextCard = s + this.r.range(200, 330); return; }
    if (s < this.nextPower) return;
    let k: string; do k = this.r.weighted({ omamori: 2, koi: 2, geta: 1.6, paw: 2, foil: 1.5 }); while (k === this.lastPower);
    if (k === 'koi') { // keep the place where the flight ends free of hazards
      let a = s; for (let t = 0; t < POWER.koi; t += 0.05) a += this.speed(a) * 0.05; const v = this.speed(a); this.reserves.push([a - 5, a + v * 1.6], [s - 1, s + this.speed(s) * 0.75]);
      let l = this.open, q = s + 9; while (q < a - 6) { const hold = Math.min(a - 6, q + this.r.range(8, 13)); for (; q < hold; q += 2.4) this.pick('coin', q, laneX(l), POWER.glideY + 0.9, true); l = this.r.pick(LANES.filter((n) => Math.abs(n - l) === 1)); q += 1; }
    }
    this.lastPower = k; room(); this.pick(k as PickupKind, s, x); this.nextPower = s + this.r.range(110, 190);
  }
  /** Is a lane free of anything the runner could hit at road level between a and b? */
  laneClear(lane: number, a: number, b: number, runnerS: number, solidOnly = false): boolean {
    for (const o of this.obstacles) { if (o.lane !== lane || o.dead || (solidOnly && o.shape.cls !== 'solid' && o.shape.cls !== 'slope')) continue; const f = frontOf(o, runnerS), reach = o.shape.move ? Math.min(f, o.s - sweepOf(o.shape) - 1) : f; if (reach < b && f + o.shape.len > a) return false; }
    return true;
  }
}
