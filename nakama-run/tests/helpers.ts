import { Sim, type SimEvent, type SimOptions } from '../src/game/sim/sim';
import { Pilot } from '../src/game/world/pilot';
import type { Action } from '../src/game/sim/body';
import { SHAPES, type Kind, type Obstacle } from '../src/game/sim/objects';
/** A sim with an empty road, so a test can place exactly what it needs. */
export function empty(o: SimOptions = {}) { const s = new Sim(o); s.track.obstacles.length = 0; s.track.pickups.length = 0; s.track.cursor = 1e9; return s; }
export function put(s: Sim, kind: Kind, lane: number, at: number): Obstacle { const o = s.track.add(kind, lane, at); s.track.obstacles.sort((a, b) => a.s - b.s); return o; }
export function run(s: Sim, ticks: number, acts: Record<number, Action> = {}) { const ev: SimEvent[] = []; for (let i = 0; i < ticks; i++) { s.step(acts[i] ?? ''); ev.push(...s.drain()); } return ev; }
export function until(s: Sim, dist: number, acts: { at: number; a: Action }[] = []) { const ev: SimEvent[] = [], q = [...acts]; while (s.body.s < dist && s.phase === 'run') { let a: Action = ''; if (q.length && s.body.s >= q[0]!.at) a = q.shift()!.a; s.step(a); ev.push(...s.drain()); } return ev; }
export function pilot(s: Sim, dist: number, each?: (s: Sim, ev: SimEvent[]) => void) { const p = new Pilot(); while (s.body.s - s.start < dist && s.phase === 'run') { s.step(p.act(s)); each?.(s, s.drain()); } return s; }
export { SHAPES };
