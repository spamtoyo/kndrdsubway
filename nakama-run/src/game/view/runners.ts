// The two friends, from Sheets 02, 03, 04 and 12: modelled, rigged and posed in code.
import { PALETTE as K, type LeadId } from '../config';
import { damp } from '../rng';
import { FACES, faceAtlas, type Face } from './art2d';
import { Geo, compact } from './geo';
import { decode, fetchModel, sculptedUrl } from './sculpted';
import { THREE, toonSet, type ToonSet } from './toon';
const H = Math.PI / 2, PI = Math.PI;
// joint: parent and pivot in the standing pose (1.55 m tall). Facing -Z, so the right hand is +X.
const J: Record<string, [string | null, number, number, number]> = { hips: [null, 0, 0.53, 0], chest: ['hips', 0, 0.58, 0], head: ['chest', 0, 0.985, 0.01], uaL: ['chest', -0.17, 0.865, 0], faL: ['uaL', -0.24, 0.7, 0], uaR: ['chest', 0.17, 0.865, 0], faR: ['uaR', 0.24, 0.7, 0], thL: ['hips', -0.108, 0.5, 0], shL: ['thL', -0.118, 0.335, 0], ftL: ['shL', -0.124, 0.17, 0.02], thR: ['hips', 0.108, 0.5, 0], shR: ['thR', 0.118, 0.335, 0], ftR: ['shR', 0.124, 0.17, 0.02], hair: ['head', 0, 1.26, 0.05], bag: ['hips', -0.2, 0.62, -0.03], item: ['faR', 0.262, 0.44, 0], gL: ['ftL', -0.128, 0.02, 0], gR: ['ftR', 0.128, 0.02, 0] };
const NAMES = Object.keys(J), IDX = Object.fromEntries(NAMES.map((n, i) => [n, i]));
/** Hand-held and worn extras, built from the prop kit and merged with the sculpted mesh. */
function extras(): Geo {
  const g = new Geo(), b = (n: string) => { g.bone = IDX[n]!; };
  for (const [s, n] of [[-1, 'L'], [1, 'R']] as const) { const x = s * 0.128; b('g' + n); g.rbox(0.25, 0.05, 0.42, 0.02, x, -0.03, -0.03, '#D2A068').rbox(0.24, 0.05, 0.42, 0.02, x, -0.24, -0.03, '#C28A50'); for (const q of [-0.08, -0.12, -0.16, -0.2]) g.torus(0.075, 0.018, x, q, -0.03, '#B0ADB8', { r: [H, 0, 0], seg2: 14 }); }
  b('item'); g.cyl(0.013, 0.013, 0.2, 0.262, 0.44, -0.06, '#9A6536', { r: [H, 0, 0], seg: 8 }).torus(0.03, 0.008, 0.262, 0.395, -0.14, '#DDBB84', { seg2: 12 }); lanternAt(g, 0.262, 0.235, -0.14, 0.64, [1, 4, 1, 1]); return g;
}
export function lanternAt(g: Geo, x: number, y: number, z: number, k: number, flower: readonly number[] | null = null, c = '#FBE3DC') { g.lathe([[0, -0.21], [0.1, -0.21], [0.155, -0.178], [0.2, -0.122], [0.222, -0.05], [0.222, 0.05], [0.2, 0.122], [0.155, 0.178], [0.1, 0.21], [0, 0.21]].map((q) => [q[0]! * k, q[1]! * k]), x, y, z, c, { glow: 0.85, seg: 18 }); for (const q of [-0.1, 0, 0.1]) g.torus((0.225 - Math.abs(q) * 0.28) * k, 0.007 * k, x, y + q * k, z, '#D9929C', { r: [H, 0, 0], seg: 4, seg2: 18 }); for (const s of [-1, 1]) g.cyl(0.11 * k, 0.11 * k, 0.06 * k, x, y + s * 0.225 * k, z, '#3A3538', { seg: 12 }); if (flower) for (const s of [-1, 1]) g.plane(0.26 * k, 0.26 * k, x, y, z + s * 0.226 * k, '#fff', { tex: flower, cut: true, r: [0, s < 0 ? PI : 0, 0] }); g.cone(0.04 * k, 0.13 * k, x, y - 0.33 * k, z, K.sakuraDark, { seg: 8 }).ball(0.03 * k, x, y - 0.27 * k, z, K.gold, { seg: 8, seg2: 6 }); }

export type Clip = 'Idle' | 'Run' | 'Jump' | 'Slide' | 'LaneChange' | 'Stumble' | 'Wipeout' | 'KindredLink' | 'Rescue' | 'Rescued' | 'Glide' | 'Cheer';
type Pose = Record<string, number[]>;
export interface PoseIn { vy?: number; dir?: number; side?: number; phase?: number; t?: number; look?: number }
// radians: x swings forward, y twists, z spreads. root: x y z, then lean, turn, roll.
const POSES: Record<Clip, (p: Pose, o: Required<PoseIn>) => void> = {
  Idle(p, o) { const w = Math.sin(o.t * 1.8); p.root = [0, w * 0.006, 0, 0, 0, 0]; p.chest = [0.02 + w * 0.02, 0, 0]; p.head = [0.02, o.look, w * 0.03]; p.uaL = [0.04, 0, -0.62]; p.uaR = [0.04, 0, 0.62]; p.faL = [0.22, 0, 0.12]; p.faR = [0.22, 0, -0.12]; p.thL = [-0.03, 0, -0.07]; p.thR = [0.03, 0, 0.07]; },
  Run(p, o) { const s = Math.sin(o.phase), c = Math.cos(o.phase); p.root = [0, Math.abs(c) * 0.06 - 0.01, 0, -0.2, 0, 0]; p.hips = [0, s * 0.16, c * 0.05]; p.chest = [-0.06, -s * 0.36, -c * 0.03]; p.head = [0.2, s * 0.18, 0]; p.thR = [s * 1.05 + 0.25, 0, 0]; p.shR = [-(0.25 + 1.5 * Math.max(0, c)), 0, 0]; p.ftR = [-0.45 * Math.max(0, -s), 0, 0]; p.thL = [-s * 1.05 + 0.25, 0, 0]; p.shL = [-(0.25 + 1.5 * Math.max(0, -c)), 0, 0]; p.ftL = [-0.45 * Math.max(0, s), 0, 0]; p.uaL = [s * 1.0 - 0.05, 0, -0.42]; p.faL = [1.35, 0, 0.35]; p.uaR = [-s * 1.0 - 0.05, 0, 0.42]; p.faR = [1.35, 0, -0.35]; },
  Jump(p, o) { const u = o.vy > 0; p.root = [0, 0.02, 0, u ? -0.12 : 0.05, 0, 0]; p.head = [0.15, 0, 0]; p.uaL = [2.2, 0, -0.75]; p.uaR = [2.2, 0, 0.75]; p.faL = [0.9, 0, 0.3]; p.faR = [0.9, 0, -0.3]; p.thL = [u ? 1.05 : 0.5, 0, -0.16]; p.shL = [u ? -1.7 : -0.8, 0, 0]; p.thR = [u ? 0.75 : 0.3, 0, 0.16]; p.shR = [u ? -1.9 : -0.6, 0, 0]; p.ftL = p.ftR = [-0.4, 0, 0]; },
  Slide(p) { p.root = [0, -0.36, -0.05, 0.5, 0.2, 0]; p.chest = [0.05, -0.15, 0]; p.head = [-0.25, -0.1, 0]; p.uaL = [-0.75, 0, -0.55]; p.uaR = [-0.75, 0, 0.55]; p.faL = p.faR = [0.15, 0, 0]; p.thR = [1.05, 0, 0.12]; p.shR = [-0.1, 0, 0]; p.thL = [1.35, 0, -0.35]; p.shL = [-0.95, 0, 0]; p.ftR = [0.3, 0, 0]; },
  LaneChange(p, o) { POSES.Run(p, o); p.root![5] = -o.dir * 0.3; p.root![4] = -o.dir * 0.22; p.head = [0.12, -o.dir * 0.1, o.dir * 0.18]; const n = o.dir > 0 ? 'L' : 'R', s = o.dir > 0 ? -1 : 1; p['ua' + n] = [0.35, 0, s * 1.15]; p['fa' + n] = [0.3, 0, 0]; },
  Stumble(p, o) { const w = Math.sin(o.t * 20); p.root = [0, 0.02, 0, -0.42, 0, o.dir * 0.2]; p.chest = [0.05, w * 0.2, 0]; p.head = [0.2, w * 0.1, 0]; p.uaL = [1.0 + w * 0.5, 0, -1.35]; p.uaR = [1.0 - w * 0.5, 0, 1.35]; p.faL = p.faR = [0.35, 0, 0]; p.thR = [0.9, 0, 0.2]; p.shR = [-0.7, 0, 0]; p.thL = [-0.7, 0, -0.15]; p.shL = [-1.0, 0, 0]; },
  Wipeout(p) { p.root = [0, 0.13, -0.45, -1.5, 0, 0]; p.head = [0.95, 0.25, 0]; p.uaL = [2.4, 0, -0.7]; p.uaR = [2.4, 0, 0.7]; p.faL = p.faR = [0.25, 0, 0]; p.thL = [-0.05, 0, -0.42]; p.thR = [-0.05, 0, 0.42]; p.shL = [-0.12, 0, 0]; p.shR = [-0.3, 0, 0]; p.ftL = p.ftR = [-0.7, 0, 0]; },
  KindredLink(p, o) { POSES.Run(p, o); const n = o.side > 0 ? 'R' : 'L', s = o.side; p['ua' + n] = [0.2, 0, s * 0.92]; p['fa' + n] = [0.12, 0, -s * 0.12]; p.chest![1]! *= 0.4; p.head![1] = -s * 0.28; },
  Rescue(p, o) { const s = o.side, n = s > 0 ? 'R' : 'L', m = s > 0 ? 'L' : 'R'; p.root = [0, -0.05, 0, 0.12, -s * 0.5, -s * 0.22]; p.head = [0.1, -s * 0.5, 0]; p['ua' + n] = [0.75, 0, s * 0.85]; p['fa' + n] = [0.2, 0, 0]; p['ua' + m] = [-0.5, 0, -s * 0.7]; p['fa' + m] = [0.6, 0, 0]; p.thL = [0.5, 0, -0.35]; p.shL = [-0.5, 0, 0]; p.thR = [-0.2, 0, 0.35]; p.shR = [-0.35, 0, 0]; },
  Rescued(p, o) { const s = o.side, n = s > 0 ? 'R' : 'L', m = s > 0 ? 'L' : 'R'; p.root = [0, -0.34, 0, 0.35, 0, -s * 0.1]; p.head = [0, -s * 0.5, 0]; p['ua' + n] = [1.5, 0, s * 0.8]; p['fa' + n] = [0.1, 0, 0]; p['ua' + m] = [-0.8, 0, -s * 0.5]; p['fa' + m] = [0.1, 0, 0]; p.thL = [1.3, 0, -0.3]; p.shL = [-0.7, 0, 0]; p.thR = [1.2, 0, 0.35]; p.shR = [-0.4, 0, 0]; },
  Glide(p, o) { const w = Math.sin(o.t * 2.6) * 0.12; p.root = [0, 0, 0, -0.6 + w * 0.4, 0, w * 0.6]; p.head = [0.5, 0, 0]; p.uaL = [2.6, 0, 0.05]; p.uaR = [2.6, 0, -0.05]; p.faL = p.faR = [0.35, 0, 0]; p.thR = [-0.15 + w, 0, 0.08]; p.shR = [-0.5, 0, 0]; p.thL = [0.25 - w, 0, -0.08]; p.shL = [-1.1, 0, 0]; p.ftL = p.ftR = [-0.6, 0, 0]; },
  Cheer(p, o) { POSES.Idle(p, o); const w = Math.sin(o.t * 6); p.root![1] = Math.max(0, w) * 0.1; p.uaR = [2.8, 0, 0.35 + w * 0.12]; p.faR = [0.25, 0, 0]; p.uaL = [0.6, 0, -0.5]; p.faL = [1.6, 0, 0.5]; },
};
const blank = (): Pose => ({ root: [0, 0, 0, 0, 0, 0], ...Object.fromEntries(NAMES.map((n) => [n, [0, 0, 0]])) });
export interface RunnerView { readonly ready: Promise<void>; readonly group: THREE.Group; phase: number; setFace(f: Face): void; setGround(y: number): void; setFade(v: number): void; detail(lite: boolean): void; update(dt: number, clip: Clip, x: number, y: number, z: number, ry: number, o?: PoseIn & { geta?: boolean; lantern?: boolean; rate?: number }): void; hand(side: number, out: THREE.Vector3): THREE.Vector3; dispose(): void }
export class ProceduralRunner implements RunnerView {
  readonly group = new THREE.Group(); phase = 0; private m: ToonSet; private j: Record<string, THREE.Object3D> = {}; private root = new THREE.Object3D(); private inv: THREE.Matrix4[]; private cur = blank(); private t = 0; private geta = 0; private geo: [THREE.BufferGeometry, THREE.BufferGeometry] | null = null; private meshes: THREE.Mesh[] = []; private lite = false; private gone = false; /** resolves when the mesh is on screen */ readonly ready: Promise<void>; private tex: THREE.Texture;
  constructor(readonly who: LeadId, decals: THREE.Texture) {
    const a = faceAtlas(who), p = decals, g = (a.image as HTMLCanvasElement).getContext('2d')!, src = p.image as HTMLCanvasElement; this.tex = a; // borrow two decals from the prop atlas so a runner needs one texture
    g.drawImage(src, 0, 384, 128, 128, 0, 512, 128, 128); g.drawImage(src, 256, 128, 128, 128, 128, 512, 128, 128);
    this.m = toonSet({ rig: NAMES.length, outline: 0.0135, kind: 0.5, atlas: a });
    const load = (suffix: string) => fetchModel(sculptedUrl(`runner-${who}${suffix}`)!).then((buf) => compact(decode(buf, extras()), true));
    this.ready = Promise.all([load(''), load('-lite')]).then(([full, lite]) => { if (this.gone) return; this.geo = [full, lite]; this.meshes = [this.m.fill, this.m.line, this.m.shade].map((mat, i) => { const x = new THREE.Mesh(i === 2 ? lite : full, mat); x.frustumCulled = false; if (i === 2) x.renderOrder = 9; this.group.add(x); return x; }); this.detail(this.lite); });
    for (const n of NAMES) { const [par, x, y, z] = J[n]!, o = new THREE.Object3D(), q = par ? J[par]! : [null, 0, 0, 0]; o.position.set(x - (q[1] as number), y - (q[2] as number), z - (q[3] as number)); this.j[n] = o; (par ? this.j[par]! : this.root).add(o); }
    this.inv = NAMES.map((n) => new THREE.Matrix4().makeTranslation(-J[n]![1], -J[n]![2], -J[n]![3])); this.setFace('focused');
  }
  setFace(f: Face) { const i = FACES.indexOf(f); this.m.face.set((i % 4) * 0.25, -Math.floor(i / 4) * 0.25); }
  /** the light mesh is a third of the triangles and looks the same at running distance */
  detail(lite: boolean) { this.lite = lite; if (this.geo) for (const x of this.meshes.slice(0, 2)) x.geometry = this.geo[lite ? 1 : 0]; }
  setFade(v: number) { this.m.fade.value = v; }
  setGround(y: number) { this.m.groundY.value = y; }
  update(dt: number, clip: Clip, x: number, y: number, z: number, ry: number, o: PoseIn & { geta?: boolean; lantern?: boolean; rate?: number } = {}) {
    this.t += dt; const T = blank(); POSES[clip](T, { vy: 0, dir: 1, side: 1, look: 0, ...o, phase: this.phase, t: this.t }); const k = 1 - Math.exp(-(o.rate || 24) * dt), C = this.cur; for (const n in T) for (let i = 0; i < T[n]!.length; i++) C[n]![i]! += (T[n]![i]! - C[n]![i]!) * k;
    const R = C.root!, bob = Math.sin(this.phase * 2); this.root.position.set(x + R[0]!, y + R[1]!, z + R[2]!); this.root.rotation.set(R[3]!, ry + R[4]!, R[5]!, 'YXZ');
    C.hair = [bob * 0.05, 0, Math.sin(this.phase) * 0.05]; C.bag = [bob * 0.16, 0, -0.05]; C.item = [-(C.uaR![0]! + C.faR![0]! + R[3]! + C.chest![0]!) + bob * 0.12, 0, 0];
    this.j.item!.scale.setScalar(o.lantern ? 1 : 1e-4); this.geta = damp(this.geta, o.geta ? 1 : 0, 12, dt); for (const n of ['gL', 'gR']) this.j[n]!.scale.setScalar(Math.max(1e-4, this.geta)); if (this.geta > 0.02) this.root.position.y += this.geta * 0.26;
    for (const n of NAMES) { const a = C[n]!; this.j[n]!.rotation.set(a[0]!, a[1]!, a[2]!, 'YXZ'); } this.root.updateMatrixWorld(true); NAMES.forEach((n, i) => this.m.bones[i]!.multiplyMatrices(this.j[n]!.matrixWorld, this.inv[i]!));
  }
  hand(side: number, out: THREE.Vector3) { return out.set(side * 0.005, -0.18, 0).applyMatrix4(this.j[side > 0 ? 'faR' : 'faL']!.matrixWorld); }
  dispose() { this.gone = true; this.geo?.forEach((g) => g.dispose()); this.tex.dispose(); this.m.fill.dispose(); this.m.line.dispose(); this.m.shade.dispose(); }
}
