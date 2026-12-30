// Accessible menus, HUD, results and settings. All words live here.
import { DISTRICTS, LEADS, LINK, PALETTE as K, POWER, SCORE, type LeadId } from '../config';
import type { Action } from '../sim/body';
import type { Sim } from '../sim/sim';
import type { Saved } from '../store';
import { BADGE, drawFace, petals, wordmark, PETAL } from '../view/art2d';
const N = (n: number) => n.toLocaleString('en-US'), btn = (t: string, a: string, c = '') => `<button class="btn ${c}" data-a="${a}"><span>${t}</span></button>`, ic = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, I = K.ink;
const ICON = {
  coin: ic(`<circle cx="12" cy="12" r="10" fill="#D59F45" stroke="${I}" stroke-width="1.6"/><g transform="translate(12 12.500) scale(.29)">${petals('#FBF3E0')}</g>`),
  omamori: ic(`<path d="M12 2q-4 1-2 4M12 2q4 1 2 4" fill="none" stroke="#F6EADA" stroke-width="2"/><path d="M6.500 9L9 6h6l2.500 3v12h-11z" fill="#EE93A3" stroke="${I}" stroke-width="1.5"/><g transform="translate(12 15) scale(.17)">${petals('#FBE3E6')}</g>`),
  koi: ic(`<path d="M2 8q8-3 13 1t7-2q-2 5 1 9-5-3-9 0T2 17z" fill="#F6BCC6" stroke="${I}" stroke-width="1.5"/><circle cx="6" cy="11" r="1.700" fill="${I}"/>`),
  geta: ic(`<path d="M4 7h16v4H4z" fill="#D2A068" stroke="${I}" stroke-width="1.5"/><path d="M8 7q4-6 8 0" fill="none" stroke="#EE93A3" stroke-width="2.500"/><path d="M8 13h8l-8 3h8l-8 3h8" fill="none" stroke="#C9C6CC" stroke-width="1.800"/>`),
  paw: ic(`<circle cx="12" cy="14" r="8" fill="#F6EADA" stroke="${I}" stroke-width="1.5"/><ellipse cx="12" cy="16" rx="4" ry="3" fill="#EE8FA0"/><g fill="#EE8FA0"><circle cx="7.500" cy="11.500" r="1.600"/><circle cx="10.500" cy="9.500" r="1.600"/><circle cx="13.500" cy="9.500" r="1.600"/><circle cx="16.500" cy="11.500" r="1.600"/></g>`),
  pause: ic('<path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/>'), swap: ic('<path d="M4 8h12l-3.500-3.500L14 3l6 6-6 6-1.500-1.500L16 10H4zM20 16H8l3.500 3.500L10 21l-6-6 1-1 5-5 1.500 1.500L8 14h12z" transform="scale(.92) translate(1 0)"/>'),
};
const LINES = '<i class="lines" aria-hidden="true"><i></i><i></i><i></i></i>';
export function portrait(who: LeadId, f: Parameters<typeof drawFace>[1], size = 96) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = c.height = size * 2; c.className = 'portrait'; c.setAttribute('aria-hidden', 'true'); g.scale((size * 2) / 256, (size * 2) / 256); const p = (d: string, fill: string, w = 8) => { const q = new Path2D(d); g.fillStyle = fill; g.fill(q); if (w) { g.lineWidth = w; g.strokeStyle = K.ink; g.lineJoin = 'round'; g.stroke(q); } };
  if (who === 'b') { p('M52 150Q22 140 34 112 18 92 42 78 42 48 74 52 90 26 118 38 140 22 162 42 194 38 198 68 224 78 214 104 232 128 206 150 210 178 184 176H70Q46 178 52 150Z', '#393338'); }
  p('M34 256Q40 214 96 208H160Q216 214 222 256Z', who === 'a' ? '#F3E6D3' : '#37343A'); if (who === 'b') p('M108 210L128 250 148 210Z', '#FBF3E4', 6); for (const x of [56, 200]) p(`M${x - 14} 146a14 18 0 1 0 28 0a14 18 0 1 0-28 0`, '#E6A172'); p('M128 74C176 74 198 104 198 142 198 184 168 214 128 214S58 184 58 142C58 104 80 74 128 74Z', '#E6A172');
  g.save(); g.translate(128, 148); g.scale(0.62, 0.62); drawFace(g, f, who); g.restore();
  if (who === 'a') { p('M52 116Q46 30 128 30T204 116Q166 92 128 92T52 116Z', '#37343A'); p('M46 122Q80 88 128 88T210 122Q214 134 200 132 160 108 128 108T56 132Q42 134 46 122Z', '#F3E6D3'); g.save(); g.translate(128, 62); p('M-26-22Q0-30 26-22L18 20Q0 25-18 20Z', '#FBF7F3', 5); g.scale(0.55, 0.55); g.fillStyle = '#EE8FA0'; for (let i = 0; i < 5; i++) { g.fill(new Path2D(PETAL)); g.rotate(Math.PI * 0.4); } g.restore(); }
  else { p('M58 128Q46 92 76 78 88 52 116 62 134 50 152 64 184 60 192 88 208 104 198 130 188 108 172 100 176 114 166 112 158 92 138 96 118 88 106 106 92 96 84 112 66 110 58 128Z', '#4B434A', 7); g.strokeStyle = '#221E20'; g.lineWidth = 9; for (const s of [-1, 1]) { g.beginPath(); g.roundRect(128 + s * 36 - 27, 130, 54, 42, 16); g.stroke(); } g.beginPath(); g.moveTo(119, 146); g.lineTo(137, 146); g.stroke(); }
  return c;
}
export interface UiEvents { start(): void; resume(): void; quit(): void; pause(): void; swap(): void; act(a: Exclude<Action, ''>): void; lead(l: LeadId): void; change(s: Partial<Saved>): void; title(): void }
export class Ui {
  readonly root: HTMLElement; private v: Record<string, unknown> = {}; private back: Element | null = null; private toastT = 0;
  constructor(host: HTMLElement, private save: Saved, private on: UiEvents) {
    const r = (this.root = document.createElement('div')); r.className = 'ui'; r.innerHTML = `
<section class="title" aria-label="KNDRD: Nakama Run"><div class="brand"><div class="badge">${BADGE}</div><h1><svg class="wm" viewBox="-3 -3 162 47" role="img" aria-label="KNDRD"><g transform="skewX(-12) translate(8 0)">${wordmark('currentColor')}</g></svg><span>Nakama Run</span></h1></div>
<div class="menu"><fieldset class="leads"><legend>Who leads?</legend>${(['a', 'b'] as LeadId[]).map((l) => `<label><input type="radio" name="lead" value="${l}"><span class="card"><span class="pf" data-p="${l}"></span><span><b>${LEADS[l].name}</b><small>${LEADS[l].line}</small></span></span></label>`).join('')}</fieldset>${btn('Start', 'start', 'primary xl')}<div class="row"><span class="best"></span><button class="txt" data-a="mute"></button><button class="txt" data-a="settings">Settings</button></div><p class="how"></p></div></section>
<section class="hud" hidden aria-label="Run"><div class="top"><div class="dist"><b data-h="m">0</b><small>m</small></div><div class="sub"><span>Score <b data-h="score">0</b></span><span class="coins"><i class="ico">${ICON.coin}</i><b data-h="coins">0</b></span></div></div>
<button class="ib pauseb" data-a="pause" aria-label="Pause">${ICON.pause}</button><button class="ib swapb" data-a="swap" aria-label="Swap lead">${ICON.swap}<span>Swap</span></button>
<div class="link" role="meter" aria-label="Kindred Link" aria-valuemin="0" aria-valuemax="${LINK.full}"><svg viewBox="-34 -34 68 68" aria-hidden="true">${[0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a})"><path class="pe" d="${PETAL}"/><path class="pf2" d="${PETAL}"/></g>`).join('')}</svg><span></span></div>
<div class="powers"><div class="pw" data-w="shield" hidden aria-label="Omamori shield">${ICON.omamori}</div>${(['koi', 'geta', 'paw'] as const).map((p) => `<div class="pw" data-w="${p}" hidden><svg class="rg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="21"/><circle class="val" cx="24" cy="24" r="21" pathLength="100"/></svg>${ICON[p]}</div>`).join('')}</div>
<div class="toast" role="status" aria-live="polite"></div><div class="pads" hidden>${([['L', '←', 'Left'], ['R', '→', 'Right'], ['D', '↓', 'Slide'], ['U', '↑', 'Jump']] as const).map(([a, g, l]) => `<button data-pad="${a}" aria-label="${l}">${g}</button>`).join('')}</div></section>
<section class="modal pausem" role="dialog" aria-modal="true" aria-label="Paused" hidden><div class="sheet"><h2>Paused</h2>${LINES}<div class="col">${btn('Resume', 'resume', 'primary')}<button class="txt" data-a="settings">Settings</button><button class="txt" data-a="mute"></button><button class="txt" data-a="quit">End run</button></div></div></section>
<section class="modal results" role="dialog" aria-modal="true" aria-label="Results" hidden></section>
<section class="modal settings" role="dialog" aria-modal="true" aria-label="Settings" hidden><div class="sheet"><h2>Settings</h2>${LINES}<div class="opts"><label><input type="checkbox" data-s="sound"><span>Sound</span></label><label><input type="checkbox" data-s="reduced"><span>Reduced motion<small>No shake or flashes, fewer particles</small></span></label><label><input type="checkbox" data-s="pads"><span>Direction buttons<small>On-screen arrows as well as swipes</small></span></label><label><input type="checkbox" data-s="low"><span>Reduced quality<small>For slower phones. Aims for 30 fps</small></span></label></div>${btn('Done', 'closeSettings', 'primary')}</div></section>`;
    host.append(r); for (const l of ['a', 'b'] as LeadId[]) this.$(`[data-p="${l}"]`).append(portrait(l, 'smile'));
    r.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-a]'); if (!b) return; const a = b.dataset.a!; if (a === 'settings') this.settings(true); else if (a === 'closeSettings') this.settings(false); else if (a === 'mute') this.on.change({ muted: !this.save.muted }); else (this.on as unknown as Record<string, () => void>)[a]?.(); });
    r.addEventListener('change', (e) => { const t = e.target as HTMLInputElement; if (t.name === 'lead') this.on.lead(t.value as LeadId); const k = t.dataset.s; if (k === 'sound') this.on.change({ muted: !t.checked }); if (k === 'reduced') this.on.change({ reduced: t.checked }); if (k === 'pads') this.on.change({ pads: t.checked }); if (k === 'low') this.on.change({ quality: t.checked ? 'low' : 'high' }); });
    for (const p of r.querySelectorAll<HTMLElement>('[data-pad]')) p.addEventListener('pointerdown', (e) => { e.preventDefault(); this.on.act(p.dataset.pad as 'L'); });
    const touch = matchMedia('(pointer:coarse)').matches; this.$('.how').innerHTML = touch ? 'Swipe sideways to change lane, up to jump, down to slide.' : '<kbd>←</kbd><kbd>→</kbd> lanes <kbd>↑</kbd> jump <kbd>↓</kbd> slide <kbd>C</kbd> swap'; this.sync();
  }
  private $<T extends HTMLElement = HTMLElement>(s: string) { return this.root.querySelector<T>(s)!; }
  private put(k: string, v: unknown, f: () => void) { if (this.v[k] !== v) { this.v[k] = v; f(); } }
  sync() { const s = this.save; for (const e of this.root.querySelectorAll('[data-a="mute"]')) { e.textContent = s.muted ? 'Sound off' : 'Sound on'; e.setAttribute('aria-pressed', String(!s.muted)); } const set = (k: string, v: boolean) => { this.$<HTMLInputElement>(`[data-s="${k}"]`).checked = v; }; set('sound', !s.muted); set('reduced', !!s.reduced); set('pads', s.pads); set('low', s.quality === 'low'); this.$('.pads').hidden = !s.pads; this.root.classList.toggle('padson', s.pads); this.$('.best').textContent = s.best ? `Best ${N(s.best)}` : 'No best yet'; this.$<HTMLInputElement>(`input[name=lead][value=${s.lead}]`).checked = true; }
  private focus(s: string) { requestAnimationFrame(() => this.root.querySelector<HTMLElement>(s)?.focus({ preventScroll: true })); }
  settings(v: boolean) { this.$('.settings').hidden = !v; if (v) { this.back = document.activeElement; this.focus('.settings input'); } else (this.back as HTMLElement | null)?.focus?.({ preventScroll: true }); }
  get settingsOpen() { return !this.$('.settings').hidden; }
  title(v: boolean) { this.$('.title').classList.toggle('off', !v); this.$('.title').inert = !v; if (v) { this.sync(); this.focus('.title .btn'); } }
  hud(v: boolean) { this.$('.hud').hidden = !v; this.v = {}; if (v) this.$('.toast').className = 'toast'; }
  pause(v: boolean) { this.$('.pausem').hidden = !v; this.$('.hud').inert = v; if (v) this.focus('.pausem .btn'); }
  toast(t: string, icon: keyof typeof ICON | '' = '', tone = '') { const e = this.$('.toast'); e.className = `toast ${tone}`; void e.offsetWidth; e.innerHTML = `${icon ? `<i class="ico">${ICON[icon]}</i>` : ''}<span>${t}</span>`; e.classList.add('go'); clearTimeout(this.toastT); }
  district(i: number) { this.toast(DISTRICTS[i]!.name, '', 'place'); }
  update(s: Sim) {
    const h = (k: string, v: number) => this.put(k, v, () => { this.$(`[data-h="${k}"]`).textContent = N(v); }); h('m', s.distance); h('score', s.score); h('coins', s.coins);
    this.put('link', s.link, () => { const L = this.$('.link'); L.setAttribute('aria-valuenow', String(s.link)); L.classList.toggle('full', s.link >= LINK.full); this.$('.link span').textContent = s.link >= LINK.full ? 'Rescue ready' : `${s.link}/${LINK.full}`; L.querySelectorAll<SVGPathElement>('.pf2').forEach((p, i) => { const q = Math.max(0, Math.min(1, s.link / 4 - i)); p.style.transform = `scale(${q ? 0.3 + q * 0.7 : 0})`; }); });
    this.put('shield', s.shield, () => { this.$('[data-w=shield]').hidden = !s.shield; }); for (const p of ['koi', 'geta', 'paw'] as const) { const v = Math.ceil((s.power[p] / POWER[p]) * 100); this.put(p, v, () => { const e = this.$(`[data-w=${p}]`); e.hidden = !v; e.querySelector<SVGElement>('.val')!.style.strokeDashoffset = String(100 - v); e.classList.toggle('low', v < 25); }); }
    this.put('danger', s.steps < 2, () => this.root.classList.toggle('danger', s.steps < 2));
  }
  results(s: Sim | null, best: number, isBest: boolean) {
    const e = this.$('.results'); e.hidden = !s; if (!s) return; const row = (a: string, b: string, c: number) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${N(c)}</td></tr>`;
    e.innerHTML = `<div class="sheet"><div class="pair"></div><p class="lab">Distance</p><p class="big">${N(s.distance)}<small> m</small></p>${LINES}<table><tbody>${row('Distance', `${N(s.distance)} m`, s.distance)}${row('Coins', `${N(s.coins)} × ${SCORE.coin}`, s.coins * SCORE.coin)}${row('Holo cards', `${s.cards} × ${SCORE.card}`, s.cards * SCORE.card)}${row('Deliveries', `${s.deliveries} × ${SCORE.delivery}`, s.deliveries * SCORE.delivery)}</tbody><tfoot><tr><th scope="row">Score</th><td></td><td>${N(s.score)}</td></tr><tr class="b"><th scope="row">Best</th><td></td><td>${N(best)}</td></tr></tfoot></table>${isBest ? `<div class="hanko"><svg viewBox="-34 -34 68 68" aria-hidden="true">${petals('currentColor')}</svg><b>New best</b></div>` : ''}<div class="row">${btn('Retry', 'start', 'primary')}<button class="txt" data-a="title">Title screen</button></div></div>`;
    e.querySelector('.pair')!.append(portrait('a', isBest ? 'proud' : 'wiped', 72), portrait('b', isBest ? 'thrilled' : 'wiped', 72)); this.focus('.results .btn');
  }
  dispose() { clearTimeout(this.toastT); this.root.remove(); }
}
