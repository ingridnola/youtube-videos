// Why Women Are Always Colder Than Men — test frames.
// Office: a bright 3D room (three.js, PBR) with the 2D toon cast on top. Thermal: every mesh writes °C into a float
// target, the cast is drawn again in temperature, a sensor pass (coarse grid, optics, noise, column pattern, shading)
// reads it, and an iron palette colours it. Readings on screen are measured from that same sensor buffer.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { winnie, sonny, hand, setBoil, T2G } from './toon.js';

const W = 1080, H = 1920, FPS = 30;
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
mk(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 40), 0xffffff, 21.5, { p: [-2.3, 2.7, -3.12], rot: [Math.PI / 2, 0, 0] });
const thermo = mk(RB(0.34, 0.46, 0.06, 0.04), 0xf7f7f2, { T: 23.4 }, { p: [1.85, 1.75, -3.12] });
const tdisp = tex(256, 160, (c, w, h) => { c.fillStyle = '#16303a'; c.fillRect(0, 0, w, h); c.fillStyle = '#7ff0d0'; c.font = 'bold 92px "Plex"'; c.textAlign = 'center'; c.fillText('22°', w / 2, 116); });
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
const rtVis = new THREE.WebGLRenderTarget(W, H, { samples: 4 }); rtVis.texture.colorSpace = THREE.SRGBColorSpace;
const rtT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const rtS = new THREE.WebGLRenderTarget(SW, SH, { type: THREE.FloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const colC = document.createElement('canvas'), tmpC = document.createElement('canvas'), hudC = document.createElement('canvas');
for (const c of [colC, tmpC, hudC]) { c.width = W; c.height = H; }
const cx = colC.getContext('2d'), tx = tmpC.getContext('2d'), hx = hudC.getContext('2d');
const colT = new THREE.CanvasTexture(colC), tmpT = new THREE.CanvasTexture(tmpC), hudT = new THREE.CanvasTexture(hudC);

const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const QV = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
// sensor: optics blur over a 4x4 footprint, the cast composited in temperature space, noise, column pattern, shading
const sensorMat = new THREE.ShaderMaterial({
  uniforms: { tT: { value: rtT.texture }, tC: { value: tmpT }, uFrame: { value: 0 }, uUseRoom: { value: 1 } },
  vertexShader: QV, fragmentShader: `uniform sampler2D tT, tC; uniform float uFrame, uUseRoom; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
  float tempAt(vec2 uv){ vec4 c = texture2D(tC, uv); float room = uUseRoom > 0.5 ? texture2D(tT, uv).r*40.0 + 10.0 : 21.0;
    float ch = c.r*40.0 + 10.0; return mix(room, ch, c.a); }
  void main(){
    vec2 px = vec2(1.0/${SW}.0, 1.0/${SH}.0); float s = 0.0, wsum = 0.0;
    for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 o = vec2(float(i), float(j))*0.45; float w = exp(-dot(o,o)*0.9); s += tempAt(vUv + o*px)*w; wsum += w; }
    float T = s/wsum;
    vec2 g = floor(vUv*vec2(${SW}.0, ${SH}.0));
    T += 0.12*(h(g + uFrame*1.37) - 0.5)*2.0;                  // temporal noise ~0.1 °C
    T += 0.07*(h(vec2(g.x, 3.1)) - 0.5);                         // fixed column pattern
    vec2 d = vUv - 0.5; T -= 0.6*dot(d, d);                       // lens shading
    gl_FragColor = vec4(T, 0, 0, 1);
  }`,
});
// final: visible picture, or the sensor upsampled through the iron palette, split by the scan line
const finalMat = new THREE.ShaderMaterial({
  uniforms: { tVis: { value: rtVis.texture }, tCol: { value: colT }, tS: { value: rtS.texture }, tHud: { value: hudT }, uSplit: { value: -1 }, uLo: { value: 15 }, uHi: { value: 38 }, uMode: { value: 0 } },
  vertexShader: QV, fragmentShader: `uniform sampler2D tVis, tCol, tS, tHud; uniform float uSplit, uLo, uHi, uMode; varying vec2 vUv;
  vec3 iron(float x){
    vec3 c0=vec3(0.,0.,.03), c1=vec3(.08,.03,.34), c2=vec3(.33,.04,.58), c3=vec3(.62,.08,.58), c4=vec3(.86,.22,.33), c5=vec3(.98,.47,.08), c6=vec3(1.,.76,.14), c7=vec3(1.,.99,.87);
    x = clamp(x,0.,1.)*7.0; if(x<1.) return mix(c0,c1,x); if(x<2.) return mix(c1,c2,x-1.); if(x<3.) return mix(c2,c3,x-2.); if(x<4.) return mix(c3,c4,x-3.); if(x<5.) return mix(c4,c5,x-4.); if(x<6.) return mix(c5,c6,x-5.); return mix(c6,c7,x-6.); }
  vec3 toLin(vec3 c){ return pow(c, vec3(2.2)); }
  void main(){
    vec3 vis = pow(max(texture2D(tVis, vUv).rgb, 0.0), vec3(1.0/2.2)); vec4 ch = texture2D(tCol, vUv); vis = mix(vis, ch.rgb, ch.a);
    vec2 px = vec2(1.0/${SW}.0, 1.0/${SH}.0);
    float T = texture2D(tS, vUv).r;
    float bl = 0.25*(texture2D(tS, vUv+vec2(px.x,0.)).r + texture2D(tS, vUv-vec2(px.x,0.)).r + texture2D(tS, vUv+vec2(0.,px.y)).r + texture2D(tS, vUv-vec2(0.,px.y)).r);
    T += 0.6*(T - bl);                                          // mild detail enhancement after the upsample
    vec3 th = iron((T - uLo)/(uHi - uLo));
    float y = 1.0 - vUv.y;                                       // 0 at the top
    vec3 col = uMode > 0.5 ? th : (y < uSplit ? th : vis);
    if(uSplit > 0.0 && uSplit < 1.0 && uMode < 0.5){ float e = abs(y - uSplit)*${H}.0; col = mix(col, vec3(1.), smoothstep(3.0, 0.0, e)); col += vec3(1.,.55,.2)*0.25*smoothstep(40.0, 0.0, uSplit*${H}.0 - y*${H}.0)*step(y, uSplit); }
    vec4 hud = texture2D(tHud, vUv); col = mix(col, hud.rgb, hud.a);
    gl_FragColor = vec4(col, 1.0);
  }`,
});
finalMat.uniforms.tVis.value.colorSpace = THREE.SRGBColorSpace;

// ---------------------------------------------------------------- HUD + captions
const MONO = '"Plex", monospace', CAP = '"Baloo", sans-serif';
function caption(word, y = 1260, size = 128) {
  hx.save(); hx.font = `800 ${size}px ${CAP}`; hx.textAlign = 'center'; hx.textBaseline = 'middle';
  hx.lineJoin = 'round'; hx.lineWidth = 22; hx.strokeStyle = '#120c16'; hx.strokeText(word, W / 2, y);
  hx.fillStyle = '#ffffff'; hx.fillText(word, W / 2, y); hx.restore();
}
function halo(fn) { hx.save(); hx.shadowColor = 'rgba(0,0,0,.85)'; hx.shadowBlur = 6; fn(); hx.restore(); }
function scaleBar(lo, hi) {                        // left edge: the Shorts buttons own the right edge
  const x = 44, y0 = 300, y1 = 1100;
  for (let i = 0; i <= 200; i++) { const v = 1 - i / 200; hx.fillStyle = ironCSS(v); hx.fillRect(x, y0 + (y1 - y0) * i / 200, 26, (y1 - y0) / 200 + 1); }
  halo(() => { hx.strokeStyle = '#fff'; hx.lineWidth = 2; hx.strokeRect(x, y0, 26, y1 - y0); hx.fillStyle = '#fff'; hx.font = `600 30px ${MONO}`; hx.fillText(hi.toFixed(1) + '°C', x + 36, y0 + 10); hx.fillText(lo.toFixed(1) + '°C', x + 36, y1 + 8); });
}
function ironCSS(x) {
  const S = [[0, 0, 8], [20, 8, 87], [84, 10, 148], [158, 20, 148], [219, 56, 84], [250, 120, 20], [255, 194, 36], [255, 252, 222]];
  x = Math.max(0, Math.min(1, x)) * 7; const i = Math.min(6, Math.floor(x)), f = x - i, a = S[i], b = S[i + 1];
  return `rgb(${a[0] + (b[0] - a[0]) * f | 0},${a[1] + (b[1] - a[1]) * f | 0},${a[2] + (b[2] - a[2]) * f | 0})`;
}
function spot(x, y, label, val, side = 1) {
  halo(() => {
    hx.strokeStyle = '#fff'; hx.lineWidth = 3;
    hx.beginPath(); hx.arc(x, y, 18, 0, 7); hx.moveTo(x - 34, y); hx.lineTo(x - 22, y); hx.moveTo(x + 22, y); hx.lineTo(x + 34, y); hx.moveTo(x, y - 34); hx.lineTo(x, y - 22); hx.moveTo(x, y + 22); hx.lineTo(x, y + 34); hx.stroke();
    hx.font = `600 34px ${MONO}`; hx.fillStyle = '#fff'; hx.textAlign = side > 0 ? 'left' : 'right';
    hx.fillText(val.toFixed(1) + '°C', x + side * 46, y + 12); hx.font = `600 24px ${MONO}`; hx.fillText(label, x + side * 46, y - 26);
  });
}
function box(x0, y0, x1, y1, title, avg) {
  halo(() => { hx.strokeStyle = '#fff'; hx.lineWidth = 3; hx.setLineDash([14, 8]); hx.strokeRect(x0, y0, x1 - x0, y1 - y0); hx.setLineDash([]);
    hx.font = `600 28px ${MONO}`; hx.fillStyle = '#fff'; hx.fillText(title, x0 + 6, y0 - 58); hx.font = `600 40px ${MONO}`; hx.fillText(`AVG ${avg.toFixed(1)}°C`, x0 + 6, y0 - 14); });
}
// measured readings: from the sensor buffer itself (the numbers match the colours)
const sbuf = new Float32Array(SW * SH * 4);
function readSensor() { renderer.readRenderTargetPixels(rtS, 0, 0, SW, SH, sbuf); }
const sAt = (x, y) => { const i = Math.min(SW - 1, Math.max(0, Math.floor(x / W * SW))), j = Math.min(SH - 1, Math.max(0, Math.floor((1 - y / H) * SH))); return sbuf[(j * SW + i) * 4]; };
function sMean(x0, y0, x1, y1, maskFn) { let s = 0, n = 0; for (let y = y0; y < y1; y += 4) for (let x = x0; x < x1; x += 4) if (!maskFn || maskFn(x, y)) { s += sAt(x, y); n++; } return n ? s / n : 0; }

// ---------------------------------------------------------------- scenes
// t 0–2: the office (visible); 2–4: the scan line comes down; 4–6: the verdict, two hands on one locked scale
const CAST = { w: [290, 1080, 1.08], s: [800, 1090, 1.06] };
function drawCast(ctx, mode, t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
  if (mode === 'tmp') { ctx.filter = 'blur(6px)'; }
  const a = winnie(ctx, mode === 'tmp' ? 'tmp' : 'col', CAST.w[0], CAST.w[1], CAST.w[2], t);
  const b = sonny(ctx, mode === 'tmp' ? 'tmp' : 'col', CAST.s[0], CAST.s[1], CAST.s[2], t);
  ctx.filter = 'none';
  return { a, b };
}
let MASKC = null;
function renderFrame(t) {
  const f = Math.round(t * FPS); setBoil(Math.floor(f * 12 / FPS) % 3);
  sensorMat.uniforms.uFrame.value = f % 97;
  hx.clearRect(0, 0, W, H);
  const scene3 = t < 4;
  if (scene3) {
    usePass(false); renderer.setRenderTarget(rtVis); renderer.render(scene, camera);
    usePass(true); renderer.setRenderTarget(rtT); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
    const pos = drawCast(cx, 'col', t); drawCast(tx, 'tmp', t);
    colT.needsUpdate = true; tmpT.needsUpdate = true;
    sensorMat.uniforms.uUseRoom.value = 1;
    quad.material = sensorMat; renderer.setRenderTarget(rtS); renderer.render(qs, qc);
    readSensor();
    const split = t < 2 ? -1 : Math.min(1.01, (t - 2) / 1.6);
    finalMat.uniforms.uSplit.value = split; finalMat.uniforms.uMode.value = 0; finalMat.uniforms.uLo.value = 15; finalMat.uniforms.uHi.value = 40;
    if (t < 2) caption(t < 1.0 ? 'SAME' : 'FREEZING?', 1330);
    else {
      const sy = split * H;
      if (sy > 300) scaleBar(15, 40);
      const nose = pos.a.nose, face = pos.b.face, mug = pos.a.mug;
      if (sy > face[1] + 60) spot(face[0] + 4, face[1], 'SONNY · FACE', sAt(face[0], face[1]), 1);
      if (sy > nose[1] + 60) spot(nose[0], nose[1], 'WINNIE · NOSE', sAt(nose[0], nose[1]), -1);
      if (sy > mug[1] + 60) spot(mug[0], mug[1] + 30, 'COFFEE', sAt(mug[0], mug[1] + 30), 1);
      halo(() => { hx.fillStyle = '#fff'; hx.font = `600 26px ${MONO}`; hx.fillText('IR  08:52:17', 44, H - 420); });
      caption('WHY?', 1330);
    }
  } else {
    // two hands, same scale, locked: Winnie above, Sonny below
    const lo = 24, hi = 36;
    for (const [ctx, mode] of [[cx, 'col'], [tx, 'tmp']]) {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); if (mode === 'tmp') ctx.filter = 'blur(5px)';
      hand(ctx, mode, 372, 900, 0.6, HW[0], HW[1], 3);
      hand(ctx, mode, 765, 900, 0.6, HS[0], HS[1], 5);
      ctx.filter = 'none';
    }
    colT.needsUpdate = true; tmpT.needsUpdate = true;
    sensorMat.uniforms.uUseRoom.value = 0;
    quad.material = sensorMat; renderer.setRenderTarget(rtS); renderer.render(qs, qc);
    readSensor();
    finalMat.uniforms.uMode.value = 1; finalMat.uniforms.uLo.value = lo; finalMat.uniforms.uHi.value = hi;
    // averages over each hand, measured from the sensor where the temperature drawing has the hand
    const md = tx.getImageData(0, 0, W, H).data, inHand = (x, y) => md[(y * W + x) * 4 + 3] > 200;
    const aW = sMean(195, 560, 560, 1180, inHand), aS = sMean(585, 560, 950, 1180, inHand);
    scaleBar(lo, hi);
    box(195, 560, 560, 1180, 'WINNIE', aW);
    box(585, 560, 950, 1180, 'SONNY', aS);
    halo(() => { hx.fillStyle = '#fff'; hx.font = `600 26px ${MONO}`; hx.fillText('SAME SCALE · LOCKED', 195, 1240); });
    caption(`${(aS - aW).toFixed(1)}°C COLDER`, 1360, 104);
    window.MEAS = [aW, aS];
  }
  hudT.needsUpdate = true;
  quad.material = finalMat; renderer.setRenderTarget(null); renderer.render(qs, qc);
  const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
}
const HW = (new URLSearchParams(location.search).get('hw') || '30.8,27.3').split(',').map(Number), HS = (new URLSearchParams(location.search).get('hs') || '32.2,30.8').split(',').map(Number);
window.DUR = 6;
window.render = t => renderFrame(t);
(async () => {
  await Promise.all([document.fonts.load('800 120px "Baloo"', 'A'), document.fonts.load('600 30px "Plex"', '0')]).catch(() => {});
  // redraw the thermostat once the font is in
  renderFrame(0);
  window.READY = true;
})();
