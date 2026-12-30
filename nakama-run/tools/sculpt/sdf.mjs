// A small sculpting kit: signed distance shapes, blended, meshed with surface nets, simplified, and written to a compact file.
import { MeshoptSimplifier } from 'meshoptimizer';
export const { abs, max, min, sqrt, sin, cos, hypot, sign, PI, exp, atan2 } = Math;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, sstep = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const smin = (a, b, k) => { const h = clamp(0.5 + (0.5 * (b - a)) / k); return mix(b, a, h) - k * h * (1 - h); }, smax = (a, b, k) => -smin(-a, -b, k);
export const ell = (cx, cy, cz, rx, ry, rz) => (x, y, z) => { x -= cx; y -= cy; z -= cz; const k0 = hypot(x / rx, y / ry, z / rz), k1 = hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz)); return k1 < 1e-9 ? -min(rx, ry, rz) : (k0 * (k0 - 1)) / k1; };
export const cap = (a, b, ra, rb = ra) => (x, y, z) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return hypot(px - bx * t, py - by * t, pz - bz * t) - mix(ra, rb, t); };
export const box = (cx, cy, cz, hx, hy, hz, r = 0.01) => (x, y, z) => { const a = abs(x - cx) - hx + r, b = abs(y - cy) - hy + r, c = abs(z - cz) - hz + r; return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - r; };
/** ring around the y axis */
export const ring = (cx, cy, cz, rx, rz, t) => (x, y, z) => { const e = hypot((x - cx) / rx, (z - cz) / rz), q = (e - 1) * min(rx, rz); return hypot(q, y - cy) - t; };
export const uni = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = k ? smin(d, f[i](x, y, z), k) : min(d, f[i](x, y, z)); return d; };
export const cut = (a, b, k = 0.004) => (x, y, z) => smax(a(x, y, z), -b(x, y, z), k), both = (a, b, k = 0.004) => (x, y, z) => smax(a(x, y, z), b(x, y, z), k), grow = (a, r) => (x, y, z) => a(x, y, z) - r;
export const move = (f, ox, oy, oz) => (x, y, z) => f(x - ox, y - oy, z - oz), flip = (f) => (x, y, z) => f(-x, y, z);
export const turn = (f, ax, a, c = [0, 0, 0]) => { const C = cos(-a), S = sin(-a); return (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; let u = x, v = y, w = z; if (ax === 'x') { v = C * y - S * z; w = S * y + C * z; } else if (ax === 'y') { u = C * x + S * z; w = -S * x + C * z; } else { u = C * x - S * y; v = S * x + C * y; } return f(u + c[0], v + c[1], w + c[2]); }; };
export const path = (pts, r, k = 0) => { const segs = []; for (let i = 0; i < pts.length - 1; i++) segs.push(cap(pts[i], pts[i + 1], r(i / (pts.length - 1)), r((i + 1) / (pts.length - 1)))); return uni(k, ...segs); };
/** Naive surface nets. Returns welded positions, gradient normals and triangles. */
export function mesh(f, lo, hi, h) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 2), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k), id = new Int32Array(nx * ny * nz).fill(-1), P = [], T = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[at(i, j, k)] = f(lo[0] + (i - 0.5) * h, lo[1] + (j - 0.5) * h, lo[2] + (k - 0.5) * h);
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const v = [], o = at(i, j, k); let m = 0; for (let c = 0; c < 8; c++) { v[c] = D[o + (c & 1) + ((c >> 1) & 1) * nx + (c >> 2) * nx * ny]; if (v[c] < 0) m |= 1 << c; } if (!m || m === 255) continue; let x = 0, y = 0, z = 0, c = 0; for (const [a, b] of E) { if (v[a] < 0 === v[b] < 0) continue; const t = v[a] / (v[a] - v[b]); x += mix(a & 1, b & 1, t); y += mix((a >> 1) & 1, (b >> 1) & 1, t); z += mix(a >> 2, b >> 2, t); c++; } id[o] = P.length / 3; P.push(lo[0] + (i - 0.5 + x / c) * h, lo[1] + (j - 0.5 + y / c) * h, lo[2] + (k - 0.5 + z / c) * h); }
  const quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (s) T.push(a, b, c, a, c, d); else T.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = at(i, j, k), s = D[o] < 0; if (s !== D[o + 1] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[o], id[at(i, j - 1, k)], s); if (s !== D[o + nx] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[o], id[at(i, j, k - 1)], s); if (s !== D[o + nx * ny] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[o], id[at(i - 1, j, k)], s); }
  // settle vertices onto the surface, then take normals from the field
  const e = h * 0.35, g = (x, y, z) => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l]; }, N = new Float32Array(P.length);
  for (let i = 0; i < P.length; i += 3) { for (let q = 0; q < 2; q++) { const d = clamp(f(P[i], P[i + 1], P[i + 2]), -h * 0.6, h * 0.6), n3 = g(P[i], P[i + 1], P[i + 2]); for (let a = 0; a < 3; a++) P[i + a] -= n3[a] * d * 0.8; } const n3 = g(P[i], P[i + 1], P[i + 2]); N[i] = n3[0]; N[i + 1] = n3[1]; N[i + 2] = n3[2]; }
  return { P: new Float32Array(P), N, T: new Uint32Array(T) };
}
const RGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
/** parts: { f, lo, hi, h, color | color(p,n), bone | bones(p) → [a,b,w], fx:[tint,glow,type], uv(p,n), keep } */
export async function bake(parts, { ao = true, error = 0.0026, light = 1 } = {}) {
  await MeshoptSimplifier.ready; const pos = [], nor = [], col = [], fx = [], uv = [], skin = [], idx = []; const solid = parts.filter((p) => !p.noAo);
  for (const p of parts) {
    const m = (p.cache ||= mesh(p.f, p.lo, p.hi, p.h || 0.011)); if (!m.T.length) { console.warn('empty part', p.name); continue; }
    const [T] = MeshoptSimplifier.simplifyWithAttributes(m.T, m.P, 3, m.N, 3, [0.07, 0.07, 0.07], null, Math.floor((m.T.length / 3) * (p.keep ?? 0.12) * 0.42 * light) * 3, (p.error ?? error) * (light < 1 ? 3.2 : 1), ['ErrorAbsolute']); const map = new Map(), off = pos.length / 3;
    for (const v of T) { let q = map.get(v); if (q === undefined) { q = map.size; map.set(v, q); const P = [m.P[v * 3], m.P[v * 3 + 1], m.P[v * 3 + 2]], N = [m.N[v * 3], m.N[v * 3 + 1], m.N[v * 3 + 2]]; let c = typeof p.color === 'function' ? p.color(P, N) : p.color; if (typeof c === 'string') c = RGB(c);
        if (ao) { let o = 0; for (const [d, w] of [[0.02, 0.5], [0.05, 0.32], [0.1, 0.18]]) { let s = 9; for (const q2 of solid) { if (P[0] < q2.lo[0] - 0.12 || P[0] > q2.hi[0] + 0.12 || P[1] < q2.lo[1] - 0.12 || P[1] > q2.hi[1] + 0.12 || P[2] < q2.lo[2] - 0.12 || P[2] > q2.hi[2] + 0.12) continue; s = min(s, q2.f(P[0] + N[0] * d, P[1] + N[1] * d, P[2] + N[2] * d)); } o += w * clamp(1 - s / d); } const k = 1 - clamp(o) * (p.aoAmount ?? 0.42); c = [c[0] * mix(1, k, 0.86), c[1] * k, c[2] * mix(1, k, 0.95)]; }
        pos.push(...P); nor.push(...N); col.push(...c.map((q3) => clamp(q3))); fx.push(...(p.fx || [0, 0, 0])); uv.push(...(p.uv ? p.uv(P, N) : [9, 9])); skin.push(...(p.bones ? p.bones(P) : [p.bone || 0, p.bone || 0, 1])); } idx.push(off + q); }
  }
  return { pos, nor, col, fx, uv, skin, idx, tris: idx.length / 3, verts: pos.length / 3 };
}
/** header: verts, indices · pos i16×3 (1/4096 m, so up to 8 m) · normal i8×3 · colour u8×3 · fx i8×3 (1/25) · uv i16×2 (1/2048) · skin u8×3 · index u16 */
export function pack(m) {
  if (m.verts > 65535) throw new Error('too many vertices'); const V = m.verts, b = Buffer.alloc(8 + V * 22 + m.idx.length * 2); let o = 0; b.writeUInt32LE(V, o); b.writeUInt32LE(m.idx.length, o + 4); o = 8; const cl = (v, a, c) => max(a, min(c, Math.round(v)));
  for (const v of m.pos) { b.writeInt16LE(cl(v * 4096, -32768, 32767), o); o += 2; } for (const v of m.uv) { b.writeInt16LE(cl(v * 2048, -32768, 32767), o); o += 2; } for (const v of m.idx) { b.writeUInt16LE(v, o); o += 2; } for (const v of m.nor) { b.writeInt8(cl(v * 127, -127, 127), o++); } for (const v of m.col) { b.writeUInt8(cl(v * 255, 0, 255), o++); } for (const v of m.fx) { b.writeInt8(cl(v * 25, -127, 127), o++); } m.skin.forEach((v, i) => { b.writeUInt8(cl(i % 3 === 2 ? v * 255 : v, 0, 255), o++); }); return b.subarray(0, o);
}
