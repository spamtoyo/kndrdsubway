// A small modelling kit. Every model is built from these calls and merged into one mesh.
import { THREE } from './toon';
export type Vec = [number, number, number];
export interface GeoOpts { r?: Vec; s?: Vec; glow?: number; tint?: boolean; /** atlas rect in 1/8 cells: col,row,w,h */ tex?: readonly number[]; cut?: boolean; bone?: number; seg?: number; seg2?: number; d?: number; arc?: number; open?: boolean; tile?: [number, number] }
const COL = new Map<string, THREE.Color>(), color = (h: string) => { let c = COL.get(h); if (!c) COL.set(h, (c = new THREE.Color(h))); return c; };
const M = new THREE.Matrix4(), NM = new THREE.Matrix3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), v = new THREE.Vector3();
/** Pack attributes: 80 → 44 bytes a vertex, which matters most on phone GPUs. */
export function compact(g: THREE.BufferGeometry, rig = false): THREE.BufferGeometry {
  const n = g.attributes.position!.count, wide = <T extends Int8Array | Uint8Array | Uint16Array>(name: string, out: T, k: (v: number) => number) => { const a = g.attributes[name]!; for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) out[i * 4 + c] = k(a.getComponent(i, c)); return out; }, s8 = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * 127), u8 = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 255);
  for (const k of ['normal', 'aSm']) g.setAttribute(k, new THREE.BufferAttribute(wide(k, new Int8Array(n * 4), s8), 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(wide('aCol', new Uint8Array(n * 4), u8), 4, true)); g.setAttribute('aFx', new THREE.Float16BufferAttribute(wide('aFx', new Uint16Array(n * 4), THREE.DataUtils.toHalfFloat), 4));
  if (rig) g.setAttribute('aSkin', new THREE.BufferAttribute(wide('aSkin', new Uint8Array(n * 4), (v) => v), 4)); else g.deleteAttribute('aSkin'); return g;
}
export class Geo {
  p: number[] = []; n: number[] = []; sm: number[] = []; c: number[] = []; fx: number[] = []; uv: number[] = []; b: number[] = []; // joint pairs and weight
  i: number[] = []; bone = 0; /** group offset applied to everything added */ at: Vec = [0, 0, 0]; spin = 0; /** keep bevels on thin parts (characters) */ fine = false;
  add(g: THREE.BufferGeometry, x: number, y: number, z: number, hex: string, o: GeoOpts = {}): this {
    const r = o.r || [0, 0, 0], s = o.s || [1, 1, 1]; M.compose(P.set(x, y, z), Q.setFromEuler(E.set(r[0], r[1], r[2], 'YXZ')), S.set(s[0], s[1], s[2]));
    if (this.spin || this.at.some(Boolean)) M.premultiply(new THREE.Matrix4().makeRotationY(this.spin).setPosition(...this.at)); NM.getNormalMatrix(M);
    const pa = g.attributes.position!, na = g.attributes.normal!, ta = g.attributes.uv, off = this.p.length / 3, start = this.p.length, c = color(hex), acc = new Map<string, number[][]>(), key = (j: number) => `${Math.round(this.p[j]! * 500)},${Math.round(this.p[j + 1]! * 500)},${Math.round(this.p[j + 2]! * 500)}`, fz = o.tex ? (o.cut ? 2 : 1) : 0, T = o.tex;
    for (let i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(M); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(na, i).applyMatrix3(NM).normalize(); this.n.push(v.x, v.y, v.z);
      const k = key(start + i * 3), l = acc.get(k) || []; if (!l.length) acc.set(k, l); if (!l.some((d) => d[0]! * v.x + d[1]! * v.y + d[2]! * v.z > 0.99)) l.push([v.x, v.y, v.z]);
      this.c.push(c.r, c.g, c.b); this.fx.push(o.tint ? 1 : 0, o.glow || 0, fz); this.b.push(o.bone ?? this.bone, o.bone ?? this.bone, 1);
      if (T && ta) { let a = ta.getX(i), b = ta.getY(i); if (o.tile) { a = 0.02 + ((a * o.tile[0]) % 1.0001) * 0.96; b = 0.02 + ((b * o.tile[1]) % 1.0001) * 0.96; } this.uv.push((T[0]! + a * T[2]!) / 8, 1 - (T[1]! + (1 - b) * T[3]!) / 8); } else this.uv.push(0, 0);
    }
    for (let i = 0; i < pa.count; i++) { const l = acc.get(key(start + i * 3))!, a = [0, 0, 0]; for (const d of l) for (let k = 0; k < 3; k++) a[k]! += d[k]!; const m = Math.hypot(a[0]!, a[1]!, a[2]!) || 1; this.sm.push(a[0]! / m, a[1]! / m, a[2]! / m); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(off + g.index.getX(i)); else for (let i = 0; i < pa.count; i++) this.i.push(off + i);
    g.dispose(); return this;
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, c: string, o?: GeoOpts) { return this.add(new THREE.BoxGeometry(w, h, d), x, y, z, c, o); }
  /** bevelled box: the chunky edge every prop in the sheets has */
  rbox(w: number, h: number, d: number, r: number, x: number, y: number, z: number, c: string, o?: GeoOpts) {
    if (!this.fine && Math.min(w, h, d) < 0.13) return this.box(w, h, d, x, y, z, c, o); // too thin for a bevel to show
    const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), pa = g.attributes.position!, na = g.attributes.normal!, hs = [w / 2, h / 2, d / 2]; r = Math.min(r, ...hs.map((k) => k * 0.98));
    for (let i = 0; i < pa.count; i++) { const a = [pa.getX(i), pa.getY(i), pa.getZ(i)], q = a.map((t, k) => Math.sign(t) * (hs[k]! - r)), u = a.map((t) => (Math.abs(t) > 0.4 ? Math.sign(t) : 0)), l = Math.hypot(u[0]!, u[1]!, u[2]!) || 1; pa.setXYZ(i, q[0]! + (u[0]! / l) * r, q[1]! + (u[1]! / l) * r, q[2]! + (u[2]! / l) * r); na.setXYZ(i, u[0]! / l, u[1]! / l, u[2]! / l); }
    return this.add(g, x, y, z, c, o);
  }
  cyl(rt: number, rb: number, h: number, x: number, y: number, z: number, c: string, o: GeoOpts = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 12, 1, !!o.open), x, y, z, c, o); }
  cone(r: number, h: number, x: number, y: number, z: number, c: string, o: GeoOpts = {}) { return this.add(new THREE.ConeGeometry(r, h, o.seg || 10), x, y, z, c, o); }
  ball(r: number, x: number, y: number, z: number, c: string, o: GeoOpts = {}) { return this.add(new THREE.SphereGeometry(r, o.seg || 14, o.seg2 || 10), x, y, z, c, o); }
  ico(r: number, x: number, y: number, z: number, c: string, o: GeoOpts = {}) { return this.add(new THREE.IcosahedronGeometry(r, o.d ?? 1), x, y, z, c, o); }
  torus(r: number, t: number, x: number, y: number, z: number, c: string, o: GeoOpts = {}) { return this.add(new THREE.TorusGeometry(r, t, o.seg || 6, o.seg2 || 16, o.arc || Math.PI * 2), x, y, z, c, o); }
  lathe(pts: [number, number][], x: number, y: number, z: number, c: string, o: GeoOpts = {}) { return this.add(new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(q[0], q[1])), o.seg || 14), x, y, z, c, o); }
  /** extruded side profile; the profile's x runs back along -z */
  side(pts: [number, number][], w: number, z: number, c: string, o: GeoOpts = {}) { const s = new THREE.Shape(); pts.forEach((q, i) => (i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: w - 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -(w - 0.06) / 2); return this.add(g, 0, 0, z, c, { ...o, r: [0, Math.PI / 2, 0] }); }
  shape(s: THREE.Shape, d: number, x: number, y: number, z: number, c: string, o: GeoOpts = {}) { const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: o.seg || 6 }); g.translate(0, 0, -d / 2); return this.add(g, x, y, z, c, o); }
  tube(pts: Vec[], r: number, c: string, o: GeoOpts = {}) { const k = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))); return this.add(new THREE.TubeGeometry(k, o.seg2 || pts.length * 3, r, o.seg || 7), 0, 0, 0, c, o); }
  plane(w: number, h: number, x: number, y: number, z: number, c: string, o?: GeoOpts) { return this.add(new THREE.PlaneGeometry(w, h), x, y, z, c, o); }
  build() { const g = new THREE.BufferGeometry(), f = (n: string, a: number[], k: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f('position', this.p, 3); f('normal', this.n, 3); f('aSm', this.sm, 3); f('aCol', this.c, 3); f('aFx', this.fx, 3); f('aUv', this.uv, 2); f('aSkin', this.b, 3); g.setIndex(this.i); return g; }
}
