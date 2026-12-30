// All sound is synthesised here; there are no audio files. A lo-fi loop in A hirajoshi with plucked koto, and taiko that joins as you speed up.
const SC = [0, 2, 3, 7, 8]; // hirajoshi: A B C E F
const midi = (n: number) => 440 * 2 ** ((n - 69) / 12), deg = (d: number, base = 57) => base + 12 * Math.floor(d / 5) + SC[((d % 5) + 5) % 5]!;
// two eight-bar melodies, 8 eighth-notes a bar, scale degrees; . is a rest
const MEL = [
  ['5 . 7 . 8 . 7 5', '. . 3 . 5 . . .', '4 . 5 . 7 . 5 4', '. . 2 . 3 . . .', '5 . 7 . 10 . 8 7', '. . 8 . 7 5 . .', '4 . 5 7 . 5 3 .', '2 . . . 0 . . .'],
  ['10 . . 8 . 7 . .', '8 . 7 . 5 . . .', '7 . . 5 . 4 . 3', '. . 5 . . . . .', '10 . 12 . 13 . 12 10', '. . 8 . 10 . . .', '7 8 7 5 . 3 . 4', '5 . . . . . . .'],
].map(s => s.map(b => b.split(' ').map((x) => (x === '.' ? null : +x))));
const BASS = [[45, 52], [41, 48], [48, 43], [40, 47], [45, 52], [41, 53], [48, 47], [40, 45]];
const CHORD = [[57, 60, 64, 71], [53, 57, 60, 64], [55, 60, 64, 71], [52, 59, 64, 67], [57, 60, 64, 71], [53, 57, 60, 65], [55, 60, 64, 71], [52, 56, 59, 64]];
export type Sfx = 'coin' | 'lane' | 'jump' | 'slide' | 'land' | 'warn' | 'power' | 'end' | 'card' | 'stumble' | 'crash' | 'shield' | 'rescue' | 'link' | 'delivery' | 'tick' | 'no' | 'swap' | 'start' | 'recover';
export type Mood = 'title' | 'run' | 'over' | 'pause' | 'results';
export class Sound {
  private x: AudioContext | null = null; private out!: GainNode; private mus!: GainNode; private lp!: BiquadFilterNode; private sfx!: GainNode; private rev!: ConvolverNode; private noise!: AudioBuffer; private next = 0; private timer = 0; private lc = 0; private n = 0; private buf: Record<number, AudioBuffer> = {}; mode: Mood = 'title'; heat = 0;
  constructor(public on: boolean) {}
  start() { // must be called from a user gesture
    if (this.x) { if (this.x.state === 'suspended' && this.on) this.x.resume().catch(() => {}); return; } const AC = globalThis.AudioContext; if (!AC) return;
    try { const x = this.x = new AC(); this.out = x.createGain(); this.out.gain.value = this.on ? .9 : 0; const c = x.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; this.out.connect(c).connect(x.destination);
      this.mus = x.createGain(); this.mus.gain.value = .5; this.lp = x.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 5200; this.mus.connect(this.lp).connect(this.out); this.sfx = x.createGain(); this.sfx.gain.value = .75; this.sfx.connect(this.out);
      const len = x.sampleRate * 1.6, ir = x.createBuffer(2, len, x.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; } this.rev = x.createConvolver(); this.rev.buffer = ir; const rg = x.createGain(); rg.gain.value = .22; this.rev.connect(rg).connect(this.lp);
      const nb = x.createBuffer(1, x.sampleRate, x.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.noise = nb; this.next = x.currentTime + .1; this.timer = window.setInterval(() => this.sched(), 60); } catch { this.x = null; }
  }
  set(on: boolean) { this.on = on; if (!this.x) { if (on) this.start(); return; } this.out.gain.setTargetAtTime(on ? .9 : 0, this.x.currentTime, .05); if (on) this.x.resume().catch(() => {}); }
  suspend(v: boolean) { if (this.x) (v ? this.x.suspend() : this.x.resume()).catch(() => {}); }
  setMode(m: Mood) { this.mode = m; if (this.x) this.lp.frequency.setTargetAtTime({ title: 3800, run: 6500, over: 420, pause: 700, results: 3000 }[m], this.x.currentTime, .18); }
  // Karplus-Strong pluck, rendered once per note
  koto(f: number): AudioBuffer { const k = Math.round(f * 10); const had = this.buf[k]; if (had) return had; const sr = this.x!.sampleRate, N = Math.round(sr / f), len = sr * 1.7 | 0, b = this.x!.createBuffer(1, len, sr), d = b.getChannelData(0), r = new Float32Array(N); let p = 0; for (let i = 0; i < N; i++) { const w = Math.random() * 2 - 1; p = p * .35 + w * .65; r[i] = p * (i < N * .13 ? 1.5 : .85); } let j = 0; for (let i = 0; i < len; i++) { const a = r[j]!, n = r[(j + 1) % N]!; d[i] = a * (1 - i / len); r[j] = (a * .52 + n * .48) * .9965; j = (j + 1) % N; } return this.buf[k] = b; }
  play(buf: AudioBuffer, t: number, g: number, dest: AudioNode, rate = 1, bend = 0) { const s = this.x!.createBufferSource(), a = this.x!.createGain(); s.buffer = buf; s.playbackRate.setValueAtTime(rate, t); if (bend) s.playbackRate.linearRampToValueAtTime(rate * bend, t + .12); a.gain.value = g; s.connect(a); a.connect(dest); if (dest === this.mus) a.connect(this.rev); s.start(t); }
  tone(type: OscillatorType, f0: number, f1: number, t: number, dur: number, g: number, dest: AudioNode, att = .003) { const o = this.x!.createOscillator(), a = this.x!.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + att); a.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(a).connect(dest); o.start(t); o.stop(t + dur + .02); return a; }
  hiss(t: number, dur: number, g: number, f: number, q: number, dest: AudioNode, type: BiquadFilterType = 'bandpass', f1 = f, att = .002) { const s = this.x!.createBufferSource(), b = this.x!.createBiquadFilter(), a = this.x!.createGain(); s.buffer = this.noise; b.type = type; b.frequency.setValueAtTime(f, t); if (f1 !== f) b.frequency.exponentialRampToValueAtTime(f1, t + dur); b.Q.value = q; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + att); a.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(b).connect(a).connect(dest); s.start(t, Math.random() * .5); s.stop(t + dur + .02); }
  taiko(t: number, g: number, f = 78) { this.tone('sine', f * 1.9, f, t, .5, g, this.mus, .002); this.tone('triangle', f * 3.1, f * 1.4, t, .12, g * .35, this.mus); this.hiss(t, .05, g * .5, 900, .8, this.mus); }
  sched() {
    const x = this.x; if (!x || x.state !== 'running') return; if (this.next < x.currentTime - .3) this.next = x.currentTime + .05; const run = this.mode === 'run' || this.mode === 'over' || this.mode === 'pause', bpm = 84 + (run ? this.heat * 16 : 0), s16 = 60 / bpm / 4;
    while (this.next < x.currentTime + .2) { const n = this.n++, st = n % 16, bar = Math.floor(n / 16), b8 = bar % 8, sect = Math.floor(bar / 8) % 4, t = this.next + (st % 2 ? s16 * .16 : 0), m = this.mus, h = this.heat; this.next += s16;
      if (st === 0) for (const [i, k] of CHORD[b8]!.entries()) { const a = this.tone('triangle', midi(k), midi(k), t + i * .012, s16 * 17, .035, m, .25); a.connect(this.rev); }
      if (st === 0 || st === 10) { const f = midi(BASS[b8]![st ? 1 : 0]! - 12); this.tone('sine', f, f, t, st ? .5 : .9, .26, m, .012); this.tone('triangle', f * 2, f * 2, t, .3, .05, m, .01); }
      if (st % 2 === 0) { const v: number | null = MEL[sect === 2 ? 1 : 0]![b8]![st / 2] ?? null; if (v !== null && !(sect === 3 && b8 % 2)) { const f = midi(deg(v)); this.play(this.koto(f), t + Math.random() * .008, .34, m, 1, st === 0 && b8 % 4 === 0 ? 1.03 : 0); if (st === 0) this.play(this.koto(f / 2), t + .02, .17, m); } else if (sect && st === 12) this.play(this.koto(midi(deg(b8 % 3, 69))), t, .1, m); }
      if (run || this.mode === 'results') { if (st === 0 || st === 7 || (st === 10 && bar % 2)) this.tone('sine', 120, 44, t, .26, .5, m, .002); if (st === 4 || st === 12) { this.hiss(t, .15, .22, 1700, .7, m); this.tone('triangle', 210, 150, t, .09, .13, m); } if (st % 2 === 0) this.hiss(t, .035, st % 4 === 2 ? .085 : .045, 8200, .8, m, 'highpass'); }
      else if (st === 8) this.hiss(t, .5, .012, 5200, .5, m);
      if (run && h > .28) { if (st === 0 || st === 6) this.taiko(t, .32 + h * .3); if (h > .5 && (st === 3 || st === 11 || st === 14)) this.taiko(t, .2 + h * .14, 112); if (h > .72 && b8 % 4 === 3 && st >= 12) this.taiko(t, .2 + (st - 12) * .07, 92); if (h > .6 && st % 4 === 2) this.hiss(t, .03, .1, 2600, 3, m); }
    }
  }
  fx(n: Sfx, p = 0) {
    const x = this.x; if (!x || !this.on || x.state !== 'running') return; const t = x.currentTime + .001, s = this.sfx, chime = (f: number, d = 0, g = .1) => { this.tone('sine', f, f, t + d, .55, g, s); this.tone('sine', f * 2.76, f * 2.76, t + d, .22, g * .35, s); }, pluck = (l: number[], gap: number, g: number) => l.forEach((m, i) => this.play(this.koto(midi(m)), t + i * gap, g, s));
    switch (n) {
      case 'coin': if (t - this.lc < .035) return; this.lc = t; chime(midi(deg(10 + (p % 10))), 0, .07); break;
      case 'lane': this.tone('triangle', 1150, 720, t, .05, .2, s, .001); this.hiss(t, .03, .2, 2300, 4, s); break;
      case 'jump': this.hiss(t, .2, .12, 500, 1, s, 'bandpass', 1900, .02); this.tone('sine', 260, 520, t, .16, .1, s); break;
      case 'slide': this.hiss(t, .42, .3, 2600, .9, s, 'bandpass', 700, .05); break;
      case 'land': this.tone('sine', 150, 70, t, .09, .2, s); break;
      case 'warn': for (const f of [392, 494]) { this.tone('square', f, f, t, .14, .035, s, .01); this.tone('square', f, f, t + .2, .22, .035, s, .01); } break;
      case 'power': pluck([69, 72, 76, 81], .05, .42); break;
      case 'end': this.tone('triangle', 620, 330, t, .25, .1, s); break;
      case 'card': [81, 83, 88, 93].forEach((m, i) => chime(midi(m), i * .08, .08)); break;
      case 'stumble': this.tone('sawtooth', 190, 80, t, .2, .14, s); this.hiss(t, .16, .3, 420, 1, s); break;
      case 'crash': this.tone('sine', 130, 32, t, .7, .7, s); this.hiss(t, .5, .4, 700, .6, s, 'lowpass', 120); this.hiss(t + .1, 1.4, .22, 300, .7, s, 'bandpass', 900, .5); break;
      case 'shield': this.tone('triangle', 900, 300, t, .16, .22, s); this.hiss(t, .22, .28, 3200, 1.4, s, 'bandpass', 1200); break;
      case 'rescue': pluck([57, 64, 69, 76, 81], .06, .55); this.taiko(t, .5); break;
      case 'link': [76, 81, 88].forEach((m, i) => chime(midi(m), i * .07, .1)); break;
      case 'delivery': this.taiko(t, .5); this.taiko(t + .18, .5, 100); pluck([69, 76, 81, 88, 93], .09, .5); break;
      case 'recover': chime(midi(81), 0, .07); chime(midi(88), .1, .07); break;
      case 'swap': this.tone('triangle', 520, 780, t, .08, .16, s); this.tone('triangle', 780, 520, t + .08, .08, .14, s); break;
      case 'tick': this.tone('triangle', 900, 700, t, .04, .14, s, .001); break;
      case 'no': this.tone('triangle', 240, 190, t, .12, .16, s); break;
      case 'start': this.taiko(t, .6); this.taiko(t + .3, .6, 100); break;
    }
  }
  dispose() { clearInterval(this.timer); this.x?.close().catch(() => {}); this.x = null; }
}
