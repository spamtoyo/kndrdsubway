import { describe, expect, it } from 'vitest';
import { speedAt } from '../src/game/config';
import { Sim } from '../src/game/sim/sim';
import { pilot } from './helpers';
describe.each([['minimum', () => 8, 8], ['maximum', () => 16, 16], ['normal', speedAt, 12]] as const)('full circuits at %s speed', (_n, speed, count) => {
  it('can be run through all four districts without a hit or a power-up being needed', () => {
    const lost: string[] = [];
    for (let seed = 1; seed <= count; seed++) { const s = new Sim({ seed, speed, lead: seed % 2 ? 'a' : 'b' }); pilot(s, 1260); if (s.hits || s.phase !== 'run' || s.deliveries !== 1) lost.push(`seed ${seed}: ${s.hits} hits, stopped at ${s.body.s | 0} m, ${s.deliveries} deliveries`); }
    expect(lost).toEqual([]);
  });
});
