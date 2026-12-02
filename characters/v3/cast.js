// cast.js — Winnie & Sonny v3, built on the Sci-Fi Sitcom Toon grammar (thick boiling ink, flat fills, hard shadow shapes,
// big white eyes with tiny pupils, elastic mouths, noodle limbs). Indonesian faces. Origin at the feet, y up is negative,
// 3/4 view facing right (face: -1 mirrors).
import { INK, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text } from './toon.js';
import { eye, mouth, hand, sweat } from './parts.js';

export const PAL = {
  // Winnie
  skinW: '#c98d5f', skinWs: '#a8703f', blush: 'rgba(226,92,80,.42)', hairW: '#1d1512', hairWh: '#3b2b24',
  beanie: '#f3e3c2', beanieS: '#d9c49b', pom: '#e8504f', pomS: '#c23a3a', scarf: '#24a094', scarfS: '#187a70', stripe: '#f6ecd6',
  sweater: '#f2826f', sweaterS: '#d4624f', jeans: '#4a64a6', jeansS: '#384f86', shoe: '#f4f1ea', sole: '#e8504f',
  // Sonny
  skinS: '#a5683d', skinSs: '#82502b', hairS: '#16100e', tee: '#ffc93d', teeS: '#e2a821', sweat: '#eab232', shorts: '#c9a46b', shortsS: '#a8864f',
  sandal: '#2f6fd6', sandalS: '#244f9c', lens: '#2b2533', frame: '#16100e', tea: '#d9822b', cup: 'rgba(230,246,255,.55)', ice: '#eefaff', straw: '#e8504f',
};

// ================================================================ HANDS
// A palm seen from the back, fingers that wrap over or around what is held, and an open hand for gestures.
function palm(x, y, r, col, colS) { shape(ell(x, y, r * 1.0, r * 1.12, 20), { fill: col, lw: 6, shade: () => fillOnly(ell(x + r * .45, y + r * .35, r * .6, r * .7, 12), colS, { boil: .3 }) }); }
function finger(a, b, w, col) { shape(noodle(a, b, 0, w, w * .88), { fill: col, lw: 4.5 }); }
// fingers curling over a top edge: dir = +1 points right, −1 left; (x, y) where the hand meets the edge
export function fingersOver(x, y, dir, r, col) {
  for (let k = 0; k < 3; k++) finger([x - dir * 4, y - r * 1.25 + k * r * .66], [x + dir * r * 1.2, y - r * 1.36 + k * r * .68], r * .72, col);
}
export function thumbFront(x, y, dir, r, col) { finger([x, y + r * .5], [x + dir * r, y + r * .2], r * .62, col); }
// fingers wrapped round a cup from the right side across the front
export function fingersAround(x, y, w, r, col) { for (let k = 0; k < 3; k++) finger([x + w / 2 + 4, y - r * .95 + k * r * .7], [x - w * .2, y - r * .9 + k * r * .7], r * .74, col); }
export function handOpen(x, y, ang, r, col, colS) {
  push(); translate(x, y); rotate(ang);
  const L = [1.05, 1.25, 1.18, .95];
  for (let k = 0; k < 3; k++) { const a = -0.35 + k * 0.35; finger([Math.sin(a) * r * .5, -r * .6], [Math.sin(a) * r * 1.7, -r * .6 - Math.cos(a) * r * L[k + 1]], r * .62, col); }
  finger([-r * .7, r * .1], [-r * 1.45, -r * .5], r * .56, col);
  shape(spline([[-r * .85, -r * .7], [r * .85, -r * .75], [r * .95, r * .55], [0, r * .95], [-r * .9, r * .5]]), { fill: col, lw: 6, shade: () => fillOnly(ell(r * .5, r * .3, r * .5, r * .6, 12), colS, { boil: .3 }) });
  pop();
}

// ================================================================ WINNIE
// P: { x, y, s, face, lean, bob, headTilt, look, lid, blink, closed, brow (+worried, −cross), browUp, mouth:{o,sm,w,skew}, chew (0..1 puffed cheeks),
//      hold: 'mug' | 'sandwich' | null, armL/armR: { h:[dx,dy], bend } (hand offsets from the shoulder), shiver }
export function winnie(P) {
  const f = P.face ?? 1;
  push(); translate(P.x + (P.shiver ? (Math.floor((P.t || 0) * 12) % 2 ? 4 : -4) : 0), P.y + (P.bob || 0)); scale((P.s ?? 1) * f, P.s ?? 1);
  // proportions: about 4.3 heads tall; legs ≈ 1.7 heads; shoulders wider than the waist
  for (const sx of [-1, 1]) {
    const hip = [sx * 44, -384], ank = [sx * 42, -34];
    shape(noodle(hip, ank, sx * -8, 70, 50), { fill: PAL.jeans, lw: 7, shade: () => fillOnly(rect(sx > 0 ? 10 : -200, -460, sx > 0 ? 200 : 0, 460), PAL.jeansS, { boil: .3 }) });
    shape(spline([[ank[0] - 32, 0], [ank[0] - 30, -28], [ank[0] + 4, -36], [ank[0] + 48, -18], [ank[0] + 46, 0]]), { fill: PAL.shoe, lw: 7, shade: () => fillOnly(rect(ank[0] - 50, -8, 120, 20), PAL.sole, { boil: .3 }) });
  }
  push(); translate(0, 46); rotate(P.lean ?? 0);
  const holding = P.hold === 'sandwich' || P.hold === 'mug', py = -548 + (P.bite ? -34 : 0);
  const shB = [-98, -650], shF = [96, -648];
  const elB = P.elL || (holding ? [-120, -530] : [-118, -520]), elF = P.elR || (holding ? [118, -530] : [118, -520]);
  const hdB = P.handL || (holding ? [-72, py + 4] : [-114, -404]), hdF = P.handR || (holding ? [68, py + 4] : [114, -404]);
  const arm = (sh, el, hd) => { shape(noodle(sh, el, 0, 58, 52), { fill: PAL.sweater, lw: 7 }); shape(noodle(el, hd, 0, 52, 46), { fill: PAL.sweater, lw: 7 }); shape(ell(hd[0], hd[1], 26, 22, 20), { fill: PAL.sweaterS, lw: 6 }); };
  arm(shB, elB, hdB);
  // neck + oversized sweater
  shape(noodle([8, -688], [12, -722], 0, 46, 46), { fill: PAL.skinW, lw: 6 });
  const body = spline([[-40, -694], [-104, -670], [-120, -600], [-108, -500], [-124, -400], [0, -388], [124, -400], [108, -500], [120, -600], [104, -670], [40, -694]]);
  shape(body, { fill: PAL.sweater, lw: 7, shade: () => { fillOnly(spline([[50, -710], [114, -680], [140, -600], [130, -500], [140, -380], [70, -380], [92, -520]]), PAL.sweaterS, { boil: .4 }); fillOnly(rect(-200, -432, 400, 44), PAL.sweaterS, { boil: .3 }); } });
  for (let k = -110; k <= 110; k += 20) stroke([[k, -428], [k, -400]], 3.5);
  // scarf + tail
  shape(spline([[-76, -714], [0, -726], [78, -712], [82, -676], [0, -662], [-80, -676]]), { fill: PAL.scarf, lw: 7, shade: () => fillOnly(rect(24, -740, 80, 90), PAL.scarfS, { boil: .3 }) });
  shape(rr(28, -684, 40, 132, 14), { fill: PAL.scarf, lw: 6, shade: () => { for (const yy of [-640, -606]) fillOnly(rect(20, yy, 60, 11), PAL.stripe, { boil: .2 }); } });
  for (const xx of [34, 48, 62]) stroke([[xx, -552], [xx + 1, -532]], 4);
  // front arm, then the prop: palms behind it, fingers over the top, thumbs in front
  arm(shF, elF, hdF);
  const r = 21;
  if (holding) {
    palm(hdB[0] + 4, py + 6, r, PAL.skinW, PAL.skinWs); palm(hdF[0] - 4, py + 6, r, PAL.skinW, PAL.skinWs);
    if (P.hold === 'mug') mugW(-2, py); else sandwich(-2, py, P.bitten);
    fingersOver(hdB[0] + 10, py - 2, 1, r, PAL.skinW); fingersOver(hdF[0] - 10, py - 2, -1, r, PAL.skinW);
    thumbFront(hdB[0] + 8, py + 12, 1, r, PAL.skinW); thumbFront(hdF[0] - 8, py + 12, -1, r, PAL.skinW);
  } else { handOpen(hdB[0], hdB[1] + 16, Math.PI, r, PAL.skinW, PAL.skinWs); handOpen(hdF[0], hdF[1] + 16, Math.PI, r, PAL.skinW, PAL.skinWs); }
  push(); translate(12, -812); rotate(P.headTilt ?? 0.04);
  headW(P);
  pop();
  pop();
  pop();
}
export function headW(P) {
  // hair behind the head: a round bob
  shape(spline([[-108, -50], [-112, 40], [-92, 104], [-40, 118], [60, 118], [108, 96], [118, 30], [110, -60], [0, -122]]), { fill: PAL.hairW, lw: 7, shade: () => fillOnly(spline([[-100, -20], [-80, 80], [-60, 110], [-90, 110]]), PAL.hairWh, { boil: .3 }) });
  // face
  const HD = spline([[-6, -104], [54, -96], [86, -54], [92, 8], [84, 62], [52, 100], [4, 108], [-44, 92], [-76, 46], [-84, -24], [-58, -84]]);
  const ch = P.chew || 0;
  shape(HD, { fill: PAL.skinW, lw: 7, shade: () => fillOnly(spline([[60, -110], [100, -40], [100, 70], [60, 120], [130, 120], [130, -120]]), PAL.skinWs, { boil: .3 }) });
  if (ch > 0) { shape(ell(-46, 52, 26 * ch + 8, 22 * ch + 6, 18), { fill: PAL.skinW, lw: 6 }); shape(ell(92, 50, 20 * ch + 6, 20 * ch + 6, 18), { fill: PAL.skinW, lw: 6 }); }
  fillOnly(ell(-30, 40, 22, 12, 16), PAL.blush, { boil: 0 }); fillOnly(ell(80, 38, 15, 10, 14), PAL.blush, { boil: 0 });
  // eyes (touching in 3/4), brows
  const lid = P.blink ? 1 : (P.lid ?? .12), look = P.look || [.2, 0], big = P.shock ? 1.18 : 1;
  eye(10, -8, 30 * big, 34 * big, { lid: P.closed ? 0 : lid, look, closed: P.closed, pupil: P.shock ? 3.4 : 5, skin: PAL.skinW });
  eye(58, -10, 23 * big, 29 * big, { lid: P.closed ? 0 : lid, look, closed: P.closed, pupil: P.shock ? 3 : 4.5, skin: PAL.skinW });
  const br = P.brow ?? 0, up = (P.browUp || 0) * 12 + (P.shock ? 12 : 0);
  stroke([[-16, -54 - up + br * 4], [26, -58 - up - br * 8]], 8); stroke([[44, -58 - up - br * 8], [78, -54 - up + br * 4]], 8);
  // small round nose
  shape(spline([[36, 10], [50, 30], [42, 42], [28, 38]]), { fill: PAL.skinW, lw: 5, shade: () => fillOnly(ell(44, 38, 10, 6, 10), PAL.skinWs, { boil: .2 }) });
  // mouth
  const m = P.mouth || {};
  if (ch > 0.3 && !(m.o > .1)) stroke(quad([24, 74], [40, 70 + (Math.floor((P.t || 0) * 12) % 2 ? 6 : -2)], [56, 74], 8), 6);
  else mouth(40, 72, 56, { o: m.o || 0, w: m.w ?? 1, sm: m.sm ?? .35, skew: m.skew || 0, lw: 6 });
  // fringe + knit beanie with a pompom
  shape(spline([[-86, -48], [-50, -26], [-18, -44], [16, -22], [52, -40], [90, -28], [96, -66], [-90, -66]]), { fill: PAL.hairW, lw: 6 });
  shape([...arc(4, -60, 104, 96, Math.PI * 1.02, Math.PI * 1.98, 30)], { fill: PAL.beanie, lw: 7, shade: () => fillOnly(ell(60, -120, 60, 60, 24), PAL.beanieS, { boil: .3 }) });
  shape(rr(-106, -84, 220, 40, 16), { fill: PAL.beanieS, lw: 6 });
  for (let k = -90; k <= 96; k += 18) stroke([[k, -78], [k, -50]], 3.5);
  shape(ell(4, -172, 30, 27, 22), { fill: PAL.pom, lw: 6, shade: () => fillOnly(ell(16, -166, 16, 14, 14), PAL.pomS, { boil: .2 }) });
}
function mugW(x, y) {
  push(); translate(x, y);
  shape(spline([[30, -20], [54, -18], [56, 12], [30, 16]], false).concat([[30, 8], [44, 6], [44, -10], [30, -10]]), { fill: '#fbf8f2', lw: 6 });
  shape(rr(-34, -40, 68, 76, 10), { fill: '#fbf8f2', lw: 6, shade: () => fillOnly(rect(14, -42, 30, 80), '#e2dccf', { boil: .3 }) });
  shape(ell(0, -40, 34, 9, 20), { fill: '#6b3e26', lw: 5 });
  pop();
}
function sandwich(x, y, bitten) {
  push(); translate(x, y);
  shape(spline([[-60, 6], [60, 0], [64, 22], [-58, 28]]), { fill: '#e8b866', lw: 6 });
  shape(spline([[-66, -2], [-40, -12], [-14, 0], [14, -14], [44, -2], [68, -10], [64, 6], [-62, 12]]), { fill: '#7ccb6b', lw: 5 });
  shape(rr(-56, -12, 112, 12, 5), { fill: '#e8574d', lw: 5 });
  shape(spline([[-62, -12], [-56, -40], [0, -48], [56, -42], [62, -14], [0, -8]]), { fill: '#f3cd8c', lw: 6, shade: () => fillOnly(ell(30, -40, 40, 10, 16), '#e3b56d', { boil: .2 }) });
  if (bitten) shape(spline([[40, -50], [52, -30], [72, -26], [76, -50]]), { fill: '#f6efe2', lw: 0, line: null });
  pop();
}

// ================================================================ SONNY
// P: as Winnie, plus hold: 'tea' (iced tea in a plastic cup) | 'chips' | null, sweat (time), grin
export function sonny(P) {
  const f = P.face ?? 1;
  push(); translate(P.x, P.y + (P.bob || 0)); scale((P.s ?? 1) * f, P.s ?? 1);
  // legs + sandals
  for (const sx of [-1, 1]) {
    const hip = [sx * 42, -384], ank = [sx * 44, -30];
    shape(noodle(hip, ank, sx * 6, 62, 44), { fill: PAL.skinS, lw: 7, shade: () => fillOnly(rect(sx > 0 ? 12 : -200, -460, sx > 0 ? 200 : 0, 460), PAL.skinSs, { boil: .3 }) });
    shape(rr(ank[0] - 36, -12, 80, 13, 6), { fill: PAL.sandal, lw: 6 });
    stroke(quad([ank[0] - 14, -12], [ank[0] + 6, -34], [ank[0] + 26, -12], 8), 6, { line: PAL.sandalS });
  }
  push(); translate(0, 56); rotate(P.lean ?? -0.03);
  const shB = [-114, -676], shF = [112, -674];
  const elB = P.elL || [-130, -540], hdB = P.handL || [-122, -428];
  const holdT = P.hold === 'tea' || P.hold === 'chips';
  const elF = P.elR || (holdT ? [134, -556] : [130, -540]), hdF = P.handR || (holdT ? [64, -606] : [122, -428]);
  const arm = (sh, el, hd) => { shape(noodle(sh, el, 0, 40, 36), { fill: PAL.skinS, lw: 7 }); shape(noodle(el, hd, 0, 36, 32), { fill: PAL.skinS, lw: 7 }); shape(noodle(sh, [sh[0] + (el[0] - sh[0]) * .42, sh[1] + (el[1] - sh[1]) * .42], 0, 60, 54), { fill: PAL.tee, lw: 7 }); };
  arm(shB, elB, hdB);
  handOpen(hdB[0], hdB[1] + 14, Math.PI - 0.1, 20, PAL.skinS, PAL.skinSs);
  // shorts
  shape(spline([[-100, -500], [100, -500], [106, -372], [8, -364], [0, -400], [-8, -364], [-106, -372]]), { fill: PAL.shorts, lw: 7, shade: () => fillOnly(rect(36, -520, 90, 170), PAL.shortsS, { boil: .3 }) });
  // neck + T-shirt with sweat patches
  shape(noodle([6, -708], [12, -742], 0, 48, 48), { fill: PAL.skinS, lw: 6 });
  const tee = spline([[-40, -716], [-112, -694], [-126, -630], [-104, -540], [-110, -466], [0, -456], [110, -466], [104, -540], [126, -630], [112, -694], [40, -716]]);
  shape(tee, { fill: PAL.tee, lw: 7, shade: () => { fillOnly(spline([[50, -730], [118, -700], [146, -630], [126, -540], [134, -450], [70, -450], [92, -560]]), PAL.teeS, { boil: .4 }); fillOnly(ell(-104, -612, 22, 32, 16), PAL.sweat, { boil: .3 }); fillOnly(ell(0, -580, 38, 24, 18), PAL.sweat, { boil: .3 }); } });
  stroke(quad([-40, -716], [0, -692], [40, -716], 10), 6);
  push(); translate(16, -846); rotate(P.headTilt ?? -0.06);
  headS(P);
  pop();
  arm(shF, elF, hdF);
  if (P.hold === 'tea') { palm(hdF[0] + 28, hdF[1] - 6, 20, PAL.skinS, PAL.skinSs); icedTea(hdF[0] - 6, hdF[1] - 22, P.t || 0); fingersAround(hdF[0] - 6, hdF[1] - 4, 60, 20, PAL.skinS); }
  else if (P.hold === 'chips') { palm(hdF[0] + 32, hdF[1] - 6, 20, PAL.skinS, PAL.skinSs); chips(hdF[0] - 4, hdF[1] - 22); fingersAround(hdF[0] - 4, hdF[1], 100, 20, PAL.skinS); }
  else handOpen(hdF[0], hdF[1] + 14, Math.PI + 0.1, 20, PAL.skinS, PAL.skinSs);
  pop();
  if (P.sweat != null) { const u = P.sweat % 1; sweat(-80, -960 + u * 40, 1.1); sweat(140, -940 + ((u + .5) % 1) * 40, .9); }
  pop();
}
export function headS(P) {
  // ear (back), face: a longer oval with a soft jaw
  shape(ell(-74, 10, 17, 25, 18), { fill: PAL.skinS, lw: 6, shade: () => fillOnly(ell(-70, 12, 7, 12, 12), PAL.skinSs, { boil: .3 }) });
  const HD = spline([[-8, -110], [54, -102], [86, -60], [92, 10], [86, 74], [54, 110], [6, 116], [-44, 98], [-76, 50], [-84, -24], [-58, -88]]);
  shape(HD, { fill: PAL.skinS, lw: 7, shade: () => fillOnly(spline([[58, -120], [100, -40], [100, 80], [60, 130], [130, 130], [130, -120]]), PAL.skinSs, { boil: .3 }) });
  // eyes: relaxed, half lidded
  const lid = P.blink ? 1 : (P.lid ?? .45), look = P.look || [.2, 0], big = P.shock ? 1.2 : 1;
  eye(10, -6, 29 * big, 32 * big, { lid: P.closed || P.shock ? 0 : lid, look, closed: P.closed, pupil: P.shock ? 3.2 : 4.5, skin: PAL.skinS });
  eye(58, -8, 22 * big, 27 * big, { lid: P.closed || P.shock ? 0 : lid, look, closed: P.closed, pupil: P.shock ? 3 : 4, skin: PAL.skinS });
  // brows: one can go up on its own
  const up = P.shock ? 14 : 0, bl = (P.browL || 0) * 16 + up, brr = (P.browR || 0) * 16 + up;
  stroke([[-18, -50 - bl], [28, -54 - bl]], 9); stroke([[42, -54 - brr], [80, -48 - brr]], 9);
  // nose, mouth
  shape(spline([[36, 4], [52, 30], [44, 46], [26, 42]]), { fill: PAL.skinS, lw: 5, shade: () => fillOnly(ell(46, 42, 11, 7, 10), PAL.skinSs, { boil: .2 }) });
  const m = P.mouth || {};
  mouth(40, 80, 66, { o: m.o || 0, w: m.w ?? 1, sm: m.sm ?? .6, skew: m.skew ?? .25, lw: 6 });
  // wavy black hair with volume, short sides
  shape(spline([[-86, -40], [-96, -96], [-62, -140], [-14, -150], [36, -158], [84, -136], [100, -90], [92, -50], [70, -78], [44, -66], [16, -84], [-16, -68], [-46, -84], [-70, -60]]), { fill: PAL.hairS, lw: 7 });
  for (const [x0, y0] of [[-40, -128], [8, -138], [54, -134]]) stroke(quad([x0, y0], [x0 + 16, y0 - 10], [x0 + 30, y0 + 4], 8), 4, { line: '#3a2e2a' });
  // sunglasses pushed up into the hair
  for (const [gx, r] of [[4, 22], [52, 18]]) shape(ell(gx, -112, r, r * .8, 20), { fill: PAL.lens, lw: 6, shade: () => fillOnly(ell(gx - r * .3, -118, r * .3, r * .2, 10), '#6c7ba8', { boil: 0 }) });
  stroke([[26, -112], [34, -112]], 6);
}
function icedTea(x, y, t) {
  push(); translate(x, y);
  shape([[-34, -70], [34, -70], [26, 60], [-26, 60]], { fill: PAL.tea, lw: 6, shade: () => { fillOnly([[-40, -80], [40, -80], [40, -54], [-40, -54]], '#f0b46a', { boil: .2 }); for (const [ix, iy] of [[-10, -40], [12, -20], [-4, 0]]) fillOnly(rr(ix - 11, iy - 11, 22, 22, 4), PAL.ice, { boil: .2 }); } });
  stroke([[-34, -70], [34, -70]], 6);
  shape(rr(4, -150, 10, 90, 4), { fill: PAL.straw, lw: 5 });
  for (const [dx, dy] of [[-30, -10], [28, 20]]) shape(spline([[dx, dy - 8], [dx + 5, dy + 2], [dx, dy + 7], [dx - 5, dy + 2]]), { fill: '#bfe9ff', lw: 3 });
  pop();
}
export function chips(x, y) {
  push(); translate(x, y);
  // a sealed chip bag: crimped top and bottom, a chip on the front, the word CHIPS
  const bag = spline([[-52, -78], [52, -80], [60, 0], [54, 78], [-54, 80], [-60, 0]]);
  shape(bag, { fill: '#ffcf3a', lw: 6, shade: () => { fillOnly(rect(20, -90, 60, 180), '#eab232', { boil: .3 }); } });
  for (const yy of [-80, 78]) { const zz = []; for (let i = 0; i <= 10; i++) zz.push([-56 + i * 11.2, yy + (i % 2 ? -7 : 5)]); stroke(zz, 5, { closed: false }); }
  shape(ell(0, 14, 30, 22, 18), { fill: '#f6c45a', lw: 5 }); for (const [cx2, cy2] of [[-8, 8], [10, 18], [2, 24]]) dot(cx2, cy2, 2.5, '#d18a2a');
  text('CHIPS', 0, -38, { font: '800 30px "Baloo 2"', fill: '#e8504f', outlineW: 6, outlineCol: '#fff6d6' });
  pop();
}
