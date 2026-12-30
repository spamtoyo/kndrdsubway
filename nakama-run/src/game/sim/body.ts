// Runner motion and swept collision. Pure, so the route validator can run copies of it ahead of play.
import { RUNNER as R, POWER, laneX } from '../config';
import { smooth } from '../rng';
import { frontOf, type Obstacle, type Part } from './objects';

export type Action = '' | 'L' | 'R' | 'U' | 'D';
export interface Body {
  s: number; x: number; y: number; vy: number; lane: number; fromX: number; fromLane: number; laneT: number; queued: -1 | 0 | 1;
  grounded: boolean; air: number; jumpBuf: number; slideBuf: number; slideT: number; support: number;
}
export interface Mods { fly: boolean; immune: boolean; jump: number }
export interface StepOut { hit: Obstacle | null; part: Part | null; side: boolean; jumped: boolean; landed: boolean; slid: boolean; lane: number }
export const newOut = (): StepOut => ({ hit: null, part: null, side: false, jumped: false, landed: false, slid: false, lane: 0 });
export const newBody = (lane = 0, s = 0): Body => ({ s, x: laneX(lane), y: 0, vy: 0, lane, fromX: laneX(lane), fromLane: lane, laneT: 1, queued: 0, grounded: true, air: 0, jumpBuf: 0, slideBuf: 0, slideT: 0, support: 0 });
export const changing = (b: Body) => b.laneT < R.laneTime;

export function moveTo(b: Body, lane: number) { b.fromX = b.x; b.fromLane = b.lane; b.lane = lane; b.laneT = 0; }
function requestLane(b: Body, dir: -1 | 1, out: StepOut) {
  if (changing(b)) { b.queued = dir; return; }
  const n = b.lane + dir; if (n < -1 || n > 1) return;
  moveTo(b, n); out.lane = dir;
}
const headroom = (b: Body, obs: readonly Obstacle[]) => {
  for (const o of obs) { if (o.dead || Math.abs(b.x - laneX(o.lane)) >= R.halfW + o.shape.halfW) continue; const f = frontOf(o, b.s);
    for (const p of o.shape.parts) if (p.y0 > 0 && b.s + R.halfD > f + p.z0 && b.s - R.halfD - 0.3 < f + p.z1 && b.y + R.tall > p.y0 && b.y < p.y1) return false; }
  return true;
};

export function stepBody(b: Body, act: Action, obs: readonly Obstacle[], v: number, dt: number, m: Mods, out: StepOut): StepOut {
  out.hit = null; out.part = null; out.side = out.jumped = out.landed = out.slid = false; out.lane = 0;
  const s0 = b.s; b.s += v * dt;
  if (act === 'L') requestLane(b, -1, out); else if (act === 'R') requestLane(b, 1, out); else if (act === 'U') b.jumpBuf = R.buffer + dt; else if (act === 'D') b.slideBuf = R.buffer + dt;
  // lanes
  if (changing(b)) { b.laneT = Math.min(R.laneTime, b.laneT + dt); if (b.laneT > R.laneTime - 1e-6) b.laneT = R.laneTime; b.x = b.fromX + (laneX(b.lane) - b.fromX) * smooth(b.laneT / R.laneTime); }
  if (!changing(b) && b.queued) { const q = b.queued; b.queued = 0; requestLane(b, q, out); }
  // slide: needs the ground, and holds until there is room to stand
  if (b.slideT > 0) { b.slideT -= dt; if (b.slideT <= 0) b.slideT = headroom(b, obs) ? 0 : dt; }
  if (m.fly) { b.y += (POWER.glideY - b.y) * Math.min(1, 4.5 * dt); b.vy = 0; b.grounded = false; b.air = 9; b.slideT = b.jumpBuf = b.slideBuf = 0; return out; }
  if (b.jumpBuf > 0) { b.jumpBuf -= dt; if ((b.grounded || b.air <= R.coyote) && (b.slideT <= 0 || headroom(b, obs))) { b.vy = R.jumpV * m.jump; b.grounded = false; b.air = 9; b.slideT = 0; b.jumpBuf = 0; out.jumped = true; } }
  if (b.slideBuf > 0) { b.slideBuf -= dt; if (b.grounded && b.slideT <= 0) { b.slideT = R.slideTime; b.slideBuf = 0; out.slid = true; } }
  if (!b.grounded) { b.air += dt; b.y += b.vy * dt - 0.5 * R.gravity * dt * dt; b.vy -= R.gravity * dt; }

  // surfaces and hits, swept from the last position to this one
  let ground = 0, sup = 0; const half = b.slideT > 0 ? R.slideHalfD : R.halfD, head = b.y + (b.slideT > 0 ? R.slideH : R.tall);
  for (const o of obs) {
    if (o.dead || Math.abs(b.x - laneX(o.lane)) >= R.halfW + o.shape.halfW) continue;
    const f = frontOf(o, b.s), f0 = frontOf(o, s0);
    for (const p of o.shape.parts) {
      if (p.rise !== undefined) { // slopes are sampled under the feet
        if (b.s < f + p.z0 || b.s > f + p.z1 + 0.05) continue; const h = p.rise * Math.min(1, (b.s - f - p.z0) / (p.z1 - p.z0));
        if (b.y >= h - R.stepUp) { if (h > ground) { ground = h; sup = o.id; } } else if (!out.hit) { out.hit = o; out.part = p; out.side = true; }
        continue;
      }
      if (b.s + half <= f + p.z0 || Math.min(s0, b.s) - half >= Math.max(f, f0) + p.z1) continue;
      if (p.walk && b.y >= p.y1 - R.stepUp) { if (b.s + 0.12 > f + p.z0 && b.s - 0.12 < f + p.z1 && p.y1 > ground) { ground = p.y1; sup = o.id; } continue; }
      if (b.y >= p.y1 - 0.02 || head <= p.y0 || out.hit) continue;
      out.hit = o; out.part = p; out.side = s0 + half > f0 + p.z0 + 0.02;
    }
  }
  if (b.grounded) { if (b.y > ground + 0.05 && b.y - ground > 0.12) { b.grounded = false; b.vy = 0; b.air = 0; b.slideT = 0; } else b.y = ground; }
  else if (b.vy <= 0 && b.y <= ground) { b.y = ground; b.vy = 0; b.grounded = true; b.air = 0; out.landed = true; if (b.slideBuf > 0) { b.slideT = R.slideTime; b.slideBuf = 0; out.slid = true; } }
  b.support = b.grounded ? sup : 0;
  if (m.immune) out.hit = null;
  return out;
}
