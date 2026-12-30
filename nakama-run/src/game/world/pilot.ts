// A look-ahead pilot for tests and the development autoplay. Never shown in normal play.
import { TRACK, laneX } from '../config';
import type { Action, Body } from '../sim/body';
import type { Sim } from '../sim/sim';
import { search } from './routes';
export class Pilot {
  private n = 0;
  constructor(private greed = 0.6) {}
  act(sim: Sim): Action {
    if (this.n++ % 7 || sim.phase !== 'run' || sim.rescueT > 0) return ''; const b = sim.body;
    const goods = sim.track.pickups.filter((p) => !p.got && !p.pull && p.s > b.s && p.s < b.s + 34), bonus = (a: Body, c: Body) => { let g = 0; for (const p of goods) if (p.s >= a.s && p.s < c.s && Math.abs(p.x - c.x) < 0.7 && Math.abs(p.y - c.y - 0.9) < 0.9) g += p.kind === 'coin' ? 1 : 5; return g * this.greed; };
    if (sim.power.koi > 0) { const p = goods.find((q) => q.sky && q.s > b.s + 1.5); if (!p) return ''; const l = Math.round(p.x / laneX(1)); return l < b.lane ? 'L' : l > b.lane ? 'R' : ''; }
    const jump = sim.power.geta > 0 ? 1.25 : 1; return search([b], sim.near, b.s + Math.min(TRACK.ahead - 60, sim.speed * 2.4), (s) => sim.speedFn(s), bonus, jump).first;
  }
}
