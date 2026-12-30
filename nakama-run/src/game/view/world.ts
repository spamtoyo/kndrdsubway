// Sky, ground, scenery and the visible track. Everything is refilled into fixed pools each frame.
import { DISTRICTS, ROAD, TRACK, laneX } from '../config';
import { clamp, hash, lerp, smooth } from '../rng';
import { frontOf } from '../sim/objects';
import type { Sim } from '../sim/sim';
import { propAtlas } from './art2d';
import type { Glows } from './fx';
import { DARUMA, PROPS } from './props';
import { forgetModels, modelsFor, propOptions } from './registry';
import { BEND, FINISH, LOD, NOISE, Pool, THREE, U } from './toon';
const L = TRACK.district, LAP = TRACK.lap, C = (h: string) => new THREE.Color(h), PI = Math.PI;
interface Row { every: number; x: number; pick: (string | null)[]; side?: 1 | -1; off?: number }
/** Side scenery per district: a prop every `every` metres at `x` from the centre line. Nothing sits inside the 7.2 m road. */
const ROWS: Row[][] = [
  [{ every: 8.3, x: 6.9, pick: ['cornerCafe', 'latticeShop', 'cornerCafe', 'tallShop', 'cornerCafe'] }, { every: 8.3, x: 5.7, pick: ['planter', 'vendSide', 'planter', null, 'planter'], off: 4.1 }, { every: 16.6, x: 5.4, pick: ['sakura', 'sakura', 'youngSakura'], off: 8.3 }, { every: 28, x: 5.3, pick: ['pole'], side: 1, off: 12 }],
  [{ every: 9, x: 7.8, pick: ['koiPond', 'sandBed', 'pine', 'sakura', 'pine', 'sandBed'] }, { every: 6, x: 4.9, pick: ['stoneLantern', 'moss', 'bambooScreen', 'moss', null, 'stoneLantern'] }, { every: 11, x: 13.5, pick: ['sakura', 'pine', 'sakura'], off: 4 }],
  [{ every: 4, x: 4.35, pick: ['guardrail'], side: 1 }, { every: 7.4, x: 5.0, pick: ['rockWall'], side: -1 }, { every: 10, x: 4.3, pick: ['reflector'], side: -1 }, { every: 26, x: 5.0, pick: ['curveMirror', 'parkedTuner', 'parkedHatch'], side: 1, off: 9 }, { every: 5.6, x: 7.4, pick: ['cedar', 'cedar', 'cedar', 'sakura'], side: 1 }, { every: 9, x: 12.5, pick: ['cedar', 'cedar'] }],
  [{ every: 8, x: 5.0, pick: ['toro', 'fox', 'toro', 'foxfire'] }, { every: 6, x: 4.5, pick: ['stepWall'] }, { every: 7.5, x: 8.2, pick: ['cedar', 'sakura', 'cedar', 'sakura'], off: 3 }, { every: 24, x: 6.4, pick: ['plaques', 'foxfire', 'plaques'], off: 14 }],
];
const OVER: { every: number; pick: string[]; off: number }[][] = [[{ every: 24, pick: ['lanternString', 'lanternString', 'arcade'], off: 16 }], [], [], [{ every: 20, pick: ['torii', 'torii', 'toriiRope'], off: 12 }]];
const GLOW: Record<string, [number, number, number, number, string][]> = { toro: [[-0.6, 1.3, 0, 2.4, '#FFC985']], stoneLantern: [[-0.6, 1.3, 0, 1.6, '#FFC985']], foxfire: [[-0.5, 1.4, 0, 2.2, '#F08CA6'], [-1.2, 2.2, 0.8, 1.6, '#F08CA6']], reflector: [[-0.2, 1.14, 0.1, 1, '#FFD990']], vendSide: [[0.2, 1.2, 0, 2.2, '#FFDDB0']], van: [[-0.6, 0.78, 0.2, 2, '#FFF0C0'], [0.6, 0.78, 0.2, 2, '#FFF0C0']], scooter: [[0, 1.1, 0, 2.2, '#FFF0C0']], tuner: [[-0.56, 0.62, 0.1, 0.9, '#FF6A5C'], [0.56, 0.62, 0.1, 0.9, '#FF6A5C']], lanternString: [[-3, 5.2, 0.2, 2.6, '#FFBFA0'], [0, 4.8, 0.2, 2.6, '#FFC9A0'], [3, 5.2, 0.2, 2.6, '#FFBFA0']], shrineHall: [[-2.2, 2.8, -2, 4, '#FFC985'], [-2.2, 2.8, 2, 4, '#FFC985']], float: [[0, 2.1, 0.2, 2.4, '#FFBFA0']] };
GLOW.hatch = GLOW.tuner!;
const PAL = DISTRICTS.map((d) => ({ d, top: C(d.sky[0]), mid2: C(d.sky[1]), low: C(d.sky[2]), mist: C(d.mist), light: C(d.light), mid: C(d.mid), shade: C(d.shade), cloud: C(d.cloud), sunC: C(d.sun.color) }));
export const BRIDGES = [87, 189];
export class World {
  readonly pools = new Map<string, Pool>(); private glows!: Glows; readonly atlas = propAtlas(); private sky: THREE.Mesh; private ground: THREE.Mesh; private su: Record<string, THREE.IUniform>; private uZ = { value: 0 }; private uSun = { value: new THREE.Vector4(0, 0.1, 0.05, 0) }; shadows = true; ahead = 118; bend = 0;
  constructor(readonly scene: THREE.Scene) {
    U.uAtlas.value = this.atlas; const v = () => ({ value: C('#fff') });
    this.su = { uTop: v(), uMid2: v(), uLow: v(), uCloud: v(), uSunC: v(), uSun: this.uSun, uTime: U.uTime, uMist: U.uMist, uShade: U.uShade, uFoil: U.uFoil };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(400, 28, 18), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: this.su, vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w*.99999;}', fragmentShader: `uniform vec3 uTop,uMid2,uLow,uCloud,uSunC,uMist,uShade;uniform vec4 uSun;uniform float uTime;varying vec3 vP;${NOISE}
void main(){vec3 d=normalize(vP);float e=d.y,az=atan(d.x,-d.z);vec3 c=mix(uLow,uMid2,smoothstep(.02,.24,e));c=mix(c,uTop,smoothstep(.2,.7,e));
if(uSun.w>0.){vec2 g=vec2(az*42.,e*60.),i=floor(g),f=fract(g)-.5-(vec2(h21(i+3.),h21(i+7.))-.5)*.6;c+=uSun.w*step(.9,h21(i))*smoothstep(.11,.03,length(f))*smoothstep(.12,.4,e)*(.6+.4*sin(uTime*2.+h21(i)*60.));}
vec2 s=vec2((az-uSun.x)*.95,e-uSun.y);float r=length(s)/uSun.z;c=mix(c,uSunC,.6*exp(-r*r*.05));float cl=fbm(vec2(az*2.1+uTime*.004,e*9.)),k=1.-abs(e-.24)*1.6;float cm=smoothstep(.54,.56,cl*k),cs=smoothstep(.54,.56,fbm(vec2(az*2.1+uTime*.004+.03,e*9.-.3))*k);c=mix(c,mix(mix(uCloud,uMid2,.45),uCloud,cs),cm*.85);
float disc=smoothstep(1.02,.99,r);float cr=smoothstep(.52,.56,vn(s/uSun.z*2.6+4.))*.09*step(.3,uSun.w);c=mix(c,uSunC*(1.-cr),disc);
for(int j=0;j<2;j++){float q=float(j),h=.05-q*.018+.05*vn(vec2(az*(3.+q*2.)+q*17.,1.))+.01*vn(vec2(az*36.,q));c=mix(c,mix(mix(uMist,uShade,.36-q*.12),uMist,.3),smoothstep(h+.002,h-.002,e));}
c=mix(c,uMist,smoothstep(.045,-.02,e));gl_FragColor=vec4(c*(.975+.03*h21(gl_FragCoord.xy*.71)),1.);}` })); this.sky.frustumCulled = false; this.sky.renderOrder = 7; // last, so it only shades the pixels nothing else covers
    const g = new THREE.PlaneGeometry(240, 150, 12, 100); g.rotateX(-PI / 2); g.translate(0, 0, -62); const W = (ROAD.width / 2).toFixed(2), D = (ROAD.lane / 2).toFixed(2);
    this.ground = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, uZ: this.uZ }, vertexShader: `uniform float uZ;varying vec3 vW;varying float vD;${BEND}void main(){vec3 p=position;p.z+=uZ;vW=p;vec3 b=bend(p);vD=distance(b,uCam);gl_Position=projectionMatrix*viewMatrix*vec4(b,1.);}`, fragmentShader: `uniform vec3 uLight,uMid;uniform float uGlow;varying vec3 vW;varying float vD;${FINISH}
float ln(float d,float w){float f=fwidth(d)*.8+.0001;return 1.-smoothstep(w-f,w+f,abs(d));}
vec3 tile(vec2 p,vec3 c,vec3 g,float j,float far){p.x+=step(1.,mod(p.y,2.))*j;vec2 i=floor(p),f=.5-abs(fract(p)-.5);c*=.95+.1*h21(i);vec2 w=vec2(.03)+fwidth(p);float e=max(1.-smoothstep(0.,w.x,f.x),1.-smoothstep(0.,w.y,f.y));return mix(c,g,e*far*.75);}
void main(){float x=vW.x,s=-vW.z<0.?-vW.z+${L}.:mod(-vW.z,${LAP}.),ax=abs(x),far=1.-smoothstep(24.,66.,vD),glow=0.;int id=int(s/${L}.);float ls=mod(s,${L}.);vec3 c;float bump=fbm(vec2(x,s)*.8);
vec3 asph=vec3(.335,.312,.336)*(.95+.09*bump+.05*far*(h21(floor(vec2(x,s)*34.))-.5));
if(id==0||id==2){c=asph;float dash=step(.38,fract(s/3.));c=mix(c,vec3(.965,.91,.83),ln(ax-${D},.075)*dash);c=mix(c,vec3(.96,.92,.86),ln(ax-${W}+.17,.05));
 if(ax>${W}){if(id==0){float q=ax-${W};c=q<.42?tile(vec2(q,s/1.4),vec3(.80,.755,.73),vec3(.5,.45,.45),0.,far):tile(vec2(x/.85,s/.85),vec3(.835,.775,.745),vec3(.62,.55,.54),.5,far);c=mix(c,vec3(.42,.37,.38),ln(q-.02,.05));c=mix(c,vec3(.62,.56,.55),ln(q-.42,.03));}
  else{c=mix(vec3(.40,.43,.33),vec3(.47,.5,.37),step(.5,vn(vec2(x,s)*1.3)));c=mix(vec3(.55,.51,.52),c,smoothstep(.35,.42,ax-${W}+.25*vn(vec2(s,x))));}}
 if(id==2){float r=1.-smoothstep(.06,.09,length(vec2(ax-${D},mod(s,9.)-4.5)*vec2(1.,.5)));c=mix(c,vec3(1.,.86,.6),r);glow=r;}}
else if(id==1){bool br=(ls>87.&&ls<109.)||(ls>189.&&ls<211.);if(br&&ax<4.){float p=s/.42;c=mix(vec3(.80,.60,.38),vec3(.72,.52,.32),step(.5,h21(vec2(floor(p),1.))));c=mix(c,vec3(.42,.27,.16),(1.-smoothstep(0.,.06+fwidth(p),fract(p)))*far);c=mix(c,vec3(.62,.43,.25),ln(ax-${D},.05));}
 else{c=tile(vec2((x+${W})/1.2,s/1.55),vec3(.80,.755,.725),vec3(.52,.48,.46),.0,far);float m=.16+.1*vn(vec2(s*1.7,x));vec3 mo=mix(vec3(.50,.58,.25),vec3(.60,.68,.32),step(.5,vn(vec2(x*6.,s*4.))));c=mix(c,mo,step(abs(ax-${D}),m));c=mix(c,vec3(.68,.64,.61),step(${W}-.22,ax));
  if(ax>${W}){vec3 gr=mix(vec3(.55,.62,.32),vec3(.62,.69,.38),step(.52,vn(vec2(x,s)*1.1)));gr=mix(gr,vec3(.48,.55,.28),step(.74,vn(vec2(x,s)*2.6)));c=mix(vec3(.90,.85,.77),gr,smoothstep(.2,.3,ax-${W}-.5+.7*vn(vec2(s*.6,x*.5))));}}}
else{float st=s/1.2,f=fract(st);c=tile(vec2((x+${W})/1.8,st),vec3(.70,.655,.67),vec3(.42,.38,.42),.5,far);c*=mix(1.,1.13,smoothstep(.7,.72,f));c=mix(c,vec3(.37,.33,.38),(1.-smoothstep(0.,.09+fwidth(st),f))*(.4+.6*far));c=mix(c,vec3(.83,.79,.79),ln(ax-${D},.09));c=mix(c,vec3(.5,.45,.48),ln(ax-${D}-.1,.018)*far);if(ax>${W}){c=mix(vec3(.40,.43,.33),vec3(.47,.5,.36),step(.5,vn(vec2(x,s)*1.2)));c=mix(c,vec3(.93,.66,.72),step(.8,vn(vec2(x,s)*3.1))*.6);}}
if(id<2)c=mix(c,vec3(.97,.74,.79),step(.965,vn(vec2(x,s)*4.7))*step(2.,ax)*.8);
c*=mix(mix(uMid,uLight,.86),vec3(1.),glow*uGlow);gl_FragColor=vec4(finish(c,vW,vD,.7),1.);}` })); this.ground.frustumCulled = false; this.ground.renderOrder = 6; scene.add(this.sky, this.ground);
  }
  private asked = new Set<string>(); private gone = false; fresh: Pool[] = [];
  /** The pool for a prop, or null for the moment before its model is ready. */
  pool(n: string): Pool | null { const p = this.pools.get(n); if (p) return p; void this.prepare(n); return null; }
  async prepare(n: string) { if (this.asked.has(n)) return; this.asked.add(n); const [near, far] = await modelsFor(n); if (this.gone) return; const o = propOptions(n), p = new Pool(near, far, o.cap || 16, o); p.begin(); this.scene.add(p.group); this.pools.set(n, p); this.fresh.push(p); }
  /** Build everything while the title is up, a little at a time, so nothing has to be made mid-run. */
  async prepareAll(first: string[], breathe: () => Promise<void>) { for (const n of first) { await this.prepare(n); } const rest = Object.keys(PROPS).filter((n) => !this.asked.has(n) && n !== 'lantern'); return { first: true, rest: (async () => { for (const n of rest) { await breathe(); if (this.gone) return; await this.prepare(n); } })() }; }
  put(n: string, x: number, y: number, z: number, ry = 0, s = 1, tint = '') { if (n === 'sakura' && z < U.uCam.value.z - Math.min(38, LOD.near)) n = 'sakuraLow'; this.pool(n)?.put(x, y, z, ry, s, tint); const G = GLOW[n]; if (G) { const c = Math.cos(ry), q = Math.sin(ry); for (const [a, b, d, r, h] of G) this.glows.put(x + a * c + d * q, y + b, z - a * q + d * c, r, h); } }
  begin(g: Glows) { this.glows = g; g.begin(); for (const p of this.pools.values()) p.begin(); }
  end() { for (const p of this.pools.values()) p.end(this.shadows); this.glows.end(); }
  /** o = world origin in track metres, so z = -(s - o) */
  scenery(from: number, to: number, o: number, seed: number) {
    for (let k = Math.floor(from / L); k * L < to; k++) { const s0 = k * L, s1 = s0 + L, d = ((k % 4) + 4) % 4; if (k < -1) continue;
      ROWS[k < 0 ? 0 : d]!.forEach((R, ri) => { const off = R.off ?? R.every / 2; for (let i = Math.max(0, Math.floor((from - s0 - off) / R.every)); ; i++) { const s = s0 + off + i * R.every; if (s > to || s > s1 - 2) break; if (s < from) continue; for (const side of R.side ? [R.side] : [-1, 1]) { const n = R.pick[Math.floor(hash(seed + ri * 31 + d, i * 2 + side + k * 977, 5) * R.pick.length)]; if (!n || (n === 'koiPond' && d === 1 && BRIDGES.some((b) => s - s0 > b - 6 && s - s0 < b + 28)) || (d === 1 && R.x < 9 && BRIDGES.some((b) => s - s0 > b - 3 && s - s0 < b + 25)) || (d === 3 && s > s1 - 26 && side > 0 && R.x > 4.8)) continue; this.put(n, R.x * side, 0, -(s - o), side < 0 ? 0 : PI); } } });
      if (k >= 0) OVER[d]!.forEach((R) => { for (let i = 0; ; i++) { const s = s0 + R.off + i * R.every; if (s > to || s > s1 - 14) break; if (s < from) continue; this.put(R.pick[Math.floor(hash(seed, i, k + 3) * R.pick.length)]!, 0, 0, -(s - o)); } });
      if (d === 1 && k >= 0) for (const b of BRIDGES) if (s0 + b + 24 > from && s0 + b < to) this.put('redBridge', 0, 0, -(s0 + b - o));
      // seams: a gate marks every change of district; the shrine hall waits at the end of the lap
      if (s1 > from && s1 < to && k >= 0) this.put(d === 3 ? 'arcade' : d === 2 ? 'toriiRope' : 'torii', 0, 0, -(s1 - o)); if (d === 3 && k >= 0 && s1 - 10 < to) this.put('shrineHall', 5.4, 0, -(s1 - 10 - o), PI);
    }
  }
  track(sim: Sim, rs: number, o: number, t: number) {
    const far = rs + this.ahead;
    for (const q of sim.track.obstacles) { if (q.s > far) break; const f = q.dead && q.struck ? q.s : frontOf(q, rs), x = laneX(q.lane), z = -(f - o); if (f + q.shape.len < rs - 9) continue;
      if (q.kind === 'daruma') { const c = DARUMA[q.v > 0.94 ? 3 : Math.floor(q.v * 3.19) % 3]!, P = this.pool('daruma'); if (q.dead) { if (!q.struck) continue; const u = sim.time - q.struck, hop = u < 0.4 ? Math.sin((u / 0.4) * PI) * 0.5 : 0, rock = u < 0.4 ? u * 3.2 : 1.3 * Math.cos((u - 0.4) * 8) * Math.exp(-(u - 0.4) * 2.6); P?.put(x, 0.38 + hop, -(rs + 0.9 + Math.min(u, 0.4) * 2 - u * sim.speed * 0.25 - o), 0, 1, c, 0, rock); } else { const roll = rs > q.s - 40 ? -(q.s - f) / 0.38 : 0; P?.put(x, 0.38, z - 0.38, 0, 1, c, -roll); } continue; }
      if (q.dead) { if (!q.struck) continue; const u = sim.time - q.struck; if (u > 1.2) continue; this.pool(q.kind)?.put(x, Math.sin(Math.min(1, u * 1.6) * PI) * 0.7, z - u * 7, u * 1.5, 1, '', -u * 4.5); continue; }
      const n = q.kind === 'tuner' && q.v > 0.5 ? 'hatch' : q.kind, y = q.shape.move && rs > q.s - q.shape.move.wake ? Math.abs(Math.sin(t * 17 + q.v * 9)) * 0.02 : 0; this.put(n, x, y, z); }
    const coins = this.pool('coin'); for (const p of sim.track.pickups) { if (p.s > far) break; if (p.got || p.s < rs - 0.7) continue; const z = -(p.s - o); if (p.kind === 'coin') { if (p.s < rs + 60 && !(p.s < sim.partner.s + 0.55 && Math.abs(p.x - sim.partner.x) < 0.8)) coins?.put(p.x, p.y, z, t * 2.6 + p.s * 0.2, p.pull ? 0.8 : 1); } else { const y = p.y + 0.12 + Math.sin(t * 3 + p.s) * 0.08; this.pool(p.kind)?.put(p.x, y, z, p.kind === 'koi' ? 0.5 + Math.sin(t) * 0.4 : t * 1.6, 1.2); this.glows.put(p.x, y, z, 2.4, '#F2A9B4'); } }
  }
  follow(cam: THREE.Camera, s: number, bendScale: number) {
    this.uZ.value = Math.round(cam.position.z / 1.5) * 1.5 + 2; const q = Math.max(0, s) / L, k = Math.floor(q), f = q - k, w = 24 / L, t = f > 1 - w ? smooth((f - 1 + w) / w) : 0, a = PAL[k % 4]!, b = PAL[(k + 1) % 4]!, m = (u: THREE.IUniform, n: 'top' | 'mid2' | 'low' | 'mist' | 'light' | 'mid' | 'shade' | 'cloud' | 'sunC') => (u.value as THREE.Color).copy(a[n]).lerp(b[n], t), z = (g: (d: typeof a.d) => number) => lerp(g(a.d), g(b.d), t);
    m(this.su.uTop!, 'top'); m(this.su.uMid2!, 'mid2'); m(this.su.uLow!, 'low'); m(this.su.uCloud!, 'cloud'); m(this.su.uSunC!, 'sunC'); m(U.uMist, 'mist'); m(U.uLight, 'light'); m(U.uMid, 'mid'); m(U.uShade, 'shade');
    U.uGlow.value = z((d) => d.glow); U.uLift.value = z((d) => d.lift); U.uFog.value.set(z((d) => d.fog[0]), Math.min(z((d) => d.fog[1]), this.ahead + 4)); this.uSun.value.set(z((d) => d.sun.az), z((d) => d.sun.el), z((d) => d.sun.size), z((d) => d.stars));
    this.bend = z((d) => d.bend) * clamp(f < 0.06 ? f / 0.06 : 1); U.uBend.value.set(Math.sin(s * 0.021) * 0.0022 * this.bend * bendScale, 0.00012);
  }
  dispose() { this.gone = true; forgetModels(); for (const p of this.pools.values()) p.dispose(); this.pools.clear(); this.atlas.dispose(); for (const m of [this.sky, this.ground]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}
