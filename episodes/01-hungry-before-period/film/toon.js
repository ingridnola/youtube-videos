// Winnie & Sonny — 2D toon cast drawn in code (thick boiling outline, flat fills, hard shadow shapes).
// Every shape is drawn twice from the same geometry: once in colour (the visible picture) and once in
// temperature (grey = °C) for the thermal camera, so the heat picture always matches the drawing.
export const LINE = '#1d1424';
let BOIL = 0;
export const setBoil = b => { BOIL = b; };
const h1 = x => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };
const nz = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return h1(i) * (1 - u) + h1(i + 1) * u - 0.5; };
export const T2G = T => Math.max(0, Math.min(1, (T - 20) / 20));          // temperature → grey (20..40 °C: 0.08 °C steps)

// ---------- shape builders (points in local px)
export const ell = (cx, cy, rx, ry, a0 = 0, a1 = Math.PI * 2, n = 56) => { const P = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; P.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return P; };
export function bez(...c) {          // a chain of cubic segments: p0, c1, c2, p1, c1, c2, p2 ...
  const P = [];
  for (let s = 0; s + 3 < c.length; s += 3) for (let i = (s ? 1 : 0); i <= 16; i++) {
    const u = i / 16, a = 1 - u;
    P.push([a * a * a * c[s][0] + 3 * a * a * u * c[s + 1][0] + 3 * a * u * u * c[s + 2][0] + u * u * u * c[s + 3][0],
            a * a * a * c[s][1] + 3 * a * a * u * c[s + 1][1] + 3 * a * u * u * c[s + 2][1] + u * u * u * c[s + 3][1]]);
  }
  return P;
}
export function smooth(P, it = 2) {  // chaikin on a closed polygon
  for (let r = 0; r < it; r++) { const Q = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; Q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } P = Q; }
  return P;
}
// ---------- the drawer: one call per shape, in colour or in temperature
export class Pen {
  constructor(ctx, mode, ox, oy, s, seed, dT = 0) { Object.assign(this, { c: ctx, mode, ox, oy, s, seed: seed || 1, dT }); this.k = 0; }
  tp(P, boil = 1) {                 // to screen + boil along the normal (screen space, constant amplitude)
    const out = [], n = P.length, sd = this.seed * 13.7 + (this.k++) * 3.1;
    for (let i = 0; i < n; i++) {
      const p = P[i], a = P[(i - 1 + n) % n], b = P[(i + 1) % n];
      let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
      const d = boil * 1.8 * nz(sd + i * 0.21 + BOIL * 7.3) * (this.mode === 'col' ? 1 : 0);
      out.push([this.ox + p[0] * this.s + nx * d, this.oy + p[1] * this.s + ny * d]);
    }
    return out;
  }
  path(Q, close) { const c = this.c; c.beginPath(); Q.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); if (close) c.closePath(); }
  // fill: colour string, T: °C; shade: [polygon, colour, T] drawn clipped inside; line: outline width (0 = none)
  shape(P, { fill, T, shade, line = 7, close = true, tGrad } = {}) {
    const c = this.c, Q = this.tp(P);
    if (this.mode === 'col') {
      if (fill) { this.path(Q, close); c.fillStyle = fill; c.fill(); }
      if (shade && fill) { c.save(); this.path(Q, close); c.clip(); for (const [sp, sc] of shade) { this.path(this.tp(sp, 0.6), true); c.fillStyle = sc; c.fill(); } c.restore(); }
      if (line) { this.path(Q, close); c.lineWidth = line; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = LINE; c.stroke(); }
    } else if (T != null || tGrad) {
      this.path(Q, close);
      if (tGrad) { const [x0, y0, x1, y1, Ta, Tb] = tGrad; const g = c.createLinearGradient(this.ox + x0 * this.s, this.oy + y0 * this.s, this.ox + x1 * this.s, this.oy + y1 * this.s); const ga = T2G(Ta + this.dT) * 255, gb = T2G(Tb + this.dT) * 255; g.addColorStop(0, `rgb(${ga},${ga},${ga})`); g.addColorStop(1, `rgb(${gb},${gb},${gb})`); c.fillStyle = g; }
      else { const g = Math.round(T2G(T + this.dT) * 255); c.fillStyle = `rgb(${g},${g},${g})`; }
      c.fill();
      if (shade) { c.save(); this.path(Q, close); c.clip(); for (const [sp, , st] of shade) if (st != null) { this.path(this.tp(sp, 0), true); const g = Math.round(T2G(st + this.dT) * 255); c.fillStyle = `rgb(${g},${g},${g})`; c.fill(); } c.restore(); }
    }
  }
  line(P, w = 6, col = LINE, close = false) { if (this.mode !== 'col') return; const Q = this.tp(P), c = this.c; this.path(Q, close); c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = col; c.stroke(); }
  dot(x, y, r, col) { if (this.mode !== 'col') return; const c = this.c; c.beginPath(); c.arc(this.ox + x * this.s, this.oy + y * this.s, r * this.s, 0, 7); c.fillStyle = col; c.fill(); }
}

// ---------- eyes: big whites, tiny pupils, lids and brows carry the mood
export function eyes(p, { x = 0, y = -160, gap = 31, rx = 30, ry = 34, look = [0, 0], lid = 0, brow = 0, browY = -205, skin, skinT }) {
  for (const sx of [-1, 1]) {
    const ex = x + sx * gap;
    p.shape(ell(ex, y, rx, ry), { fill: '#ffffff', T: skinT - 0.5, line: 6, shade: lid > 0 ? [[[[ex - rx - 4, y - ry - 6], [ex + rx + 4, y - ry - 6], [ex + rx + 4, y - ry + ry * 2 * lid], [ex - rx - 4, y - ry + ry * 2 * lid]], skin, skinT]] : null });
    if (lid > 0) p.line([[ex - rx + 2, y - ry + ry * 2 * lid], [ex + rx - 2, y - ry + ry * 2 * lid]], 6);
    p.dot(ex + look[0] * 9, y + 4 + look[1] * 9 + lid * 10, 5.5, LINE);
    // brows: brow > 0 worried (inner end up), < 0 cross (inner end down)
    const inner = ex - sx * 12, outer = ex + sx * 26;
    p.line([[outer, browY + 6], [inner, browY - 14 * brow]], 9);
  }
}

// ---------- WINNIE: beanie, scarf, an oversized sweater, both hands round a hot mug; she shivers
export function winnie(c, mode, ox, oy, s, t, o = {}) {
  const jit = (o.shiver ?? 1) * ((Math.floor(t * 12) % 2) ? 5 : -5);
  const p = new Pen(c, mode, ox + jit, oy, s, 11, o.dT || 0);
  const SK = '#f3c6a5', SKs = '#dea585', skT = 33.6;
  // jeans
  p.shape(smooth([[-150, 300], [-10, 300], [-18, 760], [-140, 760]], 1), { fill: '#4b5f94', T: 26, shade: [[[[-60, 300], [-10, 300], [-18, 760], [-70, 760]], '#3d4f7d', 25.5]] });
  p.shape(smooth([[10, 300], [150, 300], [140, 760], [18, 760]], 1), { fill: '#4b5f94', T: 26, shade: [[[[95, 300], [150, 300], [140, 760], [88, 760]], '#3d4f7d', 25.5]] });
  // hair behind the head
  p.shape(smooth([[-118, -160], [-112, -70], [-70, -30], [70, -30], [112, -70], [118, -160], [0, -230]], 2), { fill: '#5b3a2b', T: 27.5 });
  // sweater body
  const body = smooth([[-150, -30], [150, -30], [178, 120], [182, 330], [-182, 330], [-178, 120]], 2);
  p.shape(body, { fill: '#ef7d72', T: 25.6, shade: [[[[60, -40], [190, -40], [190, 340], [100, 340]], '#d4625a', 25.2]] });
  p.shape(smooth([[-184, 285], [184, 285], [184, 335], [-184, 335]], 1), { fill: '#e46d63', T: 25.4 });
  for (let i = -160; i <= 160; i += 22) p.line([[i, 292], [i, 330]], 3);
  // neck + head
  p.shape(smooth([[-34, -70], [34, -70], [30, -20], [-30, -20]], 1), { fill: SKs, T: 34.4, line: 6 });
  p.shape(ell(0, -150, 96, 104), { fill: SK, T: skT, shade: [[ell(40, -150, 80, 110), SKs, 33.0]] });
  p.shape(ell(-62, -112, 20, 12), { fill: '#f59a92', T: 33.2, line: 0 }); p.shape(ell(62, -112, 20, 12), { fill: '#f59a92', T: 33.2, line: 0 });
  // cold red nose (the coldest point of the face in heat too)
  p.shape(ell(0, -122, 15, 13), { fill: '#ff7f7a', T: 29.4, line: 5 });
  eyes(p, { y: -168, look: o.look || [0.3, -0.4], lid: o.lid ?? 0.12, brow: o.brow ?? 1, browY: -216, skin: SK, skinT: skT });
  const tw = Math.floor(t * 12) % 2;
  if (o.mouth === 'chew') {          // cheeks full, a small mouth working on twos
    p.shape(ell(-58, -92, 30, 24), { fill: SK, T: skT + 0.3, line: 5 }); p.shape(ell(58, -92, 30, 24), { fill: SK, T: skT + 0.3, line: 5 });
    p.shape(ell(0, -82, tw ? 16 : 22, tw ? 8 : 4), { fill: '#7a2633', T: 34.8, line: 5 });
  } else if (o.mouth === 'talk') {   // open and close on twos
    const h = tw ? 30 : 14;
    p.shape(smooth([[-30, -90], [30, -90], [24, -90 + h], [-24, -90 + h]], 2), { fill: '#7a2633', T: 34.8, line: 6 });
    p.shape([[-24, -88], [24, -88], [22, -80], [-22, -80]], { fill: '#ffffff', line: 0, T: 34 });
  } else if (o.mouth === 'smile') {
    p.shape(bez([-36, -92], [-20, -64], [20, -64], [36, -92], [16, -84], [-16, -84], [-36, -92]), { fill: '#7a2633', T: 34.8, line: 6 });
  } else {                           // chattering teeth (always cold)
    const mo = tw ? 6 : 0;
    p.shape(smooth([[-36, -88 - mo / 2], [36, -88 - mo / 2], [36, -66 + mo / 2], [-36, -66 + mo / 2]], 1), { fill: '#7a2633', T: 34.8, line: 6 });
    p.shape([[-32, -84 - mo / 2], [32, -84 - mo / 2], [32, -70 + mo / 2], [-32, -70 + mo / 2]], { fill: '#ffffff', line: 0, T: 34 });
    for (let i = -24; i <= 24; i += 12) p.line([[i, -86 - mo / 2], [i, -68 + mo / 2]], 2.5);
    p.line([[-34, -77], [34, -77]], 3);
  }
  // beanie + pompom
  p.shape(smooth([[-108, -186], [-100, -262], [-40, -300], [40, -300], [100, -262], [108, -186]], 2), { fill: '#f4e7c8', T: 26.3, shade: [[[[40, -310], [120, -310], [120, -180], [60, -180]], '#e3d3b0', 26]] });
  p.shape(smooth([[-114, -214], [114, -214], [116, -176], [-116, -176]], 1), { fill: '#e8d6ad', T: 26.6 });
  for (let i = -100; i <= 100; i += 20) p.line([[i, -210], [i, -180]], 3);
  p.shape(ell(0, -318, 32, 30), { fill: '#e2474b', T: 25.5 });
  // scarf
  p.shape(smooth([[-98, -58], [98, -58], [104, -6], [-104, -6]], 1), { fill: '#2aa198', T: 27.2, shade: [[[[40, -70], [110, -70], [110, 0], [50, 0]], '#1f857d', 27]] });
  p.shape(smooth([[30, -20], [86, -20], [92, 150], [40, 150]], 1), { fill: '#2aa198', T: 26.9 });
  for (const y of [40, 90]) p.line([[36, y], [90, y]], 8, '#f4e7c8');
  p.line([[44, 150], [42, 172]], 4); p.line([[64, 150], [64, 174]], 4); p.line([[84, 150], [86, 172]], 4);
  if ((o.prop || 'mug') === 'mug') {   // the mug, held to her chest
    p.shape(ell(70, 150, 34, 30), { fill: null, line: 9, T: null });
    p.shape(smooth([[-50, 80], [50, 80], [46, 210], [-46, 210]], 1), { fill: '#ffffff', T: o.mugT ?? 58, shade: [[[[18, 70], [60, 70], [60, 220], [24, 220]], '#e4e4ea', 55]] });
    p.shape(ell(0, 84, 48, 12), { fill: '#6b3d26', T: 62, line: 5 });
  } else if (o.prop === 'sandwich') {   // a fat sandwich with a bite out of the corner
    const lift = o.bite ? -30 : 0;
    const bread = (y, col) => p.shape(smooth([[-78, y], [70, y - 10], [84, y + 26], [-70, y + 34]], 1), { fill: col, T: 26 });
    bread(150 + lift, '#e9b96e');
    p.shape(smooth([[-86, 128 + lift], [-40, 112 + lift], [10, 132 + lift], [60, 112 + lift], [92, 128 + lift], [80, 146 + lift], [-80, 150 + lift]], 1), { fill: '#7bc96f', T: 25 });
    p.shape(smooth([[-70, 112 + lift], [66, 102 + lift], [74, 120 + lift], [-64, 128 + lift]], 1), { fill: '#e8574d', T: 25 });
    bread(78 + lift, '#f2c983');
    p.shape(ell(80, 96 + lift, 22, 26), { fill: '#f4e7c8', T: 25, line: 5 });   // the bite
  }
  // sleeves + sweater paws round the mug
  const sl = smooth([[-150, -20], [-200, 120], [-150, 210], [-58, 196], [-56, 130], [-120, 116], [-110, 40]], 2);
  p.shape(sl, { fill: '#ef7d72', T: 25.6 });
  p.shape(sl.map(([x, y]) => [-x, y]), { fill: '#ef7d72', T: 25.6, shade: [[[[150, -30], [210, -30], [210, 220], [140, 220]], '#d4625a', 25.2]] });
  p.shape(ell(-56, 162, 30, 26), { fill: SK, T: o.handT ?? 30.7, line: 6 }); p.shape(ell(56, 162, 30, 26), { fill: SK, T: o.handT ?? 30.7, line: 6 });
  p.line([[-62, 150], [-46, 150]], 3); p.line([[-62, 164], [-46, 164]], 3); p.line([[46, 150], [62, 150]], 3); p.line([[46, 164], [62, 164]], 3);
  // steam (visible only)
  if (mode === 'col' && (o.prop || 'mug') === 'mug') for (const dx of [-18, 0, 18]) { const ph = t * 3 + dx; p.line([[dx, 60], [dx + 10 * Math.sin(ph), 30], [dx - 8 * Math.sin(ph + 1), 0], [dx + 6 * Math.sin(ph + 2), -24]], 4, 'rgba(255,255,255,0.9)'); }
  // shiver marks (visible only)
  if (mode === 'col' && (o.shiver ?? 1)) for (const sx of [-1, 1]) for (const [y, r] of [[40, 34], [120, 46]]) p.line(ell(sx * 230, y, 12, r, -0.9 + (sx < 0 ? Math.PI : 0), 0.9 + (sx < 0 ? Math.PI : 0), 10), 5, '#4aa3e6');
  return { hand: [ox + 56 * s, oy + 162 * s], nose: [ox, oy - 122 * s], mug: [ox, oy + 140 * s], head: [ox, oy - 150 * s] };
}

// ---------- SONNY: a T-shirt in winter, sunglasses on his head, sweating, fanning himself
export function sonny(c, mode, ox, oy, s, t, o = {}) {
  const p = new Pen(c, mode, ox, oy, s, 23, o.dT || 0);
  const SK = '#d69c74', SKs = '#bd8159', skT = 35.0;
  // legs + shorts
  p.shape(smooth([[-120, 380], [-30, 380], [-36, 760], [-118, 760]], 1), { fill: SK, T: 32.6, shade: [[[[-60, 380], [-30, 380], [-36, 760], [-70, 760]], SKs, 32.3]] });
  p.shape(smooth([[30, 380], [120, 380], [118, 760], [36, 760]], 1), { fill: SK, T: 32.6, shade: [[[[80, 380], [120, 380], [118, 760], [76, 760]], SKs, 32.3]] });
  p.shape(smooth([[-150, 250], [150, 250], [158, 410], [8, 410], [0, 360], [-8, 410], [-158, 410]], 1), { fill: '#c9a46b', T: 30.2, shade: [[[[70, 240], [170, 240], [170, 420], [90, 420]], '#b08955', 30]] });
  // left arm: hand on hip
  p.shape(smooth([[-140, -10], [-220, 120], [-170, 250], [-130, 236], [-170, 130], [-108, 30]], 2), { fill: SK, T: 34.4, shade: [[[[-240, 140], [-150, 140], [-150, 260], [-240, 260]], SKs, 34]] });
  p.shape(ell(-150, 248, 32, 26), { fill: SK, T: o.handT ?? 32.2, line: 6 });
  // T-shirt
  const tee = smooth([[-150, -40], [-60, -58], [60, -58], [150, -40], [210, 50], [160, 100], [150, 60], [156, 270], [-156, 270], [-150, 60], [-160, 100], [-210, 50]], 1);
  p.shape(tee, { fill: '#ffc93d', T: 31.6, shade: [[[[70, -70], [230, -70], [230, 290], [100, 290]], '#e6aa25', 31.3]] });
  p.shape(smooth([[-110, 40], [-60, 40], [-60, 92], [-110, 92]], 1), { fill: '#ffd669', T: 31.4, line: 5 });
  // sweat patch
  p.shape(ell(0, 120, 46, 30), { fill: '#f0b52e', T: 30.4, line: 0 });
  // right arm up, fanning with a sheet of paper (on twos)
  const fan = (o.fan ?? 1) * 0.32 * Math.sin(Math.floor(t * 12) / 12 * 2 * Math.PI * 2.4);
  p.shape(smooth([[150, -30], [236, -96], [262, -88], [178, 6]], 1), { fill: SK, T: 34.5 });
  const E = [248, -92], ang = -0.25 + fan, rot = ([x, y]) => [E[0] + x * Math.cos(ang) - y * Math.sin(ang), E[1] + x * Math.sin(ang) + y * Math.cos(ang)];
  p.shape(smooth([[-14, 0], [14, 0], [20, -150], [-6, -154]].map(rot), 1), { fill: SK, T: 34.4 });
  p.shape([[-60, -150], [70, -150], [76, -330], [-54, -330]].map(rot), { fill: '#fbfbf6', T: 24.5, line: 6 });
  for (let y = -190; y > -310; y -= 26) p.line([[-40, y], [50, y]].map(rot), 3, '#9aa3b5');
  p.shape(ell(...rot([6, -158]), 30, 26), { fill: SK, T: o.handT ?? 32.2, line: 6 });
  // neck + head
  p.shape(smooth([[-34, -76], [34, -76], [32, -30], [-32, -30]], 1), { fill: SKs, T: 35.6, line: 6 });
  p.shape(ell(0, -156, 92, 108), { fill: SK, T: skT, shade: [[ell(44, -156, 76, 114), SKs, 34.6]] });
  // quiff
  p.shape(smooth([[-96, -186], [-86, -246], [-30, -282], [40, -292], [118, -262], [96, -232], [70, -236], [96, -196], [40, -224], [-40, -214]], 2), { fill: '#2c201c', T: 30.5 });
  // sunglasses pushed up
  p.shape(smooth([[-76, -262], [-12, -262], [-14, -232], [-74, -232]], 1), { fill: '#24202c', T: 23.5, line: 6 });
  p.shape(smooth([[12, -264], [76, -264], [74, -234], [14, -234]], 1), { fill: '#24202c', T: 23.5, line: 6 });
  p.line([[-12, -250], [12, -251]], 5); p.line([[-40, -256], [-26, -244]], 3, '#6c7ba8'); p.line([[44, -258], [58, -246]], 3, '#6c7ba8');
  eyes(p, { y: -164, look: o.look || [-0.5, 0.2], lid: o.lid ?? 0.45, brow: o.brow ?? -0.15, browY: -212, skin: SK, skinT: skT });
  const tw = Math.floor(t * 12) % 2, open = o.mouth === 'talk' ? (tw ? 1.5 : 0.7) : 1;
  if (o.mouth === 'flat') p.line([[-30, -84], [30, -84]], 7);
  else {   // big easy grin (opens wider when he talks)
    p.shape(bez([-48, -98], [-30, -98 + 38 * open], [30, -98 + 38 * open], [48, -98], [20, -88], [-20, -88], [-48, -98]), { fill: '#7a2633', T: 35.8, line: 6 });
    p.shape(bez([-40, -95], [-18, -88], [18, -88], [40, -95], [20, -82], [-20, -82], [-40, -95]), { fill: '#ffffff', line: 0, T: 35 });
  }
  // sweat drops (visible only)
  if (mode === 'col') for (const [x, y, r] of [[-96, -200, 1], [104, -150, 0.8], [-80, -110, 0.7]]) {
    const dy = ((t * 30 + x) % 40);
    p.shape([[x, y - 22 * r + dy], [x + 10 * r, y + dy], [x, y + 10 * r + dy], [x - 10 * r, y + dy]].map(q => q), { fill: '#8fd6ff', line: 4, T: null });
  }
  // heat squiggles above him (visible only)
  if (mode === 'col') for (const dx of [-70, 0, 70]) { const ph = Math.floor(t * 12) / 12 * 4 + dx; p.line([[dx, -320], [dx + 10 * Math.sin(ph), -345], [dx - 10 * Math.sin(ph), -370], [dx + 10 * Math.sin(ph), -395]], 6, '#ff8a3d'); }
  return { hand: [ox - 150 * s, oy + 248 * s], face: [ox, oy - 130 * s], head: [ox, oy - 156 * s], paperHand: null };
}

// ---------- a hand, palm out, for the thermal close-up: fingertips cooler than the palm
export function hand(c, mode, ox, oy, s, palmT, tipT, seed = 3) {
  const p = new Pen(c, mode, ox, oy, s, seed);
  const SK = '#e9b48f';
  // [base x, base y, angle, length, width]: bases sit well inside the palm so the fingers grow out of it
  const fingers = [[-150, -110, -0.26, 300, 66], [-55, -150, -0.08, 350, 70], [45, -150, 0.07, 340, 70], [140, -120, 0.22, 290, 64], [175, 120, 1.0, 240, 72]];
  for (const [fx, fy, a, L, w] of fingers) {
    const dx = Math.sin(a), dy = -Math.cos(a), nx = -dy, ny = dx;
    const P = smooth([[fx - nx * w / 2, fy - ny * w / 2], [fx + dx * L - nx * w * 0.44, fy + dy * L - ny * w * 0.44], [fx + dx * (L + 30), fy + dy * (L + 30)], [fx + dx * L + nx * w * 0.44, fy + dy * L + ny * w * 0.44], [fx + nx * w / 2, fy + ny * w / 2]], 2);
    p.shape(P, { fill: SK, tGrad: [fx, fy - 60, fx + dx * L, fy + dy * L, palmT - 0.4, tipT] });
  }
  p.shape(smooth([[-205, -140], [0, -175], [195, -140], [230, 80], [180, 300], [120, 420], [-120, 420], [-190, 280], [-225, 60]], 2), { fill: SK, tGrad: [0, -160, 0, 420, palmT, palmT + 1.4] });
}
