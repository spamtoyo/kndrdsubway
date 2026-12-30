import { describe, expect, it } from 'vitest';
import { DISTRICTS, TRACK, speedAt } from '../src/game/config';
import { Track } from '../src/game/world/generator';
import { sweepOf } from '../src/game/sim/objects';
const SPEEDS: [string, (s: number) => number][] = [['minimum 8 m/s', () => 8], ['maximum 16 m/s', () => 16], ['normal ramp', speedAt]];
const SEEDS = Array.from({ length: 24 }, (_, i) => i + 1);
describe.each(SPEEDS)('generated track at %s', (_n, speed) => {
  it('spaces decisions, keeps transitions and bridges clear, and rarely rejects', () => {
    let pats = 0, rej = 0;
    for (const seed of SEEDS) { const t = new Track(seed, speed); t.extend(2600); pats += t.patterns; rej += t.rejected;
      for (let i = 1; i < t.decisions.length; i++) { const a = t.decisions[i - 1]!, b = t.decisions[i]!, sec = (b.s - a.end) / speed(b.s); expect(sec, `seed ${seed} at ${b.s | 0}`).toBeGreaterThanOrEqual(TRACK.minDecision - 0.01); }
      for (const o of t.obstacles) { const near = o.s - sweepOf(o.shape), m = near % TRACK.district, tag = `seed ${seed} ${o.kind} at ${o.s | 0}`; expect(m < TRACK.district - TRACK.chunk || o.s < 75, tag).toBe(true); for (const [a, b] of DISTRICTS[Math.floor(near / 300) % 4]!.open || []) expect(near + o.shape.len < Math.floor(near / 300) * 300 + a || m > b - 0.5 || m + o.shape.len < a, tag).toBe(true); } }
    expect(rej / (pats + rej)).toBeLessThan(0.05);
  });
  it('shows moving hazards at least 2 s before contact', () => { for (const k of ['scooter', 'van', 'daruma'] as const) { const t = new Track(1, speed), o = t.add(k, 0, 1000), m = o.shape.move!; expect((m.wake - sweepOf(o.shape)) / speed(1000)).toBeGreaterThanOrEqual(k === 'daruma' ? 1.99 : TRACK.minSight); } });
});
