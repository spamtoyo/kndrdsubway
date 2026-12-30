import { expect, it } from 'vitest';
import { RUNNER, laneX, speedAt } from '../src/game/config';
import { frontOf } from '../src/game/sim/objects';
import { Sim } from '../src/game/sim/sim';
import { pilot } from './helpers';
it('the partner never passes through anything', () => {
  const bad: string[] = []; let ticks = 0, side = 0;
  for (let seed = 1; seed <= 10; seed++) pilot(new Sim({ seed, speed: seed % 2 ? speedAt : () => 13 }), 1200, (s) => { const p = s.partner; ticks++; if (p.mode === 'side') side++;
    for (const o of s.near) { if (o.dead || Math.abs(p.x - laneX(o.lane)) >= RUNNER.halfW + o.shape.halfW - 0.12) continue; const f = frontOf(o, s.body.s); for (const q of o.shape.parts) { if (p.s + 0.2 <= f + q.z0 || p.s - 0.2 >= f + q.z1) continue; const top = q.rise !== undefined ? q.rise * Math.min(1, Math.max(0, (p.s - f) / (q.z1 - q.z0))) : q.y1, head = p.y + (p.slide ? RUNNER.slideH : RUNNER.tall); if (p.y < top - 0.32 && head > q.y0 + 0.05) bad.push(`seed ${seed} ${o.kind} at ${p.s.toFixed(1)} m (${p.mode} w${p.w.toFixed(2)})`); } } });
  expect(bad.slice(0, 12)).toEqual([]); expect(side / ticks).toBeGreaterThan(0.45);
});
