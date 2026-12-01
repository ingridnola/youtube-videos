// Why Am I So Hungry Before My Period? — episode 01 (YouTube Short, 1080x1920).
// Office: a bright 3D room (three.js, PBR) with the 2D toon cast on top. Thermal: every mesh writes °C into a float
// target, the cast is drawn again in temperature, a sensor pass (coarse grid, optics, noise, column pattern, shading)
// reads it, and an iron palette colours it. Readings on screen are measured from that same sensor buffer.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { setBoil, T2G, Pen, ell, smooth, bez, eyes, LINE } from './toon.js';
import { winnieA, sonnyA, setMode } from './cast2.js';

const W = 1080, H = 1920, FPS = 24;
const SW = 270, SH = 480;                        // the thermal sensor grid (blown up to the frame)
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.85;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// ---------------------------------------------------------------- the office
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const THERMAL = [];                               // [mesh, °C or {T, top, bottom, spot...}]
function mk(geo, col, T, o = {}) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: o.r ?? 0.75, metalness: o.m ?? 0, map: o.map || null, emissive: o.em || 0x000000, emissiveIntensity: o.ei ?? 1, transparent: !!o.op, opacity: o.op ?? 1 }));
  m.castShadow = o.cast ?? true; m.receiveShadow = true;
  if (o.p) m.position.set(...o.p); if (o.rot) m.rotation.set(...o.rot);
  scene.add(m); m.userData.vis = m.material; m.userData.T = T; return m;
}
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const R = (() => { let a = 7; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
const wood = tex(1024, 1024, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = ['#c98f57', '#d29a62', '#bf8550', '#cc945c'][i % 4]; c.fillRect(0, i * h / 8, w, h / 8); c.strokeStyle = 'rgba(80,45,20,.35)'; c.lineWidth = 3; c.strokeRect(-2 + (i % 2) * w / 2, i * h / 8, w, h / 8); for (let k = 0; k < 18; k++) { c.strokeStyle = 'rgba(110,60,25,.12)'; c.beginPath(); const y = i * h / 8 + R() * h / 8; c.moveTo(0, y); c.bezierCurveTo(w / 3, y + 6, 2 * w / 3, y - 6, w, y); c.stroke(); } } });
wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(3, 3);
const snow = tex(1024, 768, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9fc3e8'); g.addColorStop(0.6, '#dbe9f6'); g.addColorStop(1, '#f4f8fc'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#f7fbff'; c.beginPath(); c.moveTo(0, h * .72); c.bezierCurveTo(w * .3, h * .62, w * .6, h * .78, w, h * .68); c.lineTo(w, h); c.lineTo(0, h); c.fill();
  for (let i = 0; i < 9; i++) { const x = 40 + i * 120 + R() * 40, b = h * .74, th = 140 + R() * 120; c.fillStyle = '#3f6b5c'; c.beginPath(); c.moveTo(x, b - th); c.lineTo(x + 50, b); c.lineTo(x - 50, b); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x, b - th); c.lineTo(x + 18, b - th + 50); c.lineTo(x - 18, b - th + 50); c.fill(); }
  c.fillStyle = '#ffffff'; for (let i = 0; i < 260; i++) { c.globalAlpha = .5 + R() * .5; c.beginPath(); c.arc(R() * w, R() * h, 1.5 + R() * 3.5, 0, 7); c.fill(); }
});
const code = tex(512, 320, (c, w, h) => { c.fillStyle = '#1c2433'; c.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { c.fillStyle = ['#7fd1ff', '#ffd36e', '#9ef0a8', '#ff9aa8'][i % 4]; c.fillRect(24 + (i % 3) * 30, 20 + i * 18, 60 + R() * 280, 8); } });
const RB = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 3, r);
// room: floor, back wall with a wainscot, side wall, ceiling
mk(new THREE.PlaneGeometry(14, 12), 0xffffff, { T: 20.2, top: 20.2 }, { map: wood, rot: [-Math.PI / 2, 0, 0], r: 0.55, cast: false });
mk(new THREE.PlaneGeometry(14, 6), 0x9fd3c7, { T: 21.4, grad: 1.2 }, { p: [0, 3, -3.2], cast: false });
mk(RB(14, 1.0, 0.06, 0.02), 0x5f9f93, 21.2, { p: [0, 0.5, -3.15] });
mk(new THREE.PlaneGeometry(14, 6), 0xd8ece4, 21.3, { p: [-3.4, 3, 0], rot: [0, Math.PI / 2, 0], cast: false });
mk(new THREE.PlaneGeometry(14, 12), 0xc9c4b8, 22.5, { p: [0, 3.4, 0], rot: [Math.PI / 2, 0, 0], cast: false });
for (const x of [-1.2, 1.2]) mk(RB(1.0, 0.04, 0.5, 0.01), 0xffffff, 31, { p: [x, 3.38, -0.8], em: 0xfff4dd, ei: 0.5, cast: false });
// window with a snowy morning outside (glass is opaque to infrared: the pane reads cold)
mk(new THREE.PlaneGeometry(3.6, 2.6), 0xffffff, 6.5, { p: [0.0, 2.1, -3.6], map: snow, em: 0xffffff, ei: 0.0, cast: false }).material.emissiveMap = snow;
scene.children[scene.children.length - 1].material.emissiveIntensity = 0.28;
const frameCol = 0xfafaf6;
for (const [x, y, w, h] of [[0, 3.15, 2.5, 0.12], [0, 1.05, 2.5, 0.12], [-1.2, 2.1, 0.12, 2.2], [1.2, 2.1, 0.12, 2.2], [0, 2.1, 0.08, 2.0], [0, 2.1, 2.4, 0.08]]) mk(RB(w, h, 0.14, 0.02), frameCol, 12, { p: [x, y, -3.1] });
mk(RB(2.7, 0.08, 0.3, 0.02), frameCol, 18, { p: [0, 0.98, -3.0] });
const glass = mk(new THREE.PlaneGeometry(2.3, 2.0), 0xcfe8ff, { T: 7.5, glass: 1 }, { p: [0, 2.1, -3.15], op: 0.18, r: 0.05, cast: false });
glass.material.depthWrite = false;
// wall clock and the thermostat (22 °C)
const clockTex = tex(256, 256, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1d1424'; c.lineWidth = 14; c.beginPath(); c.arc(128, 128, 112, 0, 7); c.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.lineWidth = i % 3 ? 4 : 9; c.beginPath(); c.moveTo(128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); c.lineTo(128 + Math.sin(a) * 104, 128 - Math.cos(a) * 104); c.stroke(); }
  c.lineCap = 'round'; c.lineWidth = 12; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + 58, 128); c.stroke(); c.lineWidth = 8; c.beginPath(); c.moveTo(128, 128); c.lineTo(128, 128 - 86); c.stroke();
  c.fillStyle = '#e2474b'; c.beginPath(); c.arc(128, 128, 10, 0, 7); c.fill(); });
mk(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 40), 0xffffff, 21.5, { p: [2.45, 2.75, -3.12], rot: [Math.PI / 2, 0, 0] });
mk(new THREE.PlaneGeometry(0.62, 0.62), 0xffffff, 21.5, { p: [2.45, 2.75, -3.085], map: clockTex, cast: false });
const calTex = tex(512, 600, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#e2474b'; c.fillRect(0, 0, w, 110); c.fillStyle = '#fff'; c.font = '800 70px "Baloo"'; c.textAlign = 'center'; c.fillText('THIS MONTH', w / 2, 82);
  c.fillStyle = '#1d1424'; c.font = '600 40px "Plex"';
  for (let i = 0; i < 30; i++) { const x = 40 + (i % 7) * 68, y = 170 + Math.floor(i / 7) * 92; c.fillText(String(i + 1), x + 12, y + 10); }
  c.strokeStyle = '#e2474b'; c.lineWidth = 9; c.beginPath(); c.ellipse(40 + 6 * 68 + 12, 170 + 3 * 92, 40, 36, 0, 0, 7); c.stroke();
  c.lineWidth = 6; c.strokeStyle = '#1d1424'; for (const i of [20, 21, 22, 23]) { const x = 40 + (i % 7) * 68, y = 170 + Math.floor(i / 7) * 92; c.beginPath(); c.moveTo(x - 6, y - 26); c.lineTo(x + 34, y + 14); c.stroke(); } });
mk(RB(0.78, 0.92, 0.03, 0.01), 0xffffff, 21.4, { p: [-1.75, 2.6, -3.12] });
mk(new THREE.PlaneGeometry(0.72, 0.86), 0xffffff, 21.4, { p: [-1.75, 2.6, -3.1], map: calTex, cast: false });
const thermo = mk(RB(0.34, 0.46, 0.06, 0.04), 0xf7f7f2, { T: 23.4 }, { p: [1.85, 1.75, -3.12] });
const tdisp = window.TDISP = tex(256, 160, (c, w, h) => { c.fillStyle = '#16303a'; c.fillRect(0, 0, w, h); c.fillStyle = '#7ff0d0'; c.font = 'bold 92px "Plex"'; c.textAlign = 'center'; c.fillText('22°', w / 2, 116); });
mk(new THREE.PlaneGeometry(0.24, 0.15), 0xffffff, 24, { p: [1.85, 1.8, -3.085], map: tdisp, em: 0xffffff, ei: 0.6, cast: false }).material.emissiveMap = tdisp;
// two desks against the wall, monitors, a lamp, a plant
for (const x of [-1.55, 1.55]) {
  mk(RB(1.9, 0.07, 0.85, 0.02), 0xf6f3ec, 21.6, { p: [x, 1.0, -2.55], r: 0.4 });
  for (const lx of [-0.85, 0.85]) mk(RB(0.06, 1.0, 0.7, 0.02), 0x3b3f4a, 21.2, { p: [x + lx, 0.5, -2.55], m: 0.6, r: 0.4 });
  const mon = mk(RB(0.95, 0.58, 0.05, 0.02), 0x232832, { T: 29.5, spot: [0, 0.1, 0.5, 6] }, { p: [x, 1.55, -2.75], r: 0.3 });
  mk(new THREE.PlaneGeometry(0.86, 0.5), 0xffffff, 33.5, { p: [x, 1.55, -2.72], map: code, em: 0xffffff, ei: 0.85, cast: false }).material.emissiveMap = code;
  mk(RB(0.08, 0.3, 0.08, 0.02), 0x2c303a, 23, { p: [x, 1.18, -2.78] });
}
mk(new THREE.CylinderGeometry(0.13, 0.1, 0.32, 24), 0xe07a5f, 20.5, { p: [-2.85, 0.16, -2.6] });
for (let i = 0; i < 14; i++) mk(new THREE.SphereGeometry(0.16 + R() * 0.08, 16, 12), [0x4f9d5d, 0x5fb36a, 0x3f8a52][i % 3], 19.6, { p: [-2.85 + (R() - .5) * 0.45, 0.45 + R() * 0.75, -2.6 + (R() - .5) * 0.4] });
mk(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 12), 0x30343e, 24, { p: [2.25, 1.25, -2.5], rot: [0, 0, -0.3] });
mk(new THREE.ConeGeometry(0.14, 0.18, 24, 1, true), 0xffc23d, 30, { p: [2.18, 1.47, -2.45], rot: [0, 0, 2.6], m: 0.2, r: 0.4 });
mk(new THREE.SphereGeometry(0.05, 16, 12), 0xffffff, 48, { p: [2.13, 1.43, -2.43], em: 0xfff0c0, ei: 3 });
// lights: cool daylight through the window, warm ceiling panels
scene.add(new THREE.HemisphereLight(0xe8f2ff, 0xc99a6a, 0.9));
const sun = new THREE.DirectionalLight(0xdfeaff, 1.6); sun.position.set(1.5, 4.5, -6); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 20 }); sun.shadow.bias = -0.0005; sun.shadow.radius = 4;
scene.add(sun);
for (const x of [-1.2, 1.2]) { const l = new THREE.PointLight(0xffe2b8, 3.2, 9, 1.6); l.position.set(x, 3.1, -0.6); scene.add(l); }
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 60);
camera.position.set(0, 1.55, 3.4); camera.lookAt(0, 1.55, -3);

// thermal material: writes (T-10)/40 into the red channel of a float target
const TM = new THREE.ShaderMaterial({
  uniforms: { uT: { value: 20 }, uGrad: { value: 0 }, uSpot: { value: new THREE.Vector4() }, uSpotT: { value: 0 }, uTime: { value: 0 } },
  vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform float uT, uGrad, uSpotT, uTime; uniform vec4 uSpot; varying vec3 vW;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
  void main(){
    float T = uT + uGrad*(vW.y - 1.5)*0.35;                     // warm air under the ceiling
    T += 0.25*(h(floor(vW.xz*6.0) + floor(vW.y*6.0)) - 0.5);
    gl_FragColor = vec4(clamp((T - 10.0)/40.0, 0.0, 1.0), 0, 0, 1);
  }`,
});
function setPass(thermal) {
  for (const o of scene.children) if (o.isMesh) {
    if (!thermal) { o.material = o.userData.vis; o.visible = true; continue; }
    const T = o.userData.T;
    if (T && T.glass) { o.visible = true; }
    const m = TM.clone(); m.uniforms.uT.value = typeof T === 'number' ? T : T.T; m.uniforms.uGrad.value = (T && T.grad) || 0;
    o.material = m;
    if (o.userData.vis.transparent && !(T && T.glass)) o.visible = false;
  }
}
// build both material sets once
for (const o of scene.children) if (o.isMesh) { const T = o.userData.T; const m = TM.clone(); m.uniforms.uT.value = typeof T === 'number' ? T : T.T; m.uniforms.uGrad.value = (T && T.grad) || 0; o.userData.th = m; }
function usePass(thermal) { for (const o of scene.children) if (o.isMesh) { o.material = thermal ? o.userData.th : o.userData.vis; if (o === glass) { o.material.transparent = !thermal; o.material.opacity = thermal ? 1 : 0.18; o.material.depthWrite = thermal; } } }

// ---------------------------------------------------------------- targets
// ---------------------------------------------------------------- targets and passes
const rtVis = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
const rtT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const rtS = new THREE.WebGLRenderTarget(SW, SH, { type: THREE.FloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const mkC = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
const colC = mkC(), tmpC = mkC(), hudC = mkC(), inC = mkC();
const cx2 = colC.getContext('2d'), tx = tmpC.getContext('2d', { willReadFrequently: true }), hx = hudC.getContext('2d'), ix = inC.getContext('2d');
const colT = new THREE.CanvasTexture(colC), tmpT = new THREE.CanvasTexture(tmpC), hudT = new THREE.CanvasTexture(hudC), inT = new THREE.CanvasTexture(inC);
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const QV = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const sensorMat = new THREE.ShaderMaterial({
  uniforms: { tT: { value: rtT.texture }, tC: { value: tmpT }, uFrame: { value: 0 }, uUseRoom: { value: 1 }, uRoomT: { value: 21 } },
  vertexShader: QV, fragmentShader: `uniform sampler2D tT, tC; uniform float uFrame, uUseRoom, uRoomT; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
  float tempAt(vec2 uv){ vec4 c = texture2D(tC, uv); float room = uUseRoom > 0.5 ? texture2D(tT, uv).r*40.0 + 10.0 : uRoomT; return mix(room, c.r*20.0 + 20.0, c.a); }
  void main(){
    vec2 px = vec2(1.0/${SW}.0, 1.0/${SH}.0); float s = 0.0, wsum = 0.0;
    for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 o = vec2(float(i), float(j))*0.45; float w = exp(-dot(o,o)*0.9); s += tempAt(vUv + o*px)*w; wsum += w; }
    float T = s/wsum; vec2 g = floor(vUv*vec2(${SW}.0, ${SH}.0));
    T += 0.12*(h(g + uFrame*1.37) - 0.5)*2.0; T += 0.07*(h(vec2(g.x, 3.1)) - 0.5); vec2 d = vUv - 0.5; T -= 0.6*dot(d, d);
    gl_FragColor = vec4(T, 0, 0, 1);
  }`,
});
const finalMat = new THREE.ShaderMaterial({
  uniforms: { tVis: { value: rtVis.texture }, tCol: { value: colT }, tS: { value: rtS.texture }, tHud: { value: hudT }, tIn: { value: inT },
    uSplit: { value: -1 }, uLo: { value: 15 }, uHi: { value: 38 }, uMode: { value: 0 }, uWhip: { value: 0 }, uIris: { value: new THREE.Vector4() } },
  vertexShader: QV, fragmentShader: `uniform sampler2D tVis, tCol, tS, tHud, tIn; uniform float uSplit, uLo, uHi, uMode, uWhip; uniform vec4 uIris; varying vec2 vUv;
  vec3 iron(float x){
    vec3 c0=vec3(0.,0.,.03), c1=vec3(.08,.03,.34), c2=vec3(.33,.04,.58), c3=vec3(.62,.08,.58), c4=vec3(.86,.22,.33), c5=vec3(.98,.47,.08), c6=vec3(1.,.76,.14), c7=vec3(1.,.99,.87);
    x = clamp(x,0.,1.)*7.0; if(x<1.) return mix(c0,c1,x); if(x<2.) return mix(c1,c2,x-1.); if(x<3.) return mix(c2,c3,x-2.); if(x<4.) return mix(c3,c4,x-3.); if(x<5.) return mix(c4,c5,x-4.); if(x<6.) return mix(c5,c6,x-5.); return mix(c6,c7,x-6.); }
  vec3 visAt(vec2 uv){ vec3 v = uMode > 1.5 ? vec3(0.) : pow(max(texture2D(tVis, uv).rgb, 0.0), vec3(1.0/2.2)); vec4 ch = texture2D(tCol, uv); return mix(v, ch.rgb, ch.a); }
  void main(){
    vec3 vis = visAt(vUv);
    if(uWhip > 0.01){ vec3 acc = vec3(0.); for(int i=-6;i<=6;i++){ acc += visAt(vUv + vec2(float(i)*0.012*uWhip, 0.)); } vis = acc/13.0; }
    vec2 px = vec2(1.0/${SW}.0, 1.0/${SH}.0);
    float T = texture2D(tS, vUv).r;
    float bl = 0.25*(texture2D(tS, vUv+vec2(px.x,0.)).r + texture2D(tS, vUv-vec2(px.x,0.)).r + texture2D(tS, vUv+vec2(0.,px.y)).r + texture2D(tS, vUv-vec2(0.,px.y)).r);
    T += 0.6*(T - bl);
    vec3 th = iron((T - uLo)/(uHi - uLo));
    float y = 1.0 - vUv.y;
    vec3 col = (uMode > 0.5 && uMode < 1.5) ? th : (y < uSplit ? th : vis);
    if(uSplit > 0.0 && uSplit < 1.0 && uMode < 0.5){ float e = abs(y - uSplit)*${H}.0; col = mix(col, vec3(1.), smoothstep(3.0, 0.0, e)); col += vec3(1.,.55,.2)*0.25*smoothstep(40.0, 0.0, uSplit*${H}.0 - y*${H}.0)*step(y, uSplit); }
    if(uIris.w > 0.5){ vec2 p = vec2(vUv.x*${W}.0, y*${H}.0); float d = length(p - uIris.xy); col = mix(texture2D(tIn, vUv).rgb, col, smoothstep(uIris.z - 1.0, uIris.z + 1.0, d)); }
    vec4 hud = texture2D(tHud, vUv); col = mix(col, hud.rgb, hud.a);
    gl_FragColor = vec4(col, 1.0);
  }`,
});

// ---------------------------------------------------------------- timeline (seconds); voice lengths come from out/voice/dur.json
const TL = { v: { n1: 0.4, s1: 4.7, w1: 6.2, n2: 7.6, n3: 11.2, n4: 18.6, n5: 22.9, n6: 28.1, n7: 35.5, w2: 41.4, s2: 43.1 },
  scan: [11.3, 12.7], cmp: 12.9, dive: [17.2, 18.3], estrogenOff: 24.0, counter: 28.4, sugar: 35.5, out: [40.4, 41.3], slide: 43.0, end: 45.5 };
let DUR = {}, LINES = [];
const speaking = (id, t) => t >= TL.v[id] && t < TL.v[id] + (DUR[id] || 1);
const ease = k => k * k * (3 - 2 * k), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, seg = (t, a, d) => clamp((t - a) / d, 0, 1);

// office framing: [t, centre x, centre y, zoom] in base pixels; equal times are hard cuts
const VK = [
  [0, 540, 1000, 1.0], [1.999, 540, 1012, 1.12],            // wide: Winnie eating, push in
  [2.0, 250, 1430, 2.3], [4.399, 330, 1430, 2.42],           // insert: the empty lunch box, the wrapper, the chips (pan)
  [4.4, 765, 1005, 1.9], [6.099, 765, 995, 2.02],            // Sonny, one eyebrow up
  [6.1, 285, 1005, 1.9], [7.399, 285, 995, 2.05],            // Winnie, mouth full
  [7.4, 20, 590, 2.6], [8.999, 20, 590, 3.0],                // insert: the calendar, punch in on the circled date
  [9.0, 285, 1030, 1.6], [11.199, 285, 1005, 1.85],          // Winnie, worried, slow push
  [11.2, 300, 950, 1.45], [17.2, 300, 940, 1.55],            // the scan line comes down
  [40.4, 560, 1000, 1.22], [41.299, 560, 1000, 1.22],        // the lens closes back onto her head
  [41.3, 285, 1010, 1.85], [42.999, 285, 998, 2.0],          // Winnie: "So I'm not greedy."
  [43.0, 660, 1420, 1.9], [43.999, 610, 1420, 2.05],         // insert: Sonny's chips slide over
  [44.0, 540, 1000, 1.12], [45.5, 540, 1000, 1.0]];          // wide again: the loop
const CUTS = [2.0, 4.4, 6.1, 7.4, 9.0, 41.3, 43.0, 44.0, 20.6, 22.8, 24.0, 25.3, 28.1, 30.6, 33.0, 35.5, 37.9];
// the control room camera: [t, centre x, centre y, zoom]
const RK = [[18.3, 540, 960, 1.0], [20.599, 540, 910, 1.08], [20.6, 810, 1010, 2.1], [22.799, 810, 995, 2.3], [22.8, 270, 1010, 2.1], [23.999, 270, 1000, 2.25],
  [24.0, 540, 700, 1.8], [25.299, 560, 680, 2.05], [25.3, 540, 960, 1.0], [28.099, 520, 960, 1.06], [28.1, 560, 310, 1.45], [30.599, 560, 310, 1.55],
  [30.6, 700, 900, 1.5], [32.999, 700, 880, 1.62], [33.0, 600, 330, 1.4], [35.499, 600, 330, 1.48], [35.5, 540, 960, 1.0], [37.899, 540, 940, 1.07],
  [37.9, 560, 1120, 2.2], [40.4, 560, 1100, 2.4]];
const keyAt = (K, t) => { for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const a = K[i - 1], b = K[i], k = ease(clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1)); return { cx: lerp(a[1], b[1], k), cy: lerp(a[2], b[2], k), z: lerp(a[3], b[3], k) }; } const l = K[K.length - 1]; return { cx: l[1], cy: l[2], z: l[3] }; };
const whipAt = t => CUTS.reduce((m, c) => Math.max(m, 1 - Math.abs(t - c) / 0.1), 0);
function viewAt(t) { return keyAt(VK, t); }
const toScr = (v, x, y) => [W / 2 + (x - v.cx) * v.z, H / 2 + (y - v.cy) * v.z];
function setView(v) { camera.setViewOffset(W * v.z, H * v.z, v.cx * v.z - W / 2, v.cy * v.z - H / 2, W, H); camera.updateProjectionMatrix(); }

// ---------------------------------------------------------------- the office cast + the foreground desk
const WIN = [285, 1190, 1.45], SON = [765, 1190, 1.45];
function chipsBag(p, x, y, s, open) {
  p.shape(smooth([[x - 70 * s, y - 110 * s], [x + 70 * s, y - 116 * s], [x + 82 * s, y + 40 * s], [x - 80 * s, y + 44 * s]], 1), { fill: '#ffcd3c', T: 22.5, shade: [[[[x + 20 * s, y - 130 * s], [x + 100 * s, y - 130 * s], [x + 100 * s, y + 60 * s], [x + 30 * s, y + 60 * s]], '#f0b020', 22.4]] });
  p.shape(ell(x, y - 40 * s, 36 * s, 30 * s), { fill: '#e2474b', T: 22.5, line: 5 });
  if (open) p.shape(smooth([[x - 66 * s, y - 108 * s], [x - 20 * s, y - 150 * s], [x + 30 * s, y - 140 * s], [x + 66 * s, y - 112 * s]], 1), { fill: '#f6d27a', T: 22.6, line: 5 });
}
function desk(ctx, mode, v, t) {
  const [ox, oy] = toScr(v, 0, 0), p = new Pen(ctx, mode, ox, oy, v.z, 41);
  p.shape([[-200, 1420], [1300, 1420], [1300, 2400], [-200, 2400]], { fill: '#d9a066', T: 22.2, shade: [[[[-200, 1420], [1300, 1420], [1300, 1470], [-200, 1470]], '#e8b47c', 22.4]] });
  p.line([[-200, 1470], [1300, 1470]], 5);
  // Winnie's side: an empty lunch box, a chocolate wrapper, an open bag of chips
  p.shape(smooth([[40, 1390], [210, 1386], [214, 1446], [44, 1450]], 1), { fill: '#7fc8f8', T: 22.3 });
  p.shape(smooth([[56, 1398], [196, 1394], [198, 1436], [58, 1440]], 1), { fill: '#e8f6ff', T: 22.3, line: 4 });
  p.shape(smooth([[250, 1430], [350, 1414], [362, 1446], [262, 1462]], 1), { fill: '#7a4a2c', T: 22.6 });
  p.shape(smooth([[300, 1422], [360, 1412], [366, 1440], [306, 1450]], 1), { fill: '#c9c9d6', T: 22.4, line: 4 });
  chipsBag(p, 440, 1440, 0.62, true);
  for (let i = 0; i < 9; i++) p.dot(380 + (i * 37) % 140, 1452 + (i * 13) % 18, 4 + (i % 3), '#f0b020');
  // Sonny's side: a keyboard, his own chips (slid over at the end)
  p.shape(smooth([[680, 1440], [1000, 1436], [1006, 1478], [684, 1482]], 1), { fill: '#3b3f4a', T: 22.8 });
  for (let i = 0; i < 9; i++) p.line([[700 + i * 34, 1452], [722 + i * 34, 1452]], 6, '#9aa3b5');
  const k = ease(seg(t, TL.slide, 0.6)); chipsBag(p, lerp(930, 600, k), 1436, 0.55, false);
}
function drawWinnie(ctx, mode, x, y, s, t, o) { setMode(ctx, mode === 'tmp' ? 'tmp' : 'col', o.dT || 0); winnieA(ctx, x, y, s, o); setMode(ctx, 'col'); }
function drawSonny(ctx, mode, x, y, s, t, o) { setMode(ctx, mode === 'tmp' ? 'tmp' : 'col', o.dT || 0); sonnyA(ctx, x, y, s, o); setMode(ctx, 'col'); }
function cast(ctx, mode, v, t, dT = 0) {
  const tw = Math.floor(t * 12) % 2;
  const chew = (t < 4.6) || (t > 7.4 && t < 11.0) || (t >= TL.out[0] && t < TL.v.w2), wTalk = speaking('w1', t) || speaking('w2', t);
  const sTalk = speaking('s1', t) || speaking('s2', t);
  const [wx, wy] = toScr(v, WIN[0], WIN[1]); const [sx, sy] = toScr(v, SON[0], SON[1]);
  const breathe = 1 + 0.012 * Math.sin(Math.floor(t * 12) / 12 * 2.4);
  const blinkW = (t % 2.9) < 0.12, blinkS = ((t + 1.3) % 3.4) < 0.12;
  const happyW = t > TL.v.w2 + DUR.w2 - 0.2 || (t > 43.5);
  drawWinnie(ctx, mode, wx, wy, WIN[2] * v.z * breathe, t, { bite: chew && (t % 1.6) < 0.35, dT,
    mouth: wTalk ? (tw ? 'open' : 'smile') : chew ? (tw ? 'chew' : 'neutral') : (happyW ? 'smile' : 'neutral'),
    look: (t > 4.4 && t < 7.4) || t > 43 ? 0.8 : 0, worried: t > 9.0 && t < 11.2, shock: t > 6.1 && t < 6.6, happy: happyW && !wTalk, blink: blinkW && !happyW });
  drawSonny(ctx, mode, sx, sy, SON[2] * v.z * breathe, t, { mouth: sTalk ? (tw ? 'open' : 'smug') : (t > 4.4 && t < 7.4 ? 'neutral' : 'smug'),
    look: -0.8, lid: 0.42, raised: speaking('s1', t), shock: t > 6.4 && t < 7.0, happy: t > 44.2, blink: blinkS, fan: 0.25 * Math.sin(Math.floor(t * 12) / 12 * 2 * Math.PI * 2.2), dT });
  desk(ctx, mode, v, t);
  return { winHead: toScr(v, WIN[0], WIN[1] - 130 * WIN[2]) };
}

// ---------------------------------------------------------------- inside her head: the appetite control room (2D)
function blob(ctx, x, y, s, t, col, shade, letter, o = {}) {
  const p = new Pen(ctx, 'col', x, y, s, o.seed || 5), bob = Math.abs(Math.sin(Math.floor(t * 12) / 12 * Math.PI * 2 * (o.walk ? 2 : 0.6))) * (o.walk ? 18 : 6);
  p.oy -= bob * s;
  for (const sx of [-1, 1]) p.shape(ell(sx * 52, 150 + (o.walk ? (sx * Math.sin(t * 14)) * 10 : 0), 46, 26), { fill: shade, line: 7 });
  for (const [hx, hy] of (o.hands || [[-150, 40], [150, 40]])) p.line([[0, 20], [(hx) * 0.5, (hy + 20) * 0.5], [hx, hy]], 16, LINE), p.line([[0, 20], [hx * 0.5, (hy + 20) * 0.5], [hx, hy]], 9, col);
  p.shape(smooth([[-120, 30], [-104, -110], [0, -150], [104, -110], [120, 30], [80, 140], [-80, 140]], 2), { fill: col, shade: [[ell(70, 0, 90, 170), shade]] });
  for (const [hx, hy] of (o.hands || [[-150, 40], [150, 40]])) p.shape(ell(hx, hy, 22, 22), { fill: col, line: 6 });
  eyes(p, { y: -50, gap: 34, rx: 32, ry: 36, look: o.look || [0, 0], lid: o.lid || 0, brow: o.brow || 0, browY: -100, skin: col, skinT: 30 });
  if (o.mouth === 'smug') p.shape(bez([-40, 30], [-20, 56], [26, 50], [44, 22], [14, 34], [-14, 38], [-40, 30]), { fill: '#7a2633', line: 6 });
  else if (o.mouth === 'o') p.shape(ell(0, 40, 16, 20), { fill: '#7a2633', line: 6 });
  else p.line([[-30, 34], [0, 46], [30, 34]], 7);
  p.shape(ell(0, 95, 34, 34), { fill: '#fff8e6', line: 6 });
  ctx.save(); ctx.font = `800 ${Math.round(46 * s)}px "Baloo"`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = LINE; ctx.fillText(letter, x, y + 98 * s - bob * s); ctx.restore();
}
const DIAL = { x: 540, y: 790, r: 300 }, BY = 1070;
const dialPt = (v, r = DIAL.r * 0.82) => { const a = Math.PI + v * Math.PI; return [DIAL.x + Math.cos(a) * r, DIAL.y + Math.sin(a) * r]; };
function needleAt(t) {
  let v = 0.28;
  v = lerp(v, 0.55, ease(seg(t, 19.0, 1.6)));                                      // progesterone turns it up
  const k = seg(t, TL.estrogenOff + 0.2, 0.5); v = lerp(v, 0.84, k < 1 ? ease(k) * 1.06 : 1); // estrogen lets go: it jumps
  if (t > TL.sugar) v += 0.03 * Math.sin(t * 9);
  return clamp(v, 0, 1);
}
function controlRoom(ctx, t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#e98aa0'; ctx.fillRect(0, 0, W, H);
  const cam = keyAt(RK, t); ctx.setTransform(cam.z, 0, 0, cam.z, W / 2 - cam.cx * cam.z, H / 2 - cam.cy * cam.z);
  ctx.fillStyle = '#f6b3c2'; ctx.fillRect(-400, -400, W + 800, 1670); ctx.fillStyle = '#e98aa0'; ctx.fillRect(-400, 1270, W + 800, H);
  const p = new Pen(ctx, 'col', 0, 0, 1, 61);
  for (let i = 0; i < 7; i++) { const y = 150 + i * 190; p.line(bez([-20, y], [200, y - 80], [300, y + 90], [540, y], [760, y - 90], [880, y + 80], [1100, y]), 26, '#f9cfda'); }
  p.line([[0, 1270], [W, 1270]], 7);
  // header board: the sign, then the counter
  p.shape(smooth([[120, 170], [960, 160], [968, 420], [112, 430]], 1), { fill: '#fff6e3', shade: [[[[600, 150], [980, 150], [980, 440], [640, 440]], '#f5e8cc']] });
  ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = LINE;
  if (t < TL.counter) { ctx.font = '800 92px "Baloo"'; ctx.fillText('APPETITE CONTROL', 540, 310); ctx.font = '600 34px "Plex"'; ctx.fillText('hypothalamus · inside Winnie', 540, 372); }
  else { const n = Math.round(170 * ease(seg(t, TL.counter + 0.2, 2.2))); ctx.font = '800 150px "Baloo"'; ctx.fillStyle = '#e2474b'; ctx.fillText(`+${n}`, 420, 340); ctx.fillStyle = LINE; ctx.font = '800 54px "Baloo"'; ctx.fillText('kcal / day', 750, 300); ctx.font = '600 32px "Plex"'; ctx.fillText(seg(t, TL.counter + 3.2, 0.1) > 0 ? '≈ one extra snack' : '', 760, 360); }
  ctx.restore();
  if (t >= TL.counter + 3.2) { const k = ease(seg(t, TL.counter + 3.2, 0.4)); const q = new Pen(ctx, 'col', 900, 330, 0.5 * k + 0.001, 62); chipsBag(q, 0, 0, 1, false); }
  // the dial
  const D = new Pen(ctx, 'col', DIAL.x, DIAL.y, 1, 63);
  D.shape([...ell(0, 0, DIAL.r + 40, DIAL.r + 40, Math.PI, Math.PI * 2, 60), [DIAL.r + 40, 60], [-DIAL.r - 40, 60]], { fill: '#fdf3e1' });
  const zones = [[0, 0.4, '#7bd389'], [0.4, 0.7, '#ffd166'], [0.7, 1, '#ef6f6c']];
  for (const [a, b, c] of zones) { const P = [...ell(0, 0, DIAL.r, DIAL.r, Math.PI + a * Math.PI, Math.PI + b * Math.PI, 20), ...ell(0, 0, DIAL.r - 70, DIAL.r - 70, Math.PI + b * Math.PI, Math.PI + a * Math.PI, 20)]; D.shape(P, { fill: c, line: 6 }); }
  for (let i = 0; i <= 10; i++) { const a = Math.PI + i / 10 * Math.PI; D.line([[Math.cos(a) * (DIAL.r - 80), Math.sin(a) * (DIAL.r - 80)], [Math.cos(a) * (DIAL.r - 110), Math.sin(a) * (DIAL.r - 110)]], 6); }
  ctx.save(); ctx.font = '800 46px "Baloo"'; ctx.fillStyle = LINE; ctx.textAlign = 'center'; ctx.fillText('FULL', DIAL.x - DIAL.r + 40, DIAL.y + 50); ctx.fillText('STARVING', DIAL.x + DIAL.r - 70, DIAL.y + 50); ctx.restore();
  const v = needleAt(t), tip = dialPt(v);
  D.line([[0, 0], [tip[0] - DIAL.x, tip[1] - DIAL.y]], 22, LINE); D.line([[0, 0], [tip[0] - DIAL.x, tip[1] - DIAL.y]], 11, '#e2474b');
  D.shape(ell(0, 0, 40, 40), { fill: '#2b2533', line: 6 });
  // tug of war on a rope tied to the needle: Estrogen pulls toward FULL, Progesterone toward STARVING
  const rope = (hx2, hy2, a) => { if (a <= 0) return; D.line([[tip[0] - DIAL.x, tip[1] - DIAL.y], [hx2 - DIAL.x, hy2 - DIAL.y]], 16, LINE); D.line([[tip[0] - DIAL.x, tip[1] - DIAL.y], [hx2 - DIAL.x, hy2 - DIAL.y]], 9, '#c08a52'); };
  const off = seg(t, TL.estrogenOff, 2.6), ex = lerp(270, -320, ease(off)), holding = off < 0.05;
  const lean = holding ? -0.18 : 0;
  if (holding) rope(ex + 90, BY - 40, 1);
  const pull = seg(t, 18.8, 0.6) * (t < 21.6 ? 1 : 1 - seg(t, 21.6, 0.5)), px = 810;
  if (pull > 0.1) rope(px - 90, BY - 40, 1);
  blob(ctx, ex + lean * 60, BY, 0.9, t, '#4cc3b5', '#35a497', 'E', { hands: holding ? [[90, -40], [130, -10]] : [[-130, -60], [150, 30]], walk: off > 0.05 && off < 1, look: off > 0.05 ? [-1, 0] : [0.7, -0.6], mouth: holding ? 'o' : null, brow: holding ? 0.6 : -0.2, seed: 7 });
  if (off > 0.05 && off < 1) { const sp = new Pen(ctx, 'col', ex - 150, BY - 190, 1, 71); sp.shape([[-96, -56], [96, -56], [96, 36], [-96, 36]], { fill: '#fff8e6', line: 6 }); ctx.save(); ctx.font = '800 36px "Baloo"'; ctx.fillStyle = LINE; ctx.textAlign = 'center'; ctx.fillText('OFF DUTY', ex - 150, BY - 205); ctx.font = '600 22px "Plex"'; ctx.fillText('back after period', ex - 150, BY - 170); ctx.restore(); }
  const hop = t > TL.sugar + 1 ? Math.abs(Math.sin(t * 7)) * 30 : (t > 30.6 && t < 33 ? Math.abs(Math.sin(t * 5)) * 16 : 0);
  blob(ctx, px, BY - hop, 0.9, t, '#ff9f43', '#ea8530', 'P', { hands: pull > 0.1 ? [[-90, -40], [-130, -10]] : (hop ? [[-150, -80], [150, -80]] : [[-150, 40], [140, -20]]), look: pull > 0.1 ? [-0.8, -0.8] : (t > 25.3 && t < 28 ? [-1, 0] : [-0.5, 0]), mouth: hop || (t > 24.1 && t < 25.3) ? 'o' : 'smug', lid: hop ? 0 : 0.35, brow: hop ? 0.4 : -0.3, seed: 9 });
  // sugar rain + mood meter
  if (t > TL.sugar) {
    for (let i = 0; i < 26; i++) {
      const t0 = TL.sugar + (i * 0.173) % 3.6, k = t - t0; if (k < 0) continue;
      const x = 80 + (i * 389) % 920, y = Math.min(1235 + (i % 3) * 12, -80 + 900 * k * k * 1.2), r = (i * 0.7) % 1;
      const q = new Pen(ctx, 'col', x, y, 1, 80 + i); const a = r * 1.5;
      q.shape([[-30, -30], [30, -30], [30, 30], [-30, 30]].map(([u, w]) => [u * Math.cos(a) - w * Math.sin(a), u * Math.sin(a) + w * Math.cos(a)]), { fill: '#ffffff', line: 6 });
    }
    const m = ease(seg(t, TL.sugar + 1.0, 2.5)); const M = new Pen(ctx, 'col', 540, 1150, 1, 90);
    M.shape([[-110, -90], [110, -90], [110, 70], [-110, 70]], { fill: '#fff6e3' });
    ctx.save(); ctx.font = '800 40px "Baloo"'; ctx.fillStyle = LINE; ctx.textAlign = 'center'; ctx.fillText('MOOD', 540, 1110); ctx.restore();
    M.line([[-80, 40], [80, 40]], 6); M.line([[0, 40], [Math.cos(Math.PI + m * 2.6) * 70, 40 + Math.sin(Math.PI + m * 2.6) * 70]], 9, '#e2474b');
  }
}

// ---------------------------------------------------------------- captions (Indonesian), HUD
const MONO = '"Plex", monospace', CAP = '"Baloo", sans-serif';
let CHUNKS = [];
// one cue per sentence (long sentences split in two), English over Indonesian; the sentences of both languages line up
function splitHalf(x) { const w = x.split(' '); if (x.length <= 48) return [x]; let best = 1, bd = 1e9; for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - x.length / 2); if (d < bd) { bd = d; best = i; } } return [w.slice(0, best).join(' '), w.slice(best).join(' ')]; }
const sentences = x => x.match(/[^.?!]+[.?!]+|[^.?!]+$/g).map(z => z.trim());
function buildChunks() {
  CHUNKS = [];
  for (const l of LINES) {
    const E = sentences(l.sub_en || l.text), I = sentences(l.sub_id), pairs = [];
    for (let i = 0; i < Math.max(E.length, I.length); i++) {
      const e = E[i] || '', d = I[i] || '', es = splitHalf(e), ds = splitHalf(d);
      if (es.length === 2 && ds.length === 2) { pairs.push([es[0], ds[0]], [es[1], ds[1]]); } else pairs.push([e, d]);
    }
    const tot = pairs.reduce((a, q) => a + q[0].length, 0), dd = DUR[l.id]; let t0 = TL.v[l.id];
    for (const [e, d] of pairs) { const k = dd * e.length / tot; CHUNKS.push({ t0, t1: t0 + Math.max(0.9, k + (pairs[pairs.length - 1][0] === e ? 0.35 : 0)), en: e, id: d }); t0 += k; }
  }
  for (let i = 0; i + 1 < CHUNKS.length; i++) CHUNKS[i].t1 = Math.min(CHUNKS[i].t1, CHUNKS[i + 1].t0);
}
function wrapLines(ctx, txt, maxW) { const w = txt.split(' '), L = []; let cur = ''; for (const x of w) { const n = cur ? cur + ' ' + x : x; if (ctx.measureText(n).width > maxW && cur) { L.push(cur); cur = x; } else cur = n; } if (cur) L.push(cur); return L; }
function caption(t) {
  const c = CHUNKS.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  const pop = 1 + 0.06 * (1 - ease(seg(t, c.t0, 0.12)));
  hx.save(); hx.textAlign = 'center'; hx.textBaseline = 'alphabetic'; hx.lineJoin = 'round';
  hx.font = `800 58px ${CAP}`; const EL = wrapLines(hx, c.en, 940);
  hx.font = `700 42px ${CAP}`; const IL = wrapLines(hx, c.id, 940);
  const bottom = 1535, h = EL.length * 64 + 10 + IL.length * 50;
  hx.translate(W / 2, bottom - h); hx.scale(pop, pop);
  let y = 52;
  hx.font = `800 58px ${CAP}`;
  for (const l of EL) { hx.lineWidth = 13; hx.strokeStyle = '#120c16'; hx.strokeText(l, 0, y); hx.fillStyle = '#ffffff'; hx.fillText(l, 0, y); y += 64; }
  y += 6; hx.font = `700 42px ${CAP}`;
  for (const l of IL) { hx.lineWidth = 10; hx.strokeStyle = '#120c16'; hx.strokeText(l, 0, y); hx.fillStyle = '#ffe27a'; hx.fillText(l, 0, y); y += 50; }
  hx.restore();
}
function halo(fn) { hx.save(); hx.shadowColor = 'rgba(0,0,0,.85)'; hx.shadowBlur = 6; fn(); hx.restore(); }
function ironCSS(x) { const S = [[0, 0, 8], [20, 8, 87], [84, 10, 148], [158, 20, 148], [219, 56, 84], [250, 120, 20], [255, 194, 36], [255, 252, 222]]; x = clamp(x, 0, 1) * 7; const i = Math.min(6, Math.floor(x)), f = x - i, a = S[i], b = S[i + 1]; return `rgb(${a[0] + (b[0] - a[0]) * f | 0},${a[1] + (b[1] - a[1]) * f | 0},${a[2] + (b[2] - a[2]) * f | 0})`; }
function scaleBar(lo, hi) {
  const x = 44, y0 = 300, y1 = 1100;
  for (let i = 0; i <= 200; i++) { hx.fillStyle = ironCSS(1 - i / 200); hx.fillRect(x, y0 + (y1 - y0) * i / 200, 26, (y1 - y0) / 200 + 1); }
  halo(() => { hx.strokeStyle = '#fff'; hx.lineWidth = 2; hx.strokeRect(x, y0, 26, y1 - y0); hx.fillStyle = '#fff'; hx.font = `600 30px ${MONO}`; hx.fillText(hi.toFixed(1) + '°C', x + 36, y0 + 10); hx.fillText(lo.toFixed(1) + '°C', x + 36, y1 + 8); });
}
function box(x0, y0, x1, y1, title, avg) {
  halo(() => { hx.strokeStyle = '#fff'; hx.lineWidth = 3; hx.setLineDash([14, 8]); hx.strokeRect(x0, y0, x1 - x0, y1 - y0); hx.setLineDash([]);
    hx.font = `600 30px ${MONO}`; hx.fillStyle = '#fff'; hx.fillText(title, x0 + 4, y0 - 58); hx.font = `600 42px ${MONO}`; hx.fillText(`${avg.toFixed(1)}°C`, x0 + 4, y0 - 14); });
}
function ring(cx, cy, r, a) {
  if (a <= 0.01 || r > 2500) return;
  hx.save(); hx.globalAlpha = a; hx.lineWidth = 14; hx.strokeStyle = '#120c16'; hx.beginPath(); hx.arc(cx, cy, r, 0, 7); hx.stroke(); hx.lineWidth = 6; hx.strokeStyle = '#ffffff'; hx.beginPath(); hx.arc(cx, cy, r, 0, 7); hx.stroke(); hx.restore();
}
const sbuf = new Float32Array(SW * SH * 4);
const sAt = (x, y) => { const i = clamp(Math.floor(x / W * SW), 0, SW - 1), j = clamp(Math.floor((1 - y / H) * SH), 0, SH - 1); return sbuf[(j * SW + i) * 4]; };
function sMean(x0, y0, x1, y1, md) { let s = 0, n = 0; for (let y = y0; y < y1; y += 4) for (let x = x0; x < x1; x += 4) if (md[(y * W + x) * 4 + 3] > 200) { s += sAt(x, y); n++; } return n ? s / n : 0; }

// ---------------------------------------------------------------- one frame
function sensor(useRoom) { sensorMat.uniforms.uUseRoom.value = useRoom; quad.material = sensorMat; renderer.setRenderTarget(rtS); renderer.render(qs, qc); renderer.readRenderTargetPixels(rtS, 0, 0, SW, SH, sbuf); }
function office(t, v, thermal) {
  setView(v);
  usePass(false); renderer.setRenderTarget(rtVis); renderer.render(scene, camera);
  cast(cx2, 'col', v, t); colT.needsUpdate = true;
  if (thermal) { usePass(true); renderer.setRenderTarget(rtT); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
    tx.setTransform(1, 0, 0, 1, 0, 0); tx.clearRect(0, 0, W, H); tx.filter = 'blur(6px)'; cast(tx, 'tmp', v, t); tx.filter = 'none'; tmpT.needsUpdate = true; sensor(1); }
}
function renderFrame(t) {
  const f = Math.round(t * FPS); setBoil(Math.floor(f * 12 / FPS) % 3); sensorMat.uniforms.uFrame.value = f % 97;
  hx.setTransform(1, 0, 0, 1, 0, 0); hx.clearRect(0, 0, W, H);
  const U = finalMat.uniforms; U.uIris.value.set(0, 0, 0, 0); U.uSplit.value = -1; U.uMode.value = 0; U.uWhip.value = whipAt(t);
  cx2.setTransform(1, 0, 0, 1, 0, 0); cx2.clearRect(0, 0, W, H);
  if (t < TL.scan[0]) office(t, viewAt(t), false);
  else if (t < TL.cmp) {                                                   // the scan line comes down over Winnie
    const v = viewAt(t); office(t, v, true);
    const sp = ease(seg(t, TL.scan[0], TL.scan[1] - TL.scan[0])); U.uSplit.value = sp * 1.02; U.uLo.value = 24; U.uHi.value = 38;
    if (sp * H > 420) scaleBar(24, 38);
    const hd = toScr(v, WIN[0], WIN[1] - 105 * WIN[2]);
    if (sp * H > hd[1] + 60) halo(() => { hx.strokeStyle = '#fff'; hx.lineWidth = 3; hx.beginPath(); hx.arc(hd[0], hd[1], 18, 0, 7); hx.stroke(); hx.font = `600 36px ${MONO}`; hx.fillStyle = '#fff'; hx.fillText(sAt(hd[0], hd[1]).toFixed(1) + '°C', hd[0] + 40, hd[1] + 12); });
  } else if (t < TL.dive[1]) {                                             // same Winnie, two weeks apart, one locked scale
    const lo = 22, hi = 36; U.uMode.value = 1; U.uLo.value = lo; U.uHi.value = hi;
    const P = [[285, 1150, 1.25, 0, 'DAY 8'], [800, 1150, 1.25, 0.4, 'DAY 24']];
    tx.setTransform(1, 0, 0, 1, 0, 0); tx.clearRect(0, 0, W, H); tx.filter = 'blur(5px)';
    for (const [x, y, s, dT] of P) drawWinnie(tx, 'tmp', x, y, s, t, { mouth: 'neutral', dT });
    { const g = Math.round(T2G(22.2) * 255); tx.fillStyle = `rgb(${g},${g},${g})`; tx.fillRect(0, 1420, W, H); }
    tx.filter = 'none'; tmpT.needsUpdate = true; sensorMat.uniforms.uRoomT.value = 22; sensor(0);
    const md = tx.getImageData(0, 0, W, H).data;
    const fy = 1150 - 120 * 1.25, a = sMean(285 - 50, fy - 10, 285 + 50, fy + 50, md), b = sMean(800 - 50, fy - 10, 800 + 50, fy + 50, md);
    const hudOn = t < TL.dive[0] + 0.25;
    if (hudOn) { scaleBar(lo, hi); box(285 - 60, fy - 50, 285 + 60, fy + 40, 'DAY 8', a); box(800 - 60, fy - 50, 800 + 60, fy + 40, 'DAY 24', b); }
    if (hudOn && t > TL.cmp + 1.6) halo(() => { hx.font = `800 120px ${CAP}`; hx.textAlign = 'center'; hx.fillStyle = '#ffd166'; hx.fillText(`+${(Math.round(b * 10) - Math.round(a * 10)) / 10}°C`, 540, 640); });
    if (t >= TL.dive[0]) {                                                 // the lens opens on her head
      controlRoom(ix, t); inT.needsUpdate = true;
      const k = ease(seg(t, TL.dive[0], TL.dive[1] - TL.dive[0])), r = lerp(70, 2300, k * k), c = [lerp(800, 540, k), lerp(fy, 960, k)];
      U.uIris.value.set(c[0], c[1], r, 1); ring(c[0], c[1], r, 1 - seg(k, 0.6, 0.3));
    }
  } else if (t < TL.out[0]) { controlRoom(cx2, t); colT.needsUpdate = true; U.uMode.value = 2; }
  else {                                                                   // back out to the office, then the payoff
    const v = viewAt(t); office(t, v, false);
    if (t < TL.out[1] + 0.5) {
      const hd = toScr(v, WIN[0], WIN[1] - 130 * WIN[2]), k = ease(seg(t, TL.out[0], TL.out[1] - TL.out[0])), r = lerp(2300, 0.1, Math.sqrt(k)), c = [lerp(540, hd[0], k), lerp(960, hd[1], k)];
      if (t < TL.out[1]) { controlRoom(ix, t); inT.needsUpdate = true; U.uIris.value.set(c[0], c[1], r, 1); }
      ring(c[0], c[1], Math.max(r, 30), t < TL.out[1] ? seg(k, 0.3, 0.3) : 1 - seg(t, TL.out[1], 0.4));
    }
  }
  caption(t);
  hudT.needsUpdate = true;
  quad.material = finalMat; renderer.setRenderTarget(null); renderer.render(qs, qc);
  const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
}
window.DUR = TL.end;
window.render = t => renderFrame(t);
(async () => {
  await Promise.all([document.fonts.load('800 120px "Baloo"', 'A'), document.fonts.load('600 30px "Plex"', '0')]).catch(() => {});
  LINES = await (await fetch('voice/lines.json')).json(); DUR = await (await fetch('out/voice/dur.json')).json();
  buildChunks();
  // sound events for the mix (film seconds)
  const EV = [];
  for (const l of LINES) EV.push({ t: TL.v[l.id], type: 'vo', id: l.id, d: DUR[l.id] });
  for (let t = 0.2; t < 4.4; t += 1.6) EV.push({ t, type: 'bite' });
  for (let t = 7.6; t < 11.0; t += 1.6) EV.push({ t, type: 'bite' });
  EV.push({ t: 4.4, type: 'cut' }, { t: 7.4, type: 'cut' }, { t: TL.scan[0], type: 'scan', d: TL.scan[1] - TL.scan[0] }, { t: TL.cmp, type: 'cut' }, { t: TL.cmp + 1.6, type: 'beep' });
  EV.push({ t: TL.dive[0], type: 'lens' }, { t: 18.9, type: 'dial', d: 1.6 }, { t: TL.estrogenOff + 0.2, type: 'jump' }, { t: TL.estrogenOff + 0.3, type: 'steps', d: 2.3 });
  EV.push({ t: TL.counter + 0.2, type: 'count', d: 2.2 }, { t: TL.counter + 3.2, type: 'pop' }, { t: TL.sugar, type: 'sugar', d: 4.4 }, { t: TL.out[0], type: 'lens' }, { t: TL.slide, type: 'slide' });
  for (const c of CHUNKS) EV.push({ t: c.t0, type: 'sub', t1: c.t1, en: c.en, id: c.id });
  for (const c of CUTS) EV.push({ t: c - 0.08, type: 'whip' });
  EV.push({ t: 4.5, type: 'brow' }, { t: 6.15, type: 'gulp' }, { t: 7.45, type: 'ding' }, { t: TL.cmp + 1.6, type: 'ding' }, { t: 18.9, type: 'creak', d: 4.9 }, { t: 22.9, type: 'strain' },
    { t: 24.2, type: 'boing' }, { t: 30.6, type: 'pop' }, { t: 30.9, type: 'pop' }, { t: 33.1, type: 'crinkle' }, { t: 37.95, type: 'ding' }, { t: 41.35, type: 'pop' }, { t: 44.0, type: 'boing' });
  window.EV = EV.sort((a, b) => a.t - b.t);
  renderFrame(0);
  window.READY = true;
})();
