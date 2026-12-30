// MAIN — the flow between screens and the fixed-step loop.
import { applyBrand, WORDS as W } from './data/brand.js';
import { T } from './data/tuning.js';
import { DISTRICTS } from './data/districts.js';
import { CARDS } from './data/catalog.js';
import { Save } from './core/save.js';
import { Sim, DT } from './game/sim.js';
import { posOf } from './game/track.js';
import { Autopilot } from './game/autopilot.js';
import { Scene, INTRO } from './render/scene.js';
import { Audio } from './audio/audio.js';
import { Hud } from './ui/hud.js';
import { Screens } from './ui/screens.js';
import { ICON } from './ui/cardart.js';
import { bindInput } from './input.js';

applyBrand(); document.title = W.title;
const Q = new URLSearchParams(location.search), demo = Q.get('demo') === '1' || location.hash === '#demo', fixedSeed = Q.has('seed') ? (parseInt(Q.get('seed'), 10) >>> 0) || 1 : null;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; document.documentElement.classList.toggle('reduced', reduced);
// The demo plays on a throwaway wallet so a recording never touches real progress.
const mem = {}; const save = new Save(demo ? { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } } : undefined);
const audio = new Audio(save.data.sound), root = document.getElementById('ui'), canvas = document.getElementById('view'), scene = new Scene(canvas, reduced);
let mode = 'home', mt = 0, sim = null, acc = 0, last = 0, queue = [], paused = false, prev = {}, pilot = demo ? new Autopilot() : null, hold = 0, rescueT = 0, runs = 0, stampedSeen = [], hintUsed = {};
const newSeed = () => fixedSeed ?? (Math.random() * 1e9 >>> 0);
const makeSim = () => new Sim({ seed: newSeed(), multiplier: save.data.multiplier, upgrades: save.data.upgrades, daruma: save.data.daruma, pickCard: got => { const left = CARDS.filter(c => !save.data.cards[c.id] && !got.includes(c.id)), pool = left.length ? left : CARDS; return pool[Math.floor(Math.random() * pool.length)].id; } });
const snap = () => { const b = sim.b, p = sim.p; prev.s = b.s; prev.x = b.x; prev.y = b.y; prev.ps = p.s || b.s - .9; prev.px = p.x; prev.py = p.y; };

const ui = new Screens(root, save, {
  start: () => begin(), again: () => begin(true), home: () => goHome(), leave: () => { bank(); goHome(); }, resume: () => setPause(false), rescue: () => doRescue(), letgo: () => finish(),
  sound: () => { save.data.sound = !save.data.sound; save.write(); audio.set(save.data.sound); audio.fx('tick'); }, changed: () => dress(), fx: n => { audio.start(); audio.fx(n); }, panel: v => { scene.panel = v && innerWidth > 900 ? 1 : 0; },
});
const hud = new Hud(root, { pause: () => setPause(true), link: () => sim?.link(), daruma: () => useDaruma() });
function dress() { scene.crew(save.data.lead, save.data.partner); scene.darumaSkin(save.data.darumaSkin); }
function set(m) { mode = m; mt = 0; document.body.dataset.mode = m; audio.setMode({ home: 'home', intro: 'run', run: 'run', down: 'down', rescue: 'down', results: 'results' }[m]); }
function goHome() { ui.results(false); ui.pause(false); ui.rescue(false); hud.show(false); paused = false; sim = makeSim(); snap(); scene.reset(); scene.cut = true; set('home'); ui.home(true); }
function begin(quick) {
  if (mode === 'intro' || mode === 'run') return; audio.start(); ui.close(true); ui.closeViewer(); scene.panel = 0; ui.results(false); ui.home(false); if (mode !== 'home') { sim = makeSim(); } snap(); scene.reset(); acc = 0; queue = []; stampedSeen = save.data.stamp.done.slice(); if (pilot) pilot = new Autopilot(); runs++;
  audio.fx('start'); document.activeElement?.blur?.(); hud.v = {}; if (quick) { scene.cut = true; startRun(); } else set('intro');
}
function startRun() { set('run'); hud.show(true); hud.update(sim); hud.district(0); }
function useDaruma() { if (mode === 'run' && !paused && sim.daruma()) { save.data.daruma = sim.darumaCount; save.write(); } }
function setPause(v) { if (v === paused || (v && mode !== 'run')) return; paused = v; ui.pause(v); audio.setMode(v ? 'pause' : 'run'); if (!v) { last = 0; hold = .35; } }
let banked = null; function bank() { if (banked === sim) return null; banked = sim; const s = sim.stats; s.linkCoins = Math.max(s.linkCoins, sim.curLink); save.data.daruma = sim.darumaCount; return save.finishRun(s); }
function finish() { ui.rescue(false); hud.show(false); const r = bank(); set('results'); ui.results(true, sim.stats, r || { missions: save.missionView(null), stamped: [], newBest: false }); audio.fx('flip'); r?.stamped.forEach((s, i) => s && setTimeout(() => audio.fx('stamp'), 780 + i * 350)); if (r?.newBest) setTimeout(() => audio.fx('stamp'), 1500); }
function doRescue() { const c = sim.rescueCost(); if (mode !== 'rescue' || save.data.omamori < c) return; save.data.omamori -= c; save.write(); ui.rescue(false); sim.rescue(); hud.show(true); audio.fx('rescue'); set('run'); snap(); }

bindInput(canvas, {
  playing: () => mode === 'run' && !paused, act: a => { if (queue.length < 3) queue.push(a); }, link: () => sim.link(), daruma: useDaruma,
  escape: () => { if (ui.closeViewer()) return true; if (mode === 'run') { setPause(!paused); return true; } return ui.close(); },
  any: () => { if (mode === 'home') { if (ui.open) { ui.close(); return; } begin(); } else if (mode === 'intro' && mt > .3) { mt = INTRO; } },
});
addEventListener('resize', () => scene.resize());
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'run' && !demo) setPause(true); audio.suspend(true); } else { last = 0; if (save.data.sound) audio.suspend(false); } });
addEventListener('pointerdown', () => audio.start(), { capture: true });

const SFX = { lane: 'lane', slide: 'slide', land: 'land', near: 'near', linkReady: 'ready', link: 'link', power: 'power', powerEnd: 'end', card: 'card', stumble: 'stumble', down: 'crash', daruma: 'daruma', darumaSave: 'save', cat: 'cat' };
function handle(e) {
  scene.event(e, sim); if (SFX[e.t]) audio.fx(SFX[e.t]);
  if (e.t === 'coin') { if (e.by === 1 || Math.random() < .3) audio.fx('coin', e.n); } else if (e.t === 'jump') audio.fx(e.geta ? 'geta' : 'jump'); else if (e.t === 'petal') audio.fx('petal', e.n); else if (e.t === 'burst') audio.fx('near');
  if (e.t === 'power') hud.power(e.type); else if (e.t === 'link') hud.toast(W.toast.link, '仲間', ICON.link); else if (e.t === 'card') { const c = CARDS.find(c => c.id === e.id); hud.toast(`${W.toast.card}: ${c.name}`, c.jp); } else if (e.t === 'stumble') hud.toast(W.toast.stumble); else if (e.t === 'darumaSave') hud.toast(W.toast.saved, '', ICON.daruma); else if (e.t === 'daruma') hud.toast(W.toast.daruma, '達磨', ICON.daruma); else if (e.t === 'near') hud.toast(W.toast.near); else if (e.t === 'district') hud.district(e.i);
  const k = { lane: 'lane', jump: 'jump', slide: 'slide', link: 'link', daruma: 'daruma' }[e.t]; if (k && hud.hk === k) { hintUsed[k] = (hintUsed[k] || 0) + 1; if (hintUsed[k] >= 2 || k === 'link' || k === 'daruma') { save.data.seen[k] = true; save.write(); } hud.hint(null); }
  if (e.t === 'down') { hud.hint(null); set('down'); }
}
// Hints appear only in front of the thing they are about, and only until you have done it twice.
function hints() {
  const seen = save.data.seen; let k = null; if (demo) return; const b = sim.b, reach = sim.speed * 1.35;
  if (!sim.m.fly) for (const it of sim.near) { if (it.lane !== b.lane || it.k.moving) continue; const d = posOf(it, b.s) - b.s; if (d < 1 || d > reach || b.y > 1) continue; const c = it.k.cls; if (sim.linkT > 0 && it.k.lite) continue; const h = c === 'low' ? 'jump' : c === 'bar' ? 'slide' : c === 'tall' ? 'lane' : null; if (h && !seen[h]) k = h; break; }
  if (!k && !seen.link && sim.bond >= 5) k = 'link'; if (!k && !seen.daruma && seen.jump && seen.slide && b.s > 420 && sim.darumaCount > 0 && sim.darumaT <= 0) k = 'daruma'; hud.hint(k);
}
let horns = new WeakSet(), mTick = 0;
function tick() {
  snap(); let a = queue.shift() || ''; if (pilot) a = pilot.act(sim); const n0 = sim.darumaCount; sim.step(a); if (sim.darumaCount !== n0) { save.data.daruma = sim.darumaCount; }
  for (const e of sim.drain()) handle(e); for (const it of sim.near) if (it.k.moving && !horns.has(it)) { horns.add(it); audio.fx('horn'); }
  if (++mTick % 30 === 0 && mode === 'run') { hints(); audio.heat = Math.min(1, (sim.speed - T.speed.start) / (T.speed.cap - T.speed.start) * 1.15); save.missionView(sim.stats).forEach((m, i) => { if (m.done && !stampedSeen[i]) { stampedSeen[i] = true; audio.fx('stamp'); hud.toast(`${W.toast.mission}: ${m.text}`); } }); }
}
let manual = false;
function frame(now) { requestAnimationFrame(frame); if (manual) return; const raw = last ? (now - last) / 1000 : 1 / 60; last = now; if (!document.hidden) scene.adapt(raw < .5 ? raw : 0); update(Math.min(.05, raw)); }
function update(dt) {
  if (!paused) { mt += dt;
    if (mode === 'home' && demo && mt > 2.4) begin();
    if (mode === 'intro' && mt >= INTRO) startRun();
    if (mode === 'run') { if (hold > 0) hold -= dt; else { acc = Math.min(acc + dt, .1); while (acc >= DT && mode === 'run') { acc -= DT; tick(); } } hud.update(sim); }
    else if (mode === 'down' && mt > 1.15) { hud.show(false); if (demo) finish(); else { set('rescue'); rescueT = T.rescue.time; ui.rescue(true, sim.rescueCost(), save.data.omamori); } }
    else if (mode === 'rescue') { rescueT -= dt; ui.rescueT(Math.max(0, rescueT / T.rescue.time)); if (rescueT <= 0) finish(); }
    else if (mode === 'results' && demo && mt > 5) begin(true);
  }
  scene.frame(paused ? 0 : dt, mode === 'intro' && mt >= INTRO ? 'run' : mode, mt, sim, acc / DT, prev);
}
dress(); goHome(); ui.sound(); requestAnimationFrame(frame); document.body.classList.add('ready');
void DISTRICTS;
// A small hook for automated checks and recordings.
globalThis.KNDRD = { get mode() { return mode; }, get sim() { return sim; }, save, scene, ui, begin, finish, goHome,
  // Stop the clock and move it by hand: advance(seconds, { pilot }) simulates at 60 Hz and draws only the last frame.
  advance(sec, o = {}) { manual = true; const keep = pilot; if (o.pilot) pilot = o.pilot; for (let i = Math.round(sec * 60); i > 0; i--) { scene.mute = i > 1; update(1 / 60); } pilot = keep; }, live() { manual = false; last = 0; } };
