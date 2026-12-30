import { describe, expect, it } from 'vitest';
import { Sim } from '../src/game/sim/sim';
import { empty, put, run, until } from './helpers';
import type { PickupKind } from '../src/game/sim/objects';
const give = (s: Sim, k: PickupKind, at = s.body.s + 2) => { s.track.pick(k, at, s.body.x); s.track.pickups.sort((a, b) => a.s - b.s); };
const coins = (s: Sim, n: number) => { for (let i = 0; i < n; i++) s.take({ id: 0, kind: 'coin', s: 0, x: 0, y: 0, got: true, sky: false, pull: 0 }); };
describe('the opening', () => {
  const route = (lead: 'a' | 'b', acts: Parameters<typeof until>[2]) => { const s = new Sim({ seed: 1, lead }); until(s, 75, acts); return s; };
  it('is laid out as designed', () => { const s = new Sim({ seed: 9 }), f = (k: string) => s.track.obstacles.find((o) => o.kind === k)!; expect([f('hurdle').lane, f('hurdle').s, f('ramp').lane, f('ramp').s, f('truck').s]).toEqual([-1, 48, 1, 48, 52]); expect(Math.min(...s.track.obstacles.map((o) => o.s))).toBeGreaterThanOrEqual(30); expect(s.track.pickups[0]!.s).toBe(32); expect(s.track.obstacles.filter((o) => o.s > 56 && o.s < 75)).toEqual([]); });
  it('left: jump the hurdle', () => { const s = route('a', [{ at: 45.8, a: 'U' }]); expect(s.hits).toBe(0); expect(s.body.lane).toBe(-1); });
  it('centre: run the coins', () => { const s = route('b', []); expect(s.hits).toBe(0); expect(s.coins).toBe(18); expect(s.link).toBe(18); });
  it('right: ramp, bed, jump the cab, land', () => { const s = route('b', [{ at: 40, a: 'R' }, { at: 52.2, a: 'U' }]); expect(s.hits).toBe(0); expect(s.body.y).toBe(0); expect(s.body.lane).toBe(1); });
  it('right without the jump costs one step, not the run', () => { const s = route('b', [{ at: 40, a: 'R' }]); expect(s.hits).toBe(1); expect(s.phase).toBe('run'); });
});
describe('chase and recovery', () => {
  it('takes one step per hit with 1.25 s of immunity, then ends', () => { const s = empty({ lead: 'b' }); put(s, 'crates', 0, 10); put(s, 'hurdle', 0, 13); put(s, 'crates', 0, 40); until(s, 12); expect(s.steps).toBe(1); until(s, 20); expect(s.hits).toBe(1); until(s, 60); expect(s.phase).toBe('over'); });
  it('recovers after 120 clean metres and restarts the count on a hit', () => { const s = empty({ lead: 'b' }); put(s, 'crates', 0, 10); const s0 = until(s, 128); expect(s0.some((e) => e.t === 'recover')).toBe(false); until(s, 132); expect(s.steps).toBe(2); });
  it('spends the shield before a step or the link', () => { const s = empty({ lead: 'b' }); coins(s, 20); give(s, 'omamori'); put(s, 'crates', 0, 20); until(s, 30); expect([s.shield, s.steps, s.link]).toEqual([false, 2, 20]); });
  it('a full link saves one fatal hit, is consumed, restores a step and protects for 2 s', () => { const s = empty({ lead: 'b' }); coins(s, 25); expect(s.link).toBe(20); put(s, 'crates', 0, 10); put(s, 'crates', 0, 30); until(s, 29.5); expect(s.steps).toBe(1); const ev = until(s, 31); expect(ev.some((e) => e.t === 'rescue')).toBe(true); expect([s.phase, s.steps, s.link, s.rescues]).toEqual(['run', 1, 0, 1]); expect(s.protect).toBeGreaterThan(1.5); });
  it('moves the runner to a lane proved clear after hitting something solid', () => { const s = empty({ lead: 'b' }); put(s, 'dolly', 0, 20); put(s, 'tuner', -1, 20); until(s, 24); expect(s.body.lane).toBe(1); expect(s.hits).toBe(1); });
});
describe('rewards', () => {
  it('emits each pickup once, even with the paw pulling', () => { const s = empty({ lead: 'b' }); give(s, 'paw', 2); for (let i = 0; i < 20; i++) s.track.pick('coin', 6 + i, i % 2 ? 2.4 : 0); s.track.pickups.sort((a, b) => a.s - b.s); const ev = until(s, 40), ids = ev.flatMap((e) => (e.t === 'pickup' ? [e.p.id] : [])); expect(new Set(ids).size).toBe(ids.length); expect(s.coins).toBe(20); });
  it('score adds up', () => { const s = empty({ lead: 'b' }); coins(s, 7); s.cards = 2; s.deliveries = 1; until(s, 123.4); expect(s.score).toBe(123 + 70 + 200 + 500); });
  it('timed powers expire on time and refresh, not stack', () => { const s = empty(); give(s, 'geta', 1); run(s, 60); give(s, 'geta'); run(s, 30); expect(s.power.geta).toBeGreaterThan(5.4); expect(s.power.geta).toBeLessThanOrEqual(6); run(s, 370); expect(s.power.geta).toBe(0); });
  it('glider and geta replace each other', () => { const s = empty(); give(s, 'geta', 1); run(s, 20); give(s, 'koi'); run(s, 30); expect([s.power.geta, s.power.koi > 0]).toEqual([0, true]); });
  it('the glider passes over anything and lands clear', () => { const s = empty({ lead: 'b' }); give(s, 'koi', 1); put(s, 'float', 0, 20); put(s, 'van', 0, 60); put(s, 'crates', 0, 43); until(s, 60); expect(s.hits).toBe(0); expect(s.body.y).toBe(0); });
  it('foil clears crates and daruma within 18 m, never surfaces', () => { const s = empty({ lead: 'b' }), a = put(s, 'crates', 1, 12), b = put(s, 'truck', -1, 12), c = put(s, 'crates', 1, 40); give(s, 'foil', 2); until(s, 5); expect([a.dead, b.dead, c.dead]).toEqual([true, false, false]); });
  it('delivers once per lap', () => { const s = empty({ speed: () => 16 }); until(s, 2500); expect(s.deliveries).toBe(2); });
});
describe('lead swap', () => {
  it('changes identity and leaves the path alone', () => { const s = empty(); run(s, 10); const x = s.body.x; expect(s.swap()).toBe(true); expect(s.lead).toBe('b'); expect(s.body.x).toBe(x); });
  it('is refused in the air, on a ramp, near hazards and during a rescue', () => { const s = empty({ lead: 'b' }); run(s, 5, { 0: 'U' }); expect(s.swap()).toBe(false); const t = empty({ lead: 'b' }); put(t, 'planks', 0, 5); until(t, 9); expect(t.swap()).toBe(false); const u = empty({ lead: 'b' }); put(u, 'crates', 0, 12); until(u, 7); expect(u.swap()).toBe(false); const w = empty({ lead: 'b' }); w.rescueT = 0.5; expect(w.swap()).toBe(false); });
});
it('a new run starts from zero', () => { const a = new Sim({ seed: 4 }); until(a, 200, []); const b = new Sim({ seed: 4 }), c = new Sim({ seed: 4 }); expect(JSON.stringify([b.body, b.coins, b.steps, b.track.obstacles])).toBe(JSON.stringify([c.body, c.coins, c.steps, c.track.obstacles])); expect(b.coins).toBe(0); });
