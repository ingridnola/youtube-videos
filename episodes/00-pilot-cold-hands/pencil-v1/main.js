// Cold Hands · Colored-Pencil Science Illustration — one timeline for the whole 48 s film.
// Engine adapted from the Lemo-Opuscar colored-pencil demo (MIT); the world, shots and story are this film's own.
// three.js builds the world (skin surface, skin layers in cutaway, vessels, fat lobules, blood cells);
// four G-buffer passes (albedo+id / light+depth+normal / hatch direction / anchor+reveal time) are re-drawn
// by a post shader as layered colored-pencil hatching on a paper tooth.
// Anti-swim rule: hatching, tooth-in-pigment and contour wobble are computed in "anchor" coordinates
// (each surface point projected through a fixed reference camera; the camera only translates inside a shot),
// so strokes stick to the things they draw. Only the contour wobble boils: a new drawing every 2 frames, 3 drawings cycled.
// Things are "drawn in" over time: every surface has a reveal time (arev); the post pass builds the four pencil
// layers up stroke by stroke after it, so the cutaway gets coloured in as the camera sinks.
import * as THREE from 'three';

const W = 1920, H = 1080, FPS = 24;
const SS = +(new URLSearchParams(location.search).get('ss') || 2);   // post runs at SS x, then a box downsample  // post runs at 2x, then a 2x2 box downsample
const FILM = 48.0;                          // the whole film; ?from=&to= renders an excerpt (build.sh)
const QS = new URLSearchParams(location.search);
const FROM = +(QS.get('from') || 0), TO = +(QS.get('to') || FILM);
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.autoClear = false;

// ---------------------------------------------------------------- random & noise (JS)
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function vn2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm1 = (x, s = 0) => { let r = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { r += a * (vn2(x * f, s + i * 7.3) - 0.5); f *= 2.1; a *= 0.5; } return r; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- geometry builder
class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.t = []; this.ao = []; this.r = []; this.i = []; this.rv = -100; }
  get vc() { return this.p.length / 3; }
  v(p, n, c, t, ao = 1, rv = this.rv) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c[0], c[1], c[2]); this.t.push(t.x, t.y, t.z); this.ao.push(ao); this.r.push(rv); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('acol', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('atan', new THREE.Float32BufferAttribute(this.t, 3));
    g.setAttribute('aao', new THREE.Float32BufferAttribute(this.ao, 1));
    g.setAttribute('arev', new THREE.Float32BufferAttribute(this.r, 1));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

// tube with per-point radius; rfn(i, angle) optional radius multiplier; cfn(i, k) colour
function tube(b, pts, rad, sides, cfn, rfn, aofn, rvfn) {
  const n = pts.length; if (n < 2) return;
  const base = b.vc;
  let T = pts[1].clone().sub(pts[0]).normalize();
  let N = Math.abs(T.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
  N.sub(T.clone().multiplyScalar(N.dot(T))).normalize();
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)];
    T = c.clone().sub(a).normalize();
    N.sub(T.clone().multiplyScalar(N.dot(T))).normalize();
    const B = T.clone().cross(N);
    for (let k = 0; k < sides; k++) {
      const ang = k / sides * Math.PI * 2;
      const d = N.clone().multiplyScalar(Math.cos(ang)).add(B.clone().multiplyScalar(Math.sin(ang)));
      const r = rad[i] * (rfn ? rfn(i, ang, d) : 1);
      b.v(pts[i].clone().add(d.clone().multiplyScalar(r)), d, cfn(i, k, d), T, aofn ? aofn(i, d) : 1, rvfn ? rvfn(i) : b.rv);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) {
    const k2 = (k + 1) % sides, a = base + i * sides + k, b1 = base + i * sides + k2, c = a + sides, d = b1 + sides;
    b.i.push(a, b1, c, b1, d, c);
  }
}
// append a three geometry with matrix + colour (fn of world pos & normal)
function append(b, geo, m, cfn, tan = UP, aofn) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pa = g.attributes.position, na = g.attributes.normal;
  const nm = new THREE.Matrix3().getNormalMatrix(m);
  const base = b.vc;
  for (let i = 0; i < pa.count; i++) {
    const p = V(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(m);
    const n = V(na.getX(i), na.getY(i), na.getZ(i)).applyMatrix3(nm).normalize();
    b.v(p, n, cfn(p, n), tan, aofn ? aofn(p, n) : 1);
    b.i.push(base + i);
  }
}
function chaikin(pts, rad, it = 1) {
  for (let r = 0; r < it; r++) {
    const P = [pts[0]], R = [rad[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      P.push(pts[i].clone().lerp(pts[i + 1], 0.25), pts[i].clone().lerp(pts[i + 1], 0.75));
      R.push(lerp(rad[i], rad[i + 1], 0.25), lerp(rad[i], rad[i + 1], 0.75));
    }
    P.push(pts[pts.length - 1]); R.push(rad[rad.length - 1]);
    pts = P; rad = R;
  }
  return [pts, rad];
}

// ---------------------------------------------------------------- materials
const SHARED = { uPass: { value: 0 }, uTime: { value: 0 }, uWindT: { value: 0 }, uRefVP: { value: new THREE.Matrix4() }, uOut: { value: new THREE.Vector2(W, H) } };
const VS = /* glsl */`
attribute vec3 acol; attribute vec3 atan; attribute float aao; attribute float arev;
uniform float uWind, uWindT;
varying vec3 vN, vW, vC, vT; varying float vZ, vAO, vRev;
void main(){
  vec4 wp = modelMatrix*vec4(position,1.0);
  if(uWind > 0.5 && wp.z > -9.0 && wp.y > 0.0){   // grass and flowers lean in the wind (time stepped at 12 drawings a second)
    float g = 0.7*sin(uWindT*1.7 + wp.x*0.9 + wp.z*0.6) + 0.3*sin(uWindT*2.9 + wp.x*2.3 - wp.z*1.1);
    wp.x += 0.10*wp.y*wp.y*(0.35 + g);
  }
  vW = wp.xyz; vN = normalize(mat3(modelMatrix)*normal); vC = acol; vT = normalize(mat3(modelMatrix)*atan); vAO = aao; vRev = arev;
  vec4 mv = viewMatrix*wp; vZ = -mv.z;
  gl_Position = projectionMatrix*mv;
}`;
const FS = /* glsl */`
uniform mat4 projectionMatrix;
uniform float uTip, uPass, uId, uKind, uDirMode, uAngle, uOutline, uDens, uAspect, uTime, uDisc, uRevMode, uRevT, uRevD;
uniform vec3 uColor; uniform mat4 uRefVP; uniform vec2 uOut;
varying vec3 vN, vW, vC, vT; varying float vZ, vAO, vRev;
float h31(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vn3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x), mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x), mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y), f.z); }
float fbm3(vec3 p){ float s=0.0, a=0.5; for(int i=0;i<4;i++){ s+=a*vn3(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return s; }
vec2 vor3(vec3 p){ vec3 i=floor(p), f=fract(p); float d1=9.0, d2=9.0; float id=0.0;
  for(int z=-1;z<=1;z++) for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec3 g=vec3(x,y,z); vec3 o=vec3(h31(i+g), h31(i+g+11.3), h31(i+g+27.1));
    float d=length(g+o-f); if(d<d1){ d2=d1; d1=d; id=h31(i+g+5.7);} else if(d<d2) d2=d; }
  return vec2(d2-d1, id); }
vec3 albedo(){
  vec3 c = uColor*vC;
  if(uKind==1.0){            // soil: clods, grit, faint banding
    float n = fbm3(vW*vec3(2.2,3.5,2.2));
    c *= 0.78+0.44*n;
    // round grains (sand, dark crumbs, grey grit) on the cut face
    for(int k=0;k<2;k++){
      float sc = k==0 ? 26.0 : 11.0;
      vec2 q = vW.xy*sc + vec2(vW.z*7.0, float(k)*17.0);
      vec2 ci = floor(q), cf = fract(q);
      float hh = h31(vec3(ci, float(k)*3.1));
      vec2 o = 0.32 + 0.36*vec2(h31(vec3(ci,5.0+float(k))), h31(vec3(ci,9.0+float(k))));
      float rr = (0.10 + 0.17*h31(vec3(ci,13.0)))*(k==0?1.0:0.8);
      vec2 dd = (cf - o)*vec2(1.0, 1.25);
      float m = 1.0 - smoothstep(rr*0.75, rr, length(dd));
      if(k==0){ if(hh>0.90) c = mix(c, vec3(0.86,0.72,0.50), 0.75*m); else if(hh<0.08) c = mix(c, c*0.5, m); }
      else if(hh>0.93) c = mix(c, vec3(0.64,0.62,0.60), 0.8*m);
    }
    c *= 0.92+0.08*sin(vW.y*26.0+n*7.0);
  } else if(uKind==2.0){     // bark ridges + moss
    float s = fbm3(vec3(vW.x*7.0, vW.y*0.9, vW.z*7.0));
    c *= 0.72+0.56*s;
    float m = fbm3(vW*2.6+4.0);
    if(m>0.56 && vW.y<1.4) c = mix(c, vec3(0.46,0.56,0.22), smoothstep(0.56,0.64,m)*0.8);
  } else if(uKind==3.0){     // foliage: leaf cells
    vec2 v = vor3(vW*6.5);
    c *= 0.78+0.42*v.y;
    c = mix(c, c*vec3(1.15,1.12,0.7), step(0.82, v.y)*0.6);
    c *= mix(0.62, 1.0, smoothstep(0.02, 0.14, v.x));
  } else if(uKind==4.0){     // ground surface
    c *= 0.82+0.36*fbm3(vW*vec3(1.4,1.0,2.5));
  } else if(uKind==7.0){     // soft tissue: mottled
    c *= 0.84+0.32*fbm3(vW*vec3(2.0,3.0,2.0));
  } else if(uKind==8.0){     // muscle: long fibres along x
    float f = fbm3(vec3(vW.x*0.8, vW.y*22.0, vW.z*3.0));
    c *= (0.78+0.4*f)*(0.93+0.07*sin(vW.y*60.0 + f*4.0));
  } else if(uKind==9.0){     // fat lobules: soft cells
    vec2 v = vor3(vW*14.0); c *= mix(0.86, 1.0, smoothstep(0.02, 0.12, v.x));
  } else if(uKind==5.0){     // stone: mottling + speckle
    c *= 0.85+0.3*fbm3(vW*9.0);
    if(h31(floor(vW*60.0))>0.94) c*=0.75;
  }
  return clamp(c, 0.0, 1.0);
}
float revealTime(){
  if(uRevMode < 0.5) return vRev;
  // a sweep across the cut face, left to right, with a ragged front
  float x = clamp((vW.x + 6.0)/14.0, 0.0, 1.0);
  return uRevT + uRevD*x + 0.10*(fbm3(vec3(vW.x*1.3, vW.y*2.0, 0.0)) - 0.5);
}
void main(){
  vec3 N = normalize(vN); if(!gl_FrontFacing) N = -N;
  vec3 vn = normalize((viewMatrix*vec4(N,0.0)).xyz);
  float rt = revealTime() + uTip*length(vn.xy);    // uTip: the middle of a root leads its edges → a rounded growing tip
  if(uDisc > 0.5 && uTime < rt) discard;          // not drawn yet: leave what is behind
  if(uPass > 2.5){                                 // pass 3: anchor (reference-camera pixel) + reveal time
    vec4 c = uRefVP*vec4(vW,1.0);
    vec2 px = (c.xy/c.w*0.5 + 0.5)*uOut;
    gl_FragColor = vec4(px, rt, 1.0); return;
  }
  if(uPass < 0.5){ gl_FragColor = vec4(albedo(), uId/255.0); return; }
  if(uPass < 1.5){
    vec3 L = normalize(vec3(-0.5,0.78,0.45));
    float d = dot(N,L);
    float l = 0.30 + 0.12*N.y + 0.66*smoothstep(-0.15, 0.85, d);
    if(uKind==3.0) l *= mix(0.62, 1.0, smoothstep(1.3, 3.4, vW.y));
    if(uKind==6.0) l = 1.0;           // mycelium: never shaded
    l *= vAO;
    gl_FragColor = vec4(clamp(l,0.0,1.0), vZ, vn.xy*0.5+0.5); return;
  }
  // pass 2: hatch direction (doubled angle), outline weight, density
  vec2 fx = vec2(cos(2.0*uAngle), sin(2.0*uAngle));
  vec2 dv = fx;
  if(uDirMode > 0.5 && uDirMode < 1.5){
    vec4 a = projectionMatrix*viewMatrix*vec4(vW,1.0);
    vec4 b = projectionMatrix*viewMatrix*vec4(vW+vT*0.05,1.0);
    vec2 s = (b.xy/b.w - a.xy/a.w)*vec2(uAspect,1.0);
    if(length(s) > 1e-6){ float an = atan(s.y, s.x); dv = vec2(cos(2.0*an), sin(2.0*an)); }
  } else if(uDirMode > 1.5){
    float k = clamp(length(vn.xy)*1.3, 0.0, 1.0);
    float an = atan(vn.y, vn.x) + 1.5708;
    dv = normalize(mix(fx, vec2(cos(2.0*an), sin(2.0*an)), k*0.75) + 1e-4);
  }
  gl_FragColor = vec4(dv*0.5+0.5, uOutline, uDens);
}`;
function mat({ id, kind = 0, color = [1, 1, 1], dir = 0, angle = 0.8, outline = 1, dens = 1, side = THREE.FrontSide, disc = 0, wind = 0, rev = null, tip = 0 }) {
  return new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: FS, side,
    uniforms: {
      uPass: SHARED.uPass, uTime: SHARED.uTime, uWindT: SHARED.uWindT, uRefVP: SHARED.uRefVP, uOut: SHARED.uOut,
      uDisc: { value: disc }, uWind: { value: wind }, uTip: { value: tip },
      uRevMode: { value: rev ? 1 : 0 }, uRevT: { value: rev ? rev[0] : 0 }, uRevD: { value: rev ? rev[1] : 0 },
      uId: { value: id }, uKind: { value: kind }, uDirMode: { value: dir },
      uAngle: { value: angle }, uOutline: { value: outline }, uDens: { value: dens },
      uAspect: { value: W / H }, uColor: { value: new THREE.Color(...color) },
    },
  });
}
// ids: 0 air · 2 skin surface · 3 hairs · 6 epidermis · 7 dermis · 8 fat · 9 muscle
//      11 vessels · 12 deep artery · 13 fat lobules · 21 capillaries · 22 the hero vessel (opened, in stages) · 24 blood cells
const scene = new THREE.Scene();
const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; scene.add(o); return o; };

// ================================================================ the film's timeline (seconds) — everything below reads it
const TL = {
  v: [0.6, 6.0, 10.6, 14.4, 18.6, 25.6, 32.8, 40.6],      // narration starts; lengths come from out/voice/dur.json
  irisOut: [4.4, 5.6], vessels: 5.9,                     // S1 magnifier closes onto the cell; S2 the cutaway coloured in
  push: [9.8, 11.4], heat: 11.0, muscleTag: 12.2,        // S3 muscle: heat drawn rising
  crane: [17.9, 19.4], fatTag: 19.7, hold: 20.6,         // S4 fat: the heat stops under it
  circle: 24.5, pop: 25.2, popEnd: 26.4,                 // S5 magnifier into the vessel
  squeeze: [28.7, 29.9], turn: 30.3,                     //    it narrows; the cell turns back
  irisIn: [32.3, 33.3], cold: 33.0, dataTag: 33.9,       // S6 back out: the cold edge, the hand data
  pull: [40.4, 44.4], heat2: 41.0, title: 42.2, end: 48.0,   // S7 the plate
};

// ---------------------------------------------------------------- the body edge in cutaway: epidermis, dermis, fat, muscle
const TOP = -0.006, X0 = -20, X1 = 20, ZB = -7;
const bEpi = x => -0.15 + 0.02 * fbm1(x * 1.3, 2);
const bDer = x => -1.15 + 0.12 * fbm1(x * 0.5, 5) + 0.03 * fbm1(x * 3, 6);
const bFat = x => -2.65 + 0.22 * fbm1(x * 0.35, 9) + 0.05 * fbm1(x * 2.5, 10);
const REV = { epi: [4.5, 0.8], der: [4.75, 1.0], fat: [5.2, 1.1], mus: [5.8, 1.2] };
const sweepX = x => clamp((x + 6) / 14, 0, 1);
function soilRev(x, y) {
  const r = y > bEpi(x) ? REV.epi : y > bDer(x) ? REV.der : y > bFat(x) ? REV.fat : REV.mus;
  return r[0] + r[1] * sweepX(x);
}
function layer(upper, lower, id, color, rev, kind, angle) {
  const sh = new THREE.Shape();
  const N = 320;
  for (let i = 0; i <= N; i++) { const x = lerp(X0, X1, i / N); i ? sh.lineTo(x, upper(x)) : sh.moveTo(x, upper(x)); }
  for (let i = N; i >= 0; i--) { const x = lerp(X0, X1, i / N); sh.lineTo(x, lower(x)); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: -ZB, bevelEnabled: false, steps: 1, curveSegments: 1 });
  g.translate(0, 0, ZB);
  const b = new Builder();
  append(b, g, new THREE.Matrix4(), () => [1, 1, 1], V(1, 0, 0));
  add(b.geo(), mat({ id, kind, color, dir: 0, angle, outline: 0.55, dens: 1.0, rev }));
}
layer(() => TOP, bEpi, 6, [0.86, 0.66, 0.55], REV.epi, 7, 0.2);
layer(bEpi, bDer, 7, [0.92, 0.66, 0.62], REV.der, 7, 0.75);
layer(bDer, bFat, 8, [0.98, 0.88, 0.60], REV.fat, 7, 0.95);
layer(bFat, () => -15, 9, [0.70, 0.27, 0.24], REV.mus, 8, 0.06);

// ---------------------------------------------------------------- the skin's surface, seen receding
{
  const g = new THREE.PlaneGeometry(90, 70, 180, 140); g.rotateX(-Math.PI / 2); g.translate(0, 0, -35);
  const pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i), z = pa.getZ(i);
    const far = ss((-z - 7) / 30);
    pa.setY(i, far * (0.9 + 1.2 * (vn2(x * 0.05, z * 0.05) - 0.3)) + 0.02 * vn2(x * 2, z * 2) * (1 - far));
  }
  g.computeVertexNormals();
  const b = new Builder();
  append(b, g, new THREE.Matrix4(), (p) => {
    const t = vn2(p.x * 0.18, p.z * 0.2);
    return [lerp(0.90, 0.95, t), lerp(0.72, 0.78, t), lerp(0.60, 0.66, t)];
  });
  add(b.geo(), mat({ id: 2, kind: 4, color: [1, 1, 1], dir: 0, angle: 0.15, outline: 0.6, dens: 0.9 }));
}

// ---------------------------------------------------------------- vessels: a deep artery, branches climbing towards the skin, capillary loops under it
const ROOT = { chains: [] };
const ROOT_V = 2.4;                           // vessels are drawn outward from the hero junction at ROOT_V units a second
const XJ = 0.6, YA = -3.45;                   // where the hero vessel leaves the artery
{
  const b = new Builder(), bThin = new Builder(), bA = new Builder();
  const zOf = (x, y, r) => 0.12 + 0.06 * (vn2(x * 0.9 + 3, y * 0.9) - 0.5) - r * 0.3;
  const STEP = 0.05;
  let R = mulberry(5);
  const red = (k) => [0.80 + 0.06 * k, 0.24 + 0.05 * k, 0.21 + 0.04 * k];
  const grow = (x, y, ang, r0, level, maxLen, d0) => {
    const pts = [V(x, y, zOf(x, y, r0))], rad = [r0], dist = [d0];
    let len = 0, curv = 0, r = r0, next = 0.25 + R() * 0.3;
    const gravity = [0.03, 0.02, 0.012, 0.008][level];
    while (len < maxLen) {
      curv = curv * 0.9 + (R() - 0.5) * 0.03 * (1 + level);
      ang += curv;
      let da = Math.PI / 2 - ang; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      ang += da * gravity * (0.6 + len / maxLen);
      x += Math.cos(ang) * STEP; y += Math.sin(ang) * STEP;
      if (y > -0.3) { y = -0.3; ang = Math.cos(ang) >= 0 ? 0.1 : Math.PI - 0.1; maxLen = Math.min(maxLen, len + 0.45); }
      if (y < -4.2) y = -4.2;
      if (x < -19.6 || x > 19.6) break;
      len += STEP;
      r = lerp(r0, 0.01, Math.pow(len / maxLen, 0.8));
      pts.push(V(x, y, zOf(x, y, r))); rad.push(r); dist.push(d0 + len);
      if (len > next && level < 3) {
        const br = r * (0.45 + R() * 0.25);
        if (br > 0.012) grow(x, y, ang + (R() < 0.5 ? 1 : -1) * (0.5 + R() * 0.7), br, level + 1, Math.min(maxLen - len + 0.4, maxLen * (0.35 + R() * 0.3)), d0 + len);
        next = len + [0.55, 0.45, 0.4][level] * (0.6 + R() * 0.9);
      }
    }
    if (pts.length < 2) return;
    const rvAt = i => TL.vessels + dist[i] / ROOT_V + level * 0.05;
    ROOT.chains.push({ pts, level, t0: rvAt(0), t1: rvAt(pts.length - 1) });
    const k = R(), sides = r0 > 0.03 ? 10 : 6;
    tube(r0 > 0.025 ? b : bThin, pts, rad, sides, () => red(k), null, (i, d) => 0.8 + 0.2 * clamp(d.y * 0.5 + 0.5 + d.z * 0.3, 0, 1), rvAt);
  };
  // the deep artery, drawn outward from the junction both ways
  for (const dir of [-1, 1]) {
    const P = [], Rr = [];
    for (let x = XJ; Math.abs(x - XJ) <= 20.5; x += dir * 0.08) { P.push(V(x, YA + 0.06 * fbm1(x * 0.3, 21), -0.05)); Rr.push(0.15); }
    tube(bA, P, Rr, 16, () => [0.74, 0.22, 0.2], (i, a) => 1 + 0.04 * Math.sin(a * 4 + i * 0.3), null, i => TL.vessels - 0.3 + Math.abs(P[i].x - XJ) / (ROOT_V * 1.6));
  }
  for (let x = -18.4; x < 18.5; x += 1.25 + R() * 0.6) {
    if (Math.abs(x - XJ) < 0.9 || (x > 2.4 && x < 4.9)) continue;   // the hero vessel and its close-up stay clear
    grow(x, YA + 0.1, Math.PI / 2 + (R() - 0.5) * 0.6, 0.065 + R() * 0.02, 0, 3.2 + R() * 0.8, Math.abs(x - XJ) / 1.6);
  }
  add(bA.geo(), mat({ id: 12, kind: 0, dir: 1, outline: 1.0, dens: 1.0 }));
  add(b.geo(), mat({ id: 11, kind: 0, dir: 1, outline: 1.0, dens: 1.0, disc: 1, tip: 0.16 }));
  add(bThin.geo(), mat({ id: 21, kind: 0, dir: 1, outline: 0.5, dens: 0.9, disc: 1 }));
}

// ---------------------------------------------------------------- the hero vessel: cut open like the rest of the plate, so the cells can be seen inside.
// It narrows near the skin in stages (drawn on twos), so the body can turn the warm blood back.
const HERO = { stages: [] };
const ZH = 0.26, NARROW = [0.76, 0.84];
{
  const bez = (p0, p1, p2, p3, n) => { const P = []; for (let i = 0; i <= n; i++) { const u = i / n, a = 1 - u; P.push(V(a * a * a * p0.x + 3 * a * a * u * p1.x + 3 * a * u * u * p2.x + u * u * u * p3.x, a * a * a * p0.y + 3 * a * a * u * p1.y + 3 * a * u * u * p2.y + u * u * u * p3.y, ZH)); } return P; };
  const P = bez(V(XJ, YA + 0.05, 0), V(1.6, -3.0, 0), V(2.4, -1.6, 0), V(3.2, -0.42, 0), 140);
  const L2 = bez(V(3.2, -0.42, 0), V(3.6, -0.16, 0), V(4.3, -0.16, 0), V(4.65, -0.5, 0), 60);
  HERO.P = P.concat(L2.slice(1));
  const n = HERO.P.length;
  const RET = bez(V(4.65, -0.5, 0), V(4.95, -0.9, 0), V(5.1, -1.7, 0), V(5.6, -2.8, 0), 80).slice(1);   // the vein back down (the cells never go there)
  const PT = HERO.P.concat(RET), nt = PT.length;
  const baseR = i => i < n ? lerp(0.085, 0.055, i / (n - 1)) : lerp(0.055, 0.07, (i - n) / (nt - n));
  for (let s = 0; s < 5; s++) {
    const b = new Builder(), segs = 12;
    const squeeze = i => { const u = Math.min(1, i / (n - 1)); return lerp(1, 0.28, (s / 4) * ss((u - NARROW[0]) / (NARROW[1] - NARROW[0]))); };
    const base = b.vc;
    for (let i = 0; i < nt; i++) {
      const a = PT[Math.max(0, i - 1)], c = PT[Math.min(nt - 1, i + 1)];
      const T = c.clone().sub(a).normalize(), S = V(-T.y, T.x, 0);
      const r = baseR(i) * squeeze(i);
      for (let k = 0; k <= segs; k++) {                       // a trough: the back half of the tube, open to the viewer
        const ang = Math.PI * k / segs, d = S.clone().multiplyScalar(Math.cos(ang)).add(V(0, 0, -Math.sin(ang)));
        const v = 0.92 + 0.12 * vn2(i * 0.3, k * 0.7);
        b.v(PT[i].clone().addScaledVector(d, r), d.clone().negate(), [0.93 * v, 0.52 * v, 0.47 * v], T, 0.75 + 0.25 * Math.sin(ang), -100);
      }
    }
    for (let i = 0; i < nt - 1; i++) for (let k = 0; k < segs; k++) { const a = base + i * (segs + 1) + k, c = a + segs + 1; b.i.push(a, a + 1, c, a + 1, c + 1, c); }
    const m = add(b.geo(), mat({ id: 22, kind: 0, dir: 1, outline: 1.0, dens: 1.0, side: THREE.DoubleSide }));
    m.userData.stage = s; HERO.stages.push(m);
  }
}
const stageAt = t => t < TL.squeeze[0] ? 0 : Math.min(4, 1 + Math.floor((t - TL.squeeze[0]) / (TL.squeeze[1] - TL.squeeze[0]) * 4));

// ---------------------------------------------------------------- the blood cells: one leads (the story follows it), three follow
const pathAt = (P, u) => { const f = clamp(u, 0, 1) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)); return P[i].clone().lerp(P[i + 1], f - i); };
function leadU(t) {
  if (t < TL.irisOut[1]) return lerp(0.10, 0.40, t / TL.irisOut[1]);
  if (t < TL.popEnd) return lerp(0.40, 0.58, (t - TL.irisOut[1]) / (TL.popEnd - TL.irisOut[1]));
  if (t < TL.turn) { const k = clamp((t - TL.popEnd) / (TL.turn - TL.popEnd), 0, 1); return 0.58 + 0.17 * (1 - (1 - k) * (1 - k)); }
  const k = clamp((t - TL.turn) / (TL.end - TL.turn), 0, 1); return 0.75 - 0.5 * Math.pow(k, 0.85);
}
const CELLS = [];
{
  for (let i = 0; i < 4; i++) {
    const b = new Builder(), g = new THREE.SphereGeometry(0.036, 22, 14);
    append(b, g, new THREE.Matrix4().makeScale(1.3, 1.3, 0.5), (p, n) => Math.abs(n.z) > 0.8 ? [0.68, 0.13, 0.13] : [0.86, 0.22, 0.19]);
    const m = add(b.geo(), mat({ id: 24, kind: 0, dir: 2, angle: 0.6, outline: 1.0, dens: 1.0 }));
    m.userData.grain = 1; CELLS.push({ m, du: [0, 0.055, 0.11, 0.165][i], wob: i * 1.7 });
  }
}
function placeCells(t) {
  const u0 = leadU(t);
  for (const c of CELLS) {
    const u = u0 - c.du, p = pathAt(HERO.P, u);
    const q = pathAt(HERO.P, u + 0.01).sub(p);
    p.z = ZH - 0.01;
    c.m.position.copy(p);
    c.m.rotation.set(0, 0, Math.atan2(q.y, q.x) + 0.25 * Math.sin(t * 2 + c.wob));
    c.m.visible = u > 0.02;
    c.m.updateMatrixWorld();
  }
}

// ---------------------------------------------------------------- fat lobules: soft yellow cells packed in the fat layer
{
  const R = mulberry(77), b = new Builder();
  for (let i = 0; i < 1400; i++) {
    const x = lerp(-19, 19, R()), y0 = bDer(x) - 0.08, y1 = bFat(x) + 0.08;
    const y = lerp(y1, y0, R()), s = lerp(0.09, 0.17, R());
    const near = HERO.P.some(p => Math.hypot(p.x - x, p.y - y) < 0.16);
    if (near) continue;
    const g = new THREE.IcosahedronGeometry(1, 2), pa = g.attributes.position, sd = R() * 50;
    for (let k = 0; k < pa.count; k++) { const p = V(pa.getX(k), pa.getY(k), pa.getZ(k)); p.multiplyScalar(1 + 0.12 * (vn2(p.x * 1.8 + sd, p.y * 1.8 + p.z * 1.3) - 0.5)); pa.setXYZ(k, p.x, p.y, p.z); }
    g.computeVertexNormals();
    const tnt = R();
    b.rv = soilRev(x, y) + 0.18;
    append(b, g, new THREE.Matrix4().compose(V(x, y, -s * 0.35), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, R() * 3)), V(s * 1.15, s * 0.95, s)), () => [lerp(0.97, 1.0, tnt), lerp(0.86, 0.92, tnt), lerp(0.52, 0.64, tnt)]);
  }
  add(b.geo(), mat({ id: 13, kind: 9, dir: 2, angle: 0.7, outline: 0.8, dens: 1.0, disc: 1 }));
}

// ---------------------------------------------------------------- fine hairs on the skin, leaning in the cold air (on twos)
{
  const R = mulberry(123), b = new Builder();
  const hair = (x, z, h, lean, col) => {
    const w = 0.008 + R() * 0.006, segs = 4, base = b.vc;
    const nrm = V((R() - 0.5) * 0.6, 0.35, 1).normalize(), side = V(1, 0, 0);
    for (let i = 0; i <= segs; i++) {
      const s = i / segs, ww = w * (1 - s * 0.7);
      const c = V(x + lean * s * s * h, s * h - 0.01, z + 0.02 * s);
      b.v(c.clone().addScaledVector(side, -ww), nrm, col, V(lean * 2 * s, 1, 0).normalize(), 0.8 + 0.2 * s);
      b.v(c.clone().addScaledVector(side, ww), nrm, col, V(lean * 2 * s, 1, 0).normalize(), 0.8 + 0.2 * s);
    }
    for (let i = 0; i < segs; i++) { const a = base + i * 2; b.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  };
  for (let i = 0; i < 2600; i++) {
    const z = 0.1 - Math.pow(R(), 1.6) * 6, x = lerp(-19.5, 19.5, R()), t = R();
    hair(x, z, (0.12 + R() * 0.2) * (0.8 + 0.4 * ss((z + 1.2) / 1.3)), 0.25 + (R() - 0.3) * 0.5, [lerp(0.40, 0.55, t), lerp(0.28, 0.38, t), lerp(0.20, 0.28, t)]);
  }
  add(b.geo(), mat({ id: 3, kind: 0, dir: 1, outline: 0.75, dens: 1.0, side: THREE.DoubleSide, wind: 1 }));
}

// ---------------------------------------------------------------- overlay marks in coloured pencil: heat (amber) rising from muscle, cold (cobalt) in the air
const HEAT = [], COLD = [];
{
  const R = mulberry(606);
  for (let i = 0; i < 12; i++) {
    const x = -1.9 + i * 0.72 + (R() - 0.5) * 0.25, y0 = -4.35 + R() * 0.3, y1 = bFat(x) - 0.1;
    const P = []; for (let k = 0; k <= 24; k++) { const u = k / 24; P.push(V(x + 0.07 * Math.sin(u * 9 + i), lerp(y0, y1, u), 0.4)); }
    const dir = R() < 0.5 ? -1 : 1, hook = [];
    for (let k = 0; k <= 12; k++) { const u = k / 12; hook.push(V(P[24].x + dir * 0.3 * u, y1 - 0.02 + 0.06 * Math.sin(u * Math.PI), 0.4)); }
    HEAT.push({ P, hook, d: R() * 1.4, seed: 700 + i * 3 });
  }
  for (let i = 0; i < 7; i++) {
    const y = 0.32 + i * 0.15 + (R() - 0.5) * 0.06, x0 = -1.6 + R() * 1.4, L = 1.8 + R() * 1.6, P = [];
    for (let k = 0; k <= 30; k++) { const u = k / 30; P.push(V(x0 + L * u, y + 0.05 * Math.sin(u * 8 + i * 2), 0.25)); }
    COLD.push({ P, d: R() * 1.6, seed: 800 + i * 3 });
  }
}

// ---------------------------------------------------------------- G-buffer targets
const IW = W * SS, IH = H * SS;
const mkRT = (type, filter) => new THREE.WebGLRenderTarget(IW, IH, { type, minFilter: filter, magFilter: filter, depthBuffer: true, generateMipmaps: false });
const rtA = mkRT(THREE.HalfFloatType, THREE.NearestFilter), rtL = mkRT(THREE.HalfFloatType, THREE.NearestFilter), rtD = mkRT(THREE.HalfFloatType, THREE.NearestFilter);
const rtR = mkRT(THREE.FloatType, THREE.NearestFilter);      // anchor pixel (full float: values up to ~3000 px) + reveal time
const rtP1 = mkRT(THREE.UnsignedByteType, THREE.LinearFilter), rtP2 = mkRT(THREE.UnsignedByteType, THREE.LinearFilter), rtC = mkRT(THREE.UnsignedByteType, THREE.LinearFilter);
const camera = new THREE.PerspectiveCamera(34, W / H, 0.02, 400);
const refCam = new THREE.PerspectiveCamera(34, W / H, 0.02, 400);
const PITCH = -0.06;                          // fixed orientation everywhere: inside a shot the camera only translates (strokes stay anchored)
const CQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(PITCH, 0, 0, 'YXZ'));
const TANP = Math.tan(-PITCH);

// ---------------------------------------------------------------- shots
const SHOTS = [
  [0.0, 'S1', 'inside the magnifier: one warm blood cell travelling out'], [TL.irisOut[0], 'S2', 'the magnifier closes; the body edge in cutaway, coloured in'],
  [TL.push[0], 'S3', 'push to the muscle: heat drawn rising'], [TL.crane[0], 'S4', 'crane up to the fat: the heat held in'],
  [TL.pop, 'S5', 'magnifier into the vessel: it narrows, the cell turns back'], [TL.irisIn[0], 'S6', 'back out: the cold edge, the hand data'],
  [TL.pull[0], 'S7', 'the plate'], [TL.end, 'end', ''],
];
const keys = (K, t) => {                      // [t, x, y, z, ease]
  if (t <= K[0][0]) return V(K[0][1], K[0][2], K[0][3]);
  for (let i = 1; i < K.length; i++) { const a = K[i - 1], b = K[i]; if (t <= b[0]) { let k = (t - a[0]) / (b[0] - a[0]); if (b[4]) k = ease5(k); return V(lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)); } }
  const l = K[K.length - 1]; return V(l[1], l[2], l[3]);
};
const ease5 = k => k * k * k * (k * (k * 6 - 15) + 10);
const ZC = 2.56, DC = ZC - ZH, PXC = H / (2 * DC * Math.tan(17 * Math.PI / 180));   // close camera: 2.3 units from the hero plane
const camFor = (cx, cy, z = ZC) => V(cx, cy + (z - ZH) * TANP, z);                  // camera that centres world point (cx, cy) on the hero plane
// the wide shots: [t, centre x, centre y, camera z]
const KW = [[TL.irisOut[0], 2.2, -1.5, 8.6, 0], [TL.push[0], 2.0, -1.55, 9.4, 0], [TL.push[1], 1.8, -3.0, 6.4, 1], [TL.crane[0], 2.0, -3.0, 6.3, 0],
  [TL.crane[1], 2.4, -1.85, 6.3, 1], [TL.circle, 2.5, -1.8, 6.2, 0], [TL.pop + 1.2, 2.5, -1.8, 6.2, 0],
  [TL.irisIn[0], 2.9, -0.75, 6.6, 0], [TL.pull[0], 2.8, -0.72, 6.9, 0], [TL.pull[1], 1.7, -0.6, 12.0, 1], [TL.end, 1.7, -0.6, 12.3, 0]];
const wideAt = t => { const c = keys(KW, t); return camFor(c.x, c.y, c.z); };
const REF1 = camFor(2.0, -1.6, 8.0), REF2 = camFor(3.0, -1.0);
const FOCUS_ALL = {};
const cellAt = t => pathAt(HERO.P, leadU(t));
const closeC = t => { const p = cellAt(t); return [p.x + 0.12, p.y + 0.05]; };
const close = (c, redraw) => ({ pos: camFor(c[0], c[1]), ref: REF2, focus: FOCUS_ALL, redraw, hide: [11, 21] });
const wideV = t => ({ pos: wideAt(t), ref: REF1, focus: FOCUS_ALL, wide: 1 });
const RD1 = { t: -0.55, cx: 960, cy: 540, k: 0.0011, over: 1 };
let RD2 = null, S5C = null;
function shrink(t, t0, t1, rd) {               // a full-frame close view closes onto the cell in the wide view
  const w = wideV(t); setCamera(w);
  const cell = cellAt(t), cw = proj(cell), c0 = closeC(t0);
  const cs = [960 + (cell.x - c0[0]) * PXC, 540 - (cell.y - c0[1]) * PXC];
  const k = ease5(clamp((t - t0) / (t1 - t0), 0, 1));
  const cx = lerp(cs[0], cw[0], k), cy = lerp(cs[1], cw[1], k), r = lerp(2300, 64, Math.sqrt(k));
  const cc = [cell.x - (cx - 960) / PXC, cell.y + (cy - 540) / PXC];
  const inner = t < t1;
  return { main: w, inset: inner ? close(cc, rd) : null, iris: { cx, cy, r, inner, ring: 1, ringA: inner ? ss((k - 0.3) / 0.4) : 1 - clamp((t - t1) / 0.55, 0, 1) } };
}
function views(t) {
  if (t < TL.irisOut[0]) return { main: close(closeC(t), RD1) };
  if (t < TL.irisOut[1] + 0.6) return shrink(t, TL.irisOut[0], TL.irisOut[1], RD1);
  if (t < TL.circle) return { main: wideV(t) };
  const P0 = cellAt(TL.pop);
  if (!S5C) { S5C = closeC(TL.popEnd); RD2 = { t: TL.pop - 0.05, cx: 960 + (P0.x - S5C[0]) * PXC, cy: 540 - (P0.y - S5C[1]) * PXC, k: 0.0011 }; }
  if (t < TL.pop) {
    const w = wideV(t); setCamera(w); const c = proj(P0);
    return { main: w, iris: { cx: c[0], cy: c[1], r: 92, inner: false, ring: ease5(clamp((t - TL.circle) / 0.45, 0, 1)), ringA: 1 } };
  }
  if (t < TL.popEnd + 0.01) {
    const w = wideV(t); setCamera(w); const c0 = proj(P0);
    const k = ease5(clamp((t - TL.pop) / (TL.popEnd - TL.pop), 0, 1));
    const cx = lerp(c0[0], RD2.cx, k), cy = lerp(c0[1], RD2.cy, k), r = lerp(92, 2300, k * k);
    const cc = [P0.x - (cx - 960) / PXC, P0.y + (cy - 540) / PXC];
    return { main: w, inset: close(cc, RD2), iris: { cx, cy, r, inner: true, ring: 1, ringA: 1 - ss((k - 0.45) / 0.4) } };
  }
  if (t < TL.irisIn[0]) return { main: close(closeC(t), RD2) };
  if (t < TL.irisIn[1] + 0.6) return shrink(t, TL.irisIn[0], TL.irisIn[1], RD2);
  return { main: wideV(t) };
}
function setCamera(v) {
  camera.position.copy(v.pos); camera.quaternion.copy(CQ); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  refCam.position.copy(v.ref); refCam.quaternion.copy(CQ); refCam.updateMatrixWorld(); refCam.updateProjectionMatrix();
  SHARED.uRefVP.value.multiplyMatrices(refCam.projectionMatrix, refCam.matrixWorldInverse);
}
const proj = (v, cam = camera) => { const p = v.clone().project(cam); return [(p.x * 0.5 + 0.5) * W, (0.5 - p.y * 0.5) * H]; };


// ---------------------------------------------------------------- overlay canvases: paper (tags, slips), graphite, coloured pencil
const tagC = document.createElement('canvas'), inkC = document.createElement('canvas'), colC = document.createElement('canvas'), OC = document.createElement('canvas'), haloC = document.createElement('canvas');
for (const c of [tagC, inkC, colC, OC, haloC]) { c.width = W; c.height = H; }
const tg = tagC.getContext('2d'), ik = inkC.getContext('2d'), cl = colC.getContext('2d'), octx = OC.getContext('2d');
const hl = haloC.getContext('2d'), haloT = new THREE.CanvasTexture(haloC);
const tagT = new THREE.CanvasTexture(tagC), inkT = new THREE.CanvasTexture(inkC), colT = new THREE.CanvasTexture(colC);
const FONT = 'WK';
let GLY = null, BOIL = 0;
const hsh = (a, b = 0, c = 0) => h2(a * 1.731 + c * 0.377, b * 2.113 + c * 1.913);
const plen = P => { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };
function textLayout(s, size, seed, o = {}) {
  const { jit = 1 } = o;
  ik.save(); ik.font = `${size}px ${FONT}`;
  const ch = [...s], ws = ch.map(c => ik.measureText(c).width); ik.restore();
  const R = mulberry(seed), rr = () => R() * 2 - 1;
  let cx = 0, L = 0; const chars = [], G = GLY.WK;
  ch.forEach((c, i) => {
    const dy = rr() * jit * size * 0.025, r = rr() * jit * 0.035;
    const sk = (G.g[c] || []).map(a => { const P = []; for (let j = 0; j < a.length; j += 2) P.push([a[j] * size, a[j + 1] * size]); return P; });
    const len = sk.map(plen).reduce((a, b) => a + b, 0) + sk.length * size * 0.12;
    chars.push({ c, ox: cx, dy, r, sk, len, L0: L }); L += len; cx += ws[i];
  });
  return { s, size, chars, L, hw: G.hw * size, tot: cx };
}
function textDraw(T, x, y, prog, alpha = 1) {   // write T at (x, y) (left, baseline) along its glyph skeletons up to prog
  const target = prog * T.L; if (target <= 0) return;
  ik.save(); ik.translate(x, y); ik.globalAlpha = alpha;
  ik.font = `${T.size}px ${FONT}`; ik.fillStyle = '#000'; ik.textBaseline = 'alphabetic';
  for (const C of T.chars) {
    if (C.L0 >= target) break;
    const part = target - C.L0;
    ik.save(); ik.translate(C.ox, C.dy); ik.rotate(C.r);
    if (part >= C.len || !C.sk.length) { ik.fillText(C.c, 0, 0); ik.restore(); continue; }
    const m = ik.getTransform();
    octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, W, H);
    octx.setTransform(m); octx.font = ik.font; octx.fillStyle = '#000'; octx.textBaseline = 'alphabetic';
    octx.fillText(C.c, 0, 0);
    octx.globalCompositeOperation = 'destination-in'; octx.lineCap = 'round'; octx.lineJoin = 'round'; octx.lineWidth = T.hw * 2.9 + 1.5; octx.strokeStyle = '#000';
    let left = part; octx.beginPath();
    for (let k = 0; k < C.sk.length && left > 0; k++) {
      const P = C.sk[k]; octx.moveTo(P[0][0], P[0][1]); if (P.length === 1) octx.lineTo(P[0][0] + 0.1, P[0][1]);
      for (let j = 1; j < P.length && left > 0; j++) {
        const d = Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]);
        if (d <= left) { octx.lineTo(P[j][0], P[j][1]); left -= d; }
        else { const u = left / d; octx.lineTo(P[j - 1][0] + (P[j][0] - P[j - 1][0]) * u, P[j - 1][1] + (P[j][1] - P[j - 1][1]) * u); left = 0; }
      }
      left -= T.size * 0.12;
    }
    octx.stroke(); octx.globalCompositeOperation = 'source-over';
    ik.restore(); ik.save(); ik.setTransform(1, 0, 0, 1, 0, 0); ik.globalAlpha = alpha; ik.drawImage(OC, 0, 0); ik.restore();
  }
  ik.restore();
}
// a pencil line: fixed jitter per point (seeded) + a small boil (3 drawings); drawn up to prog of its length
function pline(c, pts, prog, w, seed, alpha = 1, col = '#000', dash = null) {
  if (prog <= 0 || pts.length < 2) return;
  const L = plen(pts);
  for (let pass = 0; pass < 2; pass++) {
    c.save(); c.globalAlpha = alpha * (pass ? 0.8 : 1); c.strokeStyle = col; c.lineWidth = w * (pass ? 0.65 : 1); c.lineCap = 'round'; c.lineJoin = 'round';
    if (dash) c.setLineDash(dash);
    c.beginPath(); let rem = prog * L;
    for (let i = 0; i < pts.length; i++) {
      const jx = (hsh(seed, i, pass) - 0.5) * 1.3 + (hsh(seed + 7, i, BOIL + 3 * pass) - 0.5) * 0.7;
      const jy = (hsh(seed + 3, i, pass) - 0.5) * 1.3 + (hsh(seed + 11, i, BOIL + 3 * pass) - 0.5) * 0.7;
      let [x, y] = pts[i];
      if (i) {
        const d = Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]);
        if (d > rem) { const u = rem / d; x = pts[i - 1][0] + (x - pts[i - 1][0]) * u; y = pts[i - 1][1] + (y - pts[i - 1][1]) * u; c.lineTo(x + jx, y + jy); break; }
        rem -= d; c.lineTo(x + jx, y + jy);
      } else c.moveTo(x + jx, y + jy);
    }
    c.stroke(); c.restore();
  }
}
const curve = (x0, y0, x1, y1, bend, n = 24) => {
  const pts = [], mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend;
  for (let i = 0; i <= n; i++) { const s = i / n, a = (1 - s) * (1 - s), b = 2 * s * (1 - s), c = s * s; pts.push([a * x0 + b * mx + c * x1, a * y0 + b * my + c * y1]); }
  return pts;
};
const seg = (t, a, d) => clamp((t - a) / d, 0, 1);

// labels (few, on purpose): each knows its anchor, its times and how it leaves
const LAB = [], EVX = [], TXT = [];
function addTag({ id, en, zh, at, t0, t1, size = 30, align = 'left', seed }) {
  const TE = textLayout(en, size, seed), TZ = zh ? textLayout(zh, Math.round(size * 1.05), seed + 1) : null;
  const gap = 14, pad = 18, w = TE.tot + (TZ ? gap + TZ.tot : 0) + pad * 2, h = size + 24;
  const tLine = t0 + 0.06, dLine = 0.28, tEn = t0 + 0.2, dEn = 0.18 + en.length * 0.045, tZh = tEn + dEn + 0.04, dZh = zh ? 0.12 + [...zh].length * 0.13 : 0;
  const rot = (hsh(seed, 1) - 0.5) * 0.04;
  LAB.push({
    id, t0, t1, draw(t) {
      if (t < t0 || t > t1) return null;
      const [ax, ay] = at(t); const x = align === 'right' ? ax - w : ax, y = ay;
      const pop = seg(t, t0, 0.14) * (1 - seg(t, t1 - 0.25, 0.25)), sc = 0.9 + 0.1 * ease5(seg(t, t0, 0.14));
      for (const c of [tg, ik]) { c.save(); c.translate(x + w / 2, y); c.rotate(rot); c.scale(sc, sc); c.translate(-w / 2, 0); }
      tg.globalAlpha = pop; tg.fillStyle = '#fff'; tg.beginPath(); tg.roundRect(0, -h / 2, w, h, 6); tg.fill(); tg.globalAlpha = 1;
      pline(ik, [[0, -h / 2], [w, -h / 2 + 1], [w + 1, h / 2], [0, h / 2 - 1], [0, -h / 2]], seg(t, tLine, dLine), 1.5, seed + 5, 0.7 * pop);
      ik.restore(); tg.restore();
      ik.save(); ik.translate(x + w / 2, y); ik.rotate(rot); ik.translate(-w / 2, 0);
      textDraw(TE, pad, size * 0.36, seg(t, tEn, dEn), pop);
      if (TZ) textDraw(TZ, pad + TE.tot + gap, size * 0.38, seg(t, tZh, dZh), 0.85 * pop);
      ik.restore();
      return { x0: x, y0: y - h / 2, x1: x + w, y1: y + h / 2, text: en + (zh ? ' ' + zh : '') };
    },
  });
  EVX.push({ t: t0, type: 'tag', d: 0.05, at }, { t: tEn, type: 'write', d: dEn, at }, ...(TZ ? [{ t: tZh, type: 'write', d: dZh, at }] : []), { t: tLine, type: 'line', d: dLine, at });
}
function addLeader({ from, to, t0, t1, d = 0.3, bend = 0.25, seed, head = true }) {
  LAB.push({
    t0, t1, draw(t) {
      if (t < t0 || t > t1) return null;
      const a = 1 - seg(t, t1 - 0.25, 0.25);
      const [x0, y0] = from(t), [x1, y1] = to(t);
      const pts = curve(x0, y0, x1, y1, bend), k = seg(t, t0, d);
      tg.save(); tg.globalAlpha = 0.55 * a; pline(tg, pts, k, 9, seed + 1); tg.restore();
      pline(ik, pts, k, 2.8, seed, 0.9 * a);
      if (head && k >= 1) {
        const [ax, ay] = pts[pts.length - 4], an = Math.atan2(y1 - ay, x1 - ax), hl = seg(t, t0 + d, 0.08);
        pline(ik, [[x1 - Math.cos(an - 0.5) * 16, y1 - Math.sin(an - 0.5) * 16], [x1, y1], [x1 - Math.cos(an + 0.5) * 16, y1 - Math.sin(an + 0.5) * 16]], hl, 2.6, seed + 9, 0.9 * a);
      }
      return null;
    },
  });
  EVX.push({ t: t0, type: 'line', d: d + 0.08, at: to });
}
// subtitles: a cream paper slip, bottom left, one English line (two when long); wiped on quickly — they are read, not drawn
let SUBS = [];
const SUBW = 1180;
function wrap(s, font) {
  ik.save(); ik.font = font; const words = s.split(' '), L = []; let cur = '';
  for (const w of words) { const n = cur ? cur + ' ' + w : w; if (ik.measureText(n).width > SUBW && cur) { L.push(cur); cur = w; } else cur = n; }
  L.push(cur); const wd = Math.max(...L.map(l => ik.measureText(l).width)); ik.restore(); return { L, wd };
}
function drawSubs(t) {
  for (const s of SUBS) {
    if (t < s.t0 || t > s.t1 + 0.2) continue;
    const a = seg(t, s.t0, 0.16) * (1 - seg(t, s.t1, 0.2)), wipe = ease5(seg(t, s.t0 + 0.05, 0.28));
    const font = `36px ${FONT}`, { L, wd } = wrap(s.en, font);
    const x = 92, yb = H - 62, w = wd + 56, h = 36 + 50 * L.length, y = yb - h;
    tg.save(); tg.globalAlpha = 0.93 * a; tg.fillStyle = '#fff';
    tg.beginPath(); tg.moveTo(x, y + 4); tg.lineTo(x + w, y); tg.lineTo(x + w - 3, y + h); tg.lineTo(x + 3, y + h - 3); tg.closePath(); tg.fill(); tg.restore();
    pline(ik, [[x + 3, y + h - 3], [x + w - 3, y + h]], 1, 1.4, 900 + Math.round(s.t0 * 10), 0.5 * a);
    ik.save(); ik.beginPath(); ik.rect(x, y - 20, 26 + (w + 10) * wipe, h + 40); ik.clip();
    ik.globalAlpha = 0.9 * a; ik.fillStyle = '#000'; ik.textBaseline = 'alphabetic'; ik.font = font;
    L.forEach((l, i) => ik.fillText(l, x + 28, y + 54 + 50 * i));
    ik.restore();
  }
}
// heat and cold in coloured pencil, projected from the world so they stay on the plate as the camera moves
const AMBER = 'rgb(240,160,40)', COBALT = 'rgb(92,127,184)';
function drawMarks(t, v) {
  if (!v.wide) return;
  setCamera(v);
  const pp = P => P.map(p => proj(p));
  const mark = (P, k, w, seed, a, col) => { if (k <= 0) return; const q = pp(P); hl.save(); hl.globalAlpha = 0.55 * a; pline(hl, q, k, w * 2.4, seed + 50); hl.restore(); pline(cl, q, k, w, seed, a, col); };
  const on1 = t >= TL.heat && t < TL.circle + 0.3, a1 = 1 - seg(t, TL.circle - 0.2, 0.45);
  const on2 = t >= TL.heat2;
  for (const h of HEAT) {
    if (on1) {
      mark(h.P, ease5(seg(t, TL.heat + h.d, 1.5)), 9, h.seed, a1, AMBER);
      mark(h.hook, ease5(seg(t, TL.hold + h.d * 0.5, 0.7)), 9, h.seed + 1, a1, AMBER);
    }
    if (on2) {
      mark(h.P, ease5(seg(t, TL.heat2 + h.d * 0.5, 1.0)), 7, h.seed, 1, AMBER);
      mark(h.hook, ease5(seg(t, TL.heat2 + 1.0 + h.d * 0.3, 0.5)), 7, h.seed + 1, 1, AMBER);
    }
  }
  if (t >= TL.cold) for (const c of COLD) mark(c.P, ease5(seg(t, TL.cold + c.d, 1.3)), 7, c.seed, 1, COBALT);
}

function buildLabels() {
  const vAt = t => setCamera(views(t).main);
  const P = (v, t) => { vAt(t); return proj(v); };
  // S3: MUSCLE, on the muscle under the artery
  const mu = V(3.7, -3.85, 0.3);
  addTag({ id: 'muscle', en: 'MUSCLE', at: t => { const p = P(mu, t); return [p[0] + 50, p[1] + 110]; }, t0: TL.muscleTag, t1: TL.crane[0] + 0.3, size: 34, seed: 131 });
  addLeader({ from: t => { const p = P(mu, t); return [p[0] + 70, p[1] + 86]; }, to: t => { const p = P(mu, t); return [p[0] + 8, p[1] + 12]; }, t0: TL.muscleTag + 0.6, t1: TL.crane[0] + 0.3, bend: 0.2, seed: 141 });
  // S4: FAT, on the lobules
  const fa = V(3.45, -2.05, 0.3);
  addTag({ id: 'fat', en: 'FAT', at: t => { const p = P(fa, t); return [p[0] + 90, p[1] - 190]; }, t0: TL.fatTag, t1: TL.circle - 0.1, size: 34, seed: 151 });
  addLeader({ from: t => { const p = P(fa, t); return [p[0] + 110, p[1] - 165]; }, to: t => { const p = P(fa, t); return [p[0] + 8, p[1] - 16]; }, t0: TL.fatTag + 0.5, t1: TL.circle - 0.1, bend: -0.2, seed: 161 });
  // S6: the data, over the skin above the narrowed loop
  const sk = V(4.0, 0.02, 0.3);
  addTag({ id: 'data', en: "WOMEN'S HANDS ≈ 2.8°F COLDER", at: t => { const p = P(sk, t); return [p[0] + 40, p[1] - 230]; }, t0: TL.dataTag, t1: TL.pull[0] + 0.3, size: 34, seed: 171 });
  addLeader({ from: t => { const p = P(sk, t); return [p[0] + 90, p[1] - 205]; }, to: t => { const p = P(sk, t); return [p[0] - 6, p[1] - 14]; }, t0: TL.dataTag + 1.4, t1: TL.pull[0] + 0.3, bend: -0.2, seed: 181 });
  // the title, pencilled in the air of the plate
  const TEN = textLayout('Why She Feels Cold', 88, 31, { jit: 0.6 });
  const tEn = TL.title, dEn = 1.3;
  LAB.push({
    id: 'title', t0: tEn, t1: TL.end, draw(t) {
      if (t < tEn) return null;
      const x = 104, y = 176;
      textDraw(TEN, x, y, seg(t, tEn, dEn));
      ik.save(); ik.globalAlpha = 0.7; pline(ik, curve(x + 2, y + 30, x + TEN.tot * 0.98, y + 26, -0.02), seg(t, tEn + dEn, 0.3), 2.2, 77); ik.restore();
      return { x0: x, y0: y - 80, x1: x + TEN.tot, y1: y + 34, text: 'Why She Feels Cold' };
    },
  });
  EVX.push({ t: tEn, type: 'write', d: dEn, at: () => [500, 0] }, { t: tEn + dEn, type: 'line', d: 0.3, at: () => [500, 0] });
}
function drawRing(ir) {
  if (!ir || ir.ringA <= 0.01) return;
  const n = 140, pts = [], pts2 = [];
  for (let i = 0; i <= n; i++) { const a = -Math.PI * 0.6 + i / n * Math.PI * 2; pts.push([ir.cx + Math.cos(a) * ir.r, ir.cy + Math.sin(a) * ir.r]); pts2.push([ir.cx + Math.cos(a + 0.05) * (ir.r + 7), ir.cy + Math.sin(a + 0.05) * (ir.r + 7)]); }
  tg.save(); tg.globalAlpha = 0.5 * ir.ringA; pline(tg, pts, ir.ring, 12, 301); tg.restore();
  pline(ik, pts, ir.ring, 3.2, 311, 0.95 * ir.ringA);
  pline(ik, pts2, ir.ring, 1.6, 321, 0.55 * ir.ringA);
}
function drawOverlay(t, ir, vs) {
  for (const c of [tg, ik, cl, hl]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); }
  TXT.length = 0;
  drawMarks(t, vs.main);
  for (const el of LAB) { const r = el.draw(t); if (r && r.x1 > 0 && r.x0 < W && r.y1 > 0 && r.y0 < H) TXT.push({ id: el.id || 'q', ...r }); }
  drawRing(ir);
  drawSubs(t);
  tagT.needsUpdate = true; inkT.needsUpdate = true; colT.needsUpdate = true; haloT.needsUpdate = true;
}

const POST_FS = /* glsl */`
uniform sampler2D tA, tL, tD, tR, tFoc; uniform vec2 uRes, uRdC; uniform float uSS, uTime, uBoil, uRdT, uRdK, uRdO;
varying vec2 vUv;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
vec2 h22(vec2 p){ float n = h21(p); return vec2(n, h21(p+n*17.31+3.7)); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=0.5; } return s; }
// paper tooth: fine grain + laid fibres + soft cockling
float tooth(vec2 p){
  float a = vn(p*0.68);
  vec2 q = mat2(0.94,-0.34,0.34,0.94)*p;
  float b = vn(q*vec2(0.11,0.85));
  float c = vn(p*0.23+3.1);
  return clamp(0.48*a + 0.3*b + 0.22*c, 0.0, 1.0);
}
float cov(float pr, float t){ return smoothstep(t-0.17, t+0.17, pr); }
float ramp(float e, float a, float b){ return clamp((e-a)/(b-a), 0.0, 1.0); }
// one pencil layer: patches of short parallel strokes, each patch slightly re-angled.
// amt (0..1) = how much of the layer has been drawn so far: each stroke has its own turn.
float hatch(vec2 p, float ang, float sp, float cs, float seed, float jit, float amt){
  if(amt <= 0.0) return 0.0;
  vec2 g = floor(p/cs); float acc = 0.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 c = g + vec2(float(i), float(j)); vec2 h = h22(c + seed*7.13);
    vec2 ctr = (c + 0.15 + 0.7*h)*cs;
    float a0 = ang + (h.x-0.5)*jit;
    vec2 d = vec2(cos(a0), sin(a0)), n = vec2(-d.y, d.x);
    vec2 q = p - ctr; float u = dot(q,d), v = dot(q,n);
    v += u*u*(h.y-0.5)*0.006;
    float w = 1.0 - smoothstep(cs*0.45, cs*0.92, length(q));
    float k = floor(v/sp), f = fract(v/sp);
    float r = h21(vec2(k, dot(c, vec2(7.0,13.0)) + seed));
    float r2 = h21(vec2(k*1.7 + seed, c.x - c.y*3.0));
    if(amt < 1.0){ float turn = h21(vec2(k*0.61 + seed*3.3, dot(c, vec2(3.1, 5.7)))); w *= step(turn, amt); }
    float L = cs*(0.75 + 0.7*r);
    float uu = u - (r2-0.5)*cs*0.7;
    float taper = smoothstep(-L*0.5, -L*0.5 + L*0.2, uu) * (1.0 - smoothstep(L*0.5 - L*0.3, L*0.5, uu));
    float hw = sp*(0.26 + 0.2*r2);
    float dd = abs(f-0.5)*sp;
    float prof = 1.0 - smoothstep(hw-0.55, hw+0.55, dd);
    float press = (0.72 + 0.28*r) * (0.85 + 0.15*sin(uu*0.08 + r*6.0));
    acc = max(acc, w*prof*taper*press);
  }
  return acc;
}
vec4 gA(vec2 uv){ return texture2D(tA, uv); }
void main(){
  vec2 p = gl_FragCoord.xy / uSS;              // output-pixel coordinates (y up), fixed to the screen
  vec4 A = gA(vUv), Lb = texture2D(tL, vUv), Db = texture2D(tD, vUv), Rb = texture2D(tR, vUv);
  float id = floor(A.a*255.0 + 0.5);
  vec3 alb = A.rgb; float light = Lb.r, vz = Lb.g;
  float ang = atan(Db.g*2.0-1.0, Db.r*2.0-1.0)*0.5;
  float ow = Db.b, dens = Db.a;
  float yN = vUv.y;
  vec2 pa = p; float ev = 100.0;                // anchor coords (strokes stick to surfaces) and time since this surface was drawn
  if(id > 0.5){ pa = Rb.rg; ev = uTime - Rb.b; }
  if(uRdT > -50.0){ float er = uTime - (uRdT + uRdK*length(p - uRdC)); ev = uRdO > 0.5 ? er : min(ev, er); }   // a fresh drawing (the magnifier) spreads out from its centre
  float fo = texture2D(tFoc, vec2((id + 0.5)/32.0, 0.5)).r;            // focus: 1 = fully drawn, lower = a light wash behind
  // things that grow in (vessels, fat lobules) arrive already half coloured and finish fast,
  // so the growing tip never reads as a blank white stick on the soil
  if(id > 10.5 && id < 21.5 && id != 14.0 && id != 16.0 && id != 17.0 && id != 19.0) ev = ev*2.2 + 0.32;
  if(id < 0.5){                                 // sky: loose blue wash, clouds left as paper
    float cl = smoothstep(0.52, 0.72, fbm(p*vec2(0.0032, 0.008) + vec2(2.0, 5.0)));
    alb = mix(vec3(0.70,0.83,0.90), vec3(0.42,0.63,0.86), smoothstep(0.72, 1.0, yN));
    alb = mix(alb, vec3(0.97,0.96,0.93), cl*0.85);
    light = 0.93; ang = 0.32; ow = 0.0; dens = 0.85*(1.0 - cl*0.75); vz = 0.0;
  }
  float t = tooth(pa);
  alb = mix(mix(vec3(dot(alb, vec3(0.333))), alb, 0.6)*0.35 + vec3(0.62), alb, mix(0.25, 1.0, fo));
  dens *= mix(0.55, 1.0, fo);
  float lum = dot(alb, vec3(0.299, 0.587, 0.114));
  float dark = clamp(1.0 - light, 0.0, 1.0);
  float fog = smoothstep(22.0, 150.0, vz)*0.6;
  vec3 paper = vec3(0.972, 0.955, 0.918) * (0.965 + 0.035*fbm(p*0.006));
  alb = mix(alb, vec3(0.74, 0.82, 0.84), fog*0.35);
  dark *= 1.0 - fog*0.6;
  vec3 pig = clamp(sqrt(alb/paper), 0.0, 1.0);
  vec3 col = paper;
  float hi = smoothstep(0.78, 0.98, light);
  // how far each of the four layers has been drawn on this surface
  float r0 = ramp(ev, 0.0, 0.42), r1 = ramp(ev, 0.10, 0.62)*mix(0.6, 1.0, fo), r2 = ramp(ev, 0.30, 0.90)*fo, r3 = ramp(ev, 0.50, 1.15)*fo*fo;
  vec2 bq = mat2(0.8,-0.6,0.6,0.8)*pa;
  float g0 = smoothstep(0.0, 0.14, r0*1.2 - vn(bq*vec2(0.03, 0.11)));
  // L0 underlayer: soft side-of-the-lead fill
  float c0 = cov((0.52 + 0.28*(1.0-lum) - 0.22*hi) * dens * (1.0 - 0.25*fog), t) * g0;
  col *= mix(vec3(1.0), pig, c0);
  // L1 local colour, strokes along the hatch direction
  float h1 = hatch(pa, ang, 4.4, 40.0, 1.0, 0.55, r1);
  float c1 = cov(h1 * (0.82 + 0.4*(1.0-lum) - 0.25*hi) * dens * (1.0 - 0.35*fog), t*0.92);
  col *= mix(vec3(1.0), pig, c1);
  // L2 shading: cross strokes in a darker, cooler version of the colour
  vec3 sh = clamp(alb*alb*vec3(0.95, 0.92, 1.08) + vec3(0.0, 0.0, 0.03), 0.0, 1.0);
  float h2 = hatch(pa, ang + 1.0, 3.8, 34.0, 2.0, 0.6, r2);
  float c2 = cov(h2 * smoothstep(0.1, 0.6, dark) * 1.3 * dens, t);
  col *= mix(vec3(1.0), sqrt(sh), c2);
  // L3 deepest accents: sepia/indigo, a third angle
  float h3 = hatch(pa, ang - 0.55, 3.2, 26.0, 3.0, 0.4, r3);
  float c3 = cov(h3 * smoothstep(0.42, 0.85, dark) * 1.15 * dens, t*1.05);
  col *= mix(vec3(1.0), mix(vec3(0.46, 0.36, 0.34), vec3(0.36, 0.38, 0.5), 0.35), c3);

  // contour lines: id / depth / normal breaks, sampled through a wobble anchored to the surface,
  // plus a small boil (a new drawing every 2 frames, 3 drawings cycled)
  vec2 px = 1.0/uRes;
  vec2 bo = vec2(uBoil*3.7, uBoil*1.9);
  vec2 wob = (vec2(vn(pa*0.045), vn(pa*0.045 + 9.3)) - 0.5) * 2.0 + (vec2(vn(pa*0.07 + bo), vn(pa*0.07 + 5.1 + bo)) - 0.5) * 1.5;
  vec2 uv0 = vUv + wob*uSS*px;
  vec4 A0 = gA(uv0), L0 = texture2D(tL, uv0); float ow0 = texture2D(tD, uv0).b;
  float id0 = floor(A0.a*255.0 + 0.5);
  float e = 0.0;
  for(int k=0;k<4;k++){
    vec2 o = k==0 ? vec2(1,0) : k==1 ? vec2(-1,0) : k==2 ? vec2(0,1) : vec2(0,-1);
    vec2 uv1 = uv0 + o*1.25*uSS*px;
    vec4 A1 = gA(uv1), L1 = texture2D(tL, uv1); float ow1 = texture2D(tD, uv1).b;
    float id1 = floor(A1.a*255.0 + 0.5);
    float de = step(0.5, abs(id1 - id0));
    float z0 = max(L0.g, 1e-3), z1 = max(L1.g, 1e-3);
    if(id0 < 0.5) z0 = 400.0; if(id1 < 0.5) z1 = 400.0;
    de = max(de, smoothstep(0.012, 0.035, abs(z1 - z0)/min(z0, z1)));
    de = max(de, 0.6*smoothstep(0.35, 0.75, length(L1.ba - L0.ba)*2.0));
    float wgt = (z1 < z0) ? ow1 : ow0;     // the nearer surface owns the line
    e = max(e, de * wgt);
  }
  // lines appear with their surface; soil horizons are pencilled in faintly from the start
  float ev0 = id0 > 0.5 ? uTime - texture2D(tR, uv0).b : 100.0;
  if(uRdT > -50.0){ float er0 = uTime - (uRdT + uRdK*length(p - uRdC)) + 0.1; ev0 = uRdO > 0.5 ? er0 : min(ev0, er0); }
  float fo0 = texture2D(tFoc, vec2((id0 + 0.5)/32.0, 0.5)).r;
  float lg = smoothstep(0.0, 0.12, ramp(ev0, -0.05, 0.3)*1.15 - vn(pa*0.035 + 2.0));
  if(id0 > 5.5 && id0 < 10.5) lg = max(lg, 0.4);
  e *= lg * (1.0 - fog*0.55) * mix(0.3, 1.0, fo0);
  vec3 lineCol = mix(alb*0.32, vec3(0.20, 0.14, 0.11), 0.55);
  float lc = cov(e * (0.62 + 0.38*vn(pa*0.11 + 4.0)), t*0.72);
  col *= mix(vec3(1.0), lineCol, lc*0.82);

  float lu = dot(col, vec3(0.299, 0.587, 0.114));
  col = clamp(mix(vec3(lu), col, 1.12), 0.0, 1.0);
  gl_FragColor = vec4(col, 1.0);
}`;
const COMP_FS = /* glsl */`
uniform sampler2D tV1, tV2, tTag, tInk, tCol, tHalo; uniform vec4 uIris; uniform vec2 uLabOff; uniform float uSS, uLabS;
varying vec2 vUv;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float tooth(vec2 p){
  float a = vn(p*0.68); vec2 q = mat2(0.94,-0.34,0.34,0.94)*p; float b = vn(q*vec2(0.11,0.85)); float c = vn(p*0.23+3.1);
  return clamp(0.48*a + 0.3*b + 0.22*c, 0.0, 1.0);
}
float cov(float pr, float t){ return smoothstep(t-0.17, t+0.17, pr); }
void main(){
  vec2 p = gl_FragCoord.xy / uSS;                         // output pixels, y up
  vec3 col = texture2D(tV1, vUv).rgb;
  if(uIris.w > 0.5){                                      // the magnifier: inside the ring, the other view
    vec2 c = vec2(uIris.x, ${H}.0 - uIris.y);
    float d = length(p - c);
    col = mix(texture2D(tV2, vUv).rgb, col, smoothstep(uIris.z - 0.8, uIris.z + 0.8, d));
  }
  vec2 pl = p*uLabS + uLabOff; float tl = tooth(pl);
  // coloured pencil (amber path), paper (tags, slips, halos), graphite (writing, lines)
  float tag = texture2D(tTag, vUv).a, ink = texture2D(tInk, vUv).a;
  vec3 tp = vec3(0.975, 0.95, 0.88) * (0.955 + 0.045*tl);
  col = mix(col, tp, texture2D(tHalo, vUv).a);              // halos under the coloured pencil, then the colour, then tags and slips on top
  vec4 cc = texture2D(tCol, vUv);
  if(cc.a > 0.0) col *= mix(vec3(1.0), cc.rgb/max(cc.a, 1e-3), cc.a*(0.75 + 0.25*cov(0.85, tl)));
  col = mix(col, tp, tag);
  col *= mix(vec3(1.0), vec3(0.22, 0.17, 0.14), ink * (0.82 + 0.18*cov(0.8, tl*0.6)));
  gl_FragColor = vec4(col, 1.0);
}`;
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
const qScene = new THREE.Scene(); qScene.add(quad);
const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const QVS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const focData = new Float32Array(32 * 4), focTex = new THREE.DataTexture(focData, 32, 1, THREE.RGBAFormat, THREE.FloatType);
focTex.minFilter = focTex.magFilter = THREE.NearestFilter;
const postMat = new THREE.ShaderMaterial({
  vertexShader: QVS, fragmentShader: POST_FS,
  uniforms: { tA: { value: rtA.texture }, tL: { value: rtL.texture }, tD: { value: rtD.texture }, tR: { value: rtR.texture }, tFoc: { value: focTex },
    uRes: { value: new THREE.Vector2(IW, IH) }, uSS: { value: SS }, uTime: SHARED.uTime, uBoil: { value: 0 },
    uRdT: { value: -100 }, uRdC: { value: new THREE.Vector2() }, uRdK: { value: 0 }, uRdO: { value: 0 } },
});
const compMat = new THREE.ShaderMaterial({
  vertexShader: QVS, fragmentShader: COMP_FS,
  uniforms: { tV1: { value: rtP1.texture }, tV2: { value: rtP2.texture }, tTag: { value: tagT }, tInk: { value: inkT }, tCol: { value: colT }, tHalo: { value: haloT },
    uIris: { value: new THREE.Vector4() }, uLabOff: { value: new THREE.Vector2() }, uLabS: { value: 1 }, uSS: { value: SS } },
});
const downMat = new THREE.ShaderMaterial({
  vertexShader: QVS, uniforms: { tP: { value: rtC.texture }, uPx: { value: new THREE.Vector2(1 / IW, 1 / IH) } },
  fragmentShader: `uniform sampler2D tP; uniform vec2 uPx; varying vec2 vUv;
  void main(){ vec3 c = texture2D(tP, vUv).rgb*0.5 + 0.125*(texture2D(tP, vUv+vec2(uPx.x*1.5,0.)).rgb + texture2D(tP, vUv-vec2(uPx.x*1.5,0.)).rgb + texture2D(tP, vUv+vec2(0.,uPx.y*1.5)).rgb + texture2D(tP, vUv-vec2(0.,uPx.y*1.5)).rgb);
  gl_FragColor = vec4(c, 1.0); }`,
});

// ---------------------------------------------------------------- render
function pass(n, rt, clear) {
  SHARED.uPass.value = n;
  renderer.setRenderTarget(rt);
  renderer.setClearColor(new THREE.Color(clear[0], clear[1], clear[2]), clear[3]);
  renderer.clear(true, true, true);
  renderer.render(scene, camera);
}
function renderView(v, out) {
  setCamera(v);
  const hide = v.hide || [];
  for (const o of scene.children) if (!o.userData.grain) o.visible = !hide.includes(o.material.uniforms.uId.value) && (o.userData.stage == null || o.userData.stage === stageAt(CUR_T));
  focData.fill(1); for (const [k, f] of Object.entries(v.focus || {})) focData[+k * 4] = f;
  focTex.needsUpdate = true;
  const rd = v.redraw; postMat.uniforms.uRdT.value = rd ? rd.t : -100;
  if (rd) { postMat.uniforms.uRdC.value.set(rd.cx, H - rd.cy); postMat.uniforms.uRdK.value = rd.k; }
  const over = !!(rd && rd.over), tReal = SHARED.uTime.value;
  postMat.uniforms.uRdO.value = over ? 1 : 0;
  if (over) SHARED.uTime.value = 100;
  pass(0, rtA, [0, 0, 0, 0]);
  pass(1, rtL, [1, 400, 0.5, 0.5]);
  pass(2, rtD, [Math.cos(0.64) * 0.5 + 0.5, Math.sin(0.64) * 0.5 + 0.5, 0, 0.6]);
  pass(3, rtR, [0, 0, -100, 0]);
  SHARED.uTime.value = tReal;
  const dbg = QS.get('dbg');
  if (dbg) { quad.material = downMat; downMat.uniforms.tP.value = [rtA, rtL, rtD, rtR][+dbg].texture; renderer.setRenderTarget(out); renderer.render(qScene, qCam); downMat.uniforms.tP.value = rtC.texture; return; }
  quad.material = postMat; renderer.setRenderTarget(out); renderer.render(qScene, qCam);
}
function labelTooth(v) {                      // paper tooth for overlay marks: the page plane seen by the reference vs the current camera
  setCamera(v);
  const P0 = V(camera.position.x, camera.position.y, 0.3), P1 = P0.clone().add(V(1, 1, 0));
  const a0 = P0.clone().project(refCam), b0 = P0.clone().project(camera), a1 = P1.clone().project(refCam), b1 = P1.clone().project(camera);
  const sc = (a1.x - a0.x) / (b1.x - b0.x);
  compMat.uniforms.uLabS.value = sc;
  compMat.uniforms.uLabOff.value.set((a0.x * 0.5 + 0.5) * W - sc * (b0.x * 0.5 + 0.5) * W, (a0.y * 0.5 + 0.5) * H - sc * (b0.y * 0.5 + 0.5) * H);
}
let CUR_T = 0;
function renderFilm(t) {
  const f = Math.round(t * FPS); BOIL = Math.floor(f / 2) % 3;
  postMat.uniforms.uBoil.value = BOIL;
  const tt = QS.get('all') ? 100 : t;
  SHARED.uTime.value = tt;
  SHARED.uWindT.value = Math.floor(t * 12) / 12;
  CUR_T = t;
  placeCells(t);
  const vs = views(t);
  renderView(vs.main, rtP1);
  if (vs.inset) renderView(vs.inset, rtP2);
  const ir = vs.iris;
  compMat.uniforms.uIris.value.set(ir ? ir.cx : 0, ir ? ir.cy : 0, ir ? ir.r : 0, ir && ir.inner && vs.inset ? 1 : 0);
  drawOverlay(tt, ir, vs);
  labelTooth(ir && ir.inner && ir.r > 900 ? vs.inset : vs.main);
  quad.material = compMat; renderer.setRenderTarget(rtC); renderer.render(qScene, qCam);
  quad.material = downMat; downMat.uniforms.tP.value = rtC.texture; renderer.setRenderTarget(null); renderer.render(qScene, qCam);
  setCamera(vs.main);
  const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, SYNC);
}
const SYNC = new Uint8Array(4);
window.DUR = TO - FROM;
window.render = (tl) => renderFilm(FROM + tl);
window.TEXTS = (tl) => { renderFilm(FROM + tl); return TXT.map(x => ({ id: x.id, text: x.text, x0: x.x0, y0: x.y0, x1: x.x1, y1: x.y1 })); };
window.SHOTS = SHOTS; window.LAB = LAB;
(async () => {
  try { await document.fonts.load(`40px ${FONT}`, 'Why She Feels Cold °≈'); } catch (e) { }
  GLY = await (await fetch('glyphs.json')).json();
  const VO = await (await fetch('voice/lines.json')).json(), DURS = await (await fetch('out/voice/dur.json')).json();
  SUBS = VO.map((l, i) => ({ id: l.id, t0: TL.v[i], t1: TL.v[i] + Math.max(1.8, DURS[l.id] + 0.6), en: l.sub || l.text, d: DURS[l.id] }));
  for (let i = 0; i + 1 < SUBS.length; i++) SUBS[i].t1 = Math.min(SUBS[i].t1, SUBS[i + 1].t0 - 0.05);
  buildLabels();
  const EV = [];
  const panAt = (t, at) => { const x = at(t)[0]; return clamp(x / W * 2 - 1, -1, 1); };
  for (const e of EVX) EV.push({ t: e.t, type: e.type, d: e.d, pan: +panAt(e.t + e.d / 2, e.at).toFixed(3) });
  for (const [k, r] of Object.entries(REV)) for (let i = 0; i < 4; i++)
    EV.push({ t: +(r[0] + r[1] * i / 4).toFixed(3), type: 'color', d: +(r[1] / 4 + 0.45).toFixed(3), pan: +(-0.7 + 1.4 * (i + 0.5) / 4).toFixed(3), layer: k });
  for (const c of ROOT.chains) { const xm = c.pts[c.pts.length - 1].x; if (c.level <= 1 && Math.abs(xm - 2.2) < 5.5 && c.t0 < 13) EV.push({ t: +c.t0.toFixed(3), type: c.level ? 'root2' : 'root', d: +(c.t1 - c.t0).toFixed(3), pan: +clamp((xm - 2.2) / 5, -1, 1).toFixed(3) }); }
  EV.push({ t: TL.irisOut[0], type: 'line', d: 0.8, pan: 0.1 }, { t: TL.irisOut[1], type: 'pop', d: 0.1, pan: 0.2 });
  EV.push({ t: TL.circle, type: 'line', d: 0.45, pan: 0.3 }, { t: TL.pop, type: 'pop', d: 0.1, pan: 0.3 }, { t: TL.pop, type: 'color', d: 1.2, pan: 0.2 });
  for (const h of HEAT) EV.push({ t: +(TL.heat + h.d).toFixed(3), type: 'color', d: 1.5, pan: 0 }, { t: +(TL.hold + h.d * 0.5).toFixed(3), type: 'color', d: 0.7, pan: 0.2 }, { t: +(TL.heat2 + h.d * 0.5).toFixed(3), type: 'color', d: 1.0, pan: 0 });
  for (const c of COLD) EV.push({ t: +(TL.cold + c.d).toFixed(3), type: 'color', d: 1.3, pan: 0.3 });
  for (let s = 1; s <= 4; s++) EV.push({ t: +(TL.squeeze[0] + (s - 1) * (TL.squeeze[1] - TL.squeeze[0]) / 4).toFixed(3), type: 'squeeze', d: 0.25, pan: 0.2 });
  EV.push({ t: TL.turn, type: 'turn', d: 0.6, pan: 0 });
  EV.push({ t: TL.irisIn[0], type: 'line', d: 0.8, pan: 0.1 }, { t: TL.irisIn[1], type: 'pop', d: 0.1, pan: 0.2 });
  for (const s of SUBS) EV.push({ t: s.t0, type: 'vo', id: s.id, d: s.d }, { t: s.t0, type: 'sub', t1: s.t1, en: s.en });
  for (const s of SHOTS) EV.push({ t: s[0], type: 'shot', id: s[1] });
  for (let t = 0; t <= FILM; t += 0.1) { const v = views(t); EV.push({ t: +t.toFixed(2), type: 'cam', y: +v.main.pos.y.toFixed(4), z: +v.main.pos.z.toFixed(3), close: v.main.wide ? 0 : 1 }); }
  EV.sort((a, b) => a.t - b.t);
  window.FILMEV = EV;
  window.EV = EV.filter(e => e.t >= FROM - 2 && e.t < TO).map(e => ({ ...e, t: +(e.t - FROM).toFixed(4), ...(e.t1 != null ? { t1: +(e.t1 - FROM).toFixed(4) } : {}) }));
  renderFilm(FROM);
  window.READY = true;
})();
