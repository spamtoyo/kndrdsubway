// WORLD — sky, ground, far town, scenery and track. Reads districts.js; owns the prop pools.
import { THREE, U, Pool, BEND, FINISH, NOISE, toonSet } from './toon.js';
import { Geo } from './geo.js';
import { PROPS, buildProp } from './props.js';
import { makeAtlas } from './atlas.js';
import { DISTRICTS } from '../data/districts.js';
import { T, laneX } from '../data/tuning.js';
import { DARUMAS } from '../data/catalog.js';
import { COLORS as B } from '../data/brand.js';
import { posOf, districtIndex } from '../game/track.js';
import { hash, clamp, lerp, smooth } from '../core/rng.js';
const L = T.district.length, C = h => new THREE.Color(h), PI = Math.PI;
const CAPS = { coin: 300, guardrail: 60, shopA: 14, shopB: 14, shopC: 14, shopD: 14, cedar: 60, sakura: 40, crates: 30, fence: 30, lanternString: 10, beam: 20, pine: 24, bamboo: 24, moss: 40, cliff: 24, toro: 30 };
// where a prop throws light: [x, y, z, size, colour]
const GLOW = { toro: [[-.5, 1.48, 0, 2.6, '#FFC985']], stoneLantern: [[-.5, 1.48, 0, 2, '#FFC985']], foxfire: [[-.4, 1.6, 0, 1.9, '#9CC4EC'], [-1.1, 2.4, .9, 1.4, '#9CC4EC']], roadLamp: [[1.2, 5.4, 0, 4.4, '#FFD9A0']], vendSide: [[.3, 1.1, 0, 3, '#FFDDB0']], vending: [[0, 1.3, .1, 2.2, '#FFDDB0']], lanternString: [[-3.4, 6.1, .2, 3, '#FFC985'], [0, 5.9, .2, 3, '#FFC985'], [3.4, 6.1, .2, 3, '#FFC985']], keivan: [[-.56, .82, .3, 2.6, '#FFF0C8'], [.56, .82, .3, 2.6, '#FFF0C8']], scooter: [[0, 1, .1, 2.8, '#FFF0C8']], tuner: [[-.56, .66, .1, 1.1, '#FF6A5C'], [.56, .66, .1, 1.1, '#FF6A5C']], float: [[0, 2.3, .2, 2.4, '#FFC985']], guardrail: [], homeVend: [[-.7, 1.2, 0, 3.4, '#FFDDB0']] };
for (let i = 1; i <= 4; i++) GLOW['gateway' + i] = [[-3.9, 4.6, .4, 3, '#FFC985'], [3.9, 4.6, .4, 3, '#FFC985']];
const TINT = { truck: ['#FFFFFF', '#F7D9D6', '#D9E3E0', '#F2E1BE'], vending: ['#FFFFFF', '#8FA3B8', '#E8D9B8'], tuner: ['#C9677A', '#F4EEE6', '#7E93B0', '#C6A15B', '#7F9070'], scooter: ['#FFFFFF', '#F2B0B8', '#E8D9B8'], keivan: ['#FFFFFF', '#D4E2EA', '#F6E3B4'], noren: ['#FFFFFF'] };

const PAL = DISTRICTS.map(d => ({ top: C(d.sky[0]), mid2: C(d.sky[1]), low: C(d.sky[2]), mist: C(d.mist), light: C(d.light), mid: C(d.mid), shade: C(d.shade), cloud: C(d.cloud), sunC: C(d.sun.color), sun: d.sun, stars: d.stars, glow: d.glow, lift: d.lift, fog: d.fog }));

export class World {
  constructor(scene) {
    this.scene = scene; this.pools = {}; U.uAtlas.value = makeAtlas(); this.daruma = DARUMAS[0].body;
    this.sky(); this.ground(); this.town(); this.pal = 0; this.setPalette(0);
  }
  pool(n) { let p = this.pools[n]; if (!p) { p = this.pools[n] = new Pool(buildProp(n), CAPS[n] || 18, PROPS[n].opt); p.begin(); this.scene.add(p.group); } return p; }
  warm() { for (const n in PROPS) this.pool(n); }
  sky() {
    const u = this.su = { uTop: { value: C('#fff') }, uMid2: { value: C('#fff') }, uLow: { value: C('#fff') }, uCloud: { value: C('#fff') }, uSunC: { value: C('#fff') }, uSunP: { value: new THREE.Vector3() }, uStars: { value: 0 }, uSunS: { value: .1 }, uTime: U.uTime, uMist: U.uMist, uFoil: U.uFoil, uInkS: U.uInkS, uWash: { value: 0 }, uShade: U.uShade };
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
      fragmentShader: `uniform vec3 uTop,uMid2,uLow,uCloud,uSunC,uSunP,uMist,uShade;uniform float uStars,uSunS,uTime,uFoil,uWash;varying vec3 vP;${NOISE}
      void main(){vec3 d=normalize(vP);float e=d.y,az=atan(d.x,-d.z);
        vec3 c=mix(uLow,uMid2,smoothstep(.0,.26,e));c=mix(c,uTop,smoothstep(.2,.8,e));
        if(uStars>0.){vec2 g=vec2(az*42.,e*60.);vec2 i=floor(g);float h=h21(i);vec2 f=fract(g)-.5-(vec2(h21(i+3.),h21(i+7.))-.5)*.6;c+=uStars*step(.9,h)*smoothstep(.11,.03,length(f))*smoothstep(.15,.4,e)*(.6+.4*sin(uTime*2.+h*60.));}
        vec2 s=vec2(az-uSunP.x,e-uSunP.y);s.x*=.92;float r=length(s)/uSunS;c=mix(c,uSunC,.38*exp(-r*r*.13)+.0);float disc=smoothstep(1.02,.99,r);float cr=smoothstep(.52,.56,vn(s/uSunS*2.6+4.))*.09;c=mix(c,uSunC*(1.-cr*step(.5,uStars)),disc);
        float cl=fbm(vec2(az*2.3+uTime*.004,e*8.));float cm=smoothstep(.55,.57,cl*(1.-abs(e-.25)*1.5));float cs=smoothstep(.55,.57,fbm(vec2(az*2.3+uTime*.004+.03,e*8.-.28))*(1.-abs(e-.25)*1.5));c=mix(c,mix(uCloud,mix(uCloud,uMid2,.5),1.-cs),cm*.82);
        for(int k=0;k<3;k++){float fk=float(k);float h=.085-fk*.026+.075*vn(vec2(az*(3.+fk*2.)+fk*17.,1.))+.012*vn(vec2(az*40.,fk));float m=smoothstep(h+.002,h-.002,e);vec3 hc=mix(mix(uMist,uShade,.45-fk*.12),uMist,.35);c=mix(c,hc,m);}
        c=mix(c,uMist,smoothstep(.07,-.02,e));
        if(uFoil>.001){vec3 p=.5+.5*cos(6.283*(az*.8+e*1.6-uTime*.05+vec3(0.,.33,.67)));c=mix(c,c*(.7+.4*p)+.1*p,uFoil*.7);}
        if(uWash>.001){float l=floor(dot(c,vec3(.3,.59,.11))*5.+fbm(vec2(az*6.,e*14.))*.9)/5.;c=mix(c,mix(vec3(.102),vec3(.984,.969,.953),clamp(l*1.1,0.,1.)),uWash);}
        c*=.975+.03*h21(gl_FragCoord.xy*.71);gl_FragColor=vec4(c,1.);}` }));
    this.skyMesh.frustumCulled = false; this.skyMesh.renderOrder = -10; this.scene.add(this.skyMesh);
  }
  ground() {
    const g = new THREE.PlaneGeometry(320, 176, 16, 110); g.rotateX(-PI / 2); g.translate(0, 0, -76); const G = k => DISTRICTS.map(d => C(d.ground[k]));
    this.groundMesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, uRoad: { value: G('road') }, uLine: { value: G('line') }, uSide: { value: G('side') }, uExtra: { value: G('extra') }, uZ: { value: 0 } },
      vertexShader: `uniform float uZ;varying vec3 vW;varying float vD;${BEND}void main(){vec3 p=position;p.z+=uZ;vW=p;vec3 b=bend(p);vD=distance(b,uCam);gl_Position=projectionMatrix*viewMatrix*vec4(b,1.);}`,
      fragmentShader: `uniform vec3 uRoad[4],uLine[4],uSide[4],uExtra[4],uLight,uMid;uniform float uGlow;varying vec3 vW;varying float vD;${FINISH}
      float ln(float d,float w){float f=fwidth(d)*.8+.0001;return 1.-smoothstep(w-f,w+f,abs(d));}
      void main(){float x=vW.x,s=-vW.z,ax=abs(x);float q=max(0.,s)/${L.toFixed(1)};int id=int(mod(floor(q),4.));vec3 road=uRoad[id],line=uLine[id],side=uSide[id],ex=uExtra[id],c;float far=1.-smoothstep(28.,75.,vD);float glow=0.;
        float W=${(T.lane.w * 1.5 + .25).toFixed(3)},LW=${T.lane.w.toFixed(3)};float lane=ln(ax-LW*.5,.055);
        if(id==0){vec2 t=vec2(x/.6,s/.6);t.x+=step(1.,mod(t.y,2.))*.5;vec2 i=floor(t),f=fract(t)-.5;float gr=max(1.-smoothstep(.0,.06+fwidth(t.x),.5-abs(f.x)),1.-smoothstep(.0,.06+fwidth(t.y),.5-abs(f.y)));c=mix(road,ex,step(.72,h21(i))*.7);c=mix(c,road*.93,step(.86,h21(i+5.)));c=mix(c,line,gr*.6*far);c=mix(c,ex*1.04,ln(ax-LW*.5,.1)*.8);
          if(ax>W){vec2 u=vec2(x,s)/1.15;vec2 g=fract(u)-.5;c=mix(side,side*1.06,step(.5,h21(floor(u))));c=mix(c,side*.84,(1.-smoothstep(0.,.03+fwidth(u.y),.5-max(abs(g.x),abs(g.y))))*far);}c=mix(c,line*.72,ln(ax-W,.09));}
        else if(id==1){float rake=sin((x+sin(s*.16)*.5)*17.);vec3 sand=mix(road,line,smoothstep(.55,.75,rake)*far*.7);c=sand;float lx=mod(x+LW*1.5,LW)-LW*.5;float ls=floor((x+LW*1.5)/LW);float py=s/2.3+ls*.37;float cell=floor(py);float fy=(fract(py)-.5)*2.3;float rn=h21(vec2(cell,ls));vec2 p=vec2(lx+(rn-.5)*.12,fy);float a=atan(p.y,p.x);float d=max(abs(p.x)-.74+rn*.08,abs(p.y)-.93)+.07*vn(vec2(a*2.+rn*9.,1.));float aa=fwidth(d)+.01;float st=(1.-smoothstep(-aa,aa,d))*step(ax,W-.05);vec3 slab=mix(ex,ex*1.08,vn(vec2(x,s)*3.));slab=mix(slab,vec3(.56,.62,.44),smoothstep(.6,.75,vn(vec2(x,s)*1.3+rn*8.))*.5);c=mix(c,line*.86,(1.-smoothstep(.0,.12+aa,abs(d-.05)))*step(ax,W)*far*.8);c=mix(c,slab,st);
          float mo=smoothstep(4.35,4.45,ax+.4*vn(vec2(s*.5,x)));vec3 ms=mix(side,side*1.13,step(.5,vn(vec2(x,s)*1.1)));ms=mix(ms,side*.86,step(.72,vn(vec2(x,s)*2.7)));c=mix(c,ms,mo);float br=mod(s,96.);if(br>1.&&br<17.&&s>480.&&ax<4.3){float pl=fract(s/.5);c=mix(vec3(.72,.35,.31),vec3(.66,.3,.27),step(.5,h21(vec2(floor(s/.5),1.))));c=mix(c,vec3(.36,.17,.16),(1.-smoothstep(0.,.07+fwidth(s/.5),pl))*far);c=mix(c,vec3(.78,.42,.37),ln(ax-LW*.5,.05));}}
        else if(id==2){c=road*(.96+.07*h21(floor(vec2(x,s)*9.))*far);c=mix(c,ex,smoothstep(.5,.8,vn(vec2(x*.7,s*.09)))*.35);float dash=step(.45,fract(s/5.));c=mix(c,line,ln(ax-LW*.5,.06)*dash*.85);c=mix(c,line,ln(ax-W+.06,.075));if(ax>W+.1){c=mix(side,side*1.16,step(.5,vn(vec2(x,s)*1.6)));}float re=1.-smoothstep(.07,.1,length(vec2(ax-W+.06,mod(s,8.)-4.)*vec2(1.,.5)));c=mix(c,vec3(1.,.85,.6),re);glow=re;}
        else{float st=fract(s/1.5);c=mix(road,ex,step(.6,h21(vec2(floor(s/1.5),floor((x+step(1.,mod(s/1.5,2.))*.9)/1.8))))*.4);c=mix(c,ex*1.12,(smoothstep(.72,.74,st))*(.35+.4*far));c=mix(c,line*.78,(1.-smoothstep(.0,.075+fwidth(s/1.5),st))*(.4+.5*far));c=mix(c,line,ln(ax-LW*.5,.05)*.75);if(ax>W){c=mix(side,side*1.16,step(.5,vn(vec2(x,s)*1.2)));c=mix(c,vec3(.8,.58,.66),step(.8,vn(vec2(x,s)*3.1))*.5);}c=mix(c,ex*.8,ln(ax-W-.12,.16));}
        vec3 tone=mix(uMid,uLight,.86);c*=mix(tone,vec3(1.),glow*uGlow);
        gl_FragColor=vec4(finish(c,vW,vD,.7),1.);}` }));
    this.groundMesh.frustumCulled = false; this.scene.add(this.groundMesh);
  }
  town() { // the hill town with its lit shrine, always ahead
    const g = new Geo(), R = (a, b, c) => hash(a, b, c); g.lathe([[92, -4], [70, 5], [50, 13], [31, 22], [15, 29], [9, 31], [0, 31.4]], 0, 0, 0, '#7F8C6C', { seg: 26 });
    const hAt = r => { const p = [[92, -4], [70, 5], [50, 13], [31, 22], [15, 29], [0, 31]]; for (let i = 0; i < 5; i++) if (r <= p[i][0] && r >= p[i + 1][0]) return lerp(p[i][1], p[i + 1][1], (p[i][0] - r) / (p[i][0] - p[i + 1][0])); return 31; };
    for (let k = 0; k < 6; k++) { const r = 76 - k * 11, n = 15 - k; for (let i = 0; i < n; i++) { const a = PI * .06 + (i + R(k, i, 1) * .5) / n * PI * .92, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < 4.5) continue; const w = 4.6 + R(k, i, 2) * 3, h = 3.2 + R(k, i, 3) * 2.6, y = hAt(r) - .6, ry = PI / 2 - a; if (R(k, i, 4) > .68) { g.ico(3.1, x, y + 3, z, R(k, i, 5) > .5 ? '#F2B3BE' : '#FAD6DB', { d: 1, s: [1.2, .8, 1] }); continue; }
      g.box(w, h, 4.4, x, y + h / 2, z, ['#F2E4D2', '#E6CDBB', '#D9BFAE', '#EFDCD6'][i % 4], { r: [0, ry, 0] }).cone(w * .8, 2, x, y + h + .9, z, ['#5A6470', '#6B5A56', '#4E5964'][i % 3], { seg: 4, r: [0, ry + PI / 4, 0], s: [1, 1, .8] }); for (const q of [-1, 1]) g.box(.9, 1, .2, x + Math.cos(ry) * q * w * .24 + Math.sin(ry) * 2.2, y + h * .55, z - Math.sin(ry) * q * w * .24 + Math.cos(ry) * 2.2, '#FFD79A', { r: [0, ry, 0], glow: 1 }); } }
    for (let i = 0; i < 26; i++) { const r = 84 - i * 2.8; g.box(5, 1.1, 3, 0, hAt(r) + .2, r, i % 2 ? '#D9CFC6' : '#C4B9B0'); } for (const r of [70, 54, 38, 25]) { const y = hAt(r); for (const s of [-1, 1]) g.cyl(.4, .5, 7.4, s * 3.4, y + 3.6, r, '#B5483F', { seg: 8 }); g.box(9.6, .7, .8, 0, y + 7.6, r, '#B5483F').box(7.4, .5, .6, 0, y + 5.9, r, '#B5483F'); }
    g.box(15, 1.2, 10, 0, 31.6, 0, '#C4B9B0').box(11, 4.6, 6.6, 0, 34.2, 0, '#A8443C').box(9.6, 3.2, .3, 0, 33.9, 3.4, '#FFD79A', { glow: 1 }); for (const x of [-4.8, -1.7, 1.7, 4.8]) g.cyl(.35, .35, 4.8, x, 34.2, 4, '#B5483F', { seg: 8 }); g.cone(11.4, 4.6, 0, 38.6, 0, '#47505B', { seg: 4, r: [0, PI / 4, 0], s: [1, 1, .8] }).box(7, .8, 1, 0, 40.9, 0, '#C6A15B'); for (const x of [-8.6, 8.6]) g.ico(3.6, x, 34, -1, '#F2B3BE', { d: 1 }); 
    const m = toonSet({ outline: .11 }), geo = g.build(), zero = { value: new THREE.Vector2(0, 0) }; this.townFog = { value: new THREE.Vector2(40, 420) }; this.townG = new THREE.Group(); this.townG.scale.setScalar(1.5); for (const mat of [m.fill, m.line]) { mat.uniforms.uBend = zero; mat.uniforms.uFog = this.townFog; mat.uniforms.uInkS = this.townInk || (this.townInk = { value: -1e5 }); const x = new THREE.Mesh(geo, mat); x.frustumCulled = false; this.townG.add(x); } this.scene.add(this.townG);
  }
  setPalette(f) { // f: district index + blend toward the next
    const a = PAL[Math.floor(f) % 4], b = PAL[(Math.floor(f) + 1) % 4], t = f - Math.floor(f), s = this.su, mix = (u, k) => u.value.copy(a[k]).lerp(b[k], t), n = k => lerp(a[k], b[k], t);
    mix(s.uTop, 'top'); mix(s.uMid2, 'mid2'); mix(s.uLow, 'low'); mix(s.uCloud, 'cloud'); mix(s.uSunC, 'sunC'); mix(U.uMist, 'mist'); mix(U.uLight, 'light'); mix(U.uMid, 'mid'); mix(U.uShade, 'shade'); s.uStars.value = n('stars'); U.uGlow.value = n('glow'); U.uLift.value = n('lift'); U.uFog.value.set(lerp(a.fog[0], b.fog[0], t), lerp(a.fog[1], b.fog[1], t));
    s.uSunP.value.set(lerp(a.sun.az, b.sun.az, t), lerp(a.sun.el, b.sun.el, t), 0); s.uSunS.value = lerp(a.sun.size, b.sun.size, t); U.uShadowA.value = lerp(.3, .42, n('glow') > .8 ? 1 : 0);
  }
  glow(name, x, y, z, ry = 0, k = 1) { const G = GLOW[name]; if (!G) return; const c = Math.cos(ry), s = Math.sin(ry); for (const [a, b, d, r, h] of G) this.glows.put(x + a * c + d * s, y + b, z - a * s + d * c, r * k, h); }
  put(name, x, y, z, ry, s, tint, rx, rz, sy, sz) { this.pool(name).put(x, y, z, ry, s, tint, rx, rz, sy, sz); this.glow(name, x, y, z, ry); }

  scenery(from, to, seed) {
    for (let k = Math.floor(Math.max(0, from) / L); k * L < to; k++) {
      const D = DISTRICTS[k % 4], s0 = k * L - (k ? 0 : 30), s1 = (k + 1) * L;
      D.rows.forEach((R, ri) => { const i0 = Math.max(0, Math.floor((from - s0) / R.every) - 1), i1 = Math.min(Math.floor((s1 - s0) / R.every), Math.ceil((to - s0) / R.every));
        for (let i = i0; i < i1; i++) for (const side of R.side ? [R.side] : [-1, 1]) { const s = s0 + (i + .5) * R.every, h = hash(seed + ri * 31, i * 2 + side + k * 977, 5), n = R.pick[Math.floor(h * R.pick.length)]; if (!n) continue; if (side > 0 && s < 3 && s > -24) continue; if (s1 - s < 5 && R.x < 7 && k * L + L - s < 5) continue;
          const x = (R.tx?.[n] || R.x) * side + (R.every > 6 && !n.startsWith('shop') ? (hash(i, side, ri) - .5) * .5 : 0); if (n === 'pond' && this.bridgeNear(s, k)) continue; this.put(n, x, 0, -s, side < 0 ? 0 : PI, 1, R.tints[Math.floor(hash(i, side + 9, k) * R.tints.length)]); } });
      D.over.forEach(R => { const i0 = Math.max(0, Math.floor((from - s0) / R.every) - 1); for (let i = i0; ; i++) { const s = s0 + i * R.every + (R.pick[0] === 'redBridge' ? 0 : R.every * .5); if (s > to || s > s1 - 8) break; if (s < 4 || (k && s < s0 + 8 && R.pick[0] !== 'redBridge')) continue; const n = R.pick[Math.floor(hash(seed, i, k + 3) * R.pick.length)]; if (n === 'redBridge') { const b = Math.ceil(s0 / 96) * 96 + i * 96; if (b < s1 - 20) this.put(n, 0, 0, -b, 0); } else this.put(n, 0, 0, -s, 0); } });
      if (s1 > from && s1 < to) { this.put('gateway' + ((k + 1) % 4 + 1), 0, 0, -s1, 0); for (const e of [-1, 1]) { this.pool('sakura').put(e * 6.6, 0, -s1 - 1, e < 0 ? 0 : PI, 1.25); this.pool('sakura').put(e * 10.5, 0, -s1 + 1.5, e < 0 ? 2 : 1, 1.5); } }
    }
  }
  bridgeNear(s) { const m = s % 96; return m > 90 || m < 24; }
  track(sim, bs, time) {
    const tr = sim.track, far = bs + 165;
    for (const it of tr.items) {
      if (it.s < bs - 16) continue; if (it.s > far) break; if (it.dead) continue; const p = posOf(it, bs), x = laneX(it.lane), z = -p, tint = TINT[it.kind] ? TINT[it.kind][Math.floor(it.v * TINT[it.kind].length)] : null;
      if (it.kind === 'plank') this.pool('plank').put(x, 0, z, 0, 1, null, 0, 0, it.h, 1);
      else if (it.kind === 'cat') { this.put('catBox', x, 0, z, 0); let sx = 1, sy = 1 + Math.sin(time * 2 + it.v * 9) * .03, y = .28, cx = x, cz = z - .4, ry = it.v > .5 ? .25 : -.25; if (it.stretch) { const t = sim.time - it.stretch; if (t < .7) { const k = Math.sin(t / .7 * PI); sx += k * .35; sy -= k * .2; } } if (it.hop) { const t = sim.time - it.hop, k = Math.min(1, t / .8), sd = it.lane > 0 ? 1 : -1; cx += sd * k * 3.6; cz -= k * 5; y = .28 * (1 - k) + Math.abs(Math.sin(t * 7)) * .8 * (t < 2 ? 1 : 0); ry = sd * -1.2; if (t > 3) continue; } this.pool('cat').put(cx, y, cz, ry, sx, null, 0, 0, sy, 1); }
      else { const n = it.kind === 'noren' && it.v > .5 ? 'norenPink' : it.kind; let y = 0; if (it.k.moving) y = Math.abs(Math.sin(time * 16 + it.v * 9)) * .025; this.put(n, x, y, z, 0, 1, tint); }
    }
    const pc = this.pool('coin'), cf = bs + 95; for (const c of tr.coins) { if (c.s < bs - 4) continue; if (c.s > cf) break; if (!c.got) pc.put(c.x, c.y, -c.s, time * 3 + c.s * .22, c.pull ? .8 : 1); }
    for (const q of tr.picks) { if (q.got || q.s < bs - 4 || q.s > far) continue; const n = { koi: 'koiUp', geta: 'getaUp', paw: 'pawUp', foil: 'foilUp', card: 'cardUp' }[q.type], y = q.y + Math.sin(time * 3 + q.s) * .12; this.pool(n).put(laneX(q.lane), y, -q.s, q.type === 'paw' ? Math.sin(time * 2) * .5 : time * 1.8, 1.25); this.glows.put(laneX(q.lane), y, -q.s, 3.2, q.type === 'card' ? '#F0C978' : '#F2A9B4'); }
  }
  home(open) { this.pool('homeWall').put(4.1, 0, 13.4); this.pool('homeBack').put(4.1, 0, 13.2); this.put('homeVend', 5.25, 0, 4.4, 0); this.pool('sakura').put(9.4, .4, 9.5, 0, 1.25); this.pool('sakura').put(8.6, 0, 2, PI, 1.05); this.pool('stoneLantern').put(4.6, 0, .9, 0, 1); if (!open) { this.pool('homeLantern').put(4.42, .78, 8.02); this.glows.put(4.42, 1.08, 8.02, 1.8, '#FFC985'); } }
  begin(glows) { this.glows = glows; glows.begin(); for (const n in this.pools) this.pools[n].begin(); }
  end() { for (const n in this.pools) this.pools[n].end(); this.glows.end(); }
  follow(cam, s) {
    this.groundMesh.material.uniforms.uZ.value = Math.round(cam.position.z / 1.6) * 1.6 + 2; this.townG.position.set(cam.position.x * .9 - 6, 1 - 38 * smooth(((s / L) % 4 + 4) % 4 / 3.2), cam.position.z - 236);
    const L0 = Math.max(0, s), k = Math.floor(L0 / L), f = L0 / L - k, w = 55 / L; this.setPalette((k % 4) + (f > 1 - w ? smooth((f - 1 + w) / w / 1) : 0));
  }
}
