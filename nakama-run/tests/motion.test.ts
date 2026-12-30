import { describe, expect, it } from 'vitest';
import { TICK } from '../src/game/config';
import { empty, put, run, until } from './helpers';
const at = (v: number) => () => v;
describe('lanes', () => {
  it('stays inside the outer lanes', () => { const s = empty({ lead: 'b' }); run(s, 120, { 0: 'L', 20: 'L', 40: 'L' }); expect(s.body.lane).toBe(-1); expect(s.body.x).toBeCloseTo(-2.4); run(s, 200, { 0: 'R', 20: 'R', 40: 'R', 60: 'R' }); expect(s.body.x).toBeCloseTo(2.4); });
  it('takes 0.20 s from centre to side', () => { const s = empty({ lead: 'b' }); s.step('R'); let n = 1; while (s.body.x < 2.4 - 1e-6) { s.step(); n++; } expect(n * TICK).toBeCloseTo(0.2, 2); });
  it('queues at most one extra move', () => { const s = empty({ lead: 'a' }); run(s, 60, { 0: 'R', 2: 'R', 4: 'R', 5: 'R' }); expect(s.body.lane).toBe(1); const t = empty({ lead: 'b' }); run(t, 60, { 0: 'R', 2: 'L', 4: 'L' }); expect(t.body.lane).toBe(0); });
});
describe('jump', () => {
  it('reaches about 1.35 m and lasts 0.60 s', () => { const s = empty(); let top = 0, n = 0; s.step('U'); do { top = Math.max(top, s.body.y); s.step(); n++; } while (!s.body.grounded); expect(top).toBeGreaterThan(1.33); expect(top).toBeLessThan(1.37); expect(n * TICK).toBeCloseTo(0.6, 1); });
  it('buffers a press 0.12 s before landing, not earlier, and never double jumps', () => { for (const [tick, want] of [[31, true], [20, false]] as const) { const s = empty(), ev = run(s, 45, { 0: 'U', [tick]: 'U' }); expect(ev.filter((e) => e.t === 'jump').length).toBe(want ? 2 : 1); } });
  it('allows 0.08 s of grace after leaving an edge', () => { for (const [late, want] of [[0.05, true], [0.13, false]] as const) { const s = empty({ lead: 'b' }); put(s, 'planks', 0, 10); put(s, 'float', 0, 22); while (s.body.s < 25.4 || s.body.grounded) s.step(); run(s, Math.round(late / TICK)); expect(run(s, 2, { 0: 'U' }).some((e) => e.t === 'jump')).toBe(want); } });
});
describe('slide', () => {
  it.each([8, 16])('passes under noren and banner at %d m/s, standing does not', (v) => { for (const k of ['noren', 'banner'] as const) { const s = empty({ lead: 'b', speed: at(v) }); put(s, k, 0, 30); until(s, 34, [{ at: 30 - v * 0.25, a: 'D' }]); expect(s.hits).toBe(0); const t = empty({ lead: 'b', speed: at(v) }); put(t, k, 0, 30); until(t, 34); expect(t.hits).toBe(1); } });
  it('holds the slide until there is headroom', () => { const s = empty({ lead: 'b' }); for (let i = 0; i < 5; i++) put(s, 'noren', 0, 12 + i * 0.7); until(s, 17, [{ at: 9, a: 'D' }]); expect(s.hits).toBe(0); });
  it('needs the ground', () => { const s = empty(); run(s, 12, { 0: 'U', 10: 'D' }); expect(s.body.slideT).toBe(0); });
});
describe('surfaces', () => {
  it.each([8, 12, 16])('follows the ramp, clears the cab from the bed and lands safely at %d m/s', (v) => {
    const s = empty({ lead: 'b', speed: at(v) }); put(s, 'ramp', 0, 48); put(s, 'truck', 0, 52); until(s, 50); expect(s.body.y).toBeCloseTo(0.425, 1); // halfway up
    let wins = 0; for (let q = 49; q < 54; q += 0.1) { const t = empty({ lead: 'b', speed: at(v) }); put(t, 'ramp', 0, 48); put(t, 'truck', 0, 52); until(t, 75, [{ at: q, a: 'U' }]); if (!t.hits) { wins++; expect(t.body.y).toBe(0); } } expect(wins * 0.1).toBeGreaterThan(0.9); });
  it('has a solid cab', () => { const s = empty({ lead: 'b' }); put(s, 'ramp', 0, 48); put(s, 'truck', 0, 52); until(s, 58); expect(s.hits).toBe(1); });
  it('runs the planks, crosses the float and drops to the road', () => { const s = empty({ lead: 'b' }); put(s, 'planks', 0, 20); put(s, 'float', 0, 32); until(s, 33.5); expect(s.body.y).toBeCloseTo(2.55); until(s, 48); expect(s.body.y).toBe(0); expect(s.hits).toBe(0); });
});
describe('collision', () => {
  it('catches a lane change into the side of a truck and returns to the lane it came from', () => { const s = empty({ lead: 'b' }); put(s, 'truck', 1, 20); until(s, 26, [{ at: 21, a: 'R' }]); expect(s.hits).toBe(1); expect(s.body.lane).toBe(0); });
  it('never tunnels at 16 m/s', () => { for (const k of ['hurdle', 'noren', 'dolly', 'daruma', 'crates'] as const) for (let o = 0; o < 1; o += 0.05) { const s = empty({ lead: 'b', speed: at(16) }); put(s, k, 0, 30 + o); until(s, 40); expect(s.hits, `${k} +${o}`).toBe(1); } });
  it('counts each obstacle once', () => { const s = empty({ lead: 'b' }); put(s, 'crates', 0, 20); until(s, 40); expect(s.hits).toBe(1); expect(s.steps).toBe(1); });
});
