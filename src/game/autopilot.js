// AUTOPILOT — plays by looking ahead: it copies the runner, tries input sequences on the copy, keeps the best few
// at every step (a beam search), then commits to the first move of the winner.
import { stepBody, newBody, copyBody } from './body.js';
import { speedAt, laneX, T } from '../data/tuning.js';
import { DT } from './sim.js';
const ACTS = ['', 'L', 'R', 'U', 'D'], TICKS = 9, DEPTH = 11, BEAM = 14;
export class Autopilot {
  constructor() { this.tick = 0; this.out = {}; this.items = []; this.plan = ''; this.linkWait = 0; }
  // Returns the action for this simulation tick and may trigger link/daruma on the sim.
  act(sim) {
    if (sim.phase !== 'run') return '';
    if (sim.bond >= T.bond.petals) { if (++this.linkWait > 50) { sim.link(); this.linkWait = 0; } }
    if (sim.darumaCount > 0 && sim.darumaT <= 0 && sim.b.s > 700 && sim.sumi < T.sumi.danger) sim.daruma();
    if (this.tick++ % TICKS) return '';
    return this.search(sim);
  }
  search(sim) {
    const b0 = sim.b, v0 = speedAt(b0.s), reach = v0 * DEPTH * TICKS * DT + 14, items = this.items; items.length = 0;
    for (const it of sim.track.items) { if (it.s < b0.s - 18) continue; if (it.s > b0.s + reach + 10) break; if (!it.dead) items.push(it); }
    const goods = []; for (const c of sim.track.coins) { if (c.s < b0.s) continue; if (c.s > b0.s + reach) break; if (!c.got && !c.pull) goods.push(c); }
    for (const q of sim.track.picks) if (!q.got && q.s > b0.s && q.s < b0.s + reach) goods.push({ s: q.s, x: laneX(q.lane), y: q.y, w: 14 });
    goods.sort((a, b) => a.s - b.s);
    let beam = [{ b: copyBody(b0, newBody()), v: 0, first: '', koi: sim.pow.koi, geta: sim.pow.geta, inv: sim.inv }], deepest = beam[0];
    for (let d = 0; d < DEPTH; d++) {
      const next = new Map();
      for (const n of beam) for (const a of ACTS) {
        if (a === 'L' && n.b.lane === -1 || a === 'R' && n.b.lane === 1 || (n.koi > 0 && (a === 'U' || a === 'D')) || (a === 'U' && !n.b.grounded && n.b.vy > -4) || (a === 'D' && n.b.slide > 0.3)) continue;
        const c = { b: copyBody(n.b, newBody()), v: n.v - (a ? (a === 'U' || a === 'D' ? 0.9 : 0.55) : 0), first: d ? n.first : a, koi: n.koi, geta: n.geta, inv: n.inv };
        let dead = false; const m = {};
        for (let t = 0; t < TICKS; t++) {
          m.fly = c.koi > 0; m.geta = c.geta > 0; const wasFly = m.fly; c.koi -= DT; c.geta -= DT; c.inv -= DT; if (wasFly && c.koi <= 0) c.inv = 0.7;
          const o = stepBody(c.b, t ? '' : a, items, speedAt(c.b.s) * (sim.linkT > 0 ? 1.06 : 1), DT, m, this.out);
          if (o.hit && c.inv <= 0) { if (o.side || o.hit.kind === 'cat') { c.v -= 60; dead = dead || sim.sumi < T.sumi.danger; c.b.ignore = o.hit.id; } else dead = true; if (dead) break; }
        }
        for (const g of goods) { if (g.s < n.b.s) continue; if (g.s >= c.b.s) break; const f = (g.s - n.b.s) / (c.b.s - n.b.s), x = n.b.x + (c.b.x - n.b.x) * Math.min(1, f * 1.2), y = n.b.y + (c.b.y - n.b.y) * f + 0.85; if (Math.abs(g.x - x) < 0.95 && Math.abs(g.y - y) < 1) c.v += g.w || 1; }
        if (dead) continue;
        c.v -= Math.abs(c.b.lane) * 0.04;
        const k = c.b.lane + '|' + Math.round(c.b.y * 2) + '|' + (c.b.slide > 0 ? Math.round(c.b.slide * 8) : 0) + '|' + (c.b.grounded ? 1 : Math.round(c.b.vy / 5) + 9), old = next.get(k);
        if (!old || old.v < c.v) next.set(k, c);
      }
      if (!next.size) break;
      beam = [...next.values()].sort((x, y) => y.v - x.v).slice(0, BEAM); deepest = beam[0];
    }
    return deepest.first;
  }
}
