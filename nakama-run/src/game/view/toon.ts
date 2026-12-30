// One cel shader for the whole world: three tones, fine ink outline, long planar shadow, mist, paper grain, foil.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false; // colours are authored as display values
const C = (h: string) => new THREE.Color(h), V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const U = {
  uTime: { value: 0 }, uCam: { value: V3(0, 0, 0) }, uBend: { value: new THREE.Vector2() }, uKey: { value: V3(-0.55, 0.62, 0.56) }, uCast: { value: V3(-0.62, 0.5, -0.5) },
  uLight: { value: C('#fff') }, uMid: { value: C('#ccc') }, uShade: { value: C('#888') }, uMist: { value: C('#fcc') }, uFog: { value: new THREE.Vector2(36, 125) },
  uGlow: { value: 1 }, uLift: { value: 0 }, uInkZ: { value: 1e4 }, uFoil: { value: 0 }, uShadowA: { value: 0.34 }, uRunZ: { value: 1e4 }, uAtlas: { value: null as THREE.Texture | null },
};
export const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}`;
export const BEND = `uniform vec3 uCam;uniform vec2 uBend;vec3 bend(vec3 p){float d=max(0.,uCam.z-p.z-5.);p.x+=uBend.x*d*d;p.y+=uBend.y*d*d;return p;}`;
export const FINISH = `uniform vec3 uMist;uniform vec2 uFog;uniform float uInkZ,uFoil,uTime;${NOISE}
vec3 finish(vec3 c,vec3 w,float dist,float ndv){
 if(uFoil>.001){float t=ndv*1.3+w.y*.16+w.z*.045+w.x*.08-uTime*.12;vec3 p=.5+.5*cos(6.283*(t+vec3(0.,.33,.67)));p=mix(vec3(dot(p,vec3(.333))),p,.42);c=mix(c,c*(.82+.2*p)+vec3(.17,.155,.16)*(.55+p*.75),uFoil*.8);}
 float s=uInkZ-w.z;if(s<4.){float e=s+fbm(w.xz*.7)*3.-1.6;float l=floor(dot(c,vec3(.3,.59,.11))*4.+fbm(w.xz*1.7+w.y*2.)*.9)/4.;c=mix(mix(vec3(.102),vec3(.984,.969,.953),clamp(l,0.,1.)),c,step(0.,e));}
 c=mix(c,uMist,smoothstep(uFog.x,uFog.y,dist)*.93);
 c=max(vec3(0.),mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.2));
 return c*(.968+.045*h21(gl_FragCoord.xy*.71)+.025*vn(gl_FragCoord.xy*.04));}`;
const RIG = `
#ifdef RIG
uniform mat4 uBones[RIG];attribute vec3 aSkin;
#endif
mat4 model(){
#ifdef RIG
 return uBones[int(aSkin.x+.5)]*(aSkin.z/255.)+uBones[int(aSkin.y+.5)]*(1.-aSkin.z/255.);
#elif defined(USE_INSTANCING)
 return modelMatrix*instanceMatrix;
#else
 return modelMatrix;
#endif
}`;
const vFill = `attribute vec3 aCol,aFx;attribute vec2 aUv;varying vec3 vC,vN,vW,vFx;varying vec2 vUv;varying float vD;${BEND}${RIG}
void main(){mat4 m=model();vec4 w=m*vec4(position,1.);vN=mat3(m)*normal;vC=aCol;vFx=aFx;vUv=aUv;
#ifdef USE_INSTANCING_COLOR
 vC=mix(aCol,aCol*instanceColor,aFx.x);
#endif
 vW=w.xyz;vec3 b=bend(w.xyz);vD=distance(b,uCam);gl_Position=projectionMatrix*viewMatrix*vec4(b,1.);}`;
// aFx.z: 1 textured, 2 textured with cut-out, 3 the face decal picked by uFace, 4 a badge decal picked by aFx.x (local 0-1 coordinates), 5 blossom and 6 leaf pattern tiled in world space. aFx.y: glow, negative = metal gloss
const fFill = `uniform vec3 uKey,uLight,uMid,uShade,uCam;uniform float uGlow,uLift,uKind,uRunZ,uFade;uniform vec2 uFace;uniform sampler2D uAtlas;varying vec3 vC,vN,vW,vFx;varying vec2 vUv;varying float vD;${FINISH}
void main(){
#ifndef FAR
 if(uKind>.9||(uKind<.01&&vD<3.6)){float k=uKind>.9?smoothstep(.8,2.4,vW.z-uRunZ)*.85:1.-smoothstep(1.8,3.6,vD);vec2 q=mod(gl_FragCoord.xy,4.);float b=fract(q.x*.5+q.y*.25+step(2.,q.x)*.125+mod(q.x+q.y,2.)*.4375+.03);if(b<k)discard;}
 if(uFade>.01){vec2 q=mod(gl_FragCoord.xy,4.);if(fract(q.x*.5+q.y*.25+step(2.,q.x)*.125+mod(q.x+q.y,2.)*.4375+.03)<uFade)discard;}
#endif
 vec3 n=normalize(vN),base=vC;if(vFx.z>4.5){vec2 q=vec2(vW.x+vW.z*.6,vW.y+vW.z*.3)*.7;float R=vFx.z<5.5?1.:0.;if(R<.5)q*=1.5;vec2 k=R>.5?vec2(.25):vec2(.125),o=R>.5?vec2(0.,.75):vec2(.25,.875);vec4 t=textureGrad(uAtlas,o+(.02+.96*fract(q))*k,dFdx(q)*k,dFdy(q)*k);base=base*mix(vec3(1.),t.rgb/(R>.5?vec3(.965,.725,.775):vec3(.54,.62,.29)),.9);}
 else if(vFx.z>2.5){vec2 q=vUv;if(q.x>.005&&q.x<.995&&q.y>.005&&q.y<.995){vec4 t=texture2D(uAtlas,vFx.z<3.5?vec2(q.x*.25+uFace.x,.75+uFace.y+q.y*.25):vFx.x<.5?vec2(.5+q.x*.2773,.5+q.y*.25):vec2(q.x*.125,.375+q.y*.125));base=mix(base,t.rgb,t.a);}}
 else if(vFx.z>.5){vec4 t=texture2D(uAtlas,vUv);if(vFx.z>1.5&&t.a<.5)discard;base=mix(base,t.rgb,t.a);}
 vec3 v=normalize(uCam-vW);float ndv=max(0.,dot(n,v)),l=dot(n,normalize(uKey)),a=smoothstep(.2,.48,l),b=smoothstep(-.42,-.06,l);
 vec3 tone=mix(uShade,mix(uMid,uLight,a),b);tone=mix(tone,vec3(1.),uLift*uKind)*(1.+.05*l);
 vec3 c=base*tone+smoothstep(.74,.8,1.-ndv)*step(-.1,l)*.08*uLight;
 if(vFx.y<0.){vec3 r=reflect(-v,n);c+=smoothstep(.62,.66,dot(r,normalize(uKey)))*.28*-vFx.y;}
 c=mix(c,base*(1.02+.06*sin(uTime*3.+vW.z)),clamp(max(vFx.y,0.)*mix(.4,1.,uGlow),0.,1.));
 gl_FragColor=vec4(finish(c,vW,vD,ndv),1.);}`;
const vLine = `attribute vec3 aSm;varying float vD;varying vec3 vW;uniform float uOut;${BEND}${RIG}
void main(){mat4 m=model();vec4 w=m*vec4(position,1.);vec3 n=normalize(mat3(m)*aSm),b=bend(w.xyz);float d=distance(b,uCam);b+=n*uOut*clamp(.5+d*.055,.6,2.6);vW=w.xyz;vD=d;gl_Position=projectionMatrix*viewMatrix*vec4(b,1.);}`;
const fLine = `uniform float uKind,uRunZ;varying float vD;varying vec3 vW;${FINISH}
void main(){if((uKind>.9&&vW.z-uRunZ>1.7)||(uKind<.01&&vD<3.))discard;gl_FragColor=vec4(mix(vec3(.102,.09,.095),uMist,smoothstep(uFog.x*.6,uFog.y*.8,vD)*.93),1.);}`;
const vShade = `uniform vec3 uCast;uniform float uGroundY;varying float vA;${BEND}${RIG}
void main(){vec4 w=model()*vec4(position,1.);vec3 s=normalize(uCast);float h=max(0.,w.y-uGroundY);w.xz-=s.xz/max(s.y,.3)*h;w.y=uGroundY+.03;vA=1.-smoothstep(1.2,7.,h);vec3 b=bend(w.xyz);vA*=1.-smoothstep(24.,80.,distance(b,uCam));gl_Position=projectionMatrix*viewMatrix*vec4(b,1.);}`;
const fShade = `uniform vec3 uShade;uniform float uShadowA;varying float vA;void main(){if(vA<.02)discard;gl_FragColor=vec4(uShade*.32,uShadowA*vA);}`;

export interface ToonSet { fill: THREE.ShaderMaterial; line: THREE.ShaderMaterial; shade: THREE.ShaderMaterial; bones: THREE.Matrix4[]; groundY: { value: number }; face: THREE.Vector2; fade: { value: number } }
/** kind: 0 scenery (fades when it would block the lens), .5 characters, 1 hazards (fade once passed) */
export function toonSet(o: { rig?: number; outline?: number; kind?: number; atlas?: THREE.Texture } = {}): ToonSet {
  const { rig = 0, outline = 0.018, kind = 0 } = o, defines: Record<string, number> = rig ? { RIG: rig } : {}, bones = Array.from({ length: rig }, () => new THREE.Matrix4()), rb: Record<string, THREE.IUniform> = rig ? { uBones: { value: bones } } : {}, groundY = { value: 0 }, fade = { value: 0 }, face = new THREE.Vector2(), k = { value: kind };
  const fill = new THREE.ShaderMaterial({ defines, vertexShader: vFill, fragmentShader: fFill, uniforms: { ...U, ...rb, uKind: k, uFade: fade, uFace: { value: face }, ...(o.atlas ? { uAtlas: { value: o.atlas } } : {}) } });
  const line = new THREE.ShaderMaterial({ defines, vertexShader: vLine, fragmentShader: fLine, side: THREE.BackSide, uniforms: { ...U, ...rb, uKind: k, uOut: { value: outline } } });
  const shade = new THREE.ShaderMaterial({ defines, vertexShader: vShade, fragmentShader: fShade, transparent: true, depthWrite: false, uniforms: { ...U, ...rb, uGroundY: groundY }, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp });
  return { fill, line, shade, bones, groundY, face, fade };
}
const O = new THREE.Object3D(), WHITE = new THREE.Color(1, 1, 1), TINTS = new Map<string, THREE.Color>(), MATS = new Map<string, ToonSet>(), FARS = new Map<number, THREE.ShaderMaterial>();
/** Where full models hand over to their distance versions, which have no outline or shadow. Set by the quality level. */
export const LOD = { near: 60, shadow: 60 };
interface Bank { mesh: THREE.InstancedMesh; col: THREE.InstancedBufferAttribute; n: number }
/** Every copy of one prop in the scene: fixed-size instance buffers refilled each frame, so nothing accumulates. */
export class Pool {
  readonly group = new THREE.Group(); private a: Bank; private b: Bank; private line: THREE.InstancedMesh | null = null; private shade: THREE.InstancedMesh | null = null; private shadeN = 0;
  constructor(readonly geo: THREE.BufferGeometry, private far: THREE.BufferGeometry, readonly cap: number, o: { outline?: number; shadow?: boolean; kind?: number; line?: boolean } = {}) {
    const { outline = 0.02, shadow = true, kind = 0, line = true } = o, key = `${outline}|${kind}`; let m = MATS.get(key); if (!m) MATS.set(key, (m = toonSet({ outline, kind }))); let f = FARS.get(kind); if (!f) FARS.set(kind, (f = toonSet({ kind }).fill), ); f.defines = { FAR: 1 };
    const bank = (g: THREE.BufferGeometry, mat: THREE.Material): Bank => { const mesh = new THREE.InstancedMesh(g, mat, cap), col = (mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3)); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); col.setUsage(THREE.DynamicDrawUsage); return { mesh, col, n: 0 }; };
    this.a = bank(geo, m.fill); this.b = bank(far, f); const twin = (mat: THREE.Material, order = 0) => { const x = new THREE.InstancedMesh(geo, mat, 1); x.instanceMatrix = this.a.mesh.instanceMatrix; x.renderOrder = order; return x; };
    if (line) this.line = twin(m.line); if (shadow) this.shade = twin(m.shade, 9); for (const x of [this.a.mesh, this.b.mesh, this.line, this.shade]) if (x) { x.frustumCulled = false; x.visible = false; this.group.add(x); }
  }
  get n() { return this.a.n + this.b.n; } get near() { return this.a.n; }
  begin() { this.a.n = this.b.n = this.shadeN = 0; }
  put(x: number, y: number, z: number, ry = 0, s = 1, tint = '', rx = 0, rz = 0, sy = s, sz = s) {
    const d = U.uCam.value.z - z, k = d < LOD.near ? this.a : this.b; if (k.n >= this.cap) return; const i = k.n++, M = k.mesh.instanceMatrix.array as Float32Array; O.position.set(x, y, z); O.rotation.set(rx, ry, rz, 'YXZ'); O.scale.set(s, sy, sz); O.updateMatrix(); O.matrix.toArray(M, i * 16); if (d < LOD.shadow) this.shadeN = k.n;
    let c = WHITE; if (tint) { let t = TINTS.get(tint); if (!t) TINTS.set(tint, (t = new THREE.Color(tint))); c = t; } c.toArray(k.col.array, i * 3);
  }
  end(shadows: boolean) {
    for (const k of [this.a, this.b]) { k.mesh.count = k.n; k.mesh.visible = k.n > 0; if (!k.n) continue; const m = k.mesh.instanceMatrix; m.clearUpdateRanges(); m.addUpdateRange(0, k.n * 16); m.needsUpdate = true; k.col.clearUpdateRanges(); k.col.addUpdateRange(0, k.n * 3); k.col.needsUpdate = true; }
    if (this.line) { this.line.count = this.a.n; this.line.visible = this.a.n > 0; } if (this.shade) { this.shade.count = shadows ? Math.min(this.a.n, this.shadeN) : 0; this.shade.visible = this.shade.count > 0; }
  }
  /** make every part drawable once, so the driver compiles and uploads it before it is needed */
  prime(on: boolean) { for (const x of [this.a.mesh, this.b.mesh, this.line, this.shade]) if (x) { x.count = on ? 1 : 0; x.visible = on; } }
  dispose() { this.geo.dispose(); this.far.dispose(); for (const x of [this.a.mesh, this.b.mesh, this.line, this.shade]) x?.dispose(); }
}
export function disposeMaterials() { for (const m of MATS.values()) { m.fill.dispose(); m.line.dispose(); m.shade.dispose(); } MATS.clear(); for (const f of FARS.values()) f.dispose(); FARS.clear(); }
export { THREE };
