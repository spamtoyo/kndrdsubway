// TRACK — seeded, endless, and always beatable by construction:
// every row is built around one open "path" lane that is at most one lane away from the last one,
// and rows are spaced in seconds, not metres, so reaction time holds as speed rises.
import { T, speedAt } from '../data/tuning.js';
import { DISTRICTS } from '../data/districts.js';
import { rng, clamp, lerp } from '../core/rng.js';

// h = height, w = half width, top = can be run on, bot = clear space underneath (slide), lite = Kindred Link bursts it
export const KINDS = {
  truck:   { cls: 'tall', len: 6.6, h: 2.3,  w: 0.86, top: true },
  float:   { cls: 'tall', len: 8.0, h: 2.7,  w: 0.92, top: true },
  vending: { cls: 'tall', len: 1.3, h: 2.15, w: 0.72, top: true },
  boulder: { cls: 'tall', len: 2.6, h: 2.2,  w: 0.9,  top: true },
  tuner:   { cls: 'tall', len: 4.5, h: 1.3,  w: 0.88, top: true },
  scooter: { cls: 'tall', len: 1.9, h: 1.7,  w: 0.5,  moving: true },
  keivan:  { cls: 'tall', len: 3.4, h: 2.05, w: 0.84, top: true, moving: true },
  fence:   { cls: 'low',  len: 0.3, h: 0.92, w: 0.95, lite: true },
  crates:  { cls: 'low',  len: 0.8, h: 0.9,  w: 0.85, lite: true },
  cat:     { cls: 'low',  len: 0.8, h: 0.55, w: 0.6,  lite: true },
  noren:   { cls: 'bar',  len: 0.3, h: 2.7,  bot: 1.0, w: 1.0, lite: true },
  banner:  { cls: 'bar',  len: 0.3, h: 2.6,  bot: 1.0, w: 1.0, lite: true },
  beam:    { cls: 'bar',  len: 0.5, h: 2.7,  bot: 1.02, w: 1.0, lite: true },
  plank:   { cls: 'plank', len: 4.6, w: 0.62 },
};
export const districtIndex = s => Math.floor(Math.max(0, s) / T.district.length) % DISTRICTS.length;
export const posOf = (it, runnerS) => it.k.moving ? it.s - T.track.oncoming.ratio * Math.max(0, runnerS - (it.s - T.track.oncoming.wake)) : it.s;

export class Track {
  constructor(seed) {
    this.seed = seed; this.r = rng(seed * 7919 + 17);
    this.items = []; this.coins = []; this.picks = []; this.id = 1;
    this.cursor = T.track.intro; this.path = 0; this.rows = 0;
    this.nextPower = 150; this.nextCard = this.r.range(...T.track.cardEvery) * 0.7; this.lastPower = '';
    // Opening: a coin line straight ahead teaches "run through these", then one that bends into a lane.
    this.line(0, 14, 30); this.path = this.r.pick([-1, 1]); this.line(this.path, 34, 46);
  }
  add(kind, lane, s, extra) { const it = { id: this.id++, kind, k: KINDS[kind], lane, s, len: KINDS[kind].len, h: KINDS[kind].h || 0, dead: 0, passed: false, v: this.r(), ...extra }; this.items.push(it); return it; }
  coin(s, x, y, run = 0, sky = false) { this.coins.push({ id: this.id++, s, x, y, run, sky, got: 0 }); }
  gapFor(s) { const d = clamp(s / T.track.hardAt); return speedAt(s) * lerp(T.track.reactEasy, T.track.reactHard, d); }
  step(s) { return 1.45 * Math.sqrt(speedAt(s) / 13); }
  line(lane, s0, s1, y = 0.95) { const run = this.id++, d = this.step(s0); for (let s = s0; s <= s1; s += d) this.coin(s, lane * T.lane.w, y, run); }
  arc(lane, mid) { const run = this.id++, v = speedAt(mid), g = T.jump.gravity, air = 2 * T.jump.v / g; for (let i = 1; i < 8; i++) { const t = air * i / 8; this.coin(mid + (t - air / 2) * v, lane * T.lane.w, T.jump.v * t - g * t * t / 2 + 0.85, run); } }
  spiral(lane, s0, s1) { const run = this.id++, d = this.step(s0) * 0.62; let i = 0; for (let s = s0; s <= s1; s += d, i++) this.coin(s, lane * T.lane.w + Math.cos(i * 0.62) * 0.72, 1.25 + Math.sin(i * 0.62) * 0.62, run); }
  sorted(from) { const f = (a, b) => a.s - b.s; if (from) { this.items.sort(f); this.coins.sort(f); this.picks.sort(f); } }

  extend(to) { if (this.cursor >= to) return; while (this.cursor < to) this.chunk(); this.sorted(true); }
  prune(before) { const k = a => { let i = 0; while (i < a.length && a[i].s < before) i++; if (i > 40) a.splice(0, i); }; k(this.items); k(this.coins); k(this.picks); }

  chunk() {
    const r = this.r, s = this.cursor, L = T.district.length, D = DISTRICTS[districtIndex(s)], hard = clamp(s / T.track.hardAt);
    // Keep gateways clear: jump the cursor over them, with coins through the arch.
    const gate = Math.ceil(s / L) * L, room = gate - T.district.gateClear - s;
    if (room < 48) { const s0 = Math.max(s, gate - 10); this.line(this.path, s0, gate + 8); this.cursor = gate + T.district.gateClear; this.maybePick(this.cursor - 3); return; }
    this.rows++;
    const type = this.rows < 5 ? ['low', 'bar', 'dodge', 'low'][this.rows - 1] : r.weighted({ row: 10, corridor: 2 + hard * 2, roof: 2.6, oncoming: s > 260 ? 1.6 + hard * 1.6 : 0, air: 1.1 });
    let end;
    if (type === 'low' || type === 'bar' || type === 'dodge') end = this.lesson(type, s, D);
    else end = this[type](s, D, hard);
    const gap = this.gapFor(end);
    this.cursor = end + gap;
    this.maybePick(end + gap * 0.55);
  }
  maybePick(s) {
    if (s > this.nextCard) { this.picks.push({ id: this.id++, type: 'card', lane: this.path, s, y: 1.2, got: 0 }); this.nextCard = s + this.r.range(...T.track.cardEvery); }
    else if (s > this.nextPower) {
      let t; do t = this.r.weighted({ koi: 3, geta: 2.4, paw: 3, foil: 2.6 }); while (t === this.lastPower);
      this.lastPower = t; this.picks.push({ id: this.id++, type: t, lane: this.path, s, y: 1.15, got: 0 }); this.nextPower = s + this.r.range(...T.track.powerEvery);
    }
  }
  move() { const r = this.r; if (r.chance(0.3)) return this.path; const o = [-1, 0, 1].filter(l => Math.abs(l - this.path) === 1); return this.path = r.pick(o); }
  // First four rows: one idea each, all three lanes, so nobody has to be told the controls twice.
  lesson(type, s, D) {
    const r = this.r;
    if (type === 'dodge') { const p = this.path === 0 ? r.pick([-1, 1]) : 0, b = [-1, 0, 1].filter(l => l !== p); for (const l of b) this.add(l === this.path ? 'truck' : 'vending', l, s); this.path = p; this.line(p, s - 3, s + 8); return s + 6.6; }
    const kind = type === 'low' ? 'crates' : 'noren';
    for (const l of [-1, 0, 1]) if (l === this.path || r.chance(0.6)) this.add(kind, l, s);
    if (type === 'low') this.arc(this.path, s + 0.4); else this.line(this.path, s - 4, s + 5, 0.5);
    return s + 1;
  }
  filler(lane, s, D, hard, allowTall = true) {
    const r = this.r, x = r();
    if (allowTall && x < 0.5 + 0.2 * hard) return this.add(r.weighted(D.tall), lane, s);
    if (x < 0.82) return this.add(r.weighted(r.chance(0.6) ? D.low : D.bar), lane, s);
    if (r.chance(0.5)) this.line(lane, s - 3, s + 6);
    return null;
  }
  row(s, D, hard) {
    const r = this.r, p = this.move(), act = r.weighted({ free: 3, jump: 3, slide: 2.6 }); let end = s + 1;
    for (const l of [-1, 0, 1]) if (l !== p) { const it = this.filler(l, s, D, hard); if (it) end = Math.max(end, s + it.len); }
    if (act === 'jump') { const it = this.add(r.weighted(D.low), p, s); r.chance(0.7) && this.arc(p, s + it.len / 2); }
    else if (act === 'slide') { this.add(r.weighted(D.bar), p, s); r.chance(0.7) && this.line(p, s - 4, s + 5, 0.5); }
    else r.chance(0.75) && this.line(p, s - 4, end + 2);
    return end;
  }
  corridor(s, D, hard) { // long walls either side of the open lane, sometimes with one thing to jump or slide in the middle
    const r = this.r, p = this.move(), n = r.chance(0.35 + 0.4 * hard) ? 3 : 2; let end = s;
    for (const l of [-1, 0, 1]) if (l !== p) { let q = s; for (let i = 0; i < n; i++) { const it = this.add(r.weighted(D.tall), l, q); q += it.len + r.range(0.6, 2.2); } end = Math.max(end, q); }
    const mid = (s + end) / 2;
    if (n === 3 && r.chance(0.7)) { if (r.chance(0.5)) { this.add(r.weighted(D.low), p, mid); this.arc(p, mid + 0.4); } else { this.add(r.weighted(D.bar), p, mid); this.line(p, mid - 5, mid + 6, 0.5); } }
    else this.line(p, s, end);
    return end;
  }
  roof(s, D, hard) { // plank up, then a run of roofs. The neighbouring lanes stay low so falling off is never fatal by surprise.
    const r = this.r, p = this.move(), kind = D.tall.float > (D.tall.truck || 0) ? 'float' : 'truck', K = KINDS[kind], n = r.chance(0.5) ? 2 : 3;
    this.add('plank', p, s, { h: K.h }); let q = s + KINDS.plank.len; const s0 = q;
    for (let i = 0; i < n; i++) { this.add(kind, p, q); q += K.len + (i < n - 1 ? r.range(0.4, 1.6) : 0); }
    this.line(p, s0 + 1, q - 1, K.h + 0.95);
    const others = [-1, 0, 1].filter(l => l !== p), wall = r.chance(0.5) ? r.pick(others) : null;
    for (const l of others) if (l === wall) { let w = s0; while (w < q - 6) { const it = this.add(r.weighted(D.tall), l, w); w += it.len + r.range(2, 5); } } else if (r.chance(0.6)) this.filler(l, s0 + 5, D, hard, false);
    return q + speedAt(q) * 0.34; // time to drop back to the street
  }
  oncoming(s, D) { // headlights: the sweep of a moving vehicle is kept empty of everything else in its lane
    const r = this.r, p = this.move(), ls = [-1, 0, 1].filter(l => l !== p), n = r.chance(0.35) ? 2 : 1, O = T.track.oncoming, sweep = O.ratio / (1 + O.ratio) * O.wake;
    const s1 = s + sweep + 6; r.pick([0, 1]) && ls.reverse();
    for (let i = 0; i < n; i++) this.add(r.weighted(D.moving), ls[i], s1 + i * 3);
    this.line(p, s, s1 + 2); if (n === 1 && r.chance(0.5)) this.filler(ls[1], s + 4, D, 0, true);
    return s1 + 7;
  }
  air(s) { this.spiral(this.path, s, s + 20); return s + 14; }

  // Koi Glider: a ribbon of sky coins that weaves between lanes.
  skyRibbon(s0, s1, r) { let l = 0, s = s0; const d = this.step(s0) * 1.05, run = this.id++; let x = 0; while (s < s1) { const n = clamp(l + r.pick([-1, 1]), -1, 1), hold = r.range(9, 16), e = Math.min(s1, s + hold); for (; s < e; s += d) { x += (n * T.lane.w - x) * 0.34; this.coin(s, x, T.glide.y + 0.9 + Math.sin(s * 0.12) * 0.3, run, true); } l = n; } this.sorted(true); }
  // Puff away obstacles in a stretch (landing zones, rescues). Returns what was removed.
  clear(a, b, runnerS) { const out = []; for (const it of this.items) { const p = posOf(it, runnerS); if (!it.dead && p < b && p + it.len > a) { it.dead = 1; out.push(it); } } return out; }
}
