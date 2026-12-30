import { expect, it } from 'vitest';
import { Sim } from '../src/game/sim/sim';
import { pilot } from './helpers';
it('a long run keeps a bounded number of objects', () => { const s = new Sim({ seed: 3, speed: () => 16 }); let most = 0; pilot(s, 6000, (q) => { most = Math.max(most, q.track.obstacles.length + q.track.pickups.length); }); expect(s.hits).toBe(0); expect(most).toBeLessThan(260); expect(s.deliveries).toBe(5); });
