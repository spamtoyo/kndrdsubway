// The game as one mountable unit: `mountGame(element)` returns a handle whose dispose() removes everything it made.
import { DISTRICTS, SPEED, TICK, TRACK } from './config';
import { Sound, type Sfx } from './audio/sound';
import { bindInput } from './input/input';
import type { Action } from './sim/body';
import { Sim, type SimEvent } from './sim/sim';
import { load, save } from './store';
import { Ui } from './ui/ui';
import { Stage, type Mode, type Snap } from './view/stage';
import type { Pilot } from './world/pilot';
import './ui/style.css';
export interface GameHandle { dispose(): void; /** resolves once the runners are loaded */ ready: Promise<void>; /** development and test access; absent from production builds */ debug?: Debug }
export interface Debug { readonly mode: Mode; readonly paused: boolean; readonly sim: Sim; readonly loops: number; stage: Stage; start(o?: { seed?: number; start?: number }): void; advance(sec: number, pilot?: boolean): void; live(): void; pause(v: boolean): void; frames: number }
let loops = 0;
export function mountGame(host: HTMLElement): GameHandle {
  const root = document.createElement('div'); root.className = 'knr'; const canvas = document.createElement('canvas'); canvas.className = 'view'; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Two friends running up a street of cherry trees'); root.append(canvas); host.append(root);
  const saved = load(); if (saved.reduced === null) saved.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; const sound = new Sound(!saved.muted), stage = new Stage(canvas), dev = import.meta.env.DEV ? new URLSearchParams(location.search) : null;
  let mode: Mode = 'title', paused = false, sim = new Sim({ seed: 1, lead: saved.lead }), queue: Action[] = [], acc = 0, last = 0, raf = 0, overT = 0, best = false, manual = false, pilot: Pilot | null = null, auto = false, half = false, devStart = 0, devSeed = dev?.has('seed') ? Number(dev.get('seed')) >>> 0 : null, frames = 0; const pv: Snap = { s: 0, x: 0, y: 0, ps: 0, px: 0, py: 0 };
  const snap = () => { const b = sim.body, p = sim.partner; pv.s = b.s; pv.x = b.x; pv.y = b.y; pv.ps = p.s; pv.px = p.x; pv.py = p.y; }, apply = () => { root.classList.toggle('reduced', !!saved.reduced); stage.apply({ quality: saved.quality, reduced: !!saved.reduced }); sound.set(!saved.muted); };
  const seed = () => devSeed ?? (Math.random() * 2 ** 31) >>> 0;
  function start(o: { seed?: number; start?: number } = {}) { sound.start(); const fromTitle = mode === 'title' && !(o.start ?? devStart); sim = new Sim({ seed: o.seed ?? seed(), lead: saved.lead, start: o.start ?? devStart }); queue = []; acc = 0; paused = false; overT = 0; best = false; snap(); stage.start(fromTitle); mode = 'run'; saved.runs++; save(saved); ui.title(false); ui.results(null, 0, false); ui.pause(false); ui.hud(true); ui.update(sim); (document.activeElement as HTMLElement | null)?.blur?.(); sound.setMode('run'); sound.fx('start'); }
  function title() { mode = 'title'; paused = false; sim = new Sim({ seed: 1, lead: saved.lead }); snap(); stage.reset(); stage.showResults(); ui.results(null, 0, false); ui.pause(false); ui.hud(false); ui.title(true); sound.setMode('title'); }
  function pause(v: boolean) { if (mode !== 'run' || v === paused) return; paused = v; queue = []; ui.pause(v); sound.setMode(v ? 'pause' : 'run'); last = 0; acc = 0; if (!v) (document.activeElement as HTMLElement | null)?.blur?.(); }
  function finish() { mode = 'results'; best = sim.score > saved.best; if (best) saved.best = sim.score; save(saved); stage.showResults(); ui.hud(false); ui.results(sim, saved.best, best); sound.setMode('results'); }
  const ui = new Ui(root, saved, { start: () => start(), resume: () => pause(false), pause: () => pause(true), quit: () => { ui.pause(false); paused = false; finish(); }, title, swap: () => { if (mode === 'run' && !paused) sim.swap(); }, act: (a) => { if (mode === 'run' && !paused && queue.length < 3) queue.push(a); }, lead: (l) => { saved.lead = l; save(saved); sim = new Sim({ seed: 1, lead: l }); snap(); sound.start(); sound.fx('swap'); }, change: (c) => { Object.assign(saved, c); save(saved); apply(); ui.sync(); sound.start(); sound.fx('tick'); } });
  const SFX: Partial<Record<SimEvent['t'], Sfx>> = { lane: 'lane', jump: 'jump', slide: 'slide', land: 'land', warn: 'warn', stumble: 'stumble', shieldGone: 'shield', rescue: 'rescue', wipeout: 'crash', delivery: 'delivery', linkFull: 'link', swap: 'swap', noSwap: 'no', recover: 'recover', powerEnd: 'end' };
  const NAMES = { omamori: 'Omamori shield', card: 'Holo card +100', koi: 'Koi glider', geta: 'Spring geta', paw: 'Lucky paw', foil: 'Foil burst' } as const;
  function handle(e: SimEvent) {
    stage.event(e, sim); if (e.t === 'stumble' || e.t === 'shieldGone') buzz(35); else if (e.t === 'rescue') buzz([25, 40, 25]); else if (e.t === 'wipeout') buzz([60, 40, 110]); const f = SFX[e.t]; if (f) sound.fx(f);
    if (e.t === 'pickup') { if (e.p.kind === 'coin') sound.fx('coin', sim.coins); else { sound.fx(e.p.kind === 'card' ? 'card' : 'power'); ui.toast(NAMES[e.p.kind], e.p.kind === 'omamori' || e.p.kind === 'koi' || e.p.kind === 'geta' || e.p.kind === 'paw' ? e.p.kind : ''); } }
    else if (e.t === 'stumble') ui.toast('The ink is close', '', 'warn'); else if (e.t === 'shieldGone') ui.toast('Shield broken', 'omamori'); else if (e.t === 'rescue') ui.toast('Caught you', '', 'warn'); else if (e.t === 'linkFull') ui.toast('Kindred Link ready'); else if (e.t === 'delivery') ui.toast('Lantern delivered +500', '', 'place'); else if (e.t === 'recover') ui.toast('The ink falls back'); else if (e.t === 'warn') ui.toast(e.o.kind === 'van' ? 'Van ahead' : 'Scooter ahead'); else if (e.t === 'noSwap') ui.toast('Swap on a clear stretch'); else if (e.t === 'district') ui.district(e.i); else if (e.t === 'wipeout') { mode = 'over'; overT = 0; ui.hud(false); sound.setMode('over'); }
  }
  function update(dt: number) {
    if (!paused) {
      if (mode === 'run') { acc = Math.min(acc + dt, 0.1); while (acc >= TICK && (mode as Mode) === 'run') { acc -= TICK; snap(); sim.step(pilot && auto ? pilot.act(sim) : queue.shift() || ''); for (const e of sim.drain()) handle(e); } if ((mode as Mode) === 'run') ui.update(sim); sound.heat = Math.min(1, (sim.speed - SPEED.start) / (SPEED.cap - SPEED.start)); }
      else if (mode === 'over' && (overT += dt) > 2.1) finish();
    }
    stage.frame(paused ? 0 : dt, mode, sim, acc / TICK, pv, best); frames++;
  }
  function frame(now: number) { raf = requestAnimationFrame(frame); if (manual) return; if (last && now - last < (saved.quality === 'low' ? 31 : stage.phone ? 10.5 : 0)) return; /* 120 Hz phones run at 60 to stay cool */ const raw = last ? (now - last) / 1000 : TICK; last = now; if (raw < 0.5 && !document.hidden) stage.adapt(raw); update(Math.min(raw, 0.1)); void half; }
  const unbind = bindInput(canvas, { playing: () => mode === 'run' && !paused, act: (a) => { if (queue.length < 3) queue.push(a); }, swap: () => { sim.swap(); }, pause: () => { if (ui.settingsOpen) ui.settings(false); else if (mode === 'run') pause(!paused); }, enter: () => { if (ui.settingsOpen) return; if (mode === 'title' || mode === 'results') start(); else if (paused) pause(false); }, blur: () => { if (!auto) pause(true); } });
  const sizes = new ResizeObserver(() => stage.resize()); sizes.observe(canvas); const buzz = (p: number | number[]) => { if (stage.phone && !saved.reduced) navigator.vibrate?.(p); }, lost = (e: Event) => { e.preventDefault(); pause(true); }; canvas.addEventListener('webglcontextlost', lost);
  const resize = () => stage.resize(), wake = () => sound.start(), hide = () => sound.suspend(document.hidden); addEventListener('resize', resize); for (const n of ['pointerdown', 'pointerup', 'touchend']) addEventListener(n, wake, true); /* iOS only unlocks sound on release */
  document.addEventListener('visibilitychange', hide);
  apply(); title(); raf = requestAnimationFrame(frame); loops++;
  const handleOut: GameHandle = { ready: stage.ready, dispose() { cancelAnimationFrame(raf); loops--; unbind(); removeEventListener('resize', resize); for (const n of ['pointerdown', 'pointerup', 'touchend']) removeEventListener(n, wake, true); sizes.disconnect(); canvas.removeEventListener('webglcontextlost', lost); document.removeEventListener('visibilitychange', hide); sound.dispose(); ui.dispose(); stage.dispose(); root.remove(); } };
  if (import.meta.env.DEV) {
    void import('./world/pilot').then(({ Pilot }) => { pilot = new Pilot(); });
    const p = document.createElement('div'); p.className = 'dev'; p.innerHTML = `<select aria-label="Start district">${DISTRICTS.map((d, i) => `<option value="${i}">${d.name}</option>`).join('')}</select><input type="number" placeholder="seed" aria-label="Seed" value="${devSeed ?? ''}"><label><input type="checkbox"> pilot</label><button>go</button>`; if (dev!.has('tools')) root.append(p);
    p.querySelector('select')!.onchange = (e) => { devStart = +(e.target as HTMLSelectElement).value * TRACK.district; }; p.querySelector<HTMLInputElement>('input[type=number]')!.onchange = (e) => { const v = (e.target as HTMLInputElement).value; devSeed = v === '' ? null : Number(v) >>> 0; }; p.querySelector<HTMLInputElement>('input[type=checkbox]')!.onchange = (e) => { auto = (e.target as HTMLInputElement).checked; }; p.querySelector('button')!.onclick = () => start();
    handleOut.debug = { get mode() { return mode; }, get paused() { return paused; }, get sim() { return sim; }, get loops() { return loops; }, get frames() { return frames; }, stage, start, pause, live() { manual = false; last = 0; }, advance(sec, fly = false) { manual = true; const was = auto; auto = fly; for (let i = Math.round(sec * 60); i > 0; i--) { stage.mute = i > 1; update(TICK); } auto = was; } } as Debug;
  }
  return handleOut;
}
