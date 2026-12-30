// SCENE — renderer, camera and the staging of each mode (home, intro, run, down, results).
import { THREE, U } from './toon.js';
import { World } from './world.js';
import { Runner } from './characters.js';
import { Petals, Burst, Glows, Trails, Sumi, Overlay } from './fx.js';
import { T, laneX } from '../data/tuning.js';
import { CREW, DARUMAS } from '../data/catalog.js';
import { COLORS as B } from '../data/brand.js';
import { posOf } from '../game/track.js';
import { damp, lerp, smooth, clamp } from '../core/rng.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), H = Math.PI / 2;
export const INTRO = 2.7;
export class Scene {
  constructor(canvas, reduced) {
    this.reduced = reduced;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.setClearColor('#F6DDD3'); r.info.autoReset = true;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(50, 1, .1, 900); this.world = new World(this.scene);
    this.petals = new Petals(reduced); this.burst = new Burst(reduced ? 90 : 260); this.glows = new Glows(); this.trails = new Trails(); this.sumi = new Sumi(); this.overlay = new Overlay();
    for (const o of [this.petals, this.burst, this.glows, this.trails, this.sumi, this.overlay]) this.scene.add(o.mesh);
    this.rigs = {}; this.time = 0; this.pos = V(0, 1.5, 13); this.look = V(0, 1, 0); this.shake = 0; this.flood = 0; this.foil = 0; this.link = 0; this.stum = 0; this.stumDir = 1; this.face = null; this.faceT = 0; this.dar = null; this.sumiShown = 17; this.pr = 1; this.slow = 0; this.panel = 0;
    U.uSun.value.set(-.6, .62, .52); this.resize();
  }
  crew(lead, partner) { const get = (id, lan) => { const k = id + lan; if (!this.rigs[k]) { const c = CREW.find(c => c.id === id); this.rigs[k] = new Runner(c.look, lan); this.scene.add(this.rigs[k].group); } return this.rigs[k]; }; this.A = get(lead, true); this.B = get(partner, false); for (const k in this.rigs) this.rigs[k].group.visible = this.rigs[k] === this.A || this.rigs[k] === this.B; }
  darumaSkin(id) { this.darC = DARUMAS.find(d => d.id === id).body; }
  resize() { const w = innerWidth, h = innerHeight; this.basePR = Math.min(devicePixelRatio || 1, T.pixelRatioCap); this.r.setPixelRatio(this.basePR * this.pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.asp = w / h; this.cam.fov = this.asp < 1 ? 68 : 50; this.cam.updateProjectionMatrix(); this.overlay.mat.uniforms.uAsp.value = this.asp; }
  adapt(dt) { if (dt > .024) this.slow++; else this.slow = Math.max(0, this.slow - 1.5); if (this.slow > 70 && this.pr > .55) { this.pr *= .82; this.slow = 0; this.r.setPixelRatio(this.basePR * this.pr); this.r.setSize(innerWidth, innerHeight, false); } }
  camHome() { return this.asp < 1 ? { p: V(1.35, 1.35, 14.6), l: V(3.95, .2, 6.2), f: 58 } : this.panel ? { p: V(.9, 1.4, 13.2), l: V(8.6, 1.15, 7.6), f: 46 } : { p: V(-.1, 1.35, 13.7), l: V(2.75, 1.85, 5.2), f: 45 }; }
  camRun(b) { const P = this.asp < 1, back = P ? 8.4 : T.camera.back, up = P ? 4.5 : T.camera.up, f = P ? .4 : T.camera.follow, y = b.y; return { p: V(b.x * f, up + y * .82, -b.s + back), l: V(b.x * f * .92, (P ? 1.1 : 1.25) + y * .86, -b.s - T.camera.look), f: P ? 66 : 54 }; }
  setFace(f, t = 1) { this.face = f; this.faceT = t; }

  // Turn simulation events into light and motion
  event(e, sim) {
    const b = sim.b, z = -b.s, G = [B.gold, '#E9CF9A', B.cream];
    if (e.t === 'coin') this.burst.emit(e.x, e.y, -e.s, this.reduced ? 1 : 3, { colors: G, speed: 2.2, size: .13, up: 1.5, life: .4, vz: -sim.speed * .6, spread: .2 });
    else if (e.t === 'burst') this.burst.emit(laneX(e.it.lane), 1, -e.s - e.it.len / 2, Math.min(46, 16 + e.it.len * 5), { speed: 7, size: .3, up: 3, life: 1.2, spread: 1.6 });
    else if (e.t === 'near') { this.burst.emit(b.x + e.side * .8, 1.1, z, 6, { speed: 3, vz: -sim.speed * .5, size: .16, life: .5 }); this.setFace('thrilled', .8); }
    else if (e.t === 'land') this.burst.emit(b.x, b.y + .1, z, 5, { colors: [B.cream, '#E9DACB'], speed: 2.4, up: .6, size: .16, life: .4, vz: -sim.speed * .5 });
    else if (e.t === 'stumble') { this.stum = .55; this.stumDir = e.dir; this.shake = .5; this.setFace('shocked', 1.4); }
    else if (e.t === 'down') { this.shake = 1; this.setFace('wiped', 9); }
    else if (e.t === 'rescued') { this.setFace('thrilled', 1.6); this.burst.emit(b.x, 1, z, 40, { speed: 7, size: .28, up: 3 }); }
    else if (e.t === 'link') { this.setFace('thrilled', 6); this.burst.emit(b.x, 1.1, z, 40, { speed: 6, size: .26, vz: -sim.speed * .7 }); }
    else if (e.t === 'power') { this.setFace('thrilled', 2); this.burst.emit(b.x, 1.2, z, 22, { colors: [...G, B.sakura], speed: 5, size: .2, vz: -sim.speed * .7 }); }
    else if (e.t === 'card') { this.setFace('thrilled', 2); this.burst.emit(b.x, 1.3, z, 30, { colors: G, speed: 5, size: .22, vz: -sim.speed * .8 }); }
    else if (e.t === 'daruma') this.dar = { x: b.x + 1, y: .4, roll: 0, state: 'roll', t: 0 };
    else if (e.t === 'darumaSave') { this.shake = .5; this.setFace('shocked', .8); if (this.dar) { this.dar.state = 'topple'; this.dar.t = 0; this.dar.s = b.s + 1.2; } }
    else if (e.t === 'darumaEnd') { if (this.dar) { this.dar.state = 'leave'; this.dar.t = 0; } }
  }
  reset() { this.dar = null; this.stum = 0; this.flood = 0; this.foil = 0; this.link = 0; this.face = null; this.faceT = 0; this.shake = 0; this.sumiShown = T.sumi.start; this.wash = 0; }

  frame(dt, mode, mt, sim, al, prev) {
    this.time += dt; U.uTime.value = this.time; const t = this.time, A = this.A, Bo = this.B, w = this.world, run = sim && mode !== 'home' && mode !== 'intro'; let b = { s: 0, x: 0, y: 0, vy: 0, slide: 0, grounded: true }, p = null;
    if (run) { const q = sim.b, k = sim.phase === 'run' ? al : 1, d = q.s - prev.s; b = { ...q, s: lerp(prev.s, q.s, k), x: lerp(prev.x, q.x, k), y: lerp(prev.y, q.y, k) }; p = { ...sim.p, s: lerp(prev.ps, sim.p.s, k), x: lerp(prev.px, sim.p.x, k), y: lerp(prev.py, sim.p.y, k) }; void d; }
    this.faceT -= dt; if (this.faceT <= 0) this.face = null; this.stum = Math.max(0, this.stum - dt); this.shake = damp(this.shake, 0, 7, dt);
    let vs = b.s, cam, inkS = -1e4, sumiZ = null, sumiH = 1, runWind = 0, wake = 0;
    w.begin(this.glows); const atHome = mode === 'home' ? 1 : mode === 'intro' ? 1 - smooth((mt - .8) / 1.4) : 0; U.uSun.value.set(lerp(-.6, -.4, atHome), lerp(.62, .5, atHome), lerp(.52, .85, atHome)); // turn the key light to the faces on the wall

    if (mode === 'home' || mode === 'intro') {
      const it = mode === 'intro' ? mt : 0, hop = smooth((it - .75) / .55), go = Math.max(0, it - 1.15), dist = go < 0 ? 0 : 7.6 * Math.pow(clamp(go / (INTRO - 1.15)), .72), ry = H + .62;
      const seat = (x, z, x1, z1, yaw, h) => { const y = .2 + Math.sin(h * Math.PI) * .75 - h * .2; return [lerp(x, x1, h), y, lerp(z, z1, h) - (h >= 1 ? dist : 0), lerp(yaw, 0, h)]; };
      const a = seat(4.38, 7.35, 0, 7.6, ry - .1, hop), q = seat(4.38, 8.7, laneX(1), 8.5, ry + .12, smooth((it - .9) / .55)); w.home(it > .8); w.scenery(-26, 150, sim ? sim.seed : 7); if (sim) w.track(sim, 0, t);
      const running = it > 1.3, blink = mode === 'home' && t % 9 > 6.4; A.phase += dt * (running ? 12 : 0); Bo.phase = A.phase + 1.3;
      A.update(dt, running ? 'run' : it > .85 ? 'jump' : it > .1 ? 'startle' : 'sit', a[0], a[1], a[2], a[3], { seed: 0, look: it > .1 ? .9 : .55 + Math.sin(t * .4) * .12, drink: true, vy: hop < .5 ? 1 : -1, item: it > .8 ? 1 : 0, rate: mode === 'home' ? 8 : 16 });
      Bo.update(dt, running ? 'run' : it > 1 ? 'jump' : it > .3 ? 'startle' : 'sit', q[0], q[1], q[2], q[3], { seed: 2, look: it > .3 ? .5 : -.5 + Math.sin(t * .5) * .1, vy: 1, rate: mode === 'home' ? 8 : 16 });
      A.setFace(it > .1 && it < 1.3 ? 'shocked' : running ? 'focused' : blink ? 'proud' : 'thrilled'); Bo.setFace(it > .3 && it < 1.3 ? 'shocked' : running ? 'focused' : 'proud');
      A.gy.value = it > .9 ? 0 : .78; Bo.gy.value = it > 1 ? 0 : .78; if (it < .8) { const h = A.handPos(1, V()); w.pool('can').put(h.x, h.y + .04, h.z, 0, 1); }
      this.inkRun(w, it); const c0 = this.camHome(), c1 = this.camRun({ x: 0, y: 0, s: 0 }), k = smooth((it - .6) / 1.7), pull = Math.sin(clamp((it - .7) / 1.9) * Math.PI) * 1.5, sway = this.reduced ? 0 : Math.sin(t * .3) * .08; cam = { p: c0.p.lerp(c1.p, k).add(V(sway * (1 - k), pull * .35, pull)), l: c0.l.lerp(c1.l, k), f: lerp(c0.f, c1.f, k) };
      if (it > .7) { sumiZ = Math.max(lerp(17, 5.2, smooth((it - .7) / 1.1)), a[2] + 4.6, q[2] + 4.2); sumiH = smooth((it - .7) / .9) * 1.15; inkS = -sumiZ - .5; } this.sumiShown = 5.2; vs = 0; this.flood = damp(this.flood, 0, 5, dt); this.foil = damp(this.foil, 0, 5, dt); this.link = 0; this.wash = 0;
    } else {
      const down = sim.phase === 'down', fly = sim.m.fly, link = sim.linkT > 0, rate = Math.min(17, sim.speed * .72); w.scenery(b.s - 14, b.s + 152, sim.seed); if (b.s < 30) w.home(true); w.track(sim, b.s, t);
      if (!down) A.phase += dt * rate; Bo.phase = link ? A.phase : Bo.phase + (down ? 0 : dt * rate * 1.02); runWind = 1; wake = 1;
      const pose = down ? 'wiped' : this.stum > 0 ? 'stumble' : fly ? 'glide' : !b.grounded ? 'jump' : b.slide > 0 ? 'slide' : link ? 'link' : 'run', lean = (laneX(b.lane) - b.x) * .16;
      A.update(dt, pose, b.x, b.y, -b.s, -lean, { vy: b.vy, dir: this.stumDir, side: sim.p.linkSide, wind: 1.1, geta: sim.pow.geta > 0, item: 1, rate: down ? 9 : 24 });
      const pp = down ? 'stand' : fly ? 'glide' : !p.grounded && p.y > .1 ? 'jump' : p.slide > 0 ? 'slide' : link ? 'link' : 'run'; Bo.update(dt, pp, p.x, p.y, -p.s, down ? -Math.atan2(b.x - p.x, .8) : -(laneX(p.lane) - p.x) * .14 * (link ? 0 : 1), { vy: p.vy, side: -sim.p.linkSide, wind: 1.1 });
      A.setFace(this.face || (link || fly ? 'thrilled' : 'focused')); Bo.setFace(down ? 'shocked' : link || fly || this.face === 'thrilled' ? 'thrilled' : 'focused'); A.gy.value = b.support ? b.y : 0; Bo.gy.value = p.grounded && p.y > .3 ? p.y : 0;
      if (fly) for (const [q, s] of [[b, 1], [p, -1]]) w.pool('koiUp').put(q.x, q.y + 2.25 + Math.sin(t * 3 + s) * .08, -q.s - .1, Math.sin(t * 2.2 + s) * .1, 2.1, null, Math.sin(t * 5) * .04);
      if (sim.pow.paw > 0) { w.pool('pawUp').put(b.x + .85, b.y + 1.75 + Math.sin(t * 4) * .08, -b.s + .1, Math.PI + Math.sin(t * 3) * .4, .8); w.glows.put(b.x, b.y + 1, -b.s, 4.4, '#8A6A30'); }
      this.companion(dt, sim, b, w);
      cam = this.camRun(b); if (link) cam.f += 5; if (down) { cam.p.y -= .8; cam.p.z -= .8; cam.l.z += 5; }
      this.sumiShown = damp(this.sumiShown, down ? -14 : sim.sumi, down ? 1.6 : 5, dt); sumiZ = -b.s + this.sumiShown; sumiH = .9 + (this.sumiShown < 9 ? .4 : 0) + (down ? .5 : 0); inkS = b.s - this.sumiShown - .6; this.wash = damp(this.wash || 0, down ? 1 : 0, down ? 1.6 : 5, dt); if (down) inkS += this.wash * 150;
      this.flood = damp(this.flood, down ? (mode === 'run' || mode === 'down' ? .56 : mode === 'results' ? .66 : 1.45) : sim.sumi < T.sumi.danger ? .24 * (1 - (sim.sumi - T.sumi.surge) / (T.sumi.danger - T.sumi.surge)) : 0, down ? 3 : 6, dt); this.foil = damp(this.foil, sim.pow.foil > 0 ? 1 : 0, 5, dt); this.link = damp(this.link, link ? 1 : 0, 7, dt);
      this.trails.mat.uniforms.uA.value.set(b.x, b.y, -b.s); this.trails.mat.uniforms.uB.value.set(p.x, p.y, -p.s);
    }
    // camera
    const k = mode === 'run' ? 14 : 30; if (this.cut || mode === 'intro' || mode === 'home') { if (this.cut || mode === 'intro') { this.pos.copy(cam.p); this.look.copy(cam.l); } else { this.pos.lerp(cam.p, 1 - Math.exp(-5 * dt)); this.look.lerp(cam.l, 1 - Math.exp(-5 * dt)); } this.cam.fov = mode === 'home' && !this.cut ? damp(this.cam.fov, cam.f, 5, dt) : cam.f; this.cut = false; }
    else { this.pos.x = damp(this.pos.x, cam.p.x, 9, dt); this.pos.y = damp(this.pos.y, cam.p.y, 7, dt); this.pos.z = mode === 'run' ? cam.p.z : damp(this.pos.z, cam.p.z, 4, dt); this.look.x = damp(this.look.x, cam.l.x, 9, dt); this.look.y = damp(this.look.y, cam.l.y, 7, dt); this.look.z = mode === 'run' ? cam.l.z : damp(this.look.z, cam.l.z, 4, dt); this.cam.fov = damp(this.cam.fov, cam.f, 4, dt); } void k;
    this.cam.position.copy(this.pos); if (!this.reduced && this.shake > .01) { this.cam.position.x += Math.sin(t * 61) * this.shake * .16; this.cam.position.y += Math.sin(t * 47) * this.shake * .13; } this.cam.lookAt(this.look); this.cam.updateProjectionMatrix();
    U.uCam.value.copy(this.cam.position); const bs = Math.max(0, vs), wind = smooth(bs / 80); U.uBend.value.set((Math.sin(bs * .0085) * .0011 + Math.sin(bs * .0037 + 1) * .0006) * wind, .00042 + Math.sin(bs * .006) * .00018 * wind);
    U.uRunZ.value = run ? -b.s : 1e4; U.uInkS.value = inkS; U.uFoil.value = this.foil; w.su.uWash.value = mode === 'home' || mode === 'intro' ? 0 : this.wash || 0; w.townInk.value = this.wash > .6 && run ? 1e6 : -1e6;
    this.sumi.mesh.visible = sumiZ !== null && sumiZ < this.cam.position.z + 2; if (sumiZ !== null) { this.sumi.mat.uniforms.uZ.value = sumiZ; this.sumi.mat.uniforms.uH.value = sumiH; }
    const pu = this.petals.mat.uniforms; pu.uRun.value.set(b.x, b.y, -b.s); pu.uWake.value = wake; this.burst.update(dt); this.trails.mat.uniforms.uK.value = this.link; this.trails.mesh.visible = this.link > .02;
    const ou = this.overlay.mat.uniforms; ou.uFlood.value = this.flood; ou.uLines.value = this.link * (this.reduced ? 0 : 1); this.overlay.mesh.visible = this.flood > .004 || (this.link > .02 && !this.reduced);
    w.follow(this.cam, vs); w.end(); if (!this.mute) this.r.render(this.scene, this.cam);
  }
  inkRun(w, it) { // ink creeping down the wall behind them
    if (!this.drip) { const g = new THREE.PlaneGeometry(3.6, 3.2, 1, 1); this.drip = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, uniforms: { uK: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float uK;float h(float n){return fract(sin(n*91.3)*4375.5);}void main(){float x=u.x*13.,i=floor(x),f=abs(fract(x)-.5);float e=1.-abs(u.x-.5)*1.5;float l=uK*(.35+h(i)*.9)*e+uK*.18*e;float d=1.-u.y;float w=.5-smoothstep(l-.12,l,d)*.28;if(d>l||f>w)discard;float s=step(.28,f)*step(f,.34)*step(.3,h(i+4.));gl_FragColor=vec4(mix(vec3(.09,.085,.09),vec3(.85,.78,.78),s*.8),1.);}' })); this.drip.rotation.y = -H; this.drip.position.set(5.66, 1.6, 6.6); this.scene.add(this.drip); }
    this.drip.visible = it > 0; this.drip.material.uniforms.uK.value = smooth(it / 1.5) * 1.2;
  }
  companion(dt, sim, b, w) { // the daruma: rolls beside you, topples, rocks, stands back up
    if (sim.darumaT > 0 && !this.dar) this.dar = { x: b.x + 1, roll: 0, state: 'roll', t: 0 }; const d = this.dar; if (!d) return; d.t += dt; const side = b.lane > 0 ? -1 : 1, P = w.pool('daruma');
    if (d.state === 'roll') { d.x = damp(d.x, b.x + side * .95, 8, dt); d.roll -= dt * sim.speed / .42; P.put(d.x, b.y + .42, -b.s - .5, Math.PI, .95, this.darC, d.roll); }
    else if (d.state === 'topple') { const u = d.t; if (u > 2.2) { this.dar = null; return; } d.s += dt * sim.speed * (u < .9 ? 1 : .8); const rock = u < .35 ? u / .35 * 1.5 : 1.5 * Math.cos((u - .35) * 9) * Math.exp(-(u - .35) * 2.4), hop = u < .35 ? Math.sin(u / .35 * Math.PI) * .9 : 0; P.put(d.x, b.y + .4 + hop, -b.s - 1.1 + Math.max(0, u - 1.7) * 14, 0, .95, this.darC, 0, rock); }
    else { if (d.t > .6) { this.dar = null; return; } P.put(d.x, b.y + .42, -b.s - .5 + d.t * 9, Math.PI, .95, this.darC, d.roll); }
  }
}
