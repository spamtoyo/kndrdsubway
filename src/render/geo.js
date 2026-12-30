// GEO — a small modelling kit. Every prop and character is built from these calls and merged into one mesh.
import { THREE } from './toon.js';
const C = {}; const color = h => C[h] || (C[h] = new THREE.Color(h));
const m4 = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), nm = new THREE.Matrix3();
export class Geo {
  constructor() { this.p = []; this.n = []; this.sm = []; this.c = []; this.fx = []; this.uv = []; this.b = []; this.i = []; this.bone = 0; }
  // o: { r:[x,y,z] rotation, s:[x,y,z] scale, glow, tint, tex:[col,row,w,h] atlas cell, cut:true for alpha cut, bone }
  add(g, x, y, z, hex, o = {}) {
    const r = o.r || [0, 0, 0], s = o.s || [1, 1, 1]; m4.compose(v.set(x, y, z), q.setFromEuler(e.set(r[0], r[1], r[2], 'YXZ')), new THREE.Vector3(...s)); nm.getNormalMatrix(m4);
    const P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, off = this.p.length / 3, col = color(hex), start = this.p.length, acc = {};
    const fx = [o.tint ? 1 : 0, o.glow || 0, o.tex ? (o.cut ? 2 : 1) : 0], tex = o.tex;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m4); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      const j = start + i * 3, k = Math.round(this.p[j] * 500) + ',' + Math.round(this.p[j + 1] * 500) + ',' + Math.round(this.p[j + 2] * 500); (acc[k] || (acc[k] = [0, 0, 0, []])); const a = acc[k]; if (!a[3].some(d => d[0] * v.x + d[1] * v.y + d[2] * v.z > .99)) { a[0] += v.x; a[1] += v.y; a[2] += v.z; a[3].push([v.x, v.y, v.z]); }
      this.c.push(col.r, col.g, col.b); this.fx.push(...fx); this.b.push(o.bone ?? this.bone);
      if (tex && T) this.uv.push((tex[0] + T.getX(i) * tex[2]) / 8, 1 - (tex[1] + (1 - T.getY(i)) * tex[3]) / 8); else this.uv.push(0, 0);
    }
    for (let i = 0; i < P.count; i++) { const j = start + i * 3, a = acc[Math.round(this.p[j] * 500) + ',' + Math.round(this.p[j + 1] * 500) + ',' + Math.round(this.p[j + 2] * 500)], l = Math.hypot(a[0], a[1], a[2]) || 1; this.sm.push(a[0] / l, a[1] / l, a[2] / l); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(off + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(off + i);
    return this;
  }
  box(w, h, d, x, y, z, c, o) { return this.add(new THREE.BoxGeometry(w, h, d), x, y, z, c, o); }
  // rounded box, radius r
  rbox(w, h, d, r, x, y, z, c, o) {
    const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal, hs = [w / 2, h / 2, d / 2]; r = Math.min(r, ...hs.map(k => k * 0.98));
    for (let i = 0; i < P.count; i++) { const a = [P.getX(i), P.getY(i), P.getZ(i)], inn = [], u = []; for (let k = 0; k < 3; k++) { const sg = Math.sign(a[k]); inn[k] = sg * (hs[k] - r); u[k] = Math.abs(a[k]) > 0.4 ? sg : 0; } const l = Math.hypot(...u) || 1; P.setXYZ(i, inn[0] + u[0] / l * r, inn[1] + u[1] / l * r, inn[2] + u[2] / l * r); N.setXYZ(i, u[0] / l, u[1] / l, u[2] / l); }
    return this.add(g, x, y, z, c, o);
  }
  cyl(rt, rb, h, x, y, z, c, o = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 12, 1, !!o.open), x, y, z, c, o); }
  cone(r, h, x, y, z, c, o = {}) { return this.add(new THREE.ConeGeometry(r, h, o.seg || 10), x, y, z, c, o); }
  ball(r, x, y, z, c, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg || 14, o.seg2 || 10), x, y, z, c, o); }
  ico(r, x, y, z, c, o = {}) { return this.add(new THREE.IcosahedronGeometry(r, o.d ?? 1), x, y, z, c, o); }
  torus(r, t, x, y, z, c, o = {}) { return this.add(new THREE.TorusGeometry(r, t, o.seg || 6, o.seg2 || 16, o.arc || Math.PI * 2), x, y, z, c, o); }
  lathe(pts, x, y, z, c, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), o.seg || 14), x, y, z, c, o); }
  extrude(shape, d, x, y, z, c, o = {}) { const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: o.seg || 6 }); g.translate(0, 0, -d / 2); return this.add(g, x, y, z, c, o); }
  // flat sign facing +z unless rotated; tex = atlas cell
  plane(w, h, x, y, z, c, o) { return this.add(new THREE.PlaneGeometry(w, h, o?.segs || 1, o?.segs || 1), x, y, z, c, o); }
  build() {
    const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    f('position', this.p, 3); f('normal', this.n, 3); f('aSm', this.sm, 3); f('aCol', this.c, 3); f('aFx', this.fx, 3); f('aUv', this.uv, 2); f('aBone', this.b, 1); g.setIndex(this.i); return g;
  }
}
