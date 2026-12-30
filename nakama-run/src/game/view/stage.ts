// Renderer, camera and the staging of the title, the run and the results.
import { CAMERA, CHASE, DETAIL, PALETTE as K, RENDER, TRACK, laneX, type LeadId } from '../config';
import { clamp, damp, lerp, smooth } from '../rng';
import { frontOf } from '../sim/objects';
import type { Sim, SimEvent } from '../sim/sim';
import type { Face } from './art2d';
import { Burst, Glows, Overlay, Petals, Sumi } from './fx';
import { ProceduralRunner, type Clip, type RunnerView } from './runners';
import { LOD, THREE, U, disposeMaterials } from './toon';
import { World } from './world';
export type Mode = 'title' | 'run' | 'over' | 'results';
export interface Settings { quality: 'high' | 'low'; reduced: boolean }
export interface Snap { s: number; x: number; y: number; ps: number; px: number; py: number }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export class Stage {
  readonly r: THREE.WebGLRenderer; readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(CAMERA.fov, 1, 0.1, 800); readonly world: World; readonly run: Record<LeadId, RunnerView>; mute = false; readonly ready: Promise<void>;
  private petals = new Petals(RENDER.petals); readonly burst = new Burst(); private glows = new Glows(); private sumi = new Sumi(); private overlay = new Overlay(); private chevron: THREE.Mesh;
  private time = 0; private pos = V(); private look = V(); private origin = 0; private shake = 0; private stumbleDir = 1; private face: Face | null = null; private faceT = 0; private level = 0; private sumiZ = 2.4; private wash = 0; private hold = 0; private shieldPop = 0; private set: Settings = { quality: 'high', reduced: false }; private asp = 1; private pr = 1; private begun = 0; private cut = true; private lean = 0; private lite = false; private give = 0;
  constructor(canvas: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' }); this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.setClearColor('#F8C9BC');
    this.world = new World(this.scene); this.run = { a: new ProceduralRunner('a', this.world.atlas), b: new ProceduralRunner('b', this.world.atlas) }; const breathe = () => new Promise<void>((r) => setTimeout(r, 12)); this.ready = Promise.all([this.run.a.ready, this.run.b.ready, this.world.prepareAll(['latticeShop', 'cornerCafe', 'tallShop', 'sakura', 'sakuraLow', 'lanternString', 'arcade', 'planter', 'pole', 'youngSakura', 'vendSide', 'coin', 'hurdle', 'ramp', 'truck'], breathe)]).then(() => undefined); this.scene.add(this.run.a.group, this.run.b.group, this.sumi.group); for (const o of [this.petals, this.burst, this.glows, this.overlay]) this.scene.add(o.mesh);
    const s = new THREE.Shape(); ([[0, 0.62], [0.62, -0.02], [0.62, -0.34], [0, 0.26], [-0.62, -0.34], [-0.62, -0.02]] as [number, number][]).forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p))); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); this.chevron = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: 1 }, uCam: U.uCam, uBend: U.uBend }, vertexShader: 'varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uA;varying vec2 v;void main(){float e=step(.5,abs(v.x));gl_FragColor=vec4(mix(vec3(1.,.95,.88),vec3(.93,.52,.6),e),uA);}' })); this.chevron.renderOrder = 2; this.scene.add(this.chevron); this.resize();
  }
  readonly phone = matchMedia('(pointer: coarse)').matches; private get tier() { return this.set.quality === 'low' ? DETAIL.low : this.phone ? DETAIL.phone : DETAIL.desktop; }
  apply(s: Settings) { this.set = { ...s }; const low = s.quality === 'low', T = this.tier; this.world.shadows = !low; this.world.ahead = T.ahead; LOD.near = T.near; LOD.shadow = T.shadow; this.step = 0; this.stuck = false; this.petals.count(s.reduced ? 10 : low ? RENDER.petalsLow : RENDER.petals); this.burst.scale = s.reduced ? 0.35 : low ? 0.6 : 1; this.pr = 1; this.resize(); }
  resize() { const c = this.r.domElement, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight; this.asp = w / h; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.tier.pixelRatio) * this.pr); this.r.setSize(w, h, false); this.cam.aspect = this.asp; this.overlay.aspect.value = this.asp; this.cut = true; }
  private step = 0; private stuck = false; private sum = 0; private count = 0; private was = 0;
  /** If frames run long, give up detail one step at a time; undo a step that did not help (the browser itself is capped). */
  adapt(dt: number) {
    if (this.stuck) return; this.sum += dt; if (++this.count < 75) return; const mean = this.sum / this.count, target = this.set.quality === 'low' ? 0.038 : 0.0195; this.sum = this.count = 0;
    if (this.was && mean > this.was * 0.93) { this.level_(--this.step); this.stuck = true; return; } this.was = 0; if (mean > target && this.step < 4) { this.was = mean; this.level_(++this.step); }
  }
  private level_(n: number) { const T = this.tier; this.pr = [1, 0.84, 0.84, 0.84, 0.68][n]!; this.world.shadows = this.set.quality !== 'low' && n < 2; LOD.near = n < 3 ? T.near : T.near * 0.6; this.world.ahead = n < 3 ? T.ahead : T.ahead * 0.86; this.resize(); this.cut = false; }
  private titleCam(res = false) { const P = this.asp < 0.9; if (res) return P ? { p: V(0, 1.5, 5.6), l: V(0, -0.35, 0), f: 50 } : { p: V(1.0, 1.25, 4.6), l: V(1.0, 0.98, 0), f: 40 }; return P ? { p: V(0, 1.45, 5.0), l: V(0, 0.28, 0), f: 50 } : { p: V(-1.15, 1.25, 4.6), l: V(-1.15, 0.98, 0), f: 40 }; }
  private runCam(x: number, y: number, s: number) { const k = clamp((1.25 - this.asp) / 0.75), z = -(s - this.origin), back = lerp(CAMERA.back, 9.0, k), up = lerp(CAMERA.up, 4.7, k); return { p: V(x * CAMERA.follow, up + y * 0.72, z + back), l: V(x * CAMERA.follow * 0.9, 0.62 + y * 0.72, z - CAMERA.ahead), f: lerp(CAMERA.fov, 66, k) }; }
  reset() { this.face = null; this.faceT = 0; this.level = 0; this.wash = 0; this.hold = 0; this.shake = 0; this.origin = 0; this.begun = 0; this.give = 0; this.overlay.flood.value = 0; this.overlay.flash.value = 0; U.uFoil.value = 0; }
  start(fromTitle: boolean) { this.reset(); this.begun = fromTitle ? 0 : 9; this.cut = !fromTitle; }
  private feel(f: Face, t: number) { this.face = f; this.faceT = t; }
  event(e: SimEvent, sim: Sim) {
    const b = sim.body, z = -(b.s - this.origin), v = -sim.speed * 0.6, gold = [K.gold, '#F6D68A', '#FFF3CF'];
    switch (e.t) {
      case 'pickup': { const p = e.p; if (p.kind === 'coin') this.burst.emit(p.x, p.y, z, 3, { colors: gold, speed: 2, size: 0.2, up: 1.3, life: 0.4, vz: v, spread: 0.3, kind: 1, gravity: 1 }); else { this.burst.emit(b.x, 1.1 + b.y, z, 18, { colors: p.kind === 'card' || p.kind === 'foil' ? [K.sakuraPale, '#D8E8F2', '#FFF6E0'] : [K.sakura, K.sakuraPale, K.cream], speed: 5, size: 0.24, vz: v, kind: p.kind === 'card' || p.kind === 'foil' ? 1 : 0 }); this.feel('thrilled', 1.6); if (p.kind === 'card' && !this.set.reduced) U.uFoil.value = 1; } break; }
      case 'land': this.burst.emit(b.x, 0.12 + b.y, z + 0.1, 5, { colors: ['#F1E6DC', '#E0D2C8'], speed: 1.9, up: 0.5, size: 0.24, life: 0.4, vz: v, kind: 3, gravity: 0 }); break;
      case 'stumble': this.shake = 0.5; this.stumbleDir = b.lane < b.fromLane ? -1 : 1; this.feel('shocked', 1.3); this.burst.emit(b.x, 0.4, z - 0.4, 12, { colors: ['#F1E6DC', '#D9CBC2'], speed: 3.2, size: 0.34, life: 0.6, kind: 3, gravity: 0 }); break;
      case 'shieldGone': this.shake = 0.3; this.shieldPop = 0.6; this.feel('shocked', 0.8); this.burst.emit(b.x, 0.9, z, 22, { colors: ['#EE93A3', '#F7CDD3', '#D9707F'], speed: 6, size: 0.34, life: 0.9, kind: 2 }); break;
      case 'burst': this.burst.emit(laneX(e.o.lane), 0.6, -(frontOf(e.o, b.s) - this.origin), 20, { speed: 6, size: 0.3, up: 3, life: 1.1, spread: 1.2 }); break;
      case 'rescue': this.shake = 0.35; this.feel('thrilled', 2); this.burst.emit(b.x, 1, z, 40, { speed: 7, size: 0.3, up: 3 }); break;
      case 'clasp': case 'linkFull': this.feel('thrilled', 1.6); this.burst.emit(b.x, 1, z, 14, { speed: 4, size: 0.24, vz: v }); break;
      case 'delivery': this.feel('proud', 2.4); this.give = 1.3; this.burst.emit(2.6, 2.2, z - 2, 46, { colors: [K.sakura, K.gold, K.cream, K.sakuraPale], speed: 7, size: 0.3, up: 4, life: 1.6, spread: 2, vz: v }); break;
      case 'wipeout': this.shake = this.set.reduced ? 0 : 1; this.feel('wiped', 99); this.burst.emit(b.x, 0.5, z + 1, 26, { colors: ['#17141A'], speed: 6, up: 4, size: 0.34, life: 1.1, kind: 4, gravity: 9 }); break;
    }
  }
  frame(dt: number, mode: Mode, sim: Sim, al: number, pv: Snap, best = false) {
    this.time += dt; U.uTime.value = this.time; const t = this.time, w = this.world, calm = this.set.reduced ? 0.35 : 1, k = mode === 'run' ? al : 1, b = sim.body, q = sim.partner, L = this.run[sim.lead], F = this.run[sim.lead === 'a' ? 'b' : 'a'];
    this.faceT -= dt; if (this.faceT <= 0) this.face = null; this.shake = damp(this.shake, 0, 7, dt); U.uFoil.value = damp(U.uFoil.value, 0, 2.4, dt); this.shieldPop = Math.max(0, this.shieldPop - dt); this.give = Math.max(0, this.give - dt); w.begin(this.glows);
    if (mode === 'title' || mode === 'results') this.stageShow(dt, mode, sim, best); else {
      const s = lerp(pv.s, b.s, k), x = lerp(pv.x, b.x, k), y = lerp(pv.y, b.y, k), ps = lerp(pv.ps, q.s, k); let px = lerp(pv.px, q.x, k); const py = lerp(pv.py, q.y, k);
      while (s - this.origin > TRACK.lap + 60) { this.origin += TRACK.lap; this.pos.z += TRACK.lap; this.look.z += TRACK.lap; this.burst.shift(TRACK.lap); } const Z = (m: number) => -(m - this.origin), over = mode === 'over'; this.begun += dt; const e = smooth(this.begun / 0.8);
      w.scenery(s - 9, s + w.ahead, this.origin, 7); w.track(sim, s, this.origin, t);
      // poses
      const fly = sim.power.koi > 0, rate = Math.min(15.5, 6.5 + sim.speed * 0.55) * (sim.rescueT > 0 ? 0 : 1), side = q.x > b.x ? 1 : -1; if (!over) { L.phase += dt * rate; F.phase = sim.claspT > 0 ? L.phase + Math.PI : F.phase + dt * rate * 1.015; }
      const moving = b.laneT < 0.2, clip: Clip = over ? 'Wipeout' : sim.rescueT > 0.12 ? 'Rescued' : sim.stumble > 0 ? 'Stumble' : fly ? 'Glide' : !b.grounded ? 'Jump' : b.slideT > 0 ? 'Slide' : moving ? 'LaneChange' : sim.claspT > 0 ? 'KindredLink' : 'Run';
      const together = smooth(Math.min(1, Math.max(sim.claspT > 0 ? Math.min(sim.claspT, 1.3 - sim.claspT) * 5 : 0, sim.rescueT > 0 ? sim.rescueT * 6 : 0))); px = lerp(px, x + side * 0.92, together); const pz = lerp(ps, s, together);
      const pclip: Clip = over ? 'Wipeout' : sim.rescueT > 0.12 ? 'Rescue' : fly ? (py > 0.4 ? 'Glide' : 'Run') : q.air && py > 0.12 ? 'Jump' : q.slide ? 'Slide' : sim.claspT > 0 ? 'KindredLink' : Math.abs(q.x - pv.px) > 0.02 ? 'LaneChange' : 'Run';
      let lx = x, ls = s, fx = px, fs = pz, hop = 0; if (sim.swapT > 0) { const u = smooth(1 - sim.swapT / 0.45); lx = lerp(px, x, u); ls = lerp(pz, s, u) + Math.sin(u * Math.PI) * 0.45; fx = lerp(x, px, u); fs = lerp(s, pz, u) - Math.sin(u * Math.PI) * 0.35; hop = Math.sin(u * Math.PI) * 0.12; }
      const ry = (1 - e) * Math.PI, tx = sim.lead === 'a' ? -0.52 : 0.52, dirX = Math.sign(laneX(b.lane) - b.x) || 1; lx = lerp(tx, lx, e); fx = lerp(-tx, fx, e);
      L.update(dt, clip, lx, y + hop, Z(ls), ry, { vy: b.vy, dir: sim.stumble > 0 ? this.stumbleDir : dirX, side, geta: sim.power.geta > 0, lantern: this.give <= 0 || this.give > 1.2, rate: over ? 10 : 24 }); F.update(dt, pclip, fx, py + hop, Z(over ? s - 0.5 : fs), ry, { vy: q.air ? 1 : 0, dir: Math.sign(q.x - pv.px) || 1, side: -side, rate: over ? 7 : 22 });
      F.setFade(over ? 0 : clamp(q.w * 1.2 - 0.5) * 0.5 * (Math.abs(fx - lx) < 1 ? 1 : 0)); L.setFade(0); L.setGround(b.support && b.grounded ? y : this.under(sim, s, y)); F.setGround(py > 0.3 && !q.air ? py : 0); L.setFace(this.face || (fly ? 'thrilled' : 'focused')); F.setFace(over ? 'wiped' : this.face === 'thrilled' || this.face === 'proud' ? this.face : sim.steps < 2 ? 'shocked' : 'focused');
      if (fly) { w.pool('koiGlider')?.put(x, y + 2.05, Z(s) - 0.35, Math.sin(t * 2.2) * 0.08, 1, '', Math.sin(t * 5) * 0.04); if (py > 0.6) w.pool('koiGlider')?.put(px, py + 2.05, Z(ps) - 0.35, Math.sin(t * 2.2 + 1) * 0.08); }
      if (sim.power.paw > 0) w.pool('paw')?.put(x + 0.62, y + 1.55 + Math.sin(t * 4) * 0.06, Z(s), Math.PI + Math.sin(t * 3) * 0.3, 0.62); if (sim.shield) w.pool('omamori')?.put(x - 0.56, y + 1.35 + Math.sin(t * 3) * 0.05, Z(s) + 0.1, Math.sin(t * 1.6) * 0.5, 0.52); else if (this.shieldPop > 0) this.glows.put(x, y + 0.9, Z(s), 5 * this.shieldPop, '#F2A9B4');
      this.chevron.visible = !over && e > 0.6; this.chevron.position.set(lx, Math.max(0, this.under(sim, s, y)) + 0.035, Z(ls) - 0.72); (this.chevron.material as THREE.ShaderMaterial).uniforms.uA!.value = fly ? 0.45 : 0.92;
      // camera
      const c = this.runCam(x, y, s); if (over) { c.p.y -= 0.5; c.p.z -= 0.6; } if (this.cut) { this.pos.copy(c.p); this.look.copy(c.l); this.cam.fov = c.f; this.cut = false; } else if (e < 1) { const T = this.titleCam(), g = smooth(this.begun / 1.05); this.pos.lerpVectors(T.p.setZ(T.p.z - s + this.origin), c.p, g); this.look.lerpVectors(T.l.setZ(T.l.z - s + this.origin), c.l, g); this.cam.fov = lerp(T.f, c.f, g); }
      else { this.pos.x = damp(this.pos.x, c.p.x, 8, dt); this.pos.y = damp(this.pos.y, c.p.y, 6, dt); this.pos.z = over ? damp(this.pos.z, c.p.z, 4, dt) : c.p.z; this.look.x = damp(this.look.x, c.l.x, 8, dt); this.look.y = damp(this.look.y, c.l.y, 6, dt); this.look.z = c.l.z; this.cam.fov = damp(this.cam.fov, c.f, 6, dt); }
      this.lean = damp(this.lean, this.set.reduced ? 0 : U.uBend.value.x * 14, 3, dt); this.ink(dt, sim, x, Z(s), over); w.follow(this.cam, s, 1); this.petals.run.value.set(x, y, Z(s)); this.petals.wake.value = 1;
      this.overlay.lines.value = damp(this.overlay.lines.value, !this.set.reduced && (fly || sim.claspT > 0) ? 0.8 : 0, 6, dt);
    }
    this.cam.position.copy(this.pos); if (!this.set.reduced && this.shake > 0.01) { this.cam.position.x += Math.sin(t * 61) * this.shake * 0.12; this.cam.position.y += Math.sin(t * 47) * this.shake * 0.1; } this.cam.lookAt(this.look); this.cam.rotateZ(-this.lean); this.cam.updateProjectionMatrix(); U.uCam.value.copy(this.cam.position); void calm;
    const lite = this.tier.liteRunners && mode !== 'title' && mode !== 'results'; if (lite !== this.lite) { this.lite = lite; this.run.a.detail(lite); this.run.b.detail(lite); }
    this.burst.update(dt); this.overlay.update(); w.end(); const f = this.mute ? null : w.fresh.pop(); f?.prime(true); if (!this.mute) this.r.render(this.scene, this.cam); f?.prime(false); // first draw of a new model happens here, off to the side
  }
  private under(sim: Sim, s: number, y: number) { let g = 0; for (const o of sim.near) { if (o.dead || Math.abs(sim.body.x - laneX(o.lane)) > o.shape.halfW) continue; const f = frontOf(o, s); for (const p of o.shape.parts) { if (s < f + p.z0 || s > f + p.z1 || (!p.walk && p.rise === undefined)) continue; const h = p.rise !== undefined ? (p.rise * (s - f)) / (p.z1 - p.z0) : p.y1; if (h <= y + 0.3) g = Math.max(g, h); } } return g; }
  /** Sheet 19: the ink rides the bottom edge of the frame, closing in as steps are lost. */
  private ink(dt: number, sim: Sim, x: number, z: number, over: boolean) {
    const want = over ? 2 : sim.steps >= CHASE.steps ? 0 : 1; this.level = damp(this.level, want, over ? 2.2 : 3, dt); const v = this.level;
    // where the bottom edge of the view meets the road
    const pitch = Math.atan2(this.pos.y - this.look.y, this.pos.z - this.look.z), low = pitch + (this.cam.fov * Math.PI) / 360, edge = this.pos.z - this.pos.y / Math.tan(Math.max(0.2, low)), gap = Math.max(1.0, edge - z);
    const target = v <= 1 ? lerp(gap + 0.12, Math.max(0.95, gap * 0.62), v) : lerp(Math.max(0.95, gap * 0.62), -2.2, smooth(v - 1)); this.sumiZ = damp(this.sumiZ, target, 8, dt);
    const h = v <= 1 ? lerp(0.36, 0.82, v) : lerp(0.82, 3.2, v - 1), width = Math.max(11, this.asp * 15); this.sumi.group.visible = true; this.sumi.set(z + this.sumiZ, lerp(this.pos.x, x, 0.3), h, width, this.set.reduced ? 0.35 : 1);
    if (!this.set.reduced && !over && Math.random() < dt * (v > 0.5 ? 26 : 9)) this.burst.emit(this.pos.x + (Math.random() - 0.5) * 7, h * 0.7, z + this.sumiZ, 1, { colors: ['#17141A'], speed: 1.2, up: 2.6 + v, size: 0.15, life: 0.7, vz: -sim.speed, kind: 4, gravity: 9, spread: 0.2 });
    this.wash = damp(this.wash, over ? 1 : 0, over ? 1.7 : 5, dt); U.uInkZ.value = z + this.sumiZ + 2.4 - (over ? this.wash * 90 : 0); if (over) this.hold += dt; this.overlay.flood.value = damp(this.overlay.flood.value, over ? 0.5 + smooth((this.hold - 0.55) / 0.8) * 0.75 : 0, 5, dt);
  }
  /** Both friends face the camera on the shopping street. The chosen lead stands forward on the chevron. */
  private stageShow(dt: number, mode: Mode, sim: Sim, best: boolean) {
    const t = this.time, w = this.world, res = mode === 'results', T = this.titleCam(res); this.origin = 0; w.scenery(-8, w.ahead, 0, 7); if (!res) w.track(sim, 0, 0, t);
    for (const id of ['a', 'b'] as LeadId[]) { const on = sim.lead === id, x = id === 'a' ? -0.52 : 0.52, R = this.run[id], clip: Clip = res ? (best ? 'Cheer' : 'Idle') : 'Idle'; R.phase = 0; R.update(dt, clip, x, 0, on || res ? 0.25 : -0.2, Math.PI + (id === 'a' ? -0.12 : 0.12), { look: (id === 'a' ? -1 : 1) * (0.12 + Math.sin(t * 0.7) * 0.1), lantern: on, rate: 7 }); R.setGround(0); R.setFade(0); R.setFace(res ? (best ? (on ? 'proud' : 'thrilled') : 'wiped') : 'smile'); if (on && !res) { this.chevron.position.set(x, 0.03, 0.25); (this.chevron.material as THREE.ShaderMaterial).uniforms.uA!.value = 0.95; } } this.chevron.visible = !res;
    if (this.cut) { this.pos.copy(T.p); this.look.copy(T.l); this.cut = false; this.cam.fov = T.f; } else { this.pos.lerp(T.p, 1 - Math.exp(-5 * dt)); this.look.lerp(T.l, 1 - Math.exp(-5 * dt)); this.cam.fov = damp(this.cam.fov, T.f, 5, dt); } this.lean = 0; this.sumi.group.visible = false; U.uInkZ.value = 1e4; this.overlay.flood.value = damp(this.overlay.flood.value, 0, 5, dt); this.overlay.lines.value = 0; this.petals.wake.value = 0; w.follow(this.cam, 0, 0);
  }
  showResults() { this.cut = true; }
  stats() { const m = this.r.info; return { calls: m.render.calls, triangles: m.render.triangles, geometries: m.memory.geometries, textures: m.memory.textures, children: this.scene.children.length, pools: this.world.pools.size }; }
  dispose() { this.world.dispose(); this.run.a.dispose(); this.run.b.dispose(); disposeMaterials(); this.r.dispose(); }
}
