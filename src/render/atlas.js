// ATLAS — 8×8 cells of signs, noren, faces and panels, drawn with canvas. No image files.
import { THREE } from './toon.js';
import { COLORS as C, LOGO_SVG, PETAL, TYPE } from '../data/brand.js';
const S = 128;
// name: [col, row, w, h] in cells
export const CELL = {
  fish: [0, 0, 1, 1], tea: [1, 0, 1, 1], flower: [2, 0, 1, 1], book: [3, 0, 1, 1], noodle: [4, 0, 1, 2], bath: [5, 0, 1, 2], sweets: [6, 0, 1, 2], rice: [7, 0, 1, 2],
  open: [0, 1, 1, 1], lantern: [1, 1, 1, 1], lantern2: [2, 1, 1, 1], plate: [3, 1, 1, 1],
  noren1: [0, 2, 2, 1], noren2: [2, 2, 2, 1], noren3: [4, 2, 2, 1], festival: [6, 2, 2, 1],
  vend: [0, 3, 1, 2], vend2: [1, 3, 1, 2], badge: [2, 3, 1, 1], chevron: [3, 3, 1, 1], cat: [4, 3, 1, 1], daruma: [5, 3, 1, 1], tofu: [6, 3, 2, 1],
  shoji: [2, 4, 1, 1], drape: [3, 4, 2, 1], fall: [5, 4, 1, 1], ema: [6, 4, 1, 1], blossom: [7, 4, 1, 1],
  bannerV: [0, 5, 1, 2], bannerV2: [1, 5, 1, 2], taiyaki: [2, 5, 2, 1], stripe: [4, 5, 1, 1], seal: [5, 5, 1, 1], card: [6, 5, 1, 2], scales: [7, 5, 1, 1], gate1: [2, 6, 1, 1], gate2: [3, 6, 1, 1], gate3: [4, 6, 1, 1], gate4: [5, 6, 1, 1],
};
export function makeAtlas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = S * 8; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true;
  const logo = new Image(); logo.onload = () => draw(); logo.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(LOGO_SVG);
  const jp = (px) => `700 ${px}px ${TYPE.jp}`;
  const at = (n, f) => { const [x, y, w, h] = CELL[n]; g.save(); g.beginPath(); g.rect(x * S, y * S, w * S, h * S); g.clip(); g.translate(x * S, y * S); g.textAlign = 'center'; g.textBaseline = 'middle'; f(w * S, h * S); g.restore(); };
  const fill = (c, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
  const frame = (c, w, h, p = 7, lw = 4) => { g.strokeStyle = c; g.lineWidth = lw; g.strokeRect(p, p, w - 2 * p, h - 2 * p); };
  const flower = (x, y, k, c) => { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = c; const p = new Path2D(PETAL); for (let i = 0; i < 5; i++) { g.fill(p); g.rotate(Math.PI * 0.4); } g.restore(); };
  const vtext = (t, w, h, px, c) => { g.fillStyle = c; g.font = jp(px); const n = t.length, st = (h - px * 0.5) / n; [...t].forEach((ch, i) => g.fillText(ch, w / 2, px * 0.25 + st * (i + 0.5))); };
  function draw() {
    g.clearRect(0, 0, S * 8, S * 8);
    for (const [n, t, bg, fg] of [['fish', '魚', '#35506B', C.cream], ['tea', '茶', C.moss, C.cream], ['flower', '花', C['sakura-light'], C.ink], ['book', '本', C.cream, C.ink]]) at(n, (w, h) => { fill(bg, w, h); frame(fg, w, h); g.fillStyle = fg; g.font = jp(82); g.fillText(t, w / 2, h / 2 + 4); });
    for (const [n, t, bg, fg] of [['noodle', 'うどん', C.cream, C.ink], ['bath', '桜の湯', '#35506B', C.cream], ['sweets', '和菓子', C['sakura-dark'], C.cream], ['rice', '米屋', C.ink, C.cream]]) at(n, (w, h) => { fill(bg, w, h); frame(fg, w, h, 8, 3); vtext(t, w, h, 72, fg); });
    at('open', (w, h) => { fill(C.cream, w, h); frame('#A8485C', w, h); g.fillStyle = '#A8485C'; g.font = jp(46); g.fillText('営業', w / 2, 44); g.fillText('中', w / 2, 90); });
    for (const [n, t] of [['lantern', '祭'], ['lantern2', '桜']]) at(n, (w, h) => { g.fillStyle = C.ink; g.font = jp(84); g.fillText(t, w / 2, h / 2 + 4); });
    at('plate', (w, h) => { fill('#F4F1E6', w, h); frame('#4F6B4A', w, h, 6, 5); g.fillStyle = '#4F6B4A'; g.font = jp(26); g.fillText('仲間 57', w / 2, 34); g.font = `italic 800 54px ${TYPE.display}`; g.fillText('27-02', w / 2, 84); });
    const noren = (n, bg, fg, f) => at(n, (w, h) => { g.fillStyle = bg; for (let i = 0; i < 4; i++) g.fillRect(i * w / 4 + 2, 0, w / 4 - 4, h - (i % 2) * 4); g.fillRect(0, 0, w, 16); f(w, h, fg); });
    noren('noren1', '#35506B', C.cream, (w, h, c) => { g.fillStyle = c; g.font = jp(78); [...'おでん'].forEach((t, i) => g.fillText(t, w * (i * 2 + 1) / 6, h / 2 + 4)); });
    noren('noren2', C['sakura-dark'], C.cream, (w, h, c) => { for (let i = 0; i < 4; i++) flower(w * (i + 0.5) / 4, h / 2 + 4, 1.05, c); });
    noren('noren3', C.cream, C.ink, (w, h, c) => { g.strokeStyle = c; g.lineWidth = 11; g.beginPath(); g.arc(w / 2, h / 2 + 2, 38, 0.3, 6.1); g.stroke(); g.fillStyle = c; g.font = jp(44); g.fillText('湯', w / 2, h / 2 + 4); });
    at('festival', (w, h) => { fill(C.cream, w, h); g.fillStyle = C['sakura-dark']; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14); g.fillStyle = C.ink; g.font = jp(74); [...'桜祭'].forEach((t, i) => g.fillText(t, w * (0.36 + i * 0.28), h / 2 + 3)); flower(26, h / 2, 0.8, C.sakura); flower(w - 26, h / 2, 0.8, C.sakura); });
    const vend = (n, bg) => at(n, (w, h) => { fill(bg, w, h); g.fillStyle = '#FDF6E8'; g.fillRect(10, 12, w - 20, 138); const cs = [C.sakura, C.moss, C.gold, '#35506B', C['sakura-dark'], '#8A6B52']; for (let r = 0; r < 3; r++) { for (let i = 0; i < 5; i++) { g.fillStyle = cs[(i * 2 + r) % 6]; g.fillRect(17 + i * 19.5, 20 + r * 44, 13, 27); g.fillStyle = C.cream; g.fillRect(17 + i * 19.5, 29 + r * 44, 13, 7); } g.fillStyle = C['ink-soft']; g.fillRect(12, 51 + r * 44, w - 24, 4); } g.fillStyle = C.ink; g.fillRect(18, 208, w - 36, 32); g.fillStyle = C.cream; g.font = jp(22); g.fillText('あったか〜い', w / 2, 178, w - 24); g.fillRect(w - 34, 160, 12, 3); });
    vend('vend', '#C9677A'); vend('vend2', '#4B6A86');
    at('badge', (w, h) => { if (logo.complete && logo.naturalWidth) g.drawImage(logo, 11, 1, 105, 126); });
    at('chevron', (w, h) => { fill(C.cream, w, h); g.strokeStyle = '#A8485C'; g.lineWidth = 24; for (const x of [16, 66]) { g.beginPath(); g.moveTo(x + 34, 8); g.lineTo(x, h / 2); g.lineTo(x + 34, h - 8); g.stroke(); } });
    at('cat', () => { g.strokeStyle = C.ink; g.lineWidth = 6; g.lineCap = 'round'; for (const x of [40, 88]) { g.beginPath(); g.arc(x, 56, 11, 0.2, 2.94); g.stroke(); } g.fillStyle = C['sakura-dark']; g.beginPath(); g.ellipse(64, 74, 6, 4, 0, 0, 7); g.fill(); g.lineWidth = 4; g.beginPath(); g.moveTo(54, 84); g.quadraticCurveTo(60, 90, 64, 82); g.quadraticCurveTo(68, 90, 74, 84); g.stroke(); });
    at('daruma', (w, h) => { g.fillStyle = '#F6E6D2'; g.beginPath(); g.ellipse(64, 60, 50, 42, 0, 0, 7); g.fill(); g.fillStyle = C.paper; g.strokeStyle = C.ink; g.lineWidth = 4; for (const x of [44, 84]) { g.beginPath(); g.arc(x, 58, 14, 0, 7); g.fill(); g.stroke(); } g.fillStyle = C.ink; g.beginPath(); g.arc(44, 58, 7, 0, 7); g.fill(); g.lineWidth = 9; g.lineCap = 'round'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(64 + d * 8, 34); g.quadraticCurveTo(64 + d * 26, 22, 64 + d * 44, 38); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(64 + d * 14, 84); g.quadraticCurveTo(64 + d * 30, 80, 64 + d * 36, 92); g.stroke(); g.lineWidth = 9; } g.lineWidth = 5; g.beginPath(); g.moveTo(54, 92); g.quadraticCurveTo(64, 86, 74, 92); g.stroke(); });
    at('tofu', (w, h) => { fill(C.cream, w, h); g.fillStyle = C['sakura-dark']; g.fillRect(0, h - 22, w, 8); g.fillStyle = C.ink; g.font = jp(62); g.fillText('仲間豆腐', w / 2, h / 2 - 8, w - 20); });
    at('shoji', (w, h) => { fill('#FBE7C4', w, h); g.strokeStyle = '#6B4A38'; g.lineWidth = 6; for (let i = 0; i <= 3; i++) { g.beginPath(); g.moveTo(i * w / 3, 0); g.lineTo(i * w / 3, h); g.moveTo(0, i * h / 3); g.lineTo(w, i * h / 3); g.stroke(); } });
    at('drape', (w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? C.cream : C['sakura-dark']; g.fillRect(i * w / 8, 0, w / 8 + 1, h); } g.fillStyle = C.ink; g.fillRect(0, 0, w, 12); });
    at('fall', (w, h) => { fill(C['sakura-dark'], w, h); for (let i = 0; i < 6; i++) flower(((i * 47) % 128), ((i * 71) % 128), 0.9, C['sakura-light']); });
    at('ema', (w, h) => { fill('#D9B58A', w, h); g.fillStyle = C.ink; g.font = jp(40); g.fillText('願', w / 2, 40); g.fillStyle = '#6B4A38'; for (let i = 0; i < 3; i++) g.fillRect(26, 70 + i * 16, 76 - i * 14, 5); });
    at('blossom', (w, h) => { flower(w / 2, h / 2 + 4, 2, C.sakura); });
    for (const [n, t, bg, fg] of [['bannerV', '桜祭り', C.cream, C.ink], ['bannerV2', '商店街', C['sakura-dark'], C.cream]]) at(n, (w, h) => { fill(bg, w, h); g.fillStyle = fg; g.fillRect(0, 0, w, 10); vtext(t, w, h, 74, fg); });
    at('taiyaki', (w, h) => { fill(C.ink, w, h); frame(C.gold, w, h, 6, 3); g.fillStyle = C.cream; g.font = jp(58); g.fillText('たい焼き', w / 2, h / 2 + 3, w - 24); });
    at('stripe', (w, h) => { for (let i = -2; i < 6; i++) { g.fillStyle = i % 2 ? C.cream : C.ink; g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 32, 0); g.lineTo(i * 32 + 64, h); g.lineTo(i * 32 + 32, h); g.fill(); } });
    at('card', (w, h) => { fill(C.cream, w, h); g.strokeStyle = C.sakura; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); g.lineWidth = 2; g.strokeRect(18, 18, w - 36, h - 36); if (logo.complete && logo.naturalWidth) g.drawImage(logo, 24, 80, 80, 96); });
    at('scales', (w, h) => { fill(C['sakura-dark'], w, h); g.strokeStyle = C['sakura-light']; g.lineWidth = 5; for (let r = 0; r < 5; r++) for (let i = -1; i < 5; i++) { g.beginPath(); g.arc(i * 32 + (r % 2) * 16, r * 28, 18, 0, 3.14); g.stroke(); } });
    ['商店', '禅庭', '峠道', '神社'].forEach((t, k) => at('gate' + (k + 1), (w, h) => { fill(C.ink, w, h); frame(C.gold, w, h, 6, 4); vtext(t, w, h, 54, C.cream); }));
    tex.needsUpdate = true;
  }
  draw(); document.fonts?.load("700 40px 'Noto Sans JP'", '桜祭商店街魚茶花本').then(() => document.fonts.ready).then(draw).catch(() => {});
  return tex;
}
