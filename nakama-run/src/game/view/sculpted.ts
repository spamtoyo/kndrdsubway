// Loads meshes written by tools/sculpt (layout: see `pack` in tools/sculpt/sdf.mjs).
import type { Geo } from './geo';
import { THREE } from './toon';
export function decode(buf: ArrayBuffer, extra?: Geo, scale = 1): THREE.BufferGeometry {
  const d = new DataView(buf), V = d.getUint32(0, true), I = d.getUint32(4, true), n = extra ? extra.p.length / 3 : 0, T = V + n, F = (k: number) => new Float32Array(T * k), pos = F(3), nor = F(3), col = F(3), fx = F(3), uv = F(2), skin = F(3), idx = new Uint32Array(I + (extra?.i.length || 0)); let o = 8;
  for (let i = 0; i < V * 3; i++, o += 2) pos[i] = (d.getInt16(o, true) / 4096) * scale; for (let i = 0; i < V * 2; i++, o += 2) uv[i] = d.getInt16(o, true) / 2048; for (let i = 0; i < I; i++, o += 2) idx[i] = d.getUint16(o, true);
  for (let i = 0; i < V * 3; i++) nor[i] = d.getInt8(o++) / 127; for (let i = 0; i < V * 3; i++) col[i] = d.getUint8(o++) / 255; for (let i = 0; i < V * 3; i++) fx[i] = d.getInt8(o++) / 25; for (let i = 0; i < V * 3; i++) { const v = d.getUint8(o++); skin[i] = i % 3 === 2 ? v / 255 : v; }
  const sm = nor.slice(); if (extra) { pos.set(extra.p, V * 3); nor.set(extra.n, V * 3); col.set(extra.c, V * 3); fx.set(extra.fx, V * 3); uv.set(extra.uv, V * 2); skin.set(extra.b, V * 3); sm.set(extra.sm, V * 3); extra.i.forEach((v, i) => { idx[I + i] = v + V; }); }
  const g = new THREE.BufferGeometry(), A = (k: string, a: Float32Array, s: number) => g.setAttribute(k, new THREE.BufferAttribute(a, s)); A('position', pos, 3); A('normal', nor, 3); A('aSm', sm, 3); A('aCol', col, 3); A('aFx', fx, 3); A('aUv', uv, 2); A('aSkin', skin, 3); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}
/** Single-file builds embed the models, so read those without a request. */
const embedded = (url: string) => { const s = atob(url.slice(url.indexOf(',') + 1)), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; };
export const fetchModel = (url: string): Promise<ArrayBuffer> => url.startsWith('data:') ? Promise.resolve(url).then(embedded) : fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.arrayBuffer(); });
const files = import.meta.glob<string>('./models/**/*.bin', { query: '?url', import: 'default', eager: true });
/** Props with a sculpted mesh: factory name → [file, scale] */
const PROP: Record<string, [string, number]> = { truck: ['truck', 1], van: ['van', 1], tuner: ['tuner', 1], hatch: ['hatch', 1], koiGlider: ['koiGlider', 1], koi: ['koiGlider', 0.42], fox: ['fox', 1], paw: ['paw', 1], sakura: ['sakura', 1.12], sakuraLow: ['sakuraLow', 1.12], pine: ['pine', 1] };
export const sculptedUrl = (n: string) => files[`./models/${n}.bin`];
const cache = new Map<string, Promise<ArrayBuffer>>();
/** The distance version of a prop, baked by tools/lod.mjs. */
export function lodProp(factory: string): Promise<THREE.BufferGeometry> | null { const url = sculptedUrl(`lod/${factory}`); return url ? fetchModel(url).then((b) => decode(b)) : null; }
export function sculptedProp(factory: string): Promise<THREE.BufferGeometry> | null { const p = PROP[factory], url = p && sculptedUrl(p[0]); if (!p || !url) return null; let b = cache.get(url); if (!b) cache.set(url, (b = fetchModel(url))); return b.then((x) => decode(x, undefined, p[1])); }
