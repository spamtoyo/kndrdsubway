// HUD — kept light: score, coins, pause, power rings, bond blossom, daruma count, short toasts and first-time hints.
import { WORDS as W, PETAL, COLORS as C } from '../data/brand.js';
import { DISTRICTS } from '../data/districts.js';
import { POWERS } from '../data/catalog.js';
import { ICON } from './cardart.js';
import { T } from '../data/tuning.js';
const $ = (h) => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; };
const ring = id => `<div class="pw" data-p="${id}" hidden><svg class="rg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="21"/><circle class="v" cx="24" cy="24" r="21" pathLength="100"/></svg>${ICON[id]}</div>`;
export class Hud {
  constructor(root, on) {
    this.el = $(`<div id="hud" hidden>
      <div class="score"><div class="num"><b id="hs">0</b><span class="mult" id="hm">×1</span></div><div class="sub"><i class="ico">${ICON.coin}</i><span id="hc">0</span></div></div>
      <button class="pause" aria-label="${W.hud.pause}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/></svg></button>
      <div class="powers">${['koi', 'geta', 'paw', 'foil', 'daruma'].map(ring).join('')}</div>
      <button class="bond" aria-label="${W.hud.link}"><svg viewBox="-34 -34 68 68" aria-hidden="true"><circle class="lt" r="32" pathLength="100"/>${[0, 72, 144, 216, 288].map((a, i) => `<g transform="rotate(${a})"><path class="pe" d="${PETAL}"/><path class="pf" data-i="${i}" d="${PETAL}"/></g>`).join('')}</svg><span class="lab"></span></button>
      <button class="dar" aria-label="${W.hud.daruma}"><i class="ico">${ICON.daruma}</i><b id="hd">0</b></button>
      <div class="toast" role="status" aria-live="polite"></div><div class="district"></div><div class="hint"></div></div>`);
    root.append(this.el); const q = s => this.el.querySelector(s); this.q = { s: q('#hs'), m: q('#hm'), c: q('#hc'), d: q('#hd'), bond: q('.bond'), lab: q('.bond .lab'), lt: q('.lt'), toast: q('.toast'), dist: q('.district'), hint: q('.hint'), dar: q('.dar'), pf: [...this.el.querySelectorAll('.pf')], pw: Object.fromEntries([...this.el.querySelectorAll('.pw')].map(e => [e.dataset.p, { e, v: e.querySelector('.v') }])) };
    q('.pause').onclick = on.pause; this.q.bond.onclick = on.link; this.q.dar.onclick = on.daruma; this.v = {}; this.touch = matchMedia('(pointer:coarse)').matches;
  }
  set(k, v, f) { if (this.v[k] !== v) { this.v[k] = v; f(v); } }
  show(v) { this.el.hidden = !v; if (v) { this.q.toast.textContent = ''; this.q.toast.className = 'toast'; this.hint(null); this.q.dist.className = 'district'; } }
  update(sim) {
    const q = this.q; this.set('s', sim.stats.score, v => q.s.textContent = v.toLocaleString('en-US')); this.set('c', sim.stats.coins, v => q.c.textContent = v); this.set('m', sim.mult(), v => { q.m.textContent = '×' + v; q.m.classList.toggle('x2', sim.pow.foil > 0); }); this.set('d', sim.darumaCount, v => { q.d.textContent = v; q.dar.disabled = v < 1; });
    const link = sim.linkT > 0, lv = link ? sim.linkT / T.bond.linkTime * 5 : sim.bond; q.pf.forEach((p, i) => this.set('p' + i, Math.round(Math.max(0, Math.min(1, lv - i)) * 20), v => { p.style.transform = `scale(${v ? .35 + v / 20 * .65 : 0})`; p.style.fill = v >= 20 ? C.sakura : C['sakura-light']; }));
    this.set('rdy', !link && sim.bond >= 5 ? 1 : link ? 2 : 0, v => { q.bond.classList.toggle('ready', v === 1); q.bond.classList.toggle('on', v === 2); q.lab.innerHTML = v === 1 ? (this.touch ? W.hud.linkReady : `<kbd>${W.hud.linkKey}</kbd> ${W.hud.linkReady}`) : v === 2 ? W.hud.link : ''; }); if (link) this.set('lt', Math.round(sim.linkT / T.bond.linkTime * 100), v => q.lt.style.strokeDashoffset = 100 - v);
    for (const id in q.pw) { const v = id === 'daruma' ? sim.darumaT / (sim.darumaMax || 1) : sim.pow[id] / sim.powMax[id], w = q.pw[id]; this.set('w' + id, v > 0 ? Math.ceil(v * 100) : 0, n => { w.e.hidden = !n; w.v.style.strokeDashoffset = 100 - n; w.e.classList.toggle('low', n < 22); }); }
  }
  toast(t, jp = '', icon = '') { const e = this.q.toast; e.className = 'toast'; void e.offsetWidth; e.innerHTML = `${icon ? `<i class="ico">${icon}</i>` : ''}<span>${t}</span>${jp ? `<span lang="ja">${jp}</span>` : ''}`; e.classList.add('go'); }
  power(id) { const p = POWERS.find(p => p.id === id); this.toast(p.name, p.jp, ICON[id]); }
  district(i) { const d = DISTRICTS[i], e = this.q.dist; e.className = 'district'; void e.offsetWidth; e.innerHTML = `<b>${d.name}</b><span lang="ja">${d.jp}</span>`; e.classList.add('go'); }
  hint(k) { if (this.hk === k) return; this.hk = k; const e = this.q.hint; if (!k) { e.classList.remove('go'); return; } const [key, touch, txt] = W.hints[k]; e.innerHTML = (this.touch ? `<b>${touch}</b>` : key.split(' ').map(x => `<kbd>${x}</kbd>`).join('')) + `<span>${txt}</span>`; e.classList.add('go'); }
}
