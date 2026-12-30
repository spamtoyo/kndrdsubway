// Bakes a distance version of every heavy prop: node tools/lod.mjs [name,…]. Run after changing props.ts or tools/sculpt/props.mjs.
import { mkdirSync, readFileSync, existsSync, writeFileSync, rmSync } from 'node:fs';
import { MeshoptSimplifier as M } from 'meshoptimizer';
import { createServer } from 'vite';
import { pack } from './sculpt/sdf.mjs';
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' }), { PROPS, buildProp } = await vite.ssrLoadModule('/src/game/view/props.ts'), { decode } = await vite.ssrLoadModule('/src/game/view/sculpted.ts'), dir = new URL('../src/game/view/models/', import.meta.url); await M.ready; mkdirSync(new URL('lod/', dir), { recursive: true });
const KEEP = { lanternString: 1500, float: 1000, noren: 260 }, SKIP = new Set(['sakuraLow', 'koiGlider', 'lantern', 'coin']), file = { koi: 'koiGlider' }; let before = 0, after = 0;
for (const n of process.argv[2]?.split(',') || Object.keys(PROPS)) {
  if (SKIP.has(n)) continue; const f = new URL(`${file[n] || n}.bin`, dir), raw = existsSync(f) ? readFileSync(f) : null, g = raw ? decode(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), undefined, n === 'koi' ? 0.42 : 1) : buildProp(n), A = (k) => g.attributes[k].array, P = new Float32Array(A('position')), I = new Uint32Array(g.index.array), V = P.length / 3, tris = I.length / 3, out = new URL(`lod/${n}.bin`, dir); if (tris < 420) { rmSync(out, { force: true }); continue; }
  g.computeBoundingSphere(); const R = g.boundingSphere.radius, at = new Float32Array(V * 6), N = A('normal'), C = A('aCol'); for (let i = 0; i < V; i++) for (let c = 0; c < 3; c++) { at[i * 6 + c] = N[i * 3 + c]; at[i * 6 + 3 + c] = C[i * 3 + c]; }
  // weld what can be welded, drop slivers too small to see from 35 m, keep colour borders
  const goal = Math.floor(KEEP[n] || Math.max(140, Math.min(900, tris * 0.2))) * 3; let [T] = M.simplifyWithAttributes(I, P, 3, at, 6, [0.2, 0.2, 0.2, 0.7, 0.7, 0.7], null, goal, R * 0.035, ['ErrorAbsolute', 'Prune']); if (T.length > goal * 1.5) [T] = M.simplifyWithAttributes(T, P, 3, at, 6, [0.05, 0.05, 0.05, 0.4, 0.4, 0.4], null, goal, R * 0.08, ['ErrorAbsolute', 'Prune']);
  const map = new Map(), m = { pos: [], nor: [], col: [], fx: [], uv: [], skin: [], idx: [] }, X = A('aFx'), W = A('aUv'); for (const v of T) { let q = map.get(v); if (q === undefined) { map.set(v, (q = map.size)); m.pos.push(...P.subarray(v * 3, v * 3 + 3)); m.nor.push(...N.subarray(v * 3, v * 3 + 3)); m.col.push(...C.subarray(v * 3, v * 3 + 3)); m.fx.push(...X.subarray(v * 3, v * 3 + 3)); m.uv.push(...W.subarray(v * 2, v * 2 + 2)); m.skin.push(0, 0, 1); } m.idx.push(q); }
  m.verts = map.size; writeFileSync(out, pack(m)); before += tris; after += T.length / 3; console.log(`${n}: ${tris} → ${T.length / 3}`);
}
console.log(`total ${before} → ${after}`); await vite.close();
