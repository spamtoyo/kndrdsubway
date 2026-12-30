// The partner never collides and never collects. They hold a clear neighbouring lane; when there is none they
// fall in 1.7 m behind and replay the lead's own path by distance, jumps and ramps included.
import { PARTNER, RUNNER, TICK, laneX } from '../config';
import { smooth } from '../rng';
import type { Track } from '../world/generator';
import type { Body } from './body';
interface Trace { s: number; x: number; y: number; slide: boolean; air: boolean }
export class Partner {
  x: number; y = 0; s: number; lane: number; mode: 'side' | 'trail' = 'side'; /** 0 = beside the lead, 1 = in the lead's footsteps */ w = 0; slide = false; air = false; hold = 0;
  private fromX: number; private shift = 1; private off = 0; private trace: Trace[] = [];
  constructor(lead: Body, lane: number) { this.lane = lane; this.x = this.fromX = laneX(lane); this.s = lead.s; }
  private at(s: number, lead: Body): Trace { const t = this.trace; for (let i = t.length - 1; i > 0; i--) { const a = t[i - 1]!, b = t[i]!; if (a.s <= s) { const k = Math.min(1, (s - a.s) / Math.max(1e-6, b.s - a.s)); return { s, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, slide: a.slide, air: a.air }; } } return t[0] || { s, x: lead.x, y: lead.y, slide: false, air: false }; }
  step(lead: Body, track: Track, v: number, flying: boolean) {
    this.trace.push({ s: lead.s, x: lead.x, y: lead.y, slide: lead.slideT > 0, air: !lead.grounded }); if (this.trace.length > 90) this.trace.shift();
    this.hold = Math.max(0, this.hold - TICK);
    const clear = (l: number) => l >= -1 && l <= 1 && track.laneClear(l, this.s - 0.8, lead.s + v * PARTNER.look + 1, lead.s), beside = (l: number) => Math.abs(l - lead.lane) === 1;
    if (this.mode === 'side') { if (flying || !beside(this.lane) || !clear(this.lane)) { this.mode = 'trail'; this.hold = 0.35; } }
    else if (!flying && this.w >= 1 && this.hold <= 0 && lead.y < 0.05 && lead.grounded && lead.laneT >= RUNNER.laneTime && this.y < 0.05) {
      const l = [lead.lane - 1, lead.lane + 1].sort((a, b) => Math.abs(a - this.lane) - Math.abs(b - this.lane)).find(clear); if (l !== undefined) { this.lane = l; this.mode = 'side'; this.fromX = this.x; this.shift = 0; }
    }
    const goal = this.mode === 'trail' ? 1 : 0, d = TICK / PARTNER.blend; this.w = goal > this.w ? Math.min(goal, this.w + d) : Math.max(goal, this.w - d);
    if (this.shift < 1) this.shift = Math.min(1, this.shift + d);
    const open = this.w >= 1 && lead.y < 0.05 && track.laneClear(lead.lane, this.s - 1.2, lead.s + v * 0.45, lead.s) ? 1 : 0, want = (this.lane >= lead.lane ? 1 : -1) * PARTNER.aside * open; this.off += Math.max(-0.07, Math.min(0.07, want - this.off));
    const k = smooth(this.w), s = lead.s - PARTNER.back * k, p = this.at(s, lead), sideX = this.fromX + (laneX(this.lane) - this.fromX) * smooth(this.shift);
    this.s = s; this.x = this.mode === 'trail' ? sideX + (p.x + this.off - sideX) * k : sideX; this.y = this.w > 0 ? p.y * (this.mode === 'trail' ? 1 : k) : 0; this.slide = this.w > 0.5 && p.slide; this.air = this.w > 0.4 && p.air;
    if (this.w <= 0) this.fromX = laneX(this.lane);
  }
}
