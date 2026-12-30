// Asset registry: stable logical names, a built-in model for each, and an optional GLB that replaces it.
// Units are metres, +Y up. `size` is width × height × depth and is what an imported model is scaled to fit.
import { THREE } from './toon';
import { PROPS, buildProp } from './props';
import { sculptedProp } from './sculpted';
export type Pivot = 'ground-front' | 'ground-center' | 'center';
export interface Asset { factory: string; size: [number, number, number]; pivot: Pivot; collider: string | null; glb?: string; /** turn applied once so the model faces -Z */ yaw?: number }
const hazard = (factory: string, size: Asset['size'], collider = factory): Asset => ({ factory, size, pivot: 'ground-front', collider });
const pickup = (factory: string, size: Asset['size']): Asset => ({ factory, size, pivot: 'center', collider: null });
export const ASSETS: Record<string, Asset> = {
  'bamboo-hurdle': hazard('hurdle', [1.9, 0.84, 0.25]), 'stacked-crates': hazard('crates', [1.8, 0.85, 0.8]), 'gate-noren': hazard('noren', [2.3, 2.1, 0.26]), 'gate-banner': hazard('banner', [2.3, 2.1, 0.26]), 'vending-dolly': hazard('dolly', [1.3, 2, 1]),
  'kei-truck': hazard('truck', [1.9, 1.9, 3.4]), 'loading-ramp': hazard('ramp', [1.6, 0.85, 4]), 'plank-run': hazard('planks', [1.66, 2.55, 12]), 'festival-float': hazard('float', [2.1, 2.55, 3.1]), 'delivery-scooter': hazard('scooter', [0.8, 1.5, 1.8]), 'kei-van': hazard('van', [1.9, 1.95, 3.6]), 'tuner-coupe': hazard('tuner', [1.8, 1.25, 3.8]), 'tuner-hatch': hazard('hatch', [1.8, 1.38, 3.8], 'tuner'),
  daruma: { ...pickup('daruma', [0.77, 0.76, 0.77]), collider: 'daruma' }, 'sakura-coin': pickup('coin', [0.8, 0.8, 0.14]), omamori: pickup('omamori', [0.54, 0.86, 0.2]), 'holo-card': pickup('card', [0.54, 0.76, 0.05]), 'koi-glider': pickup('koi', [0.5, 0.6, 1.1]), 'spring-geta': pickup('geta', [0.56, 0.7, 0.3]), 'lucky-paw': pickup('paw', [0.75, 0.9, 0.4]), 'foil-burst': pickup('foil', [0.9, 0.6, 0.12]),
};
const byFactory = new Map(Object.values(ASSETS).map((a) => [a.factory, a]));
/** Merge an imported model into the game's vertex format and normalise its size, pivot and heading once. */
export function adoptModel(root: THREE.Object3D, a: Asset): THREE.BufferGeometry {
  root.updateMatrixWorld(true); const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [], yaw = new THREE.Matrix4().makeRotationY(a.yaw || 0), v = new THREE.Vector3(), n3 = new THREE.Matrix3();
  root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry.clone(); if (!g.attributes.normal) g.computeVertexNormals(); const M = yaw.clone().multiply(m.matrixWorld), off = pos.length / 3; n3.getNormalMatrix(M); const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial, c = mat.color ?? new THREE.Color(1, 1, 1), vc = g.attributes.color, s = (k: number) => (k <= 0.0031308 ? k * 12.92 : 1.055 * k ** (1 / 2.4) - 0.055);
    for (let i = 0; i < g.attributes.position!.count; i++) { v.fromBufferAttribute(g.attributes.position!, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(g.attributes.normal!, i).applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z); col.push(s(c.r * (vc ? vc.getX(i) : 1)), s(c.g * (vc ? vc.getY(i) : 1)), s(c.b * (vc ? vc.getZ(i) : 1))); }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(off + g.index.getX(i)); else for (let i = 0; i < g.attributes.position!.count; i++) idx.push(off + i); g.dispose(); });
  if (!pos.length) throw new Error('model has no meshes');
  const box = new THREE.Box3().setFromArray(pos), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), k = Math.min(a.size[0] / size.x, a.size[1] / size.y, a.size[2] / size.z);
  for (let i = 0; i < pos.length; i += 3) { pos[i] = (pos[i]! - mid.x) * k; pos[i + 1] = (pos[i + 1]! - (a.pivot === 'center' ? mid.y : box.min.y)) * k; pos[i + 2] = (pos[i + 2]! - (a.pivot === 'ground-front' ? box.max.z : mid.z)) * k; }
  const g = new THREE.BufferGeometry(), f = (n: string, d: number[], s: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(d, s)), N = pos.length / 3; f('position', pos, 3); f('normal', nor, 3); f('aSm', nor, 3); f('aCol', col, 3); f('aFx', new Array(N * 3).fill(0), 3); f('aUv', new Array(N * 2).fill(0), 2); f('aSkin', new Array(N * 3).fill(0), 3); g.setIndex(idx); return g;
}
/** Procedural geometry now; if the asset names a GLB, `replace` is called once when it has loaded. A missing file is asked for once. */
export function geometryFor(factory: string, replace: (g: THREE.BufferGeometry) => void): THREE.BufferGeometry {
  const a = byFactory.get(factory); if (a?.glb) { const url = a.glb; import('three/examples/jsm/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader().loadAsync(url)).then((m) => replace(adoptModel(m.scene, a))).catch((e) => console.info(`[assets] ${url} not used, keeping the built-in model: ${(e as Error).message}`)); }
  else void sculptedProp(factory)?.then(replace, (e) => console.info(`[assets] sculpted ${factory} not loaded: ${(e as Error).message}`));
  return buildProp(factory);
}
export const propOptions = (n: string) => PROPS[n]!;
