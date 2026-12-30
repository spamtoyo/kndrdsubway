// BODY — runner physics. Pure and tiny so the autopilot can run copies of it into the future.
import { T, laneX } from '../data/tuning.js';
import { posOf } from './track.js';
export const newBody = () => ({ s: 0, x: 0, y: 0, vy: 0, lane: 0, from: 0, grounded: true, slide: 0, jb: 0, wantSlide: false, ignore: 0, support: 0, laneT: 9 });
export const copyBody = (a, b) => Object.assign(b, a);

// act: 'L' 'R' 'U' 'D' or ''.  m: { fly, inv, geta }.  out: { hit, side, landed, jumped, slid, changed, dropped }
export function stepBody(b, act, items, v, dt, m, out) {
  out.hit = null; out.side = false; out.landed = out.jumped = out.slid = out.changed = false;
  const prevS = b.s; b.s += v * dt; b.laneT += dt;
  if (act === 'L' || act === 'R') { const n = b.lane + (act === 'L' ? -1 : 1); if (n >= -1 && n <= 1) { b.from = b.lane; b.lane = n; b.laneT = 0; out.changed = true; } }
  else if (act === 'U') b.jb = T.jump.buffer;
  else if (act === 'D' && !m.fly) { if (b.grounded) { b.slide = T.slide.time; out.slid = true; } else { b.vy = Math.min(b.vy, T.jump.drop); b.wantSlide = true; } }
  const tx = laneX(b.lane), dx = T.lane.w / T.lane.change * dt;
  b.x = Math.abs(tx - b.x) <= dx ? tx : b.x + Math.sign(tx - b.x) * dx;
  if (b.slide > 0) b.slide -= dt;
  if (b.jb > 0) { b.jb -= dt; if (b.grounded && !m.fly) { b.vy = m.geta ? T.geta.v : T.jump.v; b.grounded = false; b.slide = 0; b.jb = 0; out.jumped = true; } }

  if (m.fly) { b.y += (T.glide.y - b.y) * Math.min(1, T.glide.rise * dt); b.vy = 0; b.grounded = false; b.slide = 0; return out; }
  if (!b.grounded) { b.vy -= T.jump.gravity * dt; b.y += b.vy * dt; }

  let ground = 0, support = 0; const hw = T.body.halfW, hl = T.body.halfLen, head = b.y + (b.slide > 0 ? T.body.low : T.body.tall);
  for (let i = 0; i < items.length; i++) {
    const it = items[i]; if (it.dead) continue;
    const ox = hw + it.k.w - Math.abs(b.x - laneX(it.lane)); if (ox <= 0) continue;
    const p = posOf(it, b.s); if (b.s + hl < p || b.s - hl > p + it.len) continue;
    if (it.k.cls === 'plank') {
      const h = it.h * Math.min(1, Math.max(0, (b.s + hl - p) / it.len));
      if (h - b.y < 0.55) { if (h > ground) { ground = h; support = it.id; } } else if (it.id !== b.ignore && !out.hit) { out.hit = it; out.side = true; }
      continue;
    }
    if (it.k.top && b.y >= it.h - 0.5) { if (it.h > ground) { ground = it.h; support = it.id; } continue; }
    if (b.y >= it.h - 0.14 || head <= (it.k.bot || 0) || it.id === b.ignore || out.hit) continue;
    const alongside = prevS + hl >= posOf(it, prevS) + 0.02;
    out.hit = it; out.side = alongside || ox < 0.34 || (it.k.cls === 'low' && b.y > it.h * 0.55);
  }
  if (b.grounded) { if (b.y > ground + 0.06) { b.grounded = false; b.vy = 0; } else b.y = ground; }
  else if (b.y <= ground && b.vy <= 0) { b.y = ground; b.vy = 0; b.grounded = true; out.landed = true; if (b.wantSlide) { b.slide = T.slide.time; b.wantSlide = false; out.slid = true; } }
  if (b.grounded) { if (support !== b.support) b.support = support; } else b.wantSlide = b.wantSlide && b.vy < 0;
  return out;
}
export function bounce(b, it) { b.ignore = it.id; if (Math.abs(b.x - laneX(b.lane)) > 0.02 && it.lane === b.lane) { const f = b.from; b.from = b.lane; b.lane = f; } }
