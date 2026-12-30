// Route search over real runner physics: proves a stretch can be passed, and drives the test pilot.
import { TICK } from '../config';
import { changing, newOut, stepBody, type Action, type Body } from '../sim/body';
import { frontOf, type Obstacle } from '../sim/objects';
const STEP = 7;
const key = (b: Body) => ((b.lane + 1) * 7 + Math.round(b.x) + 3) * 100000 + Math.round(b.y * 4) * 1000 + (b.grounded ? 0 : Math.round(b.vy / 2) + 12) * 10 + (b.slideT > 0 ? Math.ceil(b.slideT * 5) : 0);
interface Node { b: Body; mask: number; first: Action; cost: number }
const NOM = { fly: false, immune: false, jump: 1 };
/** Moves worth trying: a jump or slide only when something ahead in this lane calls for one. */
function moves(b: Body, obs: readonly Obstacle[], v: number): Action[] {
  const a: Action[] = ['']; if (!changing(b)) { if (b.lane > -1) a.push('L'); if (b.lane < 1) a.push('R'); }
  let up = false, down = false;
  for (const o of obs) { if (o.dead || o.lane !== b.lane) continue; const f = frontOf(o, b.s), d = f - b.s; if (d > v * 0.75 || d + o.shape.len < -0.3) continue; if (o.shape.cls === 'bar') down = true; else if (o.shape.cls === 'low') up = true; else if (o.kind === 'truck' && b.y > 0.3) up = true; }
  if (up && (b.grounded || b.vy < -4)) a.push('U'); if (down && b.slideT < 0.3 && (b.grounded || b.vy < -4)) a.push('D'); return a;
}
/** Which start bodies can reach `to` standing on the road without a hit? Returns a bit per start, plus the cheapest first move. */
export function search(...a: Parameters<typeof searchSteps>): Found { const g = searchSteps(...a); for (;;) { const r = g.next(); if (r.done) return r.value; } }
export interface Found { mask: number; first: Action; best: Body | null }
/** The same search, pausing after each level so a caller can spread it over several frames. */
export function* searchSteps(starts: Body[], all: readonly Obstacle[], to: number, speed: (s: number) => number, bonus?: (a: Body, b: Body) => number, jump = 1): Generator<void, Found, void> {
  let level: Node[] = starts.map((b, i) => ({ b: { ...b }, mask: 1 << i, first: '' as Action, cost: 0 })), done = 0, best: Node | null = null, deep: Node | null = null; const out = newOut(), mods = { ...NOM, jump };
  const obs = all.filter((o) => !o.dead && o.s < to + 50 && (o.shape.move || o.s < to + 6));
  for (let depth = 0; level.length && depth < 150; depth++) {
    const next = new Map<number, Node>();
    for (const n of level) for (const a of moves(n.b, obs, speed(n.b.s))) {
      const b = { ...n.b }; let ok = true;
      for (let t = 0; t < STEP; t++) { stepBody(b, t ? '' : a, obs, speed(b.s), TICK, mods, out); if (out.hit) { ok = false; break; } }
      if (!ok) continue;
      const cost = n.cost + (a ? 1 : 0) + Math.abs(b.lane) * 0.01 - (bonus ? bonus(n.b, b) : 0), first = depth ? n.first : a;
      if (b.s >= to && b.grounded && (b.y < 0.05 || b.s > to + 18)) { done |= n.mask; if (!best || cost < best.cost) best = { b, mask: n.mask, first, cost }; continue; }
      const k = key(b), old = next.get(k); if (!old) next.set(k, { b, mask: n.mask, first, cost }); else { old.mask |= n.mask; if (cost < old.cost) { old.b = b; old.first = first; old.cost = cost; } }
    }
    yield; level = [...next.values()]; if (level.length) deep = level.reduce((p, q) => (q.cost < p.cost ? q : p));
  }
  const pick = best || deep; return { mask: done, first: pick ? pick.first : '', best: best ? best.b : null };
}
