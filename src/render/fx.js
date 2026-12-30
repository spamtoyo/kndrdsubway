// FX — drifting petals, bursts, link trails, lamp glows, the Sumi wave and the full-screen ink overlay.
import { THREE, U, BEND, FINISH, NOISE } from './toon.js';
import { COLORS as B } from '../data/brand.js';
import { T } from '../data/tuning.js';
const quad = (n) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; return g; };
const base = () => ({ uTime: U.uTime, uCam: U.uCam, uBend: U.uBend, uMist: U.uMist, uFog: U.uFog, uInkS: U.uInkS, uFoil: U.uFoil });
const PETALF = `float petal(vec2 p){p*=1.15;float r=length(p*vec2(1.7,1.));float notch=smoothstep(.12,.0,abs(p.x))*smoothstep(.3,.5,p.y);return step(r+notch*.25,.46);}`;

export class Petals {
  constructor(reduced) {
    const n = reduced ? T.petalsReduced : T.petals, g = quad(n), a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = Math.random(); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4));
    this.mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...base(), uRun: { value: new THREE.Vector3() }, uWake: { value: 0 }, uSize: { value: .13 } },
      vertexShader: `attribute vec4 aR;uniform float uTime,uWake,uSize;uniform vec3 uRun;varying vec2 vP;varying float vT,vD;varying vec3 vW;${BEND}
      void main(){vec3 box=vec3(26.,8.,44.);vec3 p=aR.xyz*box+vec3(uTime*(.5+aR.w*.6),-uTime*(.45+aR.x*.4),uTime*.3);p.x+=sin(uTime*1.1+aR.w*40.)*.5;vec3 o=vec3(uCam.x-13.,0.,uCam.z-40.);p=o+mod(p-o,box);
      vec3 d=p-uRun-vec3(0.,.8,1.);float k=exp(-dot(d*vec3(1.,1.,.55),d*vec3(1.,1.,.55))*.5)*uWake;p+=normalize(d+vec3(.001))*k*1.3+vec3(0.,k*.5,k*2.);
      float a=uTime*(1.4+aR.y*2.)+aR.w*30.;vec2 q=position.xy*uSize*(.7+aR.z*.7);vec3 e=vec3(q.x*cos(a),q.y*cos(a*.7)+q.x*sin(a)*.6,q.y*sin(a*.7));vP=position.xy;vT=aR.w;p+=e;vW=p;vec3 b=bend(p);vD=distance(b,uCam);gl_Position=projectionMatrix*viewMatrix*vec4(b,1.);}`,
      fragmentShader: `varying vec2 vP;varying float vT,vD;varying vec3 vW;${FINISH}${PETALF}void main(){if(petal(vP)<.5)discard;vec3 c=mix(vec3(.91,.54,.6),vec3(.97,.82,.85),vT);gl_FragColor=vec4(finish(c,vW,vD,.5),1.);}` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false;
  }
}
export class Burst { // CPU-pooled petals and sparks
  constructor(n = 260) { this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ l: 0 })); const g = this.g = quad(n); g.setAttribute('aP', this.aP = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('aC', this.aC = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: base(), vertexShader: `attribute vec4 aP,aC;varying vec2 vP;varying vec3 vC;${BEND}void main(){vP=position.xy;vC=aC.rgb;float a=aC.a;vec2 q=position.xy*aP.w;vec3 e=vec3(q.x*cos(a),q.y,q.x*sin(a));e.xy=mat2(cos(a*.6),-sin(a*.6),sin(a*.6),cos(a*.6))*e.xy;gl_Position=projectionMatrix*viewMatrix*vec4(bend(aP.xyz+e),1.);}`, fragmentShader: `varying vec2 vP;varying vec3 vC;${PETALF}void main(){if(petal(vP)<.5)discard;gl_FragColor=vec4(vC,1.);}` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.c = {}; }
  emit(x, y, z, n, { colors = [B.sakura, B['sakura-light'], B.cream], speed = 4, size = .2, up = 2, life = .9, vz = 0, spread = .5 } = {}) { for (let k = 0; k < n; k++) { const p = this.p[this.i = (this.i + 1) % this.n], a = Math.random() * 6.28, e = Math.random() * 2 - 1, s = speed * (.4 + Math.random() * .6), h = colors[k % colors.length]; Object.assign(p, { x: x + (Math.random() - .5) * spread, y: y + (Math.random() - .5) * spread, z: z + (Math.random() - .5) * spread, vx: Math.cos(a) * s, vy: e * s + up, vz: Math.sin(a) * s + vz, l: life * (.6 + Math.random() * .4), L: life, s: size * (.6 + Math.random() * .7), a: a * 3, c: this.c[h] || (this.c[h] = new THREE.Color(h)) }); } }
  update(dt) { let j = 0; const P = this.aP.array, C = this.aC.array; for (const p of this.p) { if (p.l <= 0) continue; p.l -= dt; const d = Math.exp(-2.2 * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - 4 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += dt * 7; const k = j++ * 4; P[k] = p.x; P[k + 1] = Math.max(.05, p.y); P[k + 2] = p.z; P[k + 3] = p.s * Math.min(1, p.l * 4); C[k] = p.c.r; C[k + 1] = p.c.g; C[k + 2] = p.c.b; C[k + 3] = p.a; } this.g.instanceCount = j; this.mesh.visible = j > 0; this.aP.needsUpdate = this.aC.needsUpdate = true; }
}
export class Glows { // soft additive halos, view-aligned
  constructor(n = 160) { this.n = n; this.i = 0; const g = this.g = quad(n); g.setAttribute('aP', this.aP = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('aC', this.aC = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...base(), uGlow: U.uGlow }, vertexShader: `attribute vec4 aP;attribute vec3 aC;varying vec2 vP;varying vec3 vC;varying float vD;${BEND}void main(){vP=position.xy*2.;vC=aC;vec3 b=bend(aP.xyz);vD=distance(b,uCam);vec4 v=viewMatrix*vec4(b,1.);v.xy+=position.xy*aP.w;v.z+=.3;gl_Position=projectionMatrix*v;}`, fragmentShader: `uniform float uGlow;uniform vec2 uFog;varying vec2 vP;varying vec3 vC;varying float vD;void main(){float r=length(vP);float a=pow(max(0.,1.-r),2.2);gl_FragColor=vec4(vC*a*uGlow*.5*(1.-smoothstep(uFog.x*1.5,uFog.y,vD)),1.);}` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.c = {}; }
  begin() { this.i = 0; } put(x, y, z, r, hex) { if (this.i >= this.n) return; const i = this.i++, c = this.c[hex] || (this.c[hex] = new THREE.Color(hex)); this.aP.setXYZW(i, x, y, z, r); this.aC.setXYZ(i, c.r, c.g, c.b); }
  end() { this.g.instanceCount = this.i; this.mesh.visible = this.i > 0; this.aP.needsUpdate = this.aC.needsUpdate = true; }
}
export class Trails { // three tapering speed lines behind each runner
  constructor() { const n = 6, g = quad(n); g.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array([0, 1, 2, 3, 4, 5]), 1)); this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...base(), uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uK: { value: 0 } },
      vertexShader: `attribute float aI;uniform vec3 uA,uB;uniform float uTime,uK;varying float vT,vI;${BEND}void main(){vec3 o=aI<2.5?uA:uB;float k=mod(aI,3.);float t=position.y+.5;vT=t;vI=k;float len=(4.2-k*.7)*uK;vec3 p=o+vec3((k-1.)*.2,.45+k*.38+sin(uTime*14.+k*2.+t*5.)*.05*t,.35+t*len);p.x+=position.x*(.15*(1.-t));p.y+=position.x*(.1*(1.-t));gl_Position=projectionMatrix*viewMatrix*vec4(bend(p),1.);}`, fragmentShader: `varying float vT,vI;uniform float uK;void main(){vec3 c=vI<.5?vec3(.984,.969,.953):vI<1.5?vec3(.91,.54,.6):vec3(.97,.8,.83);gl_FragColor=vec4(c,(1.-vT)*.9*uK);}` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; }
}
export class Sumi { // glossy ink wave, low in the middle and high at the edges, with a bristle crest
  constructor() { const g = new THREE.PlaneGeometry(1, 1, 90, 22); this.mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...base(), uZ: { value: 0 }, uH: { value: 1 } },
      vertexShader: `uniform float uTime,uZ,uH;varying vec2 vU;varying vec3 vW,vN2;${NOISE}${BEND}
      vec3 wave(vec2 u){float x=(u.x-.5)*22.;float e=pow(min(1.,abs(x)/8.),1.5);float n=vn(vec2(x*.55,uTime*1.3)),m=vn(vec2(x*1.6+9.,uTime*2.1));float h=(.5+e*3.6+n*.95+m*.4)*uH;float v=u.y;float c=v*v*(1.1+n*1.1);
        return vec3(x,h*sin(min(1.,v*1.06)*1.5708)-.05+sin(v*9.-uTime*5.+x)*.05,uZ+ (1.-v)*(-1.5-n*1.6-m*.8)+.5-c*.7 + sin(x*.8+uTime)*.25);}
      void main(){vU=uv;vec3 p=wave(uv);vec3 a=wave(uv+vec2(.012,0.))-p,b=wave(uv+vec2(0.,.04))-p;vN2=normalize(cross(a,b));vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(bend(p),1.);}`,
      fragmentShader: `uniform float uTime;uniform vec3 uCam;varying vec2 vU;varying vec3 vW,vN2;${NOISE}
      void main(){float br=vn(vec2(vU.x*260.,vU.y*3.-uTime*.8))*.6+vn(vec2(vU.x*70.,uTime))*.4;if(vU.y>.8+br*.3)discard;float fr=vn(vec2(vU.x*120.,3.))*.09;if(vU.y<fr*.8)discard;
      vec3 n=normalize(vN2);vec3 v=normalize(uCam-vW);if(dot(n,v)<0.)n=-n;float fl=fbm(vec2(vU.x*26.,vU.y*3.2+uTime*1.1));vec3 r=reflect(-v,normalize(n+vec3((fl-.5)*.9,0.,0.)));
      float s=smoothstep(.62,.66,r.y)*step(.5,fl);float s2=smoothstep(.46,.5,fl)*smoothstep(.55,.51,fl)*step(.2,vU.y);vec3 c=vec3(.085,.08,.088)+vec3(.09,.075,.085)*step(.35,r.y);c=mix(c,vec3(.93,.88,.87),s*.85);c=mix(c,vec3(.5,.42,.45),s2*.32*(1.-s));c+=step(.7,vU.y)*step(.62,br)*.12;gl_FragColor=vec4(c,1.);}` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; }
}
export class Overlay { // full-screen: ink flooding the edges, link speed lines, impact flash
  constructor() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.mat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uTime: U.uTime, uFlood: { value: 0 }, uLines: { value: 0 }, uAsp: { value: 1 }, uFlash: { value: 0 } },
      vertexShader: `varying vec2 vU;void main(){vU=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `uniform float uTime,uFlood,uLines,uAsp,uFlash;varying vec2 vU;${NOISE}
      void main(){vec2 p=vU*vec2(min(uAsp,1.4),1./max(min(1.,uAsp),.62)*.85);float a=atan(p.y,p.x),r=length(p);vec4 c=vec4(0.);
      if(uLines>.01){float k=vn(vec2(a*34.,floor(uTime*18.)*3.1));float l=smoothstep(.74,.8,k)*smoothstep(.72,1.35,r)*uLines;c=vec4(mix(vec3(.984,.969,.953),vec3(.97,.8,.83),step(.88,k)),l*.55);}
      if(uFlood>.001){vec2 q=vec2(cos(a),sin(a));float n=fbm(q*3.2+uTime*.12)*.5+vn(q*15.+3.)*.09+vn(q*90.)*.035;float e=1.62-uFlood*1.28+n*.55-.2;float m=smoothstep(e-.015,e+.015,r);float g=smoothstep(.0,.012,abs(r-e-.055-n*.05)-.003);vec3 ik=mix(vec3(.5,.45,.46),vec3(.085,.08,.088),g);ik=mix(ik,vec3(.085,.08,.088),step(e+.2,r));c=mix(c,vec4(ik,1.),m*.985);}
      c=mix(c,vec4(.984,.969,.953,1.),uFlash);if(c.a<.004)discard;gl_FragColor=c;}` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 100; }
}
