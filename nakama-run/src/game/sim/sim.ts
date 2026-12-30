// One run, advanced in fixed 1/60 s ticks with no rendering or DOM.
import { CHASE, LINK, PICKUP, POWER, SCORE, TICK, TRACK, districtAt, laneX, lapOf, speedAt, type LeadId } from '../config';
import { Track } from '../world/generator';
import { changing, moveTo, newBody, newOut, stepBody, type Action, type Body } from './body';
import { frontOf, type Obstacle, type Pickup } from './objects';
import { Partner } from './partner';
export type SimEvent =
  | { t: 'jump' | 'land' | 'slide' | 'recover' | 'linkFull' | 'clasp' | 'shieldGone' | 'rescue' | 'wipeout' | 'swap' | 'delivery' | 'noSwap' } | { t: 'lane'; dir: number }
  | { t: 'pickup'; p: Pickup } | { t: 'powerEnd'; kind: Timed } | { t: 'stumble'; o: Obstacle } | { t: 'warn'; o: Obstacle } | { t: 'burst'; o: Obstacle } | { t: 'district'; i: number };
export type Timed = 'koi' | 'geta' | 'paw';
export interface SimOptions { seed?: number; lead?: LeadId; start?: number; speed?: (s: number) => number }
export class Sim {
  readonly seed: number; readonly track: Track; readonly speedFn: (s: number) => number; lead: LeadId; body: Body; partner: Partner; out = newOut();
  time = 0; phase: 'run' | 'over' = 'run'; steps: number = CHASE.steps; clean = 0; immune = 0; protect = 0; stumble = 0; rescueT = 0; claspT = 0; claspDue = false; swapT = 0; coins = 0; cards = 0; deliveries = 0; link = 0; rescues = 0; hits = 0; shield = false;
  power: Record<Timed, number> = { koi: 0, geta: 0, paw: 0 }; speed: number; events: SimEvent[] = []; near: Obstacle[] = []; private district: number; readonly start: number; private nextDelivery: number;
  constructor(o: SimOptions = {}) {
    this.seed = o.seed ?? 1; this.start = o.start ?? 0; this.speedFn = o.speed ?? speedAt; this.lead = o.lead ?? 'a'; this.track = new Track(this.seed, this.speedFn, this.start);
    const l = this.lead === 'a' ? -1 : 0; this.body = newBody(l, this.start); this.partner = new Partner(this.body, l === -1 ? 0 : -1); // A starts left, B centre
    this.speed = this.speedFn(this.start); this.district = Math.floor(this.start / TRACK.district); this.nextDelivery = lapOf(this.start) * TRACK.lap + TRACK.deliveryAt; if (this.nextDelivery <= this.start) this.nextDelivery += TRACK.lap; this.track.extend(this.start + TRACK.ahead);
  }
  get distance() { return Math.floor(this.body.s - this.start); }
  get score() { return this.distance + SCORE.coin * this.coins + SCORE.card * this.cards + SCORE.delivery * this.deliveries; }
  get safe() { return this.immune > 0 || this.protect > 0; }
  drain() { const e = this.events; this.events = []; return e; }
  private emit(e: SimEvent) { this.events.push(e); }

  step(act: Action = '') {
    if (this.phase !== 'run') return; const b = this.body, T = this.track; this.time += TICK;
    this.speed = this.speedFn(b.s) * (this.rescueT > 0 ? CHASE.rescueSpeed : this.stumble > 0 ? CHASE.stumbleSpeed : 1);
    if (T.cursor < b.s + TRACK.ahead) T.extend(b.s + TRACK.ahead); else if (T.cursor < b.s + TRACK.ahead + 50) T.work(2); T.prune(b.s - TRACK.behind);
    this.near.length = 0; for (const o of T.obstacles) { if (o.s > b.s + 70) break; this.near.push(o); }
    const fly = this.power.koi > 0, s0 = b.s, o = stepBody(b, this.rescueT > 0 ? '' : act, this.near, this.speed, TICK, { fly, immune: this.safe || fly, jump: this.power.geta > 0 ? POWER.getaJump : 1 }, this.out);
    if (o.lane) this.emit({ t: 'lane', dir: o.lane }); if (o.jumped) this.emit({ t: 'jump' }); if (o.landed) this.emit({ t: 'land' }); if (o.slid) this.emit({ t: 'slide' });
    if (o.hit) this.hit(o.hit, o.side); if ((this.phase as string) !== 'run') return;
    for (const n of this.near) if (n.shape.move && !n.warned && !n.dead && b.s > n.s - n.shape.move.wake) { n.warned = true; if (n.kind !== 'daruma') this.emit({ t: 'warn', o: n }); }
    this.collect(s0); this.partner.step(b, T, this.speed, fly); this.timers(b.s - s0);
    if (b.s >= this.nextDelivery) { this.nextDelivery += TRACK.lap; this.deliveries++; this.emit({ t: 'delivery' }); }
    const d = Math.floor(b.s / TRACK.district); if (d !== this.district) { this.district = d; this.emit({ t: 'district', i: districtAt(b.s) }); }
  }
  private timers(ds: number) {
    const tick = (k: 'immune' | 'protect' | 'stumble' | 'rescueT' | 'claspT' | 'swapT') => { if (this[k] > 0) this[k] = Math.max(0, this[k] - TICK); }; tick('immune'); tick('protect'); tick('stumble'); tick('rescueT'); tick('claspT'); tick('swapT');
    for (const k of ['koi', 'geta', 'paw'] as Timed[]) if (this.power[k] > 0) { this.power[k] = Math.max(0, this.power[k] - TICK); if (!this.power[k]) { this.emit({ t: 'powerEnd', kind: k }); if (k === 'koi') this.landing(); } }
    if (this.steps < CHASE.steps) { this.clean += ds; if (this.clean >= CHASE.recoverMetres) { this.steps++; this.clean = 0; this.emit({ t: 'recover' }); } }
    if (this.claspDue && this.quiet(1.5) && this.partner.mode === 'side') { this.claspDue = false; this.claspT = LINK.claspTime; this.emit({ t: 'clasp' }); }
  }
  /** Straight, level road with nothing to react to: safe for a swap or a hand clasp. */
  quiet(sec: number) { const b = this.body; return b.grounded && b.y < 0.05 && !changing(b) && b.slideT <= 0 && this.power.koi <= 0 && this.stumble <= 0 && this.rescueT <= 0 && [-1, 0, 1].every((l) => (l !== b.lane && l !== this.partner.lane) || this.track.laneClear(l, b.s - 1, b.s + this.speed * sec, b.s)); }
  swap() { if (this.phase !== 'run' || this.swapT > 0 || this.claspT > 0 || !this.quiet(0.9)) { this.emit({ t: 'noSwap' }); return false; } this.lead = this.lead === 'a' ? 'b' : 'a'; this.swapT = 0.45; this.emit({ t: 'swap' }); return true; }

  private hit(o: Obstacle, side: boolean) {
    if (this.safe) return; this.hits++; this.clean = 0;
    if (this.shield) { this.shield = false; this.immune = CHASE.immune; this.emit({ t: 'shieldGone' }); this.toSafety(o, side); return; }
    this.steps--;
    if (this.steps > 0) { this.immune = CHASE.immune; this.stumble = CHASE.stumbleTime; this.emit({ t: 'stumble', o }); this.toSafety(o, side); return; }
    if (this.link >= LINK.full) { this.link = 0; this.claspDue = false; this.claspT = 0; this.steps = 1; this.rescues++; this.protect = CHASE.rescueProtect; this.rescueT = CHASE.rescueTime; this.emit({ t: 'rescue' }); this.toSafety(o, side); return; }
    this.phase = 'over'; this.emit({ t: 'wipeout' });
  }
  /** After an impact, put the runner somewhere proven clear for longer than the immunity lasts. */
  private toSafety(o: Obstacle, side: boolean) {
    const b = this.body; b.queued = 0; b.slideT = 0; if (o.shape.cls === 'low' || o.shape.cls === 'bar') { o.dead = true; o.struck = this.time; }
    const need = this.speed * (CHASE.immune + 0.3), here = b.lane, order = side ? [b.fromLane, here] : [here]; for (const l of [here - 1, here + 1, here - 2, here + 2]) if (l >= -1 && l <= 1 && !order.includes(l)) order.push(l);
    let best = order[0]!, room = -1; for (const l of order) { let q = 0; while (q < need && this.track.laneClear(l, b.s - 0.7, b.s + q + 1, b.s, true)) q += 1; if (q > room) { room = q; best = l; } if (q >= need) break; }
    if (best !== here || changing(b)) { if (b.grounded && b.y > 0.1) { b.grounded = false; b.vy = 0; } moveTo(b, best); }
  }
  private landing() { // the corridor is reserved by the generator; this covers flights shortened or extended by other events
    const b = this.body; this.immune = Math.max(this.immune, 0.5); for (const o of this.track.obstacles) { const f = frontOf(o, b.s); if (!o.dead && f < b.s + this.speed * 1.1 && f + o.shape.len > b.s - 1) { o.dead = true; this.emit({ t: 'burst', o }); } }
    b.vy = 0;
  }
  private collect(s0: number) {
    const b = this.body, cy = b.y + (b.slideT > 0 ? 0.4 : 0.9), paw = this.power.paw > 0;
    for (const p of this.track.pickups) {
      if (p.s > b.s + 4) break; if (p.got) continue;
      if (p.pull) { p.pull += TICK; const k = Math.min(1, p.pull * 6); p.x += (b.x - p.x) * k; p.y += (cy - p.y) * k; p.s += (b.s + 0.1 - p.s) * k; }
      else if (paw && p.kind === 'coin' && Math.hypot(p.s - b.s, p.x - b.x, p.y - cy) < POWER.pawReach) p.pull = TICK;
      const r = p.kind === 'coin' ? PICKUP.coin : PICKUP.other, ds = p.s < s0 ? s0 - p.s : p.s > b.s ? p.s - b.s : 0; // swept
      if (ds < r + 0.29 && Math.abs(p.x - b.x) < r + 0.32 && Math.abs(p.y - cy) < r + 0.6) { p.got = true; this.take(p); }
    }
  }
  take(p: Pickup) {
    this.emit({ t: 'pickup', p });
    switch (p.kind) {
      case 'coin': this.coins++; if (this.link < LINK.full && ++this.link === LINK.full) { this.claspDue = true; this.emit({ t: 'linkFull' }); } break;
      case 'omamori': this.shield = true; break;
      case 'card': this.cards++; break;
      case 'koi': if (this.power.geta) { this.power.geta = 0; } this.power.koi = POWER.koi; break;
      case 'geta': if (this.power.koi) { this.power.koi = 0; this.landing(); } this.power.geta = POWER.geta; break;
      case 'paw': this.power.paw = POWER.paw; break;
      case 'foil': { const b = this.body; for (const o of this.track.obstacles) { const f = frontOf(o, b.s); if (o.shape.breakable && !o.dead && f > b.s - 0.5 && f < b.s + POWER.foilReach) { o.dead = true; this.emit({ t: 'burst', o }); } } }
    }
  }
}
export { laneX };
