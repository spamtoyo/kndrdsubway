// SIM — one run, advanced in fixed 1/60 s steps. No rendering, no DOM: tests and the autopilot use it as is.
import { T, speedAt, laneX } from '../data/tuning.js';
import { Track, posOf, districtIndex } from './track.js';
import { newBody, stepBody, bounce } from './body.js';
import { rng, clamp } from '../core/rng.js';

export const DT = 1 / T.hz;
export function powerTime(id, level = 0) { return T.power[id] + T.power.perLevel[id] * level; }

export class Sim {
  constructor({ seed = 1, multiplier = 1, upgrades = {}, daruma = 0, pickCard = () => 1 } = {}) {
    Object.assign(this, { seed, multiplier, upgrades, darumaCount: daruma, pickCard });
    this.track = new Track(seed); this.r = rng(seed + 99);
    this.b = newBody(); this.p = { ...newBody(), lane: 1, x: laneX(1), off: -0.6, wait: 0, linkSide: 1 };
    this.m = { fly: false, inv: false, geta: false }; this.out = {};
    this.time = 0; this.phase = 'run'; this.speed = T.speed.start; this.score = 0; this.bond = 0;
    this.pow = { koi: 0, geta: 0, paw: 0, foil: 0 }; this.powMax = { koi: 1, geta: 1, paw: 1, foil: 1 };
    this.darumaT = 0; this.linkT = 0; this.inv = 0; this.sumi = T.sumi.start; this.rescues = 0; this.streak = 0; this.lastRun = 0; this.cleared = 0;
    this.stats = { score: 0, distance: 0, coins: 0, links: 0, linkCoins: 0, glides: 0, nearMiss: 0, slides: 0, jumps: 0, cats: 0, roofs: 0, powerups: 0, districts: 1, cards: 0, cardIds: [] };
    this.events = []; this.district = 0; this.near = []; this.curLink = 0; this.track.extend(T.track.ahead);
  }
  emit(t, d) { this.events.push({ t, ...d }); }
  drain() { const e = this.events; this.events = []; return e; }
  window(back, ahead) { const s = this.b.s, a = this.near; a.length = 0; for (const it of this.track.items) { if (it.s < s - back) continue; if (it.s > s + ahead) break; if (!it.dead) a.push(it); } return a; }

  step(act = '') {
    if (this.phase !== 'run') return;
    const b = this.b, tr = this.track, st = this.stats; this.time += DT;
    this.speed = speedAt(b.s) * (this.linkT > 0 ? 1.06 : 1);
    tr.extend(b.s + T.track.ahead); if (((this.time * 60) | 0) % 120 === 0) tr.prune(b.s - 60);
    this.m.fly = this.pow.koi > 0; this.m.geta = this.pow.geta > 0; this.m.inv = this.inv > 0;
    const prevS = b.s, items = this.window(18, 30), wasAir = !b.grounded, prevSupport = b.support, o = stepBody(b, act, items, this.speed, DT, this.m, this.out);
    if (o.changed) this.emit('lane', { dir: b.lane - b.from });
    if (o.jumped) { st.jumps++; this.emit('jump', { geta: this.m.geta }); }
    if (o.slid) { st.slides++; this.emit('slide'); }
    if (o.landed) { this.emit('land'); if (this.cleared) { this.addBond(T.bond.clean); this.score += T.score.clean * this.mult(); this.cleared = 0; } }
    if (b.support && b.support !== prevSupport && b.grounded && b.y > 1.2) { const it = items.find(i => i.id === b.support); if (it && it.k.top && !this.onRoof) { st.roofs++; this.emit('roof'); } this.onRoof = true; } else if (b.y < 0.5) this.onRoof = false;
    if (o.hit) this.collide(o.hit, o.side);
    if (this.phase !== 'run') return;
    this.passing(items, prevS);
    this.collect(prevS);
    this.partner(items);
    this.timers();
    // score
    this.score += (b.s - prevS) * T.score.perMetre * this.mult();
    st.distance = Math.floor(b.s); st.score = Math.floor(this.score);
    const d = Math.floor(b.s / T.district.length); if (d !== this.district) { this.district = d; st.districts = Math.max(st.districts, Math.min(4, d + 1)); this.emit('district', { i: districtIndex(b.s) }); }
  }
  mult() { return this.multiplier * (this.pow.foil > 0 ? 2 : 1); }
  addBond(n) { if (this.linkT > 0) return; const was = this.bond; this.bond = Math.min(T.bond.petals, this.bond + n); if (Math.floor(was) < Math.floor(this.bond)) this.emit('petal', { n: Math.floor(this.bond) }); if (was < T.bond.petals && this.bond >= T.bond.petals) this.emit('linkReady'); }
  timers() {
    for (const k in this.pow) if (this.pow[k] > 0) {
      this.pow[k] -= DT;
      if (this.pow[k] <= 0) { this.pow[k] = 0; this.emit('powerEnd', { type: k }); if (k === 'koi') { this.puff(this.track.clear(this.b.s - 4, this.b.s + this.speed * T.glide.landClear, this.b.s)); this.inv = Math.max(this.inv, 0.7); } }
    }
    if (this.darumaT > 0) { this.darumaT -= DT; if (this.darumaT <= 0) { this.darumaT = 0; this.emit('darumaEnd'); } }
    if (this.linkT > 0) { this.linkT -= DT; if (this.linkT <= 0) { this.linkT = 0; this.stats.linkCoins = Math.max(this.stats.linkCoins, this.curLink); this.emit('linkEnd', { coins: this.curLink }); } }
    if (this.inv > 0) this.inv -= DT;
    this.sumi = Math.min(T.sumi.rest, this.sumi + T.sumi.recover * DT);
  }
  puff(list) { for (const it of list) this.emit('burst', { it, s: posOf(it, this.b.s) }); }

  collide(it, side) {
    const b = this.b;
    if (this.inv > 0) { if (it.k.cls !== 'plank') { b.ignore = it.id; } return; }
    if (this.linkT > 0 && it.k.lite) { it.dead = 1; this.puff([it]); this.score += T.score.burst * this.mult(); return; }
    if (it.kind === 'cat') { it.hop = this.time; b.ignore = it.id; return this.stumble(it); }
    if (side) { bounce(b, it); return this.stumble(it); }
    if (this.darumaT > 0) { this.darumaT = 0; this.inv = T.invulnAfterDaruma; it.dead = 1; this.puff([it]); this.puff(this.track.clear(b.s - 1, b.s + 5, b.s)); this.emit('darumaSave'); return; }
    this.down('wipeout', it);
  }
  stumble(it) {
    if (this.sumi < T.sumi.danger && this.darumaT <= 0) return this.down('caught', it);
    if (this.sumi < T.sumi.danger) { this.darumaT = 0; this.inv = T.invulnAfterDaruma; this.sumi = T.sumi.surge + 3; this.emit('darumaSave'); return; }
    this.sumi = T.sumi.surge; this.inv = Math.max(this.inv, 0.25); this.streak = 0; this.emit('stumble', { kind: it.kind, dir: Math.sign(laneX(it.lane) - this.b.x) || 1 });
  }
  down(why, it) { this.phase = 'down'; if (this.linkT > 0) { this.stats.linkCoins = Math.max(this.stats.linkCoins, this.curLink); this.linkT = 0; } this.emit('down', { why, it }); }

  // Near misses and clean clears, judged as each obstacle's front goes by.
  passing(items, prevS) {
    const b = this.b;
    for (const it of items) {
      if (it.passed || it.k.cls === 'plank') continue; const p = posOf(it, b.s); if (p > b.s) continue; it.passed = true;
      if (this.m.fly || this.inv > 0) continue;
      const dl = Math.abs(it.lane - b.lane);
      if (dl === 0 && !it.dead && it.id !== b.ignore) { if (it.k.cls === 'low' && b.y > 0.3) { this.cleared++; if (it.kind === 'cat') { this.stats.cats++; it.stretch = this.time; this.emit('cat'); } } else if (it.k.cls === 'bar' && b.slide > 0) { this.addBond(T.bond.clean); this.score += T.score.clean * this.mult(); } }
      else if (it.k.cls === 'tall' && b.y < it.h && ((b.laneT < 0.42 && it.lane === b.from) || (it.k.moving && dl === 1 && b.laneT < 0.9))) { this.stats.nearMiss++; this.addBond(T.bond.nearMiss); this.score += T.score.nearMiss * this.mult(); this.emit('near', { side: Math.sign(it.lane - b.lane) }); }
    }
  }
  collect(prevS) {
    const b = this.b, p = this.p, cs = this.track.coins, paw = this.pow.paw > 0, link = this.linkT > 0, cy = b.y + 0.85;
    for (const c of cs) {
      if (c.s < b.s - 3) continue; if (c.s > b.s + (paw || link ? T.magnet.reach : 1.4)) break; if (c.got) continue;
      let by = 0;
      if (c.pull) { c.pull += DT; const k = Math.min(1, c.pull * 5.5); c.x += (b.x - c.x) * k; c.y += (cy - c.y) * k; c.s += (b.s + 0.5 - c.s) * k; if (c.pull > 0.17) by = 1; }
      else if (Math.abs(c.s - b.s) < 0.75 && Math.abs(c.x - b.x) < 1.0 && Math.abs(c.y - cy) < 1.05) by = 1;
      else if (!c.sky && Math.abs(c.s - p.s) < 0.7 && Math.abs(c.x - p.x) < 0.9 && Math.abs(c.y - p.y - 0.85) < 1.1) by = 2;
      else if (link || (paw && c.s - b.s < T.magnet.reach * 0.8 && Math.abs(c.x - b.x) < T.lane.w * 1.4 && Math.abs(c.y - cy) < T.magnet.radius)) c.pull = DT;
      if (!by) continue;
      c.got = by; this.stats.coins++; this.score += T.score.coin * this.mult(); if (link) this.curLink++;
      if (by === 1) { this.streak = c.run === this.lastRun ? this.streak + 1 : 1; this.lastRun = c.run; if (this.streak % T.bond.coinLineSize === 0) { this.addBond(T.bond.coinLine); } }
      this.emit('coin', { x: c.x, y: c.y, s: c.s, by, n: this.streak });
    }
    for (const q of this.track.picks) {
      if (q.got || q.s < b.s - 2) continue; if (q.s > b.s + 1.2) break;
      if (Math.abs(q.s - b.s) < 1 && Math.abs(laneX(q.lane) - b.x) < 1.15 && Math.abs(q.y - cy) < 1.7) { q.got = 1; this.take(q); }
    }
  }
  take(q) {
    if (q.type === 'card') { const id = this.pickCard(this.stats.cardIds); this.stats.cards++; this.stats.cardIds.push(id); this.emit('card', { id }); return; }
    this.power(q.type);
  }
  power(type) {
    const t = powerTime(type, this.upgrades[type]); this.pow[type] = t; this.powMax[type] = t; this.stats.powerups++; this.emit('power', { type });
    if (type === 'koi') { this.stats.glides++; this.b.slide = 0; this.b.jb = 0; this.track.skyRibbon(this.b.s + 16, this.b.s + this.speed * t - 4, this.r); }
  }
  // Player-triggered
  link() { if (this.phase !== 'run' || this.bond < T.bond.petals || this.linkT > 0) return false; this.bond = 0; this.linkT = T.bond.linkTime; this.curLink = 0; this.stats.links++; this.p.linkSide = this.b.lane > 0 ? -1 : this.b.lane < 0 ? 1 : (this.p.x < this.b.x ? -1 : 1); this.emit('link'); return true; }
  daruma() { if (this.phase !== 'run' || this.darumaCount < 1 || this.darumaT > 0) return false; this.darumaCount--; this.darumaT = this.darumaMax = powerTime('daruma', this.upgrades.daruma); this.emit('daruma'); return true; }
  rescueCost() { return 2 ** this.rescues; }
  rescue() { const b = this.b; this.rescues++; this.phase = 'run'; this.inv = T.rescue.invuln; this.sumi = T.sumi.rest * 0.75; b.x = laneX(b.lane); b.slide = 0; b.ignore = 0; this.puff(this.track.clear(b.s - 8, b.s + this.speed * T.rescue.clearSeconds, b.s)); this.emit('rescued'); }

  // The partner reads the road, keeps out of your lane, and can always vault. They never collide with anything.
  partner(items) {
    const p = this.p, b = this.b, v = this.speed, link = this.linkT > 0, fly = this.m.fly;
    if (link) { const t = b.x + p.linkSide * 1.12; p.x += (t - p.x) * Math.min(1, DT * 13); p.off += (0 - p.off) * DT * 9; p.y += (b.y - p.y) * Math.min(1, DT * 20); p.vy = 0; p.grounded = b.grounded; p.slide = b.slide; p.s = b.s + p.off; p.lane = clamp(Math.round(p.x / T.lane.w), -1, 1); p.wait = 0.2; return; }
    if (fly) { const l = b.lane === 0 ? (p.lane || 1) : 0; p.lane = l; const t = laneX(l); p.x += clamp(t - p.x, -DT * 9, DT * 9); p.y += (T.glide.y - 0.5 - p.y) * DT * 2.8; p.vy = 0; p.grounded = false; p.off += (-1.4 - p.off) * DT * 4; p.s = b.s + p.off; return; }
    p.wait -= DT; p.slide -= DT;
    // what is in lane l between the partner and `reach` metres on?
    const look = (l, reach) => { let best = null, bp = 1e9; for (const it of items) { if (it.dead || it.lane !== l) continue; const q = posOf(it, b.s); if (q + it.len < p.s - 0.4 || q > p.s + reach) continue; if (it.k.top && p.y > it.h - 0.5) continue; if (q < bp) { bp = q; best = it; } } return best && { it: best, d: bp - p.s }; };
    if (p.wait <= 0) {
      let best = p.lane, bc = 1e9;
      for (let l = -1; l <= 1; l++) { if (Math.abs(l - p.lane) > 1) continue; const a = look(l, v * 0.95); let c = Math.abs(l - p.lane) * 0.6; if (l === b.lane) c += 24; if (a) { if (a.it.k.cls === 'tall') c += a.d < 1 && l !== p.lane ? 30 : 7; else if (a.it.k.cls !== 'plank') c += 0.4; } for (const q of this.track.coins) { if (q.s > p.s + 14) break; if (q.s > p.s + 4 && !q.got && !q.sky && Math.abs(q.x - laneX(l)) < 0.5) { c -= 1.4; break; } } if (c < bc) { bc = c; best = l; } }
      if (best !== p.lane) { p.lane = best; p.wait = 0.3; }
    }
    const crowd = Math.abs(p.x - b.x) < 1.2; p.off += ((crowd ? 1.7 : 0.35) - p.off) * DT * (crowd ? 9 : 2.5); p.s = b.s + p.off;
    const dx = T.lane.w / 0.2 * DT, tx = laneX(p.lane); p.x += clamp(tx - p.x, -dx, dx);
    const a = look(p.lane, v * 0.5);
    if (a && p.grounded) { if (a.it.k.cls === 'low' && a.d < v * 0.24) { p.vy = T.jump.v; p.grounded = false; } else if (a.it.k.cls === 'bar' && a.d < v * 0.16) p.slide = Math.max(p.slide, 0.42); else if (a.it.k.cls === 'tall' && a.d < v * 0.3) { p.vy = T.geta.v * 0.9; p.grounded = false; p.slide = 0; } }
    let g = 0; for (const it of items) { if (it.dead || Math.abs(p.x - laneX(it.lane)) > it.k.w + 0.3) continue; const q = posOf(it, b.s); if (p.s + 0.4 < q || p.s - 0.3 > q + it.len) continue; if (it.k.cls === 'plank') g = Math.max(g, it.h * clamp((p.s + 0.35 - q) / it.len)); else if (it.k.cls === 'tall') g = Math.max(g, it.h); else if (it.k.cls === 'low' && p.y < it.h) g = Math.max(g, it.h); }
    if (!p.grounded) { p.vy -= T.jump.gravity * DT; p.y += p.vy * DT; if (p.y <= g) { p.y = g; p.vy = 0; p.grounded = true; } }
    else if (g > p.y + 0.5) { p.y += Math.min(g - p.y, DT * 16); } else if (g < p.y - 0.08) { p.grounded = false; p.vy = 0; } else p.y = g;
  }
}
