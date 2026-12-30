// TOON — one shader family for the whole world: 3-tone cel light, ink outline, planar long shadow,
// pale mist, washi grain, foil sheen and the ink wash the Sumi leaves behind.
import * as THREE from '../../vendor/three.module.js';
THREE.ColorManagement.enabled = false; // every colour in the game is an authored display value
const col = h => new THREE.Color(h);
export const U = {
  uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uBend: { value: new THREE.Vector2() },
  uSun: { value: new THREE.Vector3(-0.5, 0.5, -0.6) }, uLight: { value: col('#fff') }, uMid: { value: col('#ccc') }, uShade: { value: col('#888') },
  uMist: { value: col('#fdd') }, uFog: { value: new THREE.Vector2(30, 150) }, uGlow: { value: 1 }, uLift: { value: 0 },
  uInkS: { value: -1e4 }, uFoil: { value: 0 }, uAtlas: { value: null }, uRunZ: { value: 1e4 }, uShadowA: { value: 0.3 },
};
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}`;
export const BEND = `uniform vec3 uCam;uniform vec2 uBend;
vec3 bend(vec3 p){float d=max(0.,uCam.z-p.z-6.);p.x+=uBend.x*d*d;p.y+=uBend.y*d*d;return p;}`;
// Everything after a surface colour is decided: foil, ink wash, mist, grain.
export const FINISH = `uniform vec3 uMist;uniform vec2 uFog;uniform float uInkS,uFoil,uTime;${NOISE}
vec3 finish(vec3 c,vec3 w,float dist,float ndv){
  if(uFoil>.001){float t=ndv*1.3+w.y*.16+w.z*.045+w.x*.08-uTime*.12;vec3 p=.5+.5*cos(6.283*(t+vec3(0.,.33,.67)));p=mix(vec3(dot(p,vec3(.333))),p,.42);float band=smoothstep(.965,1.,sin(w.z*.33+w.x*.25+w.y*.55-uTime*2.6));c=mix(c,c*(.8+.2*p)+vec3(.17,.155,.16)*(.55+p*.75)+band*.2,uFoil*.85);}
  float s=-w.z-uInkS;
  if(s<6.){float n=fbm(w.xz*.55+w.y*.4)*5.;float e=s+n-2.5;float l=dot(c,vec3(.3,.59,.11));l=floor(l*4.+fbm(w.xz*1.7+w.y*2.)*.9)/4.;vec3 k=mix(vec3(.102),vec3(.984,.969,.953),clamp(l*1.05,0.,1.));
    c=mix(k,c,step(0.,e));c=mix(vec3(.07),c,smoothstep(0.,.12,abs(e-.25)-.28));}
  c=mix(c,uMist,smoothstep(uFog.x,uFog.y,dist)*.94);
  c*=.972+.05*h21(gl_FragCoord.xy*.71)*.6+.03*vn(gl_FragCoord.xy*.035);
  return c;}`;
const RIG = `
#ifdef RIG
uniform mat4 uBones[RIG];attribute float aBone;
#endif
mat4 model(){
#ifdef RIG
  return uBones[int(aBone+.5)];
#elif defined(USE_INSTANCING)
  return modelMatrix*instanceMatrix;
#else
  return modelMatrix;
#endif
}`;
const vFill = `attribute vec3 aCol;attribute vec3 aFx;attribute vec2 aUv;uniform vec2 uFace;varying vec3 vC,vN,vW,vFx;varying vec2 vUv;varying float vD;${BEND}${RIG}
void main(){mat4 m=model();vec4 w=m*vec4(position,1.);vN=mat3(m)*normal;vC=aCol;vFx=aFx;vUv=aUv+(aFx.z>1.5?uFace:vec2(0.));
#ifdef USE_INSTANCING_COLOR
 vC=mix(aCol,aCol*instanceColor,aFx.x);
#endif
 vW=w.xyz;vec3 b=bend(w.xyz);vD=distance(b,uCam);gl_Position=projectionMatrix*viewMatrix*vec4(b,1.);}`;
const fFill = `uniform vec3 uSun,uLight,uMid,uShade;uniform vec3 uCam;uniform float uGlow,uLift,uOwnLift,uFade,uRunZ;uniform sampler2D uAtlas;varying vec3 vC,vN,vW,vFx;varying vec2 vUv;varying float vD;${FINISH}
void main(){
 if(uOwnLift>.95||(uOwnLift<.01&&vD<4.5)){float k=uOwnLift>.95?smoothstep(.7,2.4,vW.z-uRunZ)*.86:1.-smoothstep(2.4,4.5,vD);vec2 q=mod(gl_FragCoord.xy,4.);float b=fract((q.x*.5+q.y*.25+step(2.,q.x)*.125+mod(q.x+q.y,2.)*.4375)+.03);if(b<k)discard;} // things you have passed turn to mesh
 vec3 n=normalize(vN);vec3 base=vC;float glow=vFx.y;
 if(vFx.z>.5){vec4 t=texture2D(uAtlas,vUv);if(vFx.z>1.5&&t.a<.5)discard;base=mix(base,t.rgb,t.a);}
 vec3 v=normalize(uCam-vW);float ndv=max(0.,dot(n,v));
 float l=dot(n,normalize(uSun));float a=smoothstep(.38,.42,l),b=smoothstep(-.16,-.12,l);
 vec3 tone=mix(uShade,mix(uMid,uLight,a),b);
 tone=mix(tone,vec3(1.),uLift*uOwnLift);
 float rim=smoothstep(.72,.78,1.-ndv)*step(-.1,l);
 vec3 c=base*tone+rim*.09*uLight;
 c=mix(c,base*(1.02+.1*sin(uTime*3.+vW.z)),clamp(glow*mix(.35,1.,uGlow),0.,1.));
 gl_FragColor=vec4(finish(c,vW,vD,ndv),1.);
}`;
const vLine = `attribute vec3 aSm;varying float vD;varying vec3 vW;uniform float uOut;${BEND}${RIG}
void main(){mat4 m=model();vec4 w=m*vec4(position,1.);vec3 n=normalize(mat3(m)*aSm);vec3 b=bend(w.xyz);float d=distance(b,uCam);b+=n*uOut*clamp(.45+d*.055,.5,2.6);vW=w.xyz;vD=d;gl_Position=projectionMatrix*viewMatrix*vec4(b,1.);}`;
const fLine = `uniform float uOwnLift,uRunZ;varying float vD;varying vec3 vW;${FINISH}
void main(){if((uOwnLift>.95&&vW.z-uRunZ>1.7)||(uOwnLift<.01&&vD<3.6))discard;vec3 c=mix(vec3(.102),uMist,smoothstep(uFog.x*.6,uFog.y*.8,vD)*.94);gl_FragColor=vec4(c,1.);}`;
const vShade = `uniform vec3 uSun;uniform float uGroundY;varying float vA;varying vec3 vW;${BEND}${RIG}
void main(){vec4 w=model()*vec4(position,1.);vec3 s=normalize(uSun);float h=max(0.,w.y-uGroundY);vec2 k=s.xz/max(s.y,.24);w.xz-=k*h;w.y=uGroundY+.035;vA=1.-smoothstep(1.5,9.,h);vec3 b=bend(w.xyz);vA*=1.-smoothstep(25.,90.,distance(b,uCam));vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*vec4(b,1.);}`;
const fShade = `uniform vec3 uShade;uniform float uShadowA;varying float vA;void main(){if(vA<.02)discard;gl_FragColor=vec4(uShade*.42,uShadowA*vA);}`;

const shared = keys => Object.fromEntries(keys.map(k => [k, U[k]]));
export function toonSet({ rig = 0, outline = 0.018, lift = 0, atlas = null } = {}) {
  const defines = rig ? { RIG: rig } : {}, bones = rig ? { uBones: { value: Array.from({ length: rig }, () => new THREE.Matrix4()) } } : {}, gy = { value: 0 };
  const base = shared(Object.keys(U));
  const fill = new THREE.ShaderMaterial({ defines, vertexShader: vFill, fragmentShader: fFill, uniforms: { ...base, ...bones, uOwnLift: { value: lift }, uFade: { value: 0 }, uFace: { value: new THREE.Vector2() }, ...(atlas ? { uAtlas: { value: atlas } } : {}) } });
  const line = new THREE.ShaderMaterial({ defines, vertexShader: vLine, fragmentShader: fLine, side: THREE.BackSide, uniforms: { ...base, ...bones, uOut: { value: outline }, uOwnLift: { value: lift } } });
  const shade = new THREE.ShaderMaterial({ defines, vertexShader: vShade, fragmentShader: fShade, transparent: true, depthWrite: false, uniforms: { ...base, ...bones, uGroundY: gy },
    stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp });
  return { fill, line, shade, bones: bones.uBones?.value, groundY: gy };
}

// A pool of one prop: fill + outline + shadow share the same instance buffer.
export class Pool {
  constructor(geo, cap, { outline = 0.018, shadow = true, lift = 0, line = true } = {}) {
    const key = outline + '|' + lift; const mats = Pool.mats[key] || (Pool.mats[key] = toonSet({ outline, lift }));
    this.cap = cap; this.n = 0; this.group = new THREE.Group();
    this.main = new THREE.InstancedMesh(geo, mats.fill, cap); this.main.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
    this.meshes = [this.main];
    if (line) { const m = new THREE.InstancedMesh(geo, mats.line, 1); m.instanceMatrix = this.main.instanceMatrix; this.meshes.push(m); }
    if (shadow) { const m = new THREE.InstancedMesh(geo, mats.shade, 1); m.instanceMatrix = this.main.instanceMatrix; m.renderOrder = 1; this.meshes.push(m); }
    this.main.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.main.instanceColor.setUsage(THREE.DynamicDrawUsage);
    for (const m of this.meshes) { m.frustumCulled = false; this.group.add(m); }
  }
  begin() { this.n = this.near = 0; }
  put(x, y, z, ry = 0, s = 1, tint = null, rx = 0, rz = 0, sy = s, sz = s) {
    if (this.n >= this.cap) return; const i = this.n++, o = Pool.o; o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.set(s, sy, sz); o.updateMatrix(); o.matrix.toArray(this.main.instanceMatrix.array, i * 16);
    const c = tint ? (Pool.c[tint] || (Pool.c[tint] = new THREE.Color(tint))) : Pool.white; c.toArray(this.main.instanceColor.array, i * 3);
    if (z > U.uCam.value.z - 92) { const j = this.near++; if (j !== i) this.swap(i, j); } // near ones first: only they cast shadows
  }
  swap(i, j) { for (const [a, k] of [[this.main.instanceMatrix.array, 16], [this.main.instanceColor.array, 3]]) for (let q = 0; q < k; q++) { const t = a[i * k + q]; a[i * k + q] = a[j * k + q]; a[j * k + q] = t; } }
  end() { for (const m of this.meshes) { m.count = m.renderOrder === 1 ? this.near : this.n; m.visible = m.count > 0; } if (this.n) { const a = this.main.instanceMatrix, c = this.main.instanceColor; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 16); a.needsUpdate = true; c.clearUpdateRanges(); c.addUpdateRange(0, this.n * 3); c.needsUpdate = true; } }
}
Pool.mats = {}; Pool.o = new THREE.Object3D(); Pool.c = {}; Pool.white = new THREE.Color(1, 1, 1);
export { THREE, NOISE };
