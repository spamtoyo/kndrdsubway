// CHARACTERS — modelled, rigged and animated in code. A look (data/catalog.js) in, a runner out.
import { THREE, toonSet } from './toon.js';
import { Geo } from './geo.js';
import { COLORS as B, LOGO_SVG } from '../data/brand.js';
import { damp } from '../core/rng.js';
const H = Math.PI / 2;
export const FACES = ['focused', 'thrilled', 'shocked', 'wiped', 'proud'];
// joint: [parent, pivot in the standing pose]. Facing is -z, so right is +x.
const J = { hips: [null, 0, .74, 0], chest: ['hips', 0, .84, 0], head: ['chest', 0, 1.2, 0], uaL: ['chest', -.27, 1.1, 0], faL: ['uaL', -.3, .86, 0], uaR: ['chest', .27, 1.1, 0], faR: ['uaR', .3, .86, 0], thL: ['hips', -.115, .72, 0], shL: ['thL', -.115, .42, 0], ftL: ['shL', -.115, .13, 0], thR: ['hips', .115, .72, 0], shR: ['thR', .115, .42, 0], ftR: ['shR', .115, .13, 0], h1: ['head', 0, 1.56, .2], h2: ['h1', 0, 1.34, .34], bag: ['hips', .27, .78, .03], item: ['faR', .3, .58, 0], gL: ['ftL', -.115, .02, 0], gR: ['ftR', .115, .02, 0] };
const NAMES = Object.keys(J), IDX = Object.fromEntries(NAMES.map((n, i) => [n, i]));

function faceTexture(look) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
  const ink = '#231A1B';
  FACES.forEach((f, i) => { g.save(); g.translate((i % 4) * 256, Math.floor(i / 4) * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); g.translate(128, 132); drawFace(g, f, look.eye, ink); g.restore(); });
  const img = new Image(); img.onload = () => { g.drawImage(img, 512 + 22, 256 + 2, 212, 252); tex.needsUpdate = true; }; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(LOGO_SVG);
  return tex;
}
export function drawFace(g, f, eye = '#5B3A2C', ink = '#231A1B') { // 256×256, centred on 0,0
  g.lineCap = g.lineJoin = 'round'; const S = [-1, 1];
  const line = (w, c, fn) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); fn(); g.stroke(); };
  g.fillStyle = 'rgba(232,137,154,.5)'; for (const s of S) { g.beginPath(); g.ellipse(s * 72, 38, 17, 9, 0, 0, 7); g.fill(); }
  const open = (rx, ry, iris) => { for (const s of S) { g.save(); g.translate(s * 47, 2); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fill(); g.clip(); g.fillStyle = eye; g.beginPath(); g.ellipse(-s * 2, 3, iris, iris * 1.3, 0, 0, 7); g.fill(); g.fillStyle = ink; g.beginPath(); g.ellipse(-s * 2, 0, iris * .55, iris * .75, 0, 0, 7); g.fill(); g.fillRect(-30, -ry - 4, 60, 10); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-s * 2 - 6, -7, iris * .34, iris * .42, 0, 0, 7); g.fill(); g.beginPath(); g.arc(-s * 2 + 6, 11, iris * .17, 0, 7); g.fill(); g.restore(); line(8, ink, () => g.ellipse(s * 47, 2, rx, ry, 0, Math.PI * 1.08, Math.PI * 1.92)); line(5, ink, () => { g.moveTo(s * (47 + rx - 2), -6); g.lineTo(s * (47 + rx + 7), -13); }); } };
  const brow = (y1, y2) => { for (const s of S) line(7, ink, () => { g.moveTo(s * 27, y1); g.quadraticCurveTo(s * 47, Math.min(y1, y2) - 6, s * 70, y2); }); };
  if (f === 'focused') { open(23, 27, 17); brow(-36, -44); line(6, ink, () => { g.moveTo(-13, 60); g.quadraticCurveTo(2, 65, 15, 57); }); }
  if (f === 'thrilled') { open(25, 31, 20); brow(-48, -46); g.fillStyle = '#8A2F3A'; g.beginPath(); g.moveTo(-27, 50); g.quadraticCurveTo(0, 56, 27, 50); g.quadraticCurveTo(22, 86, 0, 86); g.quadraticCurveTo(-22, 86, -27, 50); g.fill(); g.fillStyle = '#F08A94'; g.beginPath(); g.ellipse(0, 79, 13, 7, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(-20, 52, 40, 6); line(5, ink, () => { g.moveTo(-27, 50); g.quadraticCurveTo(0, 56, 27, 50); g.quadraticCurveTo(22, 86, 0, 86); g.quadraticCurveTo(-22, 86, -27, 50); }); }
  if (f === 'shocked') { open(27, 33, 10); brow(-56, -50); line(6, ink, () => g.ellipse(0, 68, 10, 14, 0, 0, 7)); g.fillStyle = '#8A2F3A'; g.fill(); }
  if (f === 'wiped') { for (const s of S) { line(8, ink, () => { g.moveTo(s * 30, -12); g.lineTo(s * 60, 2); g.lineTo(s * 30, 16); }); } brow(-40, -32); line(6, ink, () => { g.moveTo(-22, 64); g.quadraticCurveTo(-12, 54, -2, 64); g.quadraticCurveTo(8, 74, 20, 62); }); }
  if (f === 'proud') { for (const s of S) line(9, ink, () => g.arc(s * 47, 12, 21, Math.PI * 1.12, Math.PI * 1.88)); brow(-36, -38); line(6, ink, () => { g.moveTo(-26, 50); g.quadraticCurveTo(0, 78, 26, 50); g.closePath(); }); g.fillStyle = '#fff'; g.fill(); }
}

function build(look, lantern) {
  const g = new Geo(), b = n => { g.bone = IDX[n]; }, L = look, dark = '#2B2829';
  // legs
  for (const [s, n] of [[-1, 'L'], [1, 'R']]) { const x = s * .115;
    b('th' + n); g.ball(.115, x, .7, 0, L.legs, { seg: 10, seg2: 7 }).cyl(.118, .1, .3, x, .57, 0, L.legs, { seg: 10 }); if (L.cargo) g.rbox(.05, .13, .13, .02, x + s * .11, .55, .01, '#4A4546');
    b('sh' + n); g.ball(.1, x, .42, 0, L.legs, { seg: 10, seg2: 7 }).cyl(.1, .088, .24, x, .3, 0, L.legs, { seg: 10 }).cyl(.092, .092, .05, x, .185, 0, L.cargo ? '#4A4546' : L.topTrim, { seg: 10 }).cyl(.05, .05, .08, x, .14, 0, L.skin, { seg: 8 });
    b('ft' + n); g.rbox(.185, .14, .34, .06, x, .12, -.055, L.shoe).rbox(.2, .075, .38, .035, x, .045, -.055, L.sole).rbox(.13, .05, .12, .02, x, .19, -.02, L.sole).rbox(.19, .035, .1, .015, x, .13, .07, L.sole);
    b('g' + n); g.rbox(.24, .05, .46, .02, x, -.02, -.04, '#C79A6B').box(.22, .13, .07, x, -.1, -.14, '#8A5F43').box(.22, .13, .07, x, -.1, .08, '#8A5F43').torus(.07, .02, x, -.2, -.03, '#A9A6B0', { r: [H, 0, 0], seg2: 8 }); }
  // hips + torso
  b('hips'); g.rbox(.36, .2, .27, .09, 0, .76, 0, L.legs);
  b('chest');
  if (L.top === 'hoodie') { g.rbox(.58, .5, .42, .15, 0, .96, 0, L.topC).rbox(.54, .09, .4, .045, 0, .73, 0, L.topTrim); g.rbox(.34, .15, .05, .025, 0, .85, -.2, L.topC).ball(.21, 0, 1.17, .13, L.topC, { s: [1.15, .62, .9] }).torus(.15, .05, 0, 1.18, .02, L.topTrim, { r: [H, 0, 0] }); for (const s of [-.06, .06]) g.cyl(.011, .011, .16, s, 1.06, -.215, L.topTrim, { seg: 5 }); if (L.badge) g.plane(.3, .36, 0, .955, .2165, '#fff', { tex: [4.17, 2.02, 1.66, 1.96] }); }
  else { g.rbox(.54, .44, .38, .15, 0, .98, 0, L.topC).rbox(.5, .1, .35, .045, 0, .77, 0, L.topTrim).torus(.14, .055, 0, 1.18, .0, L.topTrim, { r: [H, 0, 0] }).box(.03, .36, .02, 0, .97, -.19, L.topTrim); g.rbox(.4, .04, .02, .01, 0, 1.03, .19, L.topTrim).rbox(.3, .04, .02, .01, 0, .96, .19, L.topTrim).rbox(.2, .04, .02, .01, 0, .89, .19, L.topTrim); }
  if (L.satchel) { g.box(.045, .62, .42, .0, .95, 0, L.satchel, { r: [0, 0, -.72], s: [1, 1.02, .98] }); b('bag'); g.rbox(.1, .2, .26, .03, .3, .68, .05, L.satchel).rbox(.115, .1, .28, .03, .3, .75, .05, L.satchel).box(.02, .06, .05, .36, .69, .05, B.gold); }
  // arms
  for (const [s, n] of [[-1, 'L'], [1, 'R']]) { const x = s * .3, slim = L.top !== 'hoodie' ? .9 : 1;
    b('ua' + n); g.ball(.125 * slim, s * .27, 1.09, 0, L.topC, { seg: 10, seg2: 8 }).cyl(.115 * slim, .105 * slim, .24, x, .98, 0, L.topC, { seg: 10 });
    b('fa' + n); g.ball(.108 * slim, x, .86, 0, L.topC, { seg: 10, seg2: 7 }).cyl(.105 * slim, .112 * slim, .18, x, .76, 0, L.topC, { seg: 10 }).cyl(.09, .085, .055, x, .66, 0, L.topTrim, { seg: 10 }).ball(.072, x, .6, 0, L.skin, { s: [.85, 1.1, 1], seg: 10, seg2: 7 }); }
  // head
  b('head'); g.cyl(.07, .08, .14, 0, 1.2, 0, L.skin, { seg: 8 }).ball(.27, 0, 1.43, 0, L.skin, { s: [1, .98, .97], seg: 20, seg2: 14 }); for (const s of [-1, 1]) g.ball(.055, s * .265, 1.41, .01, L.skin, { s: [.5, 1, .8], seg: 8, seg2: 6 });
  g.add(new THREE.SphereGeometry(.276, 18, 14, Math.PI * 1.5 - .92, 1.84, H - .78, 1.62), 0, 1.43, 0, '#fff', { tex: [0, 0, 2, 2], cut: true, s: [1, .98, .97] });
  const hc = L.hairC; // hair cap leaves the face open
  g.add(new THREE.SphereGeometry(.295, 18, 9, 0, Math.PI * 2, 0, 1.12), 0, 1.44, .012, hc, { r: [.3, 0, 0] }); g.add(new THREE.SphereGeometry(.292, 14, 9, -.15, Math.PI + .3, .3, L.hair === 'bob' ? 1.9 : 1.62), 0, 1.43, .012, hc);
  const lock = (x, y, z, rx, rz, l = .16, r = .07) => g.cone(r, l, x, y, z, hc, { r: [rx, 0, rz], seg: 6 });
  for (const [x, z, a] of [[-.17, -.2, .5], [-.07, -.255, .2], [.05, -.26, -.15], [.16, -.21, -.45]]) { if (!L.hat || L.hat === 'headband') lock(x, 1.6, z, Math.PI + .25, a, .2, .075); else lock(x, 1.49, z - .012, Math.PI + .12, a, .1, .055); }
  for (const s of [-1, 1]) lock(s * .26, 1.4, -.08, Math.PI, s * .06, .26, .055);
  if (L.hair === 'tufts') for (const [x, y, z, rx, rz] of [[-.2, 1.24, .2, 2.4, .5], [-.07, 1.2, .26, 2.3, .1], [.08, 1.21, .25, 2.35, -.2], [.21, 1.25, .19, 2.4, -.5], [-.27, 1.32, .08, 2.7, 1], [.27, 1.32, .08, 2.7, -1]]) lock(x, y, z, rx, rz, .22, .08);
  if (L.hair === 'puff') for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; if (Math.sin(a) > -.55) g.ico(.13, Math.cos(a) * .22, 1.5 + (i % 3) * .06, Math.sin(a) * .2 + .03, hc, { d: 1 }); }
  if (L.hair === 'bob') { g.rbox(.58, .3, .34, .12, 0, 1.35, .1, hc); }
  if (L.hair === 'pony') { g.torus(.06, .03, 0, 1.58, .27, L.hatBand, { r: [.5, 0, 0], seg2: 10 }).plane(.2, .2, 0, 1.68, .33, '#fff', { r: [-.5, 0, 0], tex: [4, 2, 0, 0] }); for (const s of [-1, 1]) g.ico(.075, s * .1, 1.62, .28, L.hatBand, { d: 0, s: [1.4, .8, .5], r: [0, 0, s * .4] }); b('h1'); g.ball(.1, 0, 1.55, .32, hc, { s: [1, 1.3, 1], seg: 9, seg2: 7 }).ball(.115, 0, 1.4, .37, hc, { s: [1, 1.2, .9], seg: 9, seg2: 7 }); b('h2'); g.ball(.1, 0, 1.26, .37, hc, { s: [1, 1.3, .85], seg: 9, seg2: 7 }).cone(.085, .26, 0, 1.08, .36, hc, { r: [Math.PI, 0, 0], seg: 7 }); }
  b('head');
  if (L.hat === 'bucket') { g.lathe([[0, .2], [.18, .19], [.235, .12], [.285, -.02], [.292, -.05]], 0, 1.62, .01, L.hatC, { seg: 18 }).lathe([[.27, 0], [.4, -.1], [.405, -.125], [.28, -.03]], 0, 1.585, .01, L.hatC, { seg: 18 }).lathe([[.292, -.025], [.3, -.02], [.285, .035], [.277, .03]], 0, 1.6, .01, L.hatBand, { seg: 18 }); const s = new THREE.Shape(); s.absarc(0, 0, .025, 0, 7); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + H; g.ball(.034, .285 * Math.sin(.75) + Math.cos(a) * .042, 1.66 + Math.sin(a) * .042, .285 * Math.cos(.75), L.hatBand, { s: [1, 1, .5], seg: 7, seg2: 5 }); } }
  if (L.hat === 'cap') { g.add(new THREE.SphereGeometry(.31, 16, 8, 0, Math.PI * 2, 0, 1.25), 0, 1.47, .01, L.hatC).rbox(.36, .035, .24, .015, 0, 1.55, .36, L.hatC, { r: [.2, 0, 0] }).ball(.03, 0, 1.785, .01, L.hatBand, { seg: 6, seg2: 5 }); }
  if (L.hat === 'headband') { g.torus(.292, .035, 0, 1.55, .01, L.hatC, { r: [H, 0, 0], seg2: 20 }).ball(.05, 0, 1.55, .31, L.hatC); for (const s of [-1, 1]) g.box(.05, .2, .02, s * .05, 1.45, .33, L.hatC, { r: [.2, 0, s * .35] }); g.ball(.035, 0, 1.55, -.315, L.hatBand, { s: [1, 1, .4] }); }
  if (lantern) { b('item'); g.box(.025, .025, .3, .3, .57, -.06, '#5C3F31').cyl(.008, .008, .12, .3, .5, -.18, dark, { seg: 4 }).lathe([[0, -.15], [.07, -.15], [.125, -.08], [.14, 0], [.125, .08], [.07, .15], [0, .15]], .3, .29, -.18, '#FFE3B8', { glow: 1, seg: 12 }).cyl(.072, .072, .04, .3, .45, -.18, dark, { seg: 8 }).cyl(.072, .072, .04, .3, .13, -.18, dark, { seg: 8 }).torus(.132, .008, .3, .29, -.18, B['sakura-dark'], { r: [H, 0, 0] }); }
  return g.build();
}

/* ---------- poses: joint angles in radians, x forward swing · y twist · z sideways ---------- */
const P0 = () => ({ root: [0, 0, 0, 0, 0, 0], ...Object.fromEntries(NAMES.map(n => [n, [0, 0, 0]])) });
export const POSES = {
  run(p, t, o) { const f = o.phase, s = Math.sin(f), c = Math.cos(f), k = o.fast || 1;
    p.root = [0, Math.abs(c) * .07 - .02, 0, -.13 - .06 * k, 0, 0]; p.hips = [0, s * .14, c * .03]; p.chest = [-.08, -s * .32, 0]; p.head = [.14, s * .16, 0];
    p.thR = [s * 1.0 + .22, 0, 0]; p.shR = [-(.3 + 1.35 * Math.max(0, c)), 0, 0]; p.ftR = [.1 - .4 * Math.max(0, -s), 0, 0]; p.thL = [-s * 1.0 + .22, 0, 0]; p.shL = [-(.3 + 1.35 * Math.max(0, -c)), 0, 0]; p.ftL = [.1 - .4 * Math.max(0, s), 0, 0];
    p.uaL = [s * .95 - .1, 0, -.22]; p.faL = [1.45, 0, 0]; p.uaR = [-s * .95 - .1, 0, .22]; p.faR = [1.45, 0, 0]; },
  jump(p, t, o) { const up = o.vy > 0; p.root = [0, 0, 0, up ? -.18 : .05, 0, 0]; p.chest = [up ? .1 : -.2, 0, 0]; p.head = [up ? .2 : -.1, 0, 0]; p.thR = [up ? 1.5 : .8, 0, 0]; p.shR = [up ? -1.7 : -.9, 0, 0]; p.thL = [up ? -.35 : .25, 0, 0]; p.shL = [up ? -.9 : -.5, 0, 0]; p.uaL = [up ? 2.5 : 1.2, 0, -.5 - (up ? 0 : .6)]; p.faL = [.5, 0, 0]; p.uaR = [up ? -.7 : 1.0, 0, .5 + (up ? 0 : .6)]; p.faR = [.6, 0, 0]; },
  slide(p) { p.root = [0, -.05, -.42, 1.12, .25, 0]; p.chest = [-.35, 0, 0]; p.head = [-.55, -.2, 0]; p.thR = [.35, 0, .1]; p.shR = [-.12, 0, 0]; p.ftR = [.4, 0, 0]; p.thL = [1.15, 0, -.2]; p.shL = [-1.6, 0, 0]; p.uaL = [-.6, 0, -.9]; p.faL = [.3, 0, 0]; p.uaR = [1.6, 0, .5]; p.faR = [.5, 0, 0]; },
  stumble(p, t, o) { const w = Math.sin(t * 22); p.root = [0, -.05, 0, -.45, 0, (o.dir || 1) * .3]; p.chest = [-.2, w * .3, 0]; p.head = [.3, 0, 0]; p.thR = [.9 * w + .3, 0, .15]; p.shR = [-.8, 0, 0]; p.thL = [-.9 * w + .3, 0, -.15]; p.shL = [-.8, 0, 0]; p.uaL = [1.4 + w, 0, -1.2]; p.uaR = [1.4 - w, 0, 1.2]; p.faL = p.faR = [.5, 0, 0]; },
  glide(p, t) { const w = Math.sin(t * 2.6) * .12; p.root = [0, -.1, 0, -.32 + w * .4, 0, w * .6]; p.chest = [.1, 0, 0]; p.head = [.3, 0, 0]; p.uaL = [2.95, 0, .12]; p.uaR = [2.95, 0, -.12]; p.faL = p.faR = [.15, 0, 0]; p.thR = [-.25 + w, 0, .04]; p.shR = [-.5, 0, 0]; p.thL = [-.5 - w, 0, -.04]; p.shL = [-.9, 0, 0]; p.ftL = p.ftR = [-.6, 0, 0]; },
  link(p, t, o) { POSES.run(p, t, o); const n = o.side > 0 ? 'R' : 'L', s = o.side; p['ua' + n] = [.25, 0, s * .98]; p['fa' + n] = [.12, 0, s * .1]; p.chest[1] *= .4; p.head[1] = -s * .3; },
  sit(p, t, o) { const w = Math.sin(t * 1.4 + (o.seed || 0)), k = Math.sin(t * 2.1 + (o.seed || 0) * 2); p.root = [0, .02, 0, .06, 0, 0]; p.chest = [-.12 + w * .015, 0, 0]; p.head = [-.02 + w * .03, o.look || 0, w * .04]; p.thR = [1.5, 0, .1]; p.shR = [-1.35 + k * .16, 0, 0]; p.thL = [1.5, 0, -.12]; p.shL = [-1.25 - k * .16, 0, 0]; if (o.drink) { p.uaR = [1.05 + w * .05, 0, -.1]; p.faR = [1.5, 0, -.35]; p.uaL = [-.35, 0, -.3]; p.faL = [.2, 0, 0]; } else { p.uaL = [.95 + w * .05, 0, .1]; p.faL = [1.35, 0, .4]; p.uaR = [-.35, 0, .32]; p.faR = [.2, 0, 0]; } },
  startle(p, t, o) { POSES.sit(p, t, o); p.root[1] = .06; p.chest = [.12, 0, 0]; p.head = [-.1, o.look || 0, 0]; p.uaR = [2.2, 0, .7]; p.faR = [.7, 0, 0]; p.uaL = [.6, 0, -.6]; },
  wiped(p, t) { p.root = [0, .14, -.5, 1.42, .3, 0]; p.chest = [.05, 0, 0]; p.head = [-.2, .3, 0]; p.uaL = [.4, 0, -1.5]; p.uaR = [.5, 0, 1.5]; p.thR = [.2, 0, .3]; p.thL = [.7, 0, -.2]; p.shL = [-1.1, 0, 0]; },
  stand(p, t, o) { const w = Math.sin(t * 1.8 + (o.seed || 0)); p.root = [0, w * .008, 0, 0, 0, 0]; p.chest = [.02 + w * .02, 0, 0]; p.head = [.02, (o.look || 0) + Math.sin(t * .7) * .1, 0]; p.uaL = [.05, 0, -.18]; p.uaR = [.05, 0, .18]; p.faL = p.faR = [.35, 0, 0]; p.thR = [.03, 0, .06]; p.thL = [-.03, 0, -.06]; },
  cheer(p, t) { const w = Math.sin(t * 6); POSES.stand(p, t, {}); p.root[1] = Math.max(0, w) * .12; p.uaR = [2.9, 0, .25 + w * .1]; p.faR = [.2, 0, 0]; p.uaL = [.7, 0, -.5]; p.faL = [1.6, 0, .4]; },
};
export class Runner {
  constructor(look, lantern) {
    this.look = look; this.group = new THREE.Group(); const geo = build(look, lantern), m = toonSet({ rig: NAMES.length, outline: .013, lift: .85, atlas: faceTexture(look) }); this.m = m;
    this.meshes = [m.fill, m.line, m.shade].map((mat, i) => { const x = new THREE.Mesh(geo, mat); x.frustumCulled = false; if (i === 2) x.renderOrder = 1; this.group.add(x); return x; });
    this.root = new THREE.Object3D(); this.j = {}; for (const n of NAMES) { const [par, x, y, z] = J[n], o = new THREE.Object3D(), q = par ? J[par] : [0, 0, 0, 0]; o.position.set(x - q[1], y - q[2], z - q[3]); this.j[n] = o; (par ? this.j[par] : this.root).add(o); }
    this.inv = NAMES.map(n => new THREE.Matrix4().makeTranslation(-J[n][1], -J[n][2], -J[n][3])); this.cur = P0(); this.tgt = P0(); this.t = 0; this.phase = 0; this.sway = 0; this.geta = 0; this.setFace('focused'); this.gy = m.groundY;
  }
  setFace(f) { if (f === this.face) return; this.face = f; const i = FACES.indexOf(f); this.m.fill.uniforms.uFace.value.set((i % 4) * .25, -Math.floor(i / 4) * .25); }
  // place and pose. o: { phase, vy, dir, side, seed, look, drink, rate, snap }
  update(dt, pose, x, y, z, ry = 0, o = {}) {
    this.t += dt; const T = this.tgt; for (const n in T) T[n] = n === 'root' ? [0, 0, 0, 0, 0, 0] : [0, 0, 0]; o.phase = this.phase; POSES[pose](T, this.t, o);
    const k = o.snap ? 1 : 1 - Math.exp(-(o.rate || 24) * dt); for (const n in T) for (let i = 0; i < T[n].length; i++) this.cur[n][i] += (T[n][i] - this.cur[n][i]) * k;
    const C = this.cur, r = this.root; r.position.set(x + C.root[0], y + C.root[1], z + C.root[2]); r.rotation.set(C.root[3], ry + C.root[4], C.root[5], 'YXZ');
    this.sway = damp(this.sway, o.wind ?? .2, 6, dt); const fl = Math.sin(this.t * 9) * .12 * this.sway; C.h1 = [-this.sway * .9 - fl, 0, Math.sin(this.phase || this.t) * .16]; C.h2 = [-this.sway * .5 + fl * 2, 0, Math.sin((this.phase || this.t) - 1) * .2]; C.bag = [Math.sin(this.phase * 2) * .12, 0, .06]; C.item = [-(C.uaR[0] + C.faR[0] + C.root[3] + C.chest[0]) + Math.sin(this.phase * 2) * .1, 0, 0];
    const iv = o.item ?? 1; this.item = iv; this.j.item.scale.setScalar(iv || 1e-4); this.geta = damp(this.geta, o.geta ? 1 : 0, 12, dt); this.j.gL.scale.setScalar(this.geta < .02 ? 1e-4 : this.geta); this.j.gR.scale.copy(this.j.gL.scale);
    for (const n of NAMES) { const a = C[n]; this.j[n].rotation.set(a[0], a[1], a[2], 'YXZ'); }
    r.updateMatrixWorld(true); NAMES.forEach((n, i) => { const bm = this.m.bones[i]; bm.multiplyMatrices(this.j[n].matrixWorld, this.inv[i]); });
    if (this.m.line.uniforms.uBones.value !== this.m.bones) this.m.line.uniforms.uBones.value = this.m.shade.uniforms.uBones.value = this.m.bones;
  }
  handPos(side, out) { return this.j[side > 0 ? 'item' : 'faL'].getWorldPosition(out); }
}
