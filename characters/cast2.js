// Winnie & Sonny v2 — redesigned from scratch: clean bezier shapes, clear proportions, simple faces.
// A = chibi (round head, bean body). B = slim (3 heads tall). Every part is one closed curve, filled flat, outlined in ink.
export const INK = '#241a2e';
// Temperature mode: the same drawing, every fill replaced by its surface temperature (grey 20..40 °C), no ink lines.
let MODE = 'col', DT = 0;
const TT = { '#c98d62': 33.8, '#a8693f': 35.0, '#a8613c': 33.3, '#1f1714': 28.0, '#16110f': 30.5, '#f6ead0': 26.5, '#e6d3a8': 26.6, '#e85a5a': 25.5,
  '#2aa198': 27.4, '#f2857a': 25.8, '#4d6aa8': 26.0, '#6b4430': 25.0, '#ffc93d': 31.6, '#c9a46b': 30.0, '#2b2533': 23.5, '#ffffff': 33.0,
  '#241a2e': 33.2, '#8a2d3b': 34.6, '#e8b866': 24.5, '#7ccb6b': 24.5, '#e8574d': 24.5, '#f3cd8c': 24.5, '#6c7ba8': 23.5, '#9fdcff': 33.0, '#8c522f': 34.6 };
const tg = f => { const T = TT[f]; if (T == null) return null; const g = Math.round(Math.max(0, Math.min(1, (T + DT - 20) / 20)) * 255); return `rgb(${g},${g},${g})`; };
export function setMode(c, m, dT = 0) {
  MODE = m; DT = dT;
  if (m === 'tmp' && !c._wrapped) { const real = c.stroke.bind(c); c.stroke = () => { if (c._allow) real(); }; c._wrapped = true; }
}
function S(c, path, fill, lw = 6) {
  if (MODE === 'tmp') { const g = fill && tg(fill); if (!g) return; c.beginPath(); path(c); c.closePath(); c.fillStyle = g; c.fill(); return; }
  c.beginPath(); path(c); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); } }
function tube(c, pts, w, fill) {          // a limb: an ink stroke with a colour stroke inside
  const passes = MODE === 'tmp' ? [[w + 12, tg(fill)]] : [[w + 12, INK], [w, fill]];
  c._allow = true;
  for (const [ww, col] of passes) { if (!col) continue; c.beginPath(); c.moveTo(...pts[0]); if (pts.length === 3) c.quadraticCurveTo(...pts[1], ...pts[2]); else c.lineTo(...pts[1]); c.lineWidth = ww; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.stroke(); }
  c._allow = false;
}
const circ = (x, y, r) => c => c.arc(x, y, r, 0, Math.PI * 2);
const oval = (x, y, rx, ry, a = 0) => c => c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
function eye(c, x, y, rx, ry, o = {}) {
  x += (o.look || 0) * rx * 0.5;
  if (o.blink || o.happy) {
    if (MODE === 'tmp') return;
    c.beginPath(); if (o.happy) { c.moveTo(x - rx * 1.1, y + 3); c.quadraticCurveTo(x, y - ry * 1.3, x + rx * 1.1, y + 3); } else { c.moveTo(x - rx * 1.1, y); c.quadraticCurveTo(x, y + ry * 0.7, x + rx * 1.1, y); }
    c.lineWidth = 6; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); return;
  }
  if (o.shock) { S(c, oval(x, y, rx * 1.5, ry * 1.4), '#ffffff', 5); S(c, circ(x, y, rx * 0.45), INK, 0); return; }
  S(c, oval(x, y, rx, ry), INK, 0);
  S(c, circ(x + rx * 0.35, y - ry * 0.4, Math.max(2.5, rx * 0.32)), '#ffffff', 0);
  if (o.lid) { c.save(); c.beginPath(); c.rect(x - rx - 3, y - ry - 3, rx * 2 + 6, (ry * 2 + 6) * o.lid); c.fillStyle = MODE === 'tmp' ? tg(o.skin) : o.skin; c.fill(); c.restore(); c.beginPath(); c.moveTo(x - rx - 2, y - ry + ry * 2 * o.lid); c.lineTo(x + rx + 2, y - ry + ry * 2 * o.lid); c.lineWidth = 5; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); }
}
function brow(c, x, y, w, tilt) { c.beginPath(); c.moveTo(x - w, y + tilt); c.quadraticCurveTo(x, y - 6, x + w, y - tilt); c.lineWidth = 6; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); }
function mouth(c, x, y, kind, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (kind === 'smile') S(c, c => { c.moveTo(-22, -4); c.quadraticCurveTo(0, 26, 22, -4); c.quadraticCurveTo(0, 6, -22, -4); }, '#8a2d3b', 5);
  else if (kind === 'smug') { c.beginPath(); c.moveTo(-20, 2); c.quadraticCurveTo(4, 12, 24, -8); c.lineWidth = 6; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); }
  else if (kind === 'chew') { S(c, oval(0, 0, 11, 7), '#8a2d3b', 5); }
  else if (kind === 'open') S(c, c => { c.moveTo(-18, -6); c.quadraticCurveTo(0, -12, 18, -6); c.quadraticCurveTo(14, 22, 0, 22); c.quadraticCurveTo(-14, 22, -18, -6); }, '#8a2d3b', 5);
  else { c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(0, 8, 14, 0); c.lineWidth = 6; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); }
  c.restore();
}
function sandwich(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  S(c, c => { c.moveTo(-46, 10); c.quadraticCurveTo(0, 22, 46, 10); c.lineTo(42, 22); c.quadraticCurveTo(0, 34, -42, 22); }, '#e8b866', 5);
  S(c, c => { c.moveTo(-50, 4); for (let i = 0; i <= 10; i++) c.lineTo(-50 + i * 10, 4 + (i % 2 ? 9 : 0)); c.lineTo(50, 12); c.lineTo(-50, 12); }, '#7ccb6b', 4);
  S(c, c => { c.moveTo(-44, -2); c.lineTo(44, -2); c.lineTo(44, 6); c.lineTo(-44, 6); }, '#e8574d', 4);
  S(c, c => { c.moveTo(-46, -2); c.quadraticCurveTo(-46, -26, 0, -26); c.quadraticCurveTo(46, -26, 46, -2); c.quadraticCurveTo(0, 6, -46, -2); }, '#f3cd8c', 5);
  c.restore();
}

// ================= A · CHIBI (head ≈ half the height) =================
export function winnieA(c, x, y, s, o = {}) {
  const SK = o.skin || '#c98d62', HAIR = o.hair || '#1f1714', HJ = o.hijab; c.save(); c.translate(x, y); c.scale(s, s);
  // legs + boots
  for (const sx of [-1, 1]) { S(c, c => c.roundRect(sx * 38 - 22, 150, 44, 70, 18), '#4d6aa8'); S(c, oval(sx * 40, 224, 32, 16), '#6b4430'); }
  // hair behind (or the hijab falling over the shoulders)
  if (HJ) S(c, c => { c.moveTo(-128, -150); c.bezierCurveTo(-150, -20, -150, 40, -96, 52); c.lineTo(96, 52); c.bezierCurveTo(150, 40, 150, -20, 128, -150); c.bezierCurveTo(110, -270, -110, -270, -128, -150); }, HJ);
  else S(c, c => { c.moveTo(-122, -150); c.bezierCurveTo(-136, -40, -112, -36, -82, -40); c.lineTo(82, -40); c.bezierCurveTo(112, -36, 136, -40, 122, -150); c.bezierCurveTo(100, -250, -100, -250, -122, -150); }, HAIR);
  // body: a cosy sweater (a chunky cardigan with the hijab)
  const TOP = HJ ? '#9fc3a8' : '#f2857a';
  S(c, c => { c.moveTo(-62, -20); c.bezierCurveTo(-128, 20, -122, 160, -70, 172); c.lineTo(70, 172); c.bezierCurveTo(122, 160, 128, 20, 62, -20); }, TOP);
  if (HJ) { c.beginPath(); c.moveTo(0, 30); c.lineTo(0, 168); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); for (const yy of [70, 110, 145]) S(c, circ(-12, yy, 5), '#f6ead0', 3); }
  c.beginPath(); c.moveTo(-96, 150); c.quadraticCurveTo(0, 162, 96, 150); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
  // arms hugging the sandwich (or the mug)
  tube(c, [[-78, 10], [-104, 92], [-34, 104]], 34, TOP); tube(c, [[78, 10], [104, 92], [34, 104]], 34, TOP);
  if (o.prop === 'mug') { S(c, c => c.roundRect(-30, 52, 60, 66, 10), '#ffffff'); S(c, oval(0, 56, 30, 8), '#6b3d26', 4); }
  else sandwich(c, 0, 74 - (o.bite ? 24 : 0), 1.15);
  S(c, circ(-30, 104, 17), SK, 5); S(c, circ(30, 104, 17), SK, 5);
  // scarf (not with the hijab)
  if (!HJ) { S(c, c => c.roundRect(-74, -42, 148, 40, 20), '#2aa198'); S(c, c => c.roundRect(28, -18, 34, 86, 14), '#2aa198');
    for (const yy of [16, 42]) { c.beginPath(); c.moveTo(31, yy); c.lineTo(59, yy); c.lineWidth = 7; c.strokeStyle = '#f6ead0'; c.stroke(); } }
  // head (a rounder, softer face; with the hijab the face sits in an oval opening)
  if (HJ) { S(c, oval(0, -122, 112, 116), HJ); S(c, oval(0, -112, 92, 96), SK); }
  else S(c, circ(0, -130, 110), SK);
  const fy = HJ ? 12 : 0;
  S(c, oval(-62, -92 + fy * 0.3, 20, 11), 'rgba(226,96,90,.45)', 0); S(c, oval(62, -92 + fy * 0.3, 20, 11), 'rgba(226,96,90,.45)', 0);
  const eo = { look: o.look, blink: o.blink, happy: o.happy, shock: o.shock };
  eye(c, -38, -120 + fy * 0.4, 12, 15, eo); eye(c, 38, -120 + fy * 0.4, 12, 15, eo);
  const by = o.shock ? -14 : 0;
  brow(c, -38, -150 + fy * 0.6 + by, 16, o.worried ? 8 : o.shock ? 4 : 2); brow(c, 38, -150 + fy * 0.6 + by, 16, o.worried ? -8 : o.shock ? -4 : -2);
  S(c, oval(0, -98, 10, 7), '#a8613c', 0);           // a small round nose (a little red from the cold)
  mouth(c, 0, -72, o.mouth || 'smile');
  if (HJ) { c.restore(); return; }
  // hair fringe under the beanie
  S(c, c => { c.moveTo(-104, -150); c.quadraticCurveTo(-60, -118, -20, -146); c.quadraticCurveTo(30, -116, 104, -150); c.lineTo(104, -160); c.lineTo(-104, -160); }, HAIR, 5);
  // beanie + pompom
  S(c, c => { c.moveTo(-114, -150); c.bezierCurveTo(-114, -276, 114, -276, 114, -150); }, '#f6ead0');
  S(c, c => c.roundRect(-120, -176, 240, 40, 18), '#e6d3a8');
  for (let i = -96; i <= 96; i += 24) { c.beginPath(); c.moveTo(i, -170); c.lineTo(i, -142); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); }
  S(c, circ(0, -262, 26), '#e85a5a');
  c.restore();
}
export function sonnyA(c, x, y, s, o = {}) {
  const SK = o.skin || '#a8693f'; c.save(); c.translate(x, y); c.scale(s, s);
  for (const sx of [-1, 1]) { S(c, c => c.roundRect(sx * 38 - 18, 160, 36, 60, 16), SK); S(c, oval(sx * 42, 224, 34, 15), '#ffffff'); c.beginPath(); c.moveTo(sx * 42 - 24, 226); c.lineTo(sx * 42 + 24, 226); c.lineWidth = 5; c.strokeStyle = '#e85a5a'; c.stroke(); }
  S(c, c => { c.moveTo(-100, 110); c.lineTo(100, 110); c.lineTo(104, 176); c.lineTo(6, 176); c.lineTo(0, 150); c.lineTo(-6, 176); c.lineTo(-104, 176); }, '#c9a46b');
  // tee
  S(c, c => { c.moveTo(-60, -20); c.bezierCurveTo(-120, 0, -116, 100, -100, 120); c.lineTo(100, 120); c.bezierCurveTo(116, 100, 120, 0, 60, -20); }, '#ffc93d');
  S(c, c => { c.moveTo(-70, -14); c.lineTo(-122, 30); c.lineTo(-100, 58); c.lineTo(-80, 40); }, '#ffc93d'); S(c, c => { c.moveTo(70, -14); c.lineTo(122, 30); c.lineTo(100, 58); c.lineTo(80, 40); }, '#ffc93d');
  // left hand on hip, right hand fanning with paper
  tube(c, [[-108, 46], [-128, 92], [-96, 108]], 28, SK); S(c, circ(-94, 108, 15), SK, 5);
  const a = o.fan || 0; c.save(); c.translate(104, 40); c.rotate(0.45 + a);
  tube(c, [[0, 0], [18, -40], [6, -86]], 28, SK); S(c, c => c.roundRect(-40, -176, 80, 100, 6), '#ffffff', 5);
  for (let yy = -160; yy < -90; yy += 16) { c.beginPath(); c.moveTo(-28, yy); c.lineTo(28, yy); c.lineWidth = 3; c.strokeStyle = '#9aa3b5'; c.stroke(); }
  S(c, circ(6, -88, 15), SK, 5); c.restore();
  // head
  S(c, circ(0, -130, 110), SK);
  S(c, oval(-64, -94, 18, 10), 'rgba(196,84,60,.4)', 0); S(c, oval(64, -94, 18, 10), 'rgba(196,84,60,.4)', 0); S(c, oval(0, -98, 11, 8), '#8c522f', 0);
  const eo = { lid: o.shock || o.happy ? 0 : (o.lid ?? 0.42), skin: SK, look: o.look, blink: o.blink, happy: o.happy, shock: o.shock };
  eye(c, -40, -120, 12, 16, eo); eye(c, 40, -120, 12, 16, eo);
  brow(c, -40, -152 - (o.raised || o.shock ? 10 : 0), 16, o.raised ? 7 : -1); brow(c, 40, -152 - (o.raised || o.shock ? 10 : 0), 16, o.raised ? -7 : 1);
  mouth(c, 6, -76, o.mouth || 'smug', 1.1);
  // quiff + sunglasses on top
  S(c, c => { c.moveTo(-106, -160); c.bezierCurveTo(-118, -238, -50, -266, 0, -252); c.bezierCurveTo(52, -292, 138, -252, 106, -160); c.bezierCurveTo(96, -200, 40, -214, 30, -186); c.bezierCurveTo(0, -214, -80, -214, -106, -160); }, '#16110f');
  S(c, c => c.roundRect(-70, -262, 58, 30, 12), '#2b2533'); S(c, c => c.roundRect(12, -262, 58, 30, 12), '#2b2533');
  S(c, c => c.roundRect(-58, -256, 18, 8, 4), '#6c7ba8', 0); S(c, c => c.roundRect(24, -256, 18, 8, 4), '#6c7ba8', 0);
  c.beginPath(); c.moveTo(-12, -248); c.lineTo(12, -248); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
  // sweat drop
  S(c, c => { c.moveTo(116, -150); c.quadraticCurveTo(128, -128, 120, -120); c.quadraticCurveTo(108, -128, 116, -150); }, '#9fdcff', 4);
  c.restore();
}

// ================= B · SLIM (about three heads tall) =================
export function winnieB(c, x, y, s, o = {}) {
  const SK = '#f7d0b2'; c.save(); c.translate(x, y); c.scale(s, s);
  for (const sx of [-1, 1]) { S(c, c => { c.moveTo(sx * 10, 40); c.lineTo(sx * 58, 40); c.lineTo(sx * 46, 300); c.lineTo(sx * 18, 300); }, '#4d6aa8'); S(c, oval(sx * 34, 306, 30, 13), '#6b4430'); }
  S(c, c => { c.moveTo(-84, -250); c.bezierCurveTo(-96, -150, -92, -120, -70, -110); c.lineTo(70, -110); c.bezierCurveTo(92, -120, 96, -150, 84, -250); c.bezierCurveTo(70, -330, -70, -330, -84, -250); }, '#5a3826');
  S(c, c => { c.moveTo(-74, -130); c.bezierCurveTo(-96, -120, -92, -20, -70, 40); c.lineTo(70, 40); c.bezierCurveTo(92, -20, 96, -120, 74, -130); }, '#f2857a');
  tube(c, [[-80, -110], [-92, -20], [-26, -8]], 26, '#f2857a'); tube(c, [[80, -110], [92, -20], [26, -8]], 26, '#f2857a');
  if (o.prop === 'mug') { S(c, c => c.roundRect(-24, -50, 48, 54, 8), '#ffffff'); }
  else sandwich(c, 0, -30 - (o.bite ? 16 : 0), 0.62);
  S(c, circ(-22, -8, 13), SK, 5); S(c, circ(22, -8, 13), SK, 5);
  S(c, c => c.roundRect(-50, -146, 100, 30, 15), '#2aa198'); S(c, c => c.roundRect(18, -124, 26, 70, 10), '#2aa198');
  S(c, c => c.roundRect(-14, -160, 28, 22, 8), SK, 5);
  S(c, oval(0, -230, 66, 78), SK);
  eye(c, -24, -226, 8, 11); eye(c, 24, -226, 8, 11);
  brow(c, -24, -250, 11, o.worried ? 6 : 2); brow(c, 24, -250, 11, o.worried ? -6 : -2);
  c.beginPath(); c.moveTo(0, -214); c.quadraticCurveTo(6, -200, -2, -198); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
  S(c, oval(-42, -204, 13, 7), 'rgba(242,128,128,.5)', 0); S(c, oval(42, -204, 13, 7), 'rgba(242,128,128,.5)', 0);
  mouth(c, 0, -182, o.mouth || 'smile', 0.75);
  S(c, c => { c.moveTo(-70, -250); c.bezierCurveTo(-70, -340, 70, -340, 70, -250); }, '#f6ead0');
  S(c, c => c.roundRect(-74, -266, 148, 28, 12), '#e6d3a8');
  S(c, circ(0, -330, 18), '#e85a5a');
  c.restore();
}
export function sonnyB(c, x, y, s, o = {}) {
  const SK = '#e3a97c'; c.save(); c.translate(x, y); c.scale(s, s);
  for (const sx of [-1, 1]) { S(c, c => c.roundRect(sx * 32 - 15, 120, 30, 180, 12), SK); S(c, oval(sx * 36, 306, 30, 13), '#ffffff'); }
  S(c, c => { c.moveTo(-70, 30); c.lineTo(70, 30); c.lineTo(76, 140); c.lineTo(6, 140); c.lineTo(0, 110); c.lineTo(-6, 140); c.lineTo(-76, 140); }, '#c9a46b');
  S(c, c => { c.moveTo(-92, -130); c.bezierCurveTo(-100, -80, -84, 0, -72, 40); c.lineTo(72, 40); c.bezierCurveTo(84, 0, 100, -80, 92, -130); c.quadraticCurveTo(0, -150, -92, -130); }, '#ffc93d');
  tube(c, [[-96, -110], [-118, -20], [-84, 20]], 24, SK); S(c, circ(-82, 22, 13), SK, 5);
  const a = o.fan || 0; c.save(); c.translate(96, -110); c.rotate(-0.3 + a);
  tube(c, [[0, 0], [24, -60], [10, -120]], 24, SK); S(c, c => c.roundRect(-34, -210, 70, 90, 6), '#ffffff', 5); S(c, circ(10, -120, 13), SK, 5); c.restore();
  S(c, c => { c.moveTo(-96, -126); c.lineTo(-120, -80); c.lineTo(-98, -62); }, '#ffc93d'); S(c, c => { c.moveTo(96, -126); c.lineTo(120, -80); c.lineTo(98, -62); }, '#ffc93d');
  S(c, c => c.roundRect(-14, -164, 28, 30, 8), SK, 5);
  S(c, oval(0, -232, 64, 76), SK);
  eye(c, -24, -228, 8, 11, { lid: 0.42, skin: SK }); eye(c, 24, -228, 8, 11, { lid: 0.42, skin: SK });
  brow(c, -24, -250, 11, -1); brow(c, 24, -250, 11, 1);
  c.beginPath(); c.moveTo(0, -216); c.quadraticCurveTo(7, -202, -2, -200); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
  mouth(c, 4, -184, o.mouth || 'smug', 0.8);
  S(c, c => { c.moveTo(-66, -254); c.bezierCurveTo(-74, -320, -20, -336, 4, -322); c.bezierCurveTo(40, -348, 96, -316, 66, -254); c.bezierCurveTo(40, -284, -40, -286, -66, -254); }, '#2c201c');
  S(c, c => c.roundRect(-48, -306, 40, 22, 8), '#2b2533'); S(c, c => c.roundRect(8, -306, 40, 22, 8), '#2b2533');
  c.restore();
}
