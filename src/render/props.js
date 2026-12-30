// PROPS — everything in the street. Obstacles: front face at z=0, body runs back to -z, centred on the lane.
// Side props: face +x (the road) with their front at x=0; the world turns them round for the right-hand side.
import { THREE } from './toon.js';
import { Geo } from './geo.js';
import { CELL } from './atlas.js';
import { COLORS as B } from '../data/brand.js';
const PI = Math.PI, H = PI / 2, wood = '#8A5F43', woodD = '#5C3F31', woodL = '#C79A6B', stone = '#A9A39B', stoneD = '#7F7A76', ink = '#2B2829', steel = '#8C8890', lac = '#A8443C', leaf = '#5F7350', leafD = '#465A41', blo = '#F2B3BE', bloL = '#FAD6DB', warm = '#FFDFA6';
const wheel = (g, x, y, z, r = 0.3, w = 0.2, hub = '#D8D2CA') => g.cyl(r, r, w, x, y, z, ink, { r: [0, 0, H], seg: 14 }).cyl(r * .55, r * .55, w + .03, x, y, z, hub, { r: [0, 0, H], seg: 10 });
const sign2 = (g, w, h, x, y, z, cell, o = {}) => { g.box(w + .08, h + .08, .07, x, y, z, ink, o); g.plane(w, h, x, y, z + .045, '#fff', { tex: cell, ...o }); g.plane(w, h, x, y, z - .045, '#fff', { tex: cell, r: [0, PI, 0], ...o }); };
const lantern = (g, x, y, z, k = 1, c = '#FFE9C9', cell = CELL.lantern) => { g.lathe([[0, -.26], [.1, -.26], [.2, -.16], [.235, 0], [.2, .16], [.1, .26], [0, .26]].map(p => [p[0] * k, p[1] * k]), x, y, z, c, { glow: .95, seg: 12 }); g.cyl(.11 * k, .11 * k, .06 * k, x, y + .27 * k, z, ink, { seg: 10 }).cyl(.11 * k, .11 * k, .06 * k, x, y - .27 * k, z, ink, { seg: 10 }); g.plane(.3 * k, .34 * k, x, y, z + .24 * k, '#fff', { tex: cell, cut: true, glow: .6 }); };
const sideLantern = (g, x, y, z, k = 1) => g.lathe([[0, -.26], [.1, -.26], [.2, -.16], [.235, 0], [.2, .16], [.1, .26], [0, .26]].map(p => [p[0] * k, p[1] * k]), x, y, z, '#FFE9C9', { glow: .95, seg: 10 }).cyl(.11 * k, .11 * k, .06 * k, x, y + .27 * k, z, ink, { seg: 8 }).cyl(.11 * k, .11 * k, .06 * k, x, y - .27 * k, z, ink, { seg: 8 });

/* ---------- obstacles ---------- */
export const PROPS = {};
const def = (name, f, opt = {}) => { PROPS[name] = { f, opt }; };
const OB = { lift: 1, outline: .026 };

def('truck', g => { const L = 6.6;
  g.rbox(1.66, 1.45, 4.4, .07, 0, 1.52, -2.25, '#F4EEE6', { tint: 1 });                       // box
  g.rbox(1.72, .09, 4.5, .03, 0, 2.26, -2.25, B['sakura-dark']);                              // roof edge
  g.plane(1.4, .7, 0, 1.68, -.035, '#fff', { tex: CELL.tofu });
  g.box(1.62, .1, .03, 0, 1.16, -.03, B['sakura-dark']);
  g.rbox(1.66, .28, L - .1, .06, 0, .64, -L / 2, '#4A4648');
  g.box(1.6, .2, .1, 0, .5, -.05, B.cream).plane(.46, .24, 0, .5, .005, '#fff', { tex: CELL.plate });
  for (const x of [-.66, .66]) g.rbox(.2, .16, .08, .03, x, .72, -.02, '#E0574C', { glow: .8 });
  g.rbox(1.62, 1.55, 1.7, .16, 0, 1.45, -5.6, '#F4EEE6', { tint: 1 }).box(1.5, .5, 1.1, 0, 1.75, -5.55, '#35424E').rbox(1.66, .09, 1.7, .03, 0, 2.24, -5.6, '#F4EEE6');
  for (const z of [-1.1, -5.6]) for (const x of [-.72, .72]) wheel(g, x, .32, z, .32, .24);
}, OB);
def('float', g => { const L = 8;
  g.rbox(1.76, .32, L - .1, .05, 0, .78, -L / 2, lac); g.box(1.82, .1, L, 0, .98, -L / 2, B.gold);
  g.rbox(1.5, 1.35, L - .7, .04, 0, 1.68, -L / 2, '#4B332B');
  g.plane(1.5, .6, 0, 1.36, -.33, '#fff', { tex: CELL.drape }); g.plane(1.42, .56, 0, 1.98, -.33, '#fff', { tex: CELL.festival });
  for (const x of [-.82, .82]) for (const z of [-.18, -L * .36, -L * .66, -L + .2]) g.cyl(.075, .075, 1.55, x, 1.75, z, lac, { seg: 8 });
  g.rbox(1.84, .16, L, .03, 0, 2.62, -L / 2, lac); g.box(1.88, .06, L + .06, 0, 2.52, -L / 2, B.gold);
  for (const x of [-.6, 0, .6]) lantern(g, x, 2.3, -.05, .72, '#FFE9C9', x ? CELL.lantern2 : CELL.lantern);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) g.lathe([[0, -.16], [.12, -.1], [.15, 0], [.12, .1], [0, .16]], s * .92, 2.3, -1 - i * 1.5, '#FFE9C9', { glow: .9, seg: 8 });
  for (const s of [-1, 1]) for (const z of [-1.4, -L + 1.4]) { g.cyl(.52, .52, .14, s * .86, .52, z, woodD, { r: [0, 0, H], seg: 16 }).cyl(.4, .4, .16, s * .86, .52, z, woodL, { r: [0, 0, H], seg: 16 }).cyl(.12, .12, .2, s * .86, .52, z, B.gold, { r: [0, 0, H], seg: 8 }); }
}, OB);
def('vending', g => {
  g.box(1.4, .1, 1.2, 0, .26, -.62, woodL); for (const x of [-.52, .52]) for (const z of [-.2, -1.05]) wheel(g, x, .12, z, .12, .1, steel);
  g.rbox(1.3, 1.82, .92, .06, 0, 1.23, -.6, '#C9677A', { tint: 1 }).plane(1.14, 1.64, 0, 1.24, -.128, '#fff', { tex: CELL.vend, glow: .55 });
  g.box(.06, 1.2, .06, -.6, .85, -1.14, steel, { r: [-.18, 0, 0] }).box(.06, 1.2, .06, .6, .85, -1.14, steel, { r: [-.18, 0, 0] });
  g.box(1.36, .07, .97, 0, 1.5, -.6, B.gold).box(.07, 1.86, .97, .3, 1.24, -.6, B.gold);
}, OB);
def('boulder', g => {
  g.ico(1.12, 0, .95, -1.3, '#8E8A8B', { d: 1, s: [.84, 1.08, 1.12], r: [.1, .5, 0] }).ico(.6, -.35, .4, -.45, '#A19C9A', { d: 1, s: [.9, .8, .8] }).ico(.55, .5, .35, -2.2, '#7C7879', { d: 1 });
  g.ico(.85, .02, 1.66, -1.3, B.moss, { d: 1, s: [.86, .42, 1.1] });
  g.torus(.93, .075, 0, 1.18, -1.3, '#E9DCC0', { r: [H, 0, 0], s: [.93, 1.18, 1], seg2: 20 }); for (const x of [-.5, 0, .5]) g.box(.17, .3, .03, x, .98, -.17 - Math.abs(x) * .28, B.paper, { r: [.1, 0, .12] });
}, OB);
const tuner = (g, z0 = 0) => { // an invented coupe: long nose, ducktail, boxy arches
  const P = (a) => { const s = new THREE.Shape(); a.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); return s; };
  g.extrude(P([[0, .28], [0, .72], [.1, .84], [1.05, .86], [3.0, .8], [4.2, .7], [4.42, .5], [4.42, .26]]), 1.6, 0, 0, z0, '#E8E1DA', { r: [0, H, 0], tint: 1 });
  g.extrude(P([[.75, .84], [1.2, 1.26], [2.3, 1.28], [3.05, .8]]), 1.28, 0, 0, z0, '#2F3640', { r: [0, H, 0] });
  g.extrude(P([[1.12, 1.25], [1.22, 1.31], [2.25, 1.33], [2.36, 1.25]]), 1.3, 0, 0, z0, '#E8E1DA', { r: [0, H, 0], tint: 1 });
  g.box(1.66, .06, .34, 0, 1.03, z0 - .16, ink); for (const x of [-.6, .6]) g.box(.06, .2, .1, x, .93, z0 - .2, ink);
  g.box(1.5, .14, .05, 0, .66, z0 + .0, ink); for (const x of [-.56, .56]) for (const d of [-.14, .14]) g.cyl(.085, .085, .06, x + d, .66, z0 + .02, '#E0574C', { r: [H, 0, 0], glow: 1, seg: 12 });
  g.plane(.44, .22, 0, .44, z0 + .012, '#fff', { tex: CELL.plate }); g.box(1.62, .14, 4.3, 0, .24, z0 - 2.2, ink); g.box(1.64, .05, 4.32, 0, .6, z0 - 2.22, B.cream);
  for (const x of [-.52, .52]) g.cyl(.06, .06, .16, x, .24, z0 + .05, steel, { r: [H, 0, 0], seg: 8 });
  for (const z of [-.85, -3.5]) for (const x of [-.76, .76]) wheel(g, x, .31, z0 + z, .31, .22, B.gold);
};
def('tuner', g => tuner(g), OB);
def('tunerSide', g => { const t = new Geo(); tuner(t, 2.2); /* turned to face the road at an angle */ mergeInto(g, t, -1, 0, 0, 2.5); }, {});
def('scooter', g => { // rides toward the runner: headlight on the +z side
  wheel(g, 0, .27, -.25, .27, .13); wheel(g, 0, .27, -1.6, .27, .15); g.box(.16, .7, .12, 0, .62, -.34, steel, { r: [.28, 0, 0] });
  g.rbox(.4, .66, .16, .06, 0, .72, -.42, '#6F7F5C', { tint: 1, r: [.2, 0, 0] }).rbox(.36, .12, .7, .04, 0, .36, -.85, '#6F7F5C', { tint: 1 }).rbox(.4, .42, .7, .1, 0, .62, -1.35, '#6F7F5C', { tint: 1 }).rbox(.34, .1, .6, .04, 0, .87, -1.25, ink);
  g.ball(.12, 0, 1.0, -.34, '#FFF4D0', { glow: 1 }).box(.72, .05, .06, 0, 1.12, -.5, ink); for (const x of [-.36, .36]) g.ball(.07, x, 1.24, -.5, steel);
  g.rbox(.62, .6, .56, .06, 0, 1.2, -1.75, B.cream).plane(.44, .44, 0, 1.2, -1.46, '#fff', { tex: CELL.rice }).box(.64, .08, .58, 0, 1.5, -1.75, B['sakura-dark']);
  g.rbox(.42, .56, .3, .1, 0, 1.22, -1.15, '#35506B').ball(.2, 0, 1.62, -1.08, B.cream).box(.3, .12, .1, 0, 1.6, -.9, '#35424E'); for (const x of [-.24, .24]) g.box(.1, .1, .5, x, 1.24, -.82, '#35506B', { r: [.2, 0, 0] });
}, OB);
def('keivan', g => { const L = 3.4;
  g.rbox(1.62, 1.5, L, .14, 0, 1.12, -L / 2, '#F7CDD3', { tint: 1 }).rbox(1.6, .12, L - .1, .05, 0, 1.95, -L / 2, B.cream);
  g.rbox(1.4, .56, .1, .05, 0, 1.46, -.01, '#35424E').box(1.66, .46, 1.9, 0, 1.46, -1.7, '#35424E'); g.box(1.64, .1, L + .03, 0, .92, -L / 2, B.cream);
  for (const x of [-.56, .56]) g.cyl(.16, .16, .1, x, .82, .02, '#FFF4D0', { r: [H, 0, 0], glow: 1, seg: 14 }).torus(.17, .03, x, .82, .05, steel);
  g.rbox(1.6, .2, .16, .05, 0, .42, -.04, steel).plane(.42, .2, 0, .44, .05, '#fff', { tex: CELL.plate }); g.plane(.3, .3, 0, 1.05, .015, '#fff', { tex: CELL.blossom, cut: true });
  for (const z of [-.7, -L + .7]) for (const x of [-.7, .7]) wheel(g, x, .29, z, .29, .22);
}, OB);
def('fence', g => { for (let i = 0; i < 9; i++) g.cyl(.075, .075, .86 + (i % 2) * .06, -.84 + i * .21, .44, -.15, i % 2 ? '#B9A25E' : '#CDB874', { seg: 8 }); for (const y of [.28, .68]) g.cyl(.05, .05, 1.92, 0, y, -.05, '#94803F', { r: [0, 0, H], seg: 6 }); for (const x of [-.63, 0, .63]) for (const y of [.28, .68]) g.rbox(.09, .13, .12, .02, x, y, -.04, ink); g.box(1.9, .1, .03, 0, .5, .02, B.cream); }, OB);
def('crates', g => { for (const x of [-.44, .44]) { g.box(.8, .5, .72, x, .27, -.4, woodL); for (const y of [.12, .32, .48]) g.box(.84, .09, .76, x, y, -.4, '#E0B98A'); for (let i = 0; i < 9; i++) g.ball(.135, x - .24 + (i % 3) * .24, .58, -.64 + Math.floor(i / 3) * .24, i % 4 ? '#E8904A' : '#F0A65C', { seg: 8, seg2: 6 }); } g.box(.7, .3, .6, 0, .76, -.42, '#D2A676').box(.74, .07, .64, 0, .88, -.42, '#E0B98A'); g.plane(.5, .2, 0, .76, -.1, '#fff', { tex: CELL.open }); }, OB);
def('catBox', g => { g.box(1.06, .22, .74, 0, .11, -.4, woodL).box(1.12, .07, .8, 0, .19, -.4, '#E0B98A').rbox(.94, .1, .62, .05, 0, .25, -.4, B['sakura-light']); }, OB);
def('cat', g => { // sleeping loaf; the world scales it when it stretches
  g.ball(.34, 0, .17, 0, '#F3E7D6', { s: [1.15, .68, .86] }).ball(.2, .02, .3, -.04, '#D98F4E', { s: [1.2, .5, 1] }).ball(.2, -.3, .2, .14, '#F3E7D6', { s: [1, .86, .92] }).ball(.12, -.3, .31, .08, '#D98F4E', { s: [1.1, .5, 1] });
  for (const x of [-.41, -.2]) g.cone(.075, .13, x, .38, .12, '#D98F4E', { seg: 5 }); g.plane(.24, .24, -.3, .18, .335, '#fff', { tex: CELL.cat, cut: true }); g.torus(.26, .05, .16, .09, .1, '#D98F4E', { r: [H, 0, 0], arc: 3.4, seg2: 10 }); }, { ...OB, outline: .02 });
const posts = (g, h, c = woodD) => { for (const x of [-.98, .98]) g.rbox(.12, h, .12, .02, x, h / 2, -.15, c).rbox(.24, .1, .3, .02, x, .05, -.15, stoneD); };
def('noren', g => { posts(g, 2.62); g.cyl(.05, .05, 2.2, 0, 2.5, -.12, woodL, { r: [0, 0, H], seg: 8 }); for (let i = 0; i < 4; i++) g.box(.44, 1.4, .05, -.69 + i * .46, 1.78 + (i % 2) * .02, -.13 + (i % 2) * .03, '#35506B', { tint: 1 }); g.plane(1.84, 1.02, 0, 1.86, -.07, '#fff', { tex: CELL.noren1, tint: 0 }); g.box(1.94, .07, .07, 0, 1.08, -.1, B.cream); }, OB);
def('norenPink', g => { posts(g, 2.62); g.cyl(.05, .05, 2.2, 0, 2.5, -.12, woodL, { r: [0, 0, H], seg: 8 }); for (let i = 0; i < 4; i++) g.box(.44, 1.4, .05, -.69 + i * .46, 1.78 + (i % 2) * .02, -.13 + (i % 2) * .03, B['sakura-dark']); g.plane(1.84, 1.02, 0, 1.86, -.07, '#fff', { tex: CELL.noren2 }); g.box(1.94, .07, .07, 0, 1.08, -.1, B.cream); }, OB);
def('banner', g => { posts(g, 2.6, lac); g.box(1.9, 1.3, .05, 0, 1.78, -.13, B.cream).plane(1.86, 1.2, 0, 1.8, -.095, '#fff', { tex: CELL.festival }); g.box(2.1, .09, .09, 0, 2.47, -.13, woodD).box(2.0, .09, .08, 0, 1.12, -.13, ink); }, OB);
def('beam', g => { for (const x of [-.96, .96]) g.cyl(.1, .12, 2.5, x, 1.25, -.25, lac, { seg: 10 }).cyl(.15, .17, .3, x, .15, -.25, ink, { seg: 10 }); g.rbox(2.34, .2, .3, .03, 0, 2.5, -.25, ink).rbox(2.2, .16, .24, .03, 0, 2.3, -.25, lac).rbox(2.14, .26, .3, .03, 0, 1.28, -.25, lac).box(2.16, .06, .32, 0, 1.12, -.25, B.cream); g.plane(.62, .62, 0, 1.8, -.12, '#fff', { tex: CELL.seal, cut: true }); g.cyl(.07, .07, 1.7, 0, 1.92, -.2, '#E9DCC0', { r: [0, 0, H], seg: 8 }); for (const x of [-.5, 0, .5]) g.box(.18, .34, .03, x, 1.7, -.12, B.paper, { r: [0, 0, .1] }); }, OB);
def('plank', g => { // unit height, scaled in y by the world to meet the roof
  const L = 4.6, a = Math.atan2(1, L), len = Math.hypot(1, L); for (const x of [-.36, 0, .36]) g.box(.34, .07, len, x, .5, -L / 2, x ? '#E3BE8E' : '#D2A676', { r: [a, 0, 0] }); for (let i = 1; i < 9; i++) g.box(1.1, .05, .08, 0, i / 9 + .05, -L * i / 9, B['sakura-dark'], { r: [a, 0, 0] }); for (const z of [.55, .9]) g.box(.9, z, .1, 0, z / 2 - .04, -L * z, woodD); }, OB);

/* ---------- pickups ---------- */
export function petalShape(R, r) { const s = []; for (let i = 0; i < 5; i++) { const a = i * PI * .4 + H, p = new THREE.Path(), q = (d, w) => [Math.cos(a) * d - Math.sin(a) * w, Math.sin(a) * d + Math.cos(a) * w]; p.moveTo(...q(r, 0)); p.bezierCurveTo(...q(r + (R - r) * .3, R * .28), ...q(R * .85, R * .4), ...q(R, R * .14)); p.lineTo(...q(R * .86, 0)); p.lineTo(...q(R, -R * .14)); p.bezierCurveTo(...q(R * .85, -R * .4), ...q(r + (R - r) * .3, -R * .28), ...q(r, 0)); s.push(p); } return s; }
def('coin', g => { const s = new THREE.Shape(); s.absarc(0, 0, .34, 0, PI * 2); s.holes = petalShape(.23, .05); g.extrude(s, .07, 0, 0, 0, '#D9B266', { glow: .5, seg: 3 }); const r = new THREE.Shape(); r.absarc(0, 0, .35, 0, PI * 2); const h = new THREE.Path(); h.absarc(0, 0, .285, 0, PI * 2); r.holes = [h]; g.extrude(r, .11, 0, 0, 0, '#B98E48', { glow: .4, seg: 9 }); }, { outline: .012, shadow: false });
def('koiUp', g => { koi(g, 0, 0, 0, .55); }, { outline: .014, shadow: false });
def('getaUp', g => { for (const x of [-.18, .18]) { g.rbox(.24, .07, .6, .03, x, .1, 0, woodL).box(.22, .16, .08, x, 0, -.14, wood).box(.22, .16, .08, x, 0, .14, wood).torus(.08, .024, x, .16, -.06, B['sakura-dark'], { r: [-.5, 0, 0], arc: PI }); for (let i = 0; i < 3; i++) g.torus(.07, .018, x, -.13 - i * .06, 0, steel, { r: [H, 0, 0], seg2: 10 }); } }, { outline: .012, shadow: false });
def('pawUp', g => paw(g), { outline: .012, shadow: false });
def('foilUp', g => { g.rbox(.44, .62, .05, .02, 0, 0, 0, B.gold, { r: [0, 0, .2], glow: .3 }).rbox(.44, .62, .05, .02, 0, 0, .06, B['sakura-light'], { r: [0, 0, -.12], glow: .4 }); const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? .07 : .22; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); } g.extrude(s, .04, 0, 0, .12, B.paper, { glow: 1 }); }, { outline: .012, shadow: false });
def('cardUp', g => { g.rbox(.62, .88, .04, .02, 0, 0, 0, B.gold, { glow: .6 }).plane(.54, .8, 0, 0, .026, '#fff', { tex: CELL.card, glow: .8 }).plane(.54, .8, 0, 0, -.026, '#fff', { tex: CELL.card, glow: .8, r: [0, PI, 0] }); }, { outline: .014, shadow: false });
export function paw(g, k = 1) { g.ball(.24 * k, 0, 0, 0, B.cream, { s: [1, 1.1, 1] }).ball(.19 * k, 0, .32 * k, 0, B.cream); for (const x of [-.12, .12]) g.cone(.07 * k, .14 * k, x * k, .5 * k, 0, B['sakura-light'], { seg: 5 }); g.ball(.08 * k, .24 * k, .34 * k, .04 * k, B.cream).cyl(.06 * k, .07 * k, .24 * k, .23 * k, .2 * k, 0, B.cream, { seg: 8 }).torus(.17 * k, .03 * k, 0, .16 * k, 0, '#B83A32', { r: [H, 0, 0] }).ball(.055 * k, 0, .13 * k, .18 * k, B.gold, { glow: .4 }); g.plane(.3 * k, .3 * k, 0, .3 * k, .195 * k, '#fff', { tex: CELL.cat, cut: true }); g.rbox(.16 * k, .24 * k, .06 * k, .02, -.12 * k, -.05 * k, .22 * k, B.gold, { r: [0, 0, .2] }); }
export function koi(g, x, y, z, k = 1) { // streamer: open mouth toward -z, tail toward +z
  const pts = [[.3, 0], [.34, .15], [.36, .6], [.3, 1.15], [.2, 1.6], [.12, 1.85]]; g.lathe(pts.map(p => [p[0] * k, p[1] * k]), x, y, z - .9 * k, B['sakura-dark'], { r: [H, 0, 0], seg: 12 });
  g.torus(.31 * k, .035 * k, x, y, z - .9 * k, B.cream, { seg2: 14 }); for (const s of [-1, 1]) { g.ball(.12 * k, x + s * .3 * k, y + .08 * k, z - .55 * k, B.paper).ball(.06 * k, x + s * .39 * k, y + .08 * k, z - .58 * k, ink); g.box(.03 * k, .3 * k, .36 * k, x + s * .4 * k, y - .12 * k, z - .1 * k, B['sakura-light'], { r: [0, s * .5, s * .5] }); }
  for (let i = 0; i < 4; i++) g.torus((.355 - i * .035) * k, .03 * k, x, y, z + (-.25 + i * .32) * k, i % 2 ? B.cream : B['sakura-light'], { seg2: 14 });
  for (const s of [-1, 1]) g.box(.05 * k, .5 * k, .5 * k, x, y + s * .22 * k, z + 1.1 * k, B['sakura-dark'], { r: [s * .65, 0, 0] }); g.box(.05 * k, .26 * k, .7 * k, x, y + .38 * k, z - .05 * k, B['sakura-light'], { r: [.12, 0, 0] });
}
export function daruma(g, r = .42) { g.ball(r, 0, 0, 0, '#fff', { tint: 1, s: [1, .96, .95], seg: 20, seg2: 14 }); g.plane(r * 1.5, r * 1.5, 0, r * .12, r * .9, '#fff', { tex: CELL.daruma, cut: true }); g.torus(r * .5, r * .04, 0, -r * .5, r * .66, B.gold, { arc: PI, r: [.45, 0, 0] }); g.cyl(r * .55, r * .66, r * .14, 0, -r * .84, 0, ink, { seg: 14 }); }
def('daruma', g => daruma(g), OB);

/* ---------- side scenery ---------- */
function mergeInto(dst, src, x, y, z, ry) { const c = Math.cos(ry), s = Math.sin(ry), off = dst.p.length / 3, rot = (a, o, t) => { for (let i = 0; i < a.length; i += 3) o.push(a[i] * c + a[i + 2] * s + (t ? x : 0), a[i + 1] + (t ? y : 0), -a[i] * s + a[i + 2] * c + (t ? z : 0)); }; rot(src.p, dst.p, 1); rot(src.n, dst.n); rot(src.sm, dst.sm); dst.c.push(...src.c); dst.fx.push(...src.fx); dst.uv.push(...src.uv); dst.b.push(...src.b); for (const i of src.i) dst.i.push(i + off); }
function shop(g, { signs, noren, awn, roof = '#5A6470', upper = 'shoji', wall = '#F2E4D2', lanterns = 0, tall = 0, front = 'open' }) {
  const W = 8.8, h1 = 3, h2 = 2.9 + tall, D = 6;
  g.box(D - .08, h1, W - .08, -D / 2 - .5, h1 / 2, 0, wall, { tint: 1 }).box(D, h2, W, -D / 2 - .15, h1 + h2 / 2, 0, wall, { tint: 1 });
  g.box(.16, h1, .22, -.42, h1 / 2, W / 2 - .1, woodD).box(.16, h1, .22, -.42, h1 / 2, -W / 2 + .1, woodD).box(.2, .24, W, -.4, h1 - .05, 0, woodD);
  if (front === 'open') { g.box(.1, 2.3, 5.4, -.47, 1.2, -.6, '#54382E').box(.12, 1.7, 4.9, -.45, 1.5, -.6, '#F6C98A', { glow: .7 }); for (const y of [1.0, 1.55]) g.box(.3, .07, 4.8, -.35, y, -.6, wood); for (let i = 0; i < 12; i++) g.rbox(.2, .22, .26, .05, -.3, i % 2 ? 1.17 : 1.72, -2.7 + i * .39, [B.sakura, B.moss, B.cream, B.gold][i % 4]); g.box(.9, .7, 4.9, .02, .4, -.6, woodL).box(1, .08, 5, .02, .78, -.6, wood); for (let i = 0; i < 10; i++) g.ball(.15, .05 + (i % 2) * .2, .9, -2.6 + i * .44, ['#E8904A', '#8FA36B', B.sakura][i % 3], { seg: 8, seg2: 6 }); }
  else { for (let i = 0; i < 3; i++) g.plane(1.7, 2.2, -.44, 1.15, -2.2 + i * 1.75, '#fff', { tex: CELL.shoji, r: [0, H, 0], glow: .6 }); g.box(.5, .2, 5.6, -.2, .1, -.5, stone); }
  g.plane(5.2, .95, -.3, 2.3, -.6, '#fff', { tex: noren, r: [0, H, 0], cut: true });
  if (awn) for (let i = 0; i < 10; i++) g.box(1.55, .07, W / 10, .25, 2.98, -W / 2 + (i + .5) * W / 10, i % 2 ? B.cream : awn, { r: [0, 0, -.32] }); else g.box(1.3, .14, W + .2, .1, 3.02, 0, roof, { r: [0, 0, -.22] });
  for (let i = 0; i < 3; i++) { const z = -2.8 + i * 2.8; if (upper === 'shoji') g.box(.14, 1.5, 2, -.12, h1 + 1.45, z, woodD).plane(1.8, 1.3, -.04, h1 + 1.45, z, '#fff', { tex: CELL.shoji, r: [0, H, 0], glow: i === 1 ? .75 : .15 }); else g.box(.14, 1.3, 1.7, -.12, h1 + 1.5, z, B.cream).box(.16, 1.1, 1.5, -.1, h1 + 1.5, z, i === 1 ? '#F6C98A' : '#54697A', { glow: i === 1 ? .7 : 0 }).box(.5, .06, 1.9, .1, h1 + .75, z, ink); }
  g.box(D + 1.2, .22, W + .3, -D / 2 + .1, h1 + h2 + .05, 0, roof, { r: [0, 0, 0] }).box(2.4, .16, W + .3, -.3, h1 + h2 + .42, 0, roof, { r: [0, 0, -.36] }); for (let i = 0; i < 12; i++) g.box(2.44, .1, .1, -.3, h1 + h2 + .52, -W / 2 + .3 + i * .75, '#6D7782', { r: [0, 0, -.36] });
  sign2(g, 1, 2, .35, h1 + 1.5, W / 2 - .5, signs[0], { glow: .35 }); g.box(.5, .06, .06, .05, h1 + 2.2, W / 2 - .5, ink); sign2(g, .8, .8, .3, h1 + .3, -W / 2 + .6, signs[1], { glow: .3 });
  for (let i = 0; i < lanterns; i++) sideLantern(g, .7, 2.45, -W / 2 + 1 + i * (W - 2) / Math.max(1, lanterns - 1), .9);
  g.rbox(.4, .6, .8, .05, -.1, h1 + .55, 1.4, '#D8D2CA');
}
const S = { outline: .03 };
def('shopA', g => shop(g, { signs: [CELL.noodle, CELL.fish], noren: CELL.noren1, awn: null, lanterns: 4 }), S);
def('shopB', g => shop(g, { signs: [CELL.sweets, CELL.flower], noren: CELL.noren2, awn: B['sakura-dark'], upper: 'glass', tall: .8 }), S);
def('shopC', g => shop(g, { signs: [CELL.bath, CELL.open], noren: CELL.noren3, awn: null, front: 'shoji', roof: '#47505B', lanterns: 2, tall: -.3 }), S);
def('shopD', g => { shop(g, { signs: [CELL.rice, CELL.tea], noren: CELL.taiyaki, awn: B.moss, upper: 'glass', roof: '#6B5A56', tall: 1.6 }); }, S);
def('vendSide', g => { for (const [z, t] of [[-.68, CELL.vend], [.68, CELL.vend2]]) g.rbox(.8, 1.95, 1.2, .05, -.4, 1, z, z < 0 ? '#C9677A' : '#4B6A86').plane(1.08, 1.8, .012, 1.02, z, '#fff', { tex: t, r: [0, H, 0], glow: .75 }); g.rbox(.4, .6, .4, .04, -.2, .3, 1.6, B.moss); });
def('planter', g => { g.rbox(.55, .4, 1.6, .05, -.3, .2, 0, wood); for (let i = 0; i < 5; i++) g.ico(.3, -.3, .58 + (i % 2) * .1, -.6 + i * .3, i % 2 ? B.sakura : leaf, { d: 1 }); });
def('bike', g => { for (const z of [-.5, .55]) g.torus(.32, .035, -.2, .34, z, ink, { r: [0, H, 0] }); g.box(.05, .05, .8, -.2, .62, 0, B['sakura-dark']).box(.05, .6, .05, -.2, .6, .2, B['sakura-dark'], { r: [-.3, 0, 0] }).box(.05, .7, .05, -.2, .7, -.45, B['sakura-dark'], { r: [.2, 0, 0] }).box(.5, .05, .05, -.2, 1.02, -.38, ink).rbox(.16, .08, .28, .03, -.2, .94, .28, ink).box(.34, .26, .3, -.2, .86, -.68, woodL); });
def('signboard', g => { for (const s of [-1, 1]) g.box(.62, 1.05, .05, -.1, .52, s * .16, woodD, { r: [-s * .24, 0, 0] }); g.plane(.52, .9, -.1, .54, .2, '#fff', { tex: CELL.sweets, r: [-.24, 0, 0] }).plane(.52, .9, -.1, .54, -.2, '#fff', { tex: CELL.sweets, r: [.24, PI, 0] }); });
def('crateStack', g => { for (const [y, z] of [[.25, -.4], [.25, .4], [.75, 0]]) g.box(.6, .46, .74, -.35, y, z, woodL).box(.64, .08, .78, -.35, y + .16, z, '#E0B98A'); });
def('pole', g => { g.cyl(.12, .17, 8.4, -.3, 4.2, 0, '#8E8580', { seg: 10 }).box(1.9, .12, .12, -.3, 7.6, 0, '#6B625E').box(1.4, .1, .1, -.3, 7, 0, '#6B625E').cyl(.26, .26, .7, -.75, 6.4, 0, steel, { seg: 12 }); for (const x of [-1.1, .5]) g.box(.035, .035, 27.7, x, 7.7, -13.8, ink); g.box(.035, .035, 27.7, -.3, 7.1, -13.8, ink); g.plane(.36, 1.1, .02, 2.4, .2, '#fff', { tex: CELL.rice }).plane(.36, 1.1, .02, 2.4, -.2, '#fff', { tex: CELL.rice, r: [0, PI, 0] }); });
const tree = (g, x, z, h, c1, c2, k = 1, trunk = '#6A4A40') => { g.cyl(.16 * k, .3 * k, h, x, h / 2, z, trunk, { r: [.05, 0, .07], seg: 8 }).cyl(.09 * k, .14 * k, h * .55, x + .5 * k, h * .92, z + .2, trunk, { r: [.2, 0, -.7], seg: 6 }).cyl(.09 * k, .13 * k, h * .5, x - .5 * k, h * .9, z - .2, trunk, { r: [-.2, 0, .75], seg: 6 }); for (const [a, b, d, r, c] of [[0, .3, 0, 1.25, c1], [1.05, 0, .4, .95, c1], [-1.05, .05, -.3, 1, c2], [.3, .1, -.95, .95, c2], [-.3, 0, 1, .9, c1], [.2, .95, .1, .85, c2]]) g.ico(r * k, x + a * k, h + .3 * k + b * k, z + d * k, c, { d: 2, s: [1, .74, 1], r: [a, b, d] }); };
def('sakura', g => tree(g, -1.4, 0, 3.1, blo, bloL, 1.15), { outline: .03 });
def('pine', g => { g.cyl(.12, .24, 2.6, -1.3, 1.3, 0, '#5E463C', { r: [0, 0, -.22], seg: 8 }).cyl(.09, .13, 1.6, -.9, 2.9, 0, '#5E463C', { r: [0, 0, .5], seg: 6 }); for (const [x, y, z, r] of [[-.5, 2.2, .3, .8], [-1.9, 2.5, -.3, .85], [-1.1, 3.3, 0, 1], [-1.5, 3.9, .2, .6]]) g.ico(r, x, y, z, y > 3 ? leaf : leafD, { d: 1, s: [1.15, .42, 1] }); }, { outline: .03 });
def('cedar', g => { g.cyl(.2, .34, 3, -1, 1.5, 0, '#5A4038', { seg: 8 }); for (let i = 0; i < 5; i++) g.cone(1.6 - i * .26, 2, -1, 2.4 + i * 1.25, 0, i % 2 ? '#435843' : '#4E654B', { seg: 9, r: [0, i, 0] }); }, { outline: .03 });
def('bamboo', g => { for (let i = 0; i < 7; i++) { const x = -1.2 + (i % 3) * .7, z = -1.5 + i * .5, h = 6 + (i % 3); g.cyl(.07, .09, h, x, h / 2, z, i % 2 ? '#8FA36B' : '#A5B57C', { seg: 7, r: [0, 0, (i % 3 - 1) * .05] }); g.ico(.8, x, h, z, leaf, { d: 1, s: [1, .8, 1] }).ico(.6, x + .3, h - 1.4, z, '#7C9163', { d: 1, s: [1, .5, 1] }); } }, { outline: .024 });
def('stoneLantern', g => toro(g, .25), {});
def('toro', g => toro(g, 1), {});
function toro(g, glow) { g.rbox(.8, .22, .8, .04, -.5, .11, 0, stone).cyl(.15, .2, .95, -.5, .68, 0, stoneD, { seg: 8 }).rbox(.62, .14, .62, .03, -.5, 1.2, 0, stone).box(.42, .42, .42, -.5, 1.48, 0, warm, { glow: .55 + glow * .45 }); for (const a of [-.2, .2]) for (const b of [-.2, .2]) g.box(.08, .42, .08, -.5 + a, 1.48, b, stoneD); g.cone(.62, .4, -.5, 1.88, 0, stone, { seg: 4, r: [0, PI / 4, 0] }).ball(.1, -.5, 2.12, 0, stoneD, { seg: 8, seg2: 6 }).ico(.24, -.3, .2, .4, B.moss, { d: 1, s: [1, .4, 1] }); }
def('pond', g => { g.cyl(2.3, 2.3, .06, -2.4, .04, 0, '#6F9C9A', { seg: 22, s: [1, 1, 1.35] }).cyl(1.7, 1.7, .065, -2.5, .05, .1, '#86B3AC', { seg: 20, s: [1, 1, 1.3] }); for (let i = 0; i < 15; i++) { const a = i / 15 * PI * 2; g.ico(.36 + (i % 3) * .07, -2.4 + Math.cos(a) * 2.35, .1, Math.sin(a) * 3.15, i % 2 ? stone : stoneD, { d: 1, s: [1, .6, 1] }); } for (const [x, z, r, c] of [[-1.7, .8, .6, '#E07A5A'], [-2.9, -.6, 2.2, B.cream], [-2.2, -1.6, 1.2, '#E07A5A'], [-3.1, 1.3, 2.9, B.gold]]) g.ball(.16, x, .09, z, c, { s: [2.4, .3, .8], r: [0, r, 0], seg: 10, seg2: 6 }).cone(.13, .3, x - Math.cos(r) * .46, .09, z + Math.sin(r) * .46, c, { s: [1, 1, .3], r: [0, r, H], seg: 5 }); for (const [x, z] of [[-1.5, -1.3], [-3.4, .3], [-2, 2]]) g.cyl(.34, .34, .03, x, .1, z, leaf, { seg: 10 }).ico(.13, x + .1, .18, z, B.sakura, { d: 0 }); });
def('teahouse', g => { g.box(4, .4, 4.4, -2.6, .3, 0, wood).box(3.4, 2.1, 3.8, -2.7, 1.5, 0, '#F2E4D2'); for (const z of [-1.2, 0, 1.2]) g.plane(1.15, 1.7, -.98, 1.4, z, '#fff', { tex: CELL.shoji, r: [0, H, 0], glow: .7 }); for (const z of [-1.9, 1.9]) for (const x of [-.8, -4.4]) g.box(.16, 2.2, .16, x, 1.5, z, woodD); g.cone(3.8, 1.7, -2.6, 3.35, 0, '#6A5A4E', { seg: 4, r: [0, PI / 4, 0] }).box(.4, .3, 2, -2.6, 4.2, 0, '#4B3D36'); sideLantern(g, -.6, 2.2, 1.5, .8); }, { outline: .03 });
def('moss', g => { g.ico(.8, -.6, .06, 0, B.moss, { d: 1, s: [1, .42, 1.3] }).ico(.5, -.2, .05, .9, '#8A9A70', { d: 1, s: [1, .4, 1.2] }).ico(.3, -.5, .3, -.7, stone, { d: 1 }); });
def('rocks', g => { g.ico(.55, -.6, .3, 0, stone, { d: 1 }).ico(.35, -.3, .18, .7, stoneD, { d: 1 }).ico(.4, -.7, .12, -.7, B.moss, { d: 1, s: [1, .5, 1] }); });
def('bambooRail', g => { for (const z of [-1.6, 0, 1.6]) g.cyl(.06, .06, .7, -.2, .35, z, '#B9A25E', { seg: 7 }); g.cyl(.045, .045, 3.6, -.2, .52, 0, '#CDB874', { r: [H, 0, 0], seg: 6 }); });
def('guardrail', g => { g.box(.07, .32, 4.02, -.1, .66, 0, '#D9D4DA').box(.05, .07, 4.02, -.05, .66, 0, '#9A95A6'); for (const z of [-1, 1]) g.box(.12, .8, .14, -.22, .4, z, '#8C8890').rbox(.06, .14, .14, .02, -.04, .9, z, z < 0 ? '#FFB067' : B.paper, { glow: 1 }); });
def('cliff', g => { g.ico(3.2, -2.6, 1.2, 0, '#6E6572', { d: 1, s: [.8, 1.15, 1.4], r: [.2, .3, .1] }).ico(2.4, -3.2, 3.8, 1, '#7D7380', { d: 1, s: [1, 1, 1.4], r: [.5, 1, .1] }).ico(1.3, -.9, .4, 2.4, '#7D7380', { d: 1 }).ico(1.7, -2.4, 5.8, 0, leafD, { d: 1, s: [1.3, .5, 1.5] }); }, { outline: .04 });
def('chevron', g => { for (const z of [-.7, .7]) g.cyl(.04, .04, 1.2, -.25, .6, z, steel, { seg: 6 }); g.box(.06, .72, 2, -.25, 1.3, 0, ink); for (const z of [-.48, .48]) g.plane(.9, .62, -.21, 1.3, z, '#fff', { tex: CELL.chevron, r: [0, H, 0], glow: .5 }); sign2(g, .8, .6, -.2, 1.3, 1.15, CELL.chevron, { glow: .5 }); });
def('mirror', g => { g.cyl(.05, .05, 2.6, -.3, 1.3, 0, '#E8904A', { seg: 8 }).cyl(.48, .48, .1, -.24, 2.7, .1, '#E8904A', { r: [H, 0, 0], seg: 18 }).cyl(.4, .4, .12, -.24, 2.7, .11, '#CFE0E6', { r: [H, 0, 0], seg: 18, glow: .5 }); });
def('roadLamp', g => { g.cyl(.07, .1, 5.6, -.4, 2.8, 0, '#77727F', { seg: 8 }).box(1.8, .08, .1, .4, 5.6, 0, '#77727F').rbox(.6, .1, .24, .03, 1.2, 5.54, 0, '#FFEBC4', { glow: 1 }); });
def('fox', g => { g.rbox(.9, .9, .8, .05, -.5, .45, 0, stone).rbox(1, .12, .9, .03, -.5, .94, 0, stoneD).ball(.26, -.5, 1.28, .02, '#EDE6E0', { s: [.9, 1.3, .9] }).ball(.2, -.42, 1.72, 0, '#EDE6E0').cone(.1, .26, -.2, 1.7, 0, '#EDE6E0', { r: [0, 0, -H], seg: 8 }); for (const z of [-.11, .11]) g.cone(.08, .24, -.46, 1.96, z, '#EDE6E0', { seg: 5 }); g.ball(.2, -.86, 1.4, 0, '#EDE6E0', { s: [.8, 1.7, .8], r: [0, 0, .5] }).box(.3, .34, .4, -.34, 1.36, 0, '#B83A32'); });
def('foxfire', g => { for (const [x, y, z, r] of [[-.4, 1.5, 0, .16], [-1.1, 2.3, .9, .12], [-.8, .9, -.9, .1]]) g.ball(r, x, y, z, '#CFE3F2', { glow: 1 }).cone(r * .8, r * 2.6, x, y + r * 1.4, z, '#A9C9E6', { glow: 1, seg: 8 }); }, { outline: .001, shadow: false, line: false });
def('ema', g => { for (const z of [-1, 1]) g.box(.12, 1.9, .12, -.3, .95, z, lac); g.box(.5, .12, 2.6, -.3, 1.95, 0, '#4B3D36'); for (const y of [.75, 1.35]) { g.box(.05, .05, 2, -.3, y + .24, 0, wood); for (let i = 0; i < 5; i++) g.box(.05, .34, .34, -.26, y, -.78 + i * .39, '#D9B58A').plane(.32, .32, -.23, y, -.78 + i * .39, '#fff', { tex: CELL.ema, r: [0, H, 0] }); } });

/* ---------- across the road (centred, facing the runner) ---------- */
def('lanternString', g => { for (const x of [-5.3, 5.3]) g.cyl(.07, .09, 7, x, 3.5, 0, woodD, { seg: 8 }); let py = 6.9, px = -5.3; for (let i = 1; i <= 14; i++) { const x = -5.3 + i * 10.6 / 14, y = 6.9 - Math.sin(i / 14 * PI) * .55, l = Math.hypot(x - px, y - py); g.box(l, .035, .035, (x + px) / 2, (y + py) / 2, 0, ink, { r: [0, 0, Math.atan2(y - py, x - px)] }); if (i < 14) lantern(g, x, y - .42, 0, 1.05, i % 3 === 1 ? B['sakura-light'] : '#FFE9C9', i % 2 ? CELL.lantern : CELL.lantern2); px = x; py = y; } }, { shadow: false, outline: .02 });
def('flagString', g => { for (const x of [-5.3, 5.3]) g.cyl(.07, .09, 7.6, x, 3.8, 0, woodD, { seg: 8 }); g.box(10.6, .05, .05, 0, 7.35, 0, ink); for (const [x, c] of [[-3.6, CELL.bannerV], [-1.2, CELL.bannerV2], [1.2, CELL.bannerV], [3.6, CELL.bannerV2]]) g.box(.86, 1.6, .03, x, 6.5, 0, B.cream).plane(.8, 1.54, x, 6.5, .02, '#fff', { tex: c }); }, { shadow: false, outline: .02 });
def('arcade', g => { for (const x of [-5.4, 5.4]) g.box(.26, 6.2, .3, x, 3.1, 0, '#7E6D6A').box(.5, .3, .5, x, .15, 0, stoneD); const n = 9, pt = i => { const a = PI * i / n; return [-Math.cos(a) * 5.5, 6.1 + Math.sin(a) * 1.7]; }; for (let i = 0; i < n; i++) { const [x0, y0] = pt(i), [x1, y1] = pt(i + 1), l = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0); g.box(l + .06, .2, .3, (x0 + x1) / 2, (y0 + y1) / 2, 0, '#7E6D6A', { r: [0, 0, a] }); if (i % 2 === 0) g.box(l, .05, 6, (x0 + x1) / 2, (y0 + y1) / 2 + .12, -3, i % 4 ? B.cream : B['sakura-light'], { r: [0, 0, a] }); } g.box(10.8, .16, .16, 0, 6.05, 0, '#7E6D6A'); g.rbox(4.6, 1.2, .16, .05, 0, 6.5, .1, B.ink).plane(4.3, 1.04, 0, 6.5, .19, '#fff', { tex: CELL.festival, glow: .5 }).plane(4.3, 1.04, 0, 6.5, .01, '#fff', { tex: CELL.festival, r: [0, PI, 0] }); }, { shadow: false, outline: .035 });
const toriiG = (g, W, Ht, c, cell) => { const r = .24; for (const s of [-1, 1]) g.cyl(r * .9, r * 1.1, Ht, s * W, Ht / 2, 0, c, { seg: 12, r: [0, 0, s * .025] }).cyl(r * 1.4, r * 1.55, .6, s * (W + .06), .3, 0, ink, { seg: 12 }); g.rbox(W * 2 + 1.1, .34, .36, .04, 0, Ht - .95, 0, c); g.rbox(W * 2 + 2, .3, .5, .04, 0, Ht + .02, 0, c); g.box(W + 1.2, .3, .62, -(W + 1.2) / 2, Ht + .32, 0, ink, { r: [0, 0, -.05] }).box(W + 1.2, .3, .62, (W + 1.2) / 2, Ht + .32, 0, ink, { r: [0, 0, .05] }); if (cell) g.rbox(1, 1.0, .2, .04, 0, Ht - .46, .1, B.gold).plane(.88, .88, 0, Ht - .46, .21, '#fff', { tex: cell, glow: .5 }); };
def('torii', g => toriiG(g, 4.5, 6.8, '#B5483F', CELL.gate4), { outline: .035 });
for (let i = 1; i <= 4; i++) def('gateway' + i, g => { toriiG(g, 4.8, 7.8, i === 3 ? '#7A6A86' : '#B5483F', CELL['gate' + i]); g.cyl(.13, .13, 8.4, 0, 6.4, .1, '#E9DCC0', { r: [0, 0, H], seg: 8 }); for (let k = -3; k <= 3; k++) g.box(.3, .6, .04, k * 1.15, 6.02, .14, B.paper, { r: [0, 0, k % 2 * .12] }); for (const s of [-1, 1]) lantern(g, s * 3.9, 4.6, .15, 1.5, '#FFE9C9', CELL.lantern2); }, { outline: .04 });
def('redBridge', g => { for (const s of [-1, 1]) { g.cyl(3, 3, .05, s * 7.4, .05, -8, '#6F9C9A', { seg: 20, s: [1, 1, 2.7] }); for (let i = 0; i <= 8; i++) { const z = -i * 2, y = Math.sin(i / 8 * PI) * .5; g.rbox(.2, 1.1, .2, .03, s * 4.15, .55 + y, z, lac).ball(.14, s * 4.15, 1.2 + y, z, B.gold, { seg: 8, seg2: 6 }); if (i < 8) { const y2 = Math.sin((i + 1) / 8 * PI) * .5, a = Math.atan2(y2 - y, 2); for (const h of [.5, .92]) g.box(.12, .12, 2.02, s * 4.15, h + (y + y2) / 2, z - 1, lac, { r: [a, 0, 0] }); } } } });

/* ---------- the home corner ---------- */
def('homeWall', g => { for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) g.rbox(.72, .33, 1.42, .05, .36, .17 + j * .34, -i * 1.46 - (j ? .4 : 0), (i + j) % 3 ? '#B8AFA6' : '#A79E97'); g.rbox(.9, .12, 12.2, .04, .36, .72, -5.2, '#CFC6BC'); }, { outline: .02 });
def('homeBack', g => { g.box(.3, 3.1, 14, 1.75, 1.55, -5.4, '#EFE2D0').box(.36, .5, 14, 1.72, .25, -5.4, '#8A7A70'); for (let i = 0; i < 24; i++) g.box(.9, .1, .5, 1.75, 3.2, 1.3 - i * .58, i % 2 ? '#5A6470' : '#525B66'); g.box(.34, .16, 14.2, 1.75, 3.32, -5.4, '#47505B'); g.plane(1.1, .55, 1.58, 2.25, -5.4, '#fff', { tex: CELL.festival, r: [0, -H, 0] }); }, { outline: .024 });
def('homeVend', g => { g.rbox(.92, 2.1, 1.3, .06, 0, 1.06, 0, '#C9677A').plane(1.14, 1.92, -.475, 1.08, 0, '#fff', { tex: CELL.vend, r: [0, -H, 0], glow: .85 }).box(.96, .1, 1.34, 0, 2.12, 0, B.cream).rbox(.4, .62, .42, .04, -.2, .31, 1.05, B.moss).cyl(.1, .1, .02, -.2, .63, 1.05, ink); }, { outline: .02 });
def('homeLantern', g => { lantern(g, 0, .3, 0, .8, '#FFE3B8', CELL.lantern2); g.torus(.1, .012, 0, .58, 0, ink, { arc: PI }); }, { outline: .012 });
def('can', g => { g.cyl(.045, .045, .14, 0, 0, 0, B['sakura-dark'], { seg: 12 }).cyl(.047, .047, .04, 0, 0, 0, B.cream, { seg: 12 }).cyl(.036, .04, .015, 0, .077, 0, steel, { seg: 12 }); }, { outline: .008 });
export function buildProp(name) { const g = new Geo(); PROPS[name].f(g); return g.build(); }
