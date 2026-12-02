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
  // legs + sneakers
  for (const sx of [-1, 1]) {
    const hip = [sx * 30, -170], ank = [sx * 32, -30];
    shape(noodle(hip, ank, sx * -4, 46, 38), { fill: PAL.jeans, lw: 7, shade: () => fillOnly(rect(sx > 0 ? 6 : -200, -200, sx > 0 ? 200 : 0, 200), PAL.jeansS, { boil: .3 }) });
    shape(spline([[ank[0] - 30, 0], [ank[0] - 28, -26], [ank[0] + 4, -32], [ank[0] + 44, -16], [ank[0] + 42, 0]]), { fill: PAL.shoe, lw: 7, shade: () => fillOnly(rect(ank[0] - 50, -8, 120, 20), PAL.sole, { boil: .3 }) });
  }
  push(); rotate(P.lean ?? 0);
  // back arm
  const shB = [-80, -368], shF = [78, -366];
  const holding = P.hold === 'sandwich' || P.hold === 'mug';
  const armB = P.armL || (holding ? { h: [8, 104], bend: -12 } : { h: [-10, 170], bend: -10 }), armF = P.armR || (holding ? { h: [-8, 104], bend: 12 } : { h: [8, 170], bend: 10 });
  const arm = (sh, a) => { const hp = [sh[0] + a.h[0], sh[1] + a.h[1]]; shape(noodle(sh, hp, a.bend ?? 0, 54, 44), { fill: PAL.sweater, lw: 7 }); shape(ell(hp[0], hp[1], 25, 21, 20), { fill: PAL.sweaterS, lw: 6 }); return hp; };
  const hB = arm(shB, armB);
  // sweater: oversized, ribbed hem and cuffs
  const body = spline([[-34, -404], [-96, -380], [-122, -290], [-128, -176], [0, -160], [128, -172], [120, -290], [96, -380], [34, -404]]);
  shape(body, { fill: PAL.sweater, lw: 7, shade: () => { fillOnly(spline([[40, -420], [110, -390], [140, -290], [140, -150], [70, -150], [96, -290]]), PAL.sweaterS, { boil: .4 }); fillOnly(rect(-200, -196, 400, 40), PAL.sweaterS, { boil: .3 }); } });
  for (let k = -110; k <= 110; k += 20) stroke([[k, -192], [k, -166]], 3.5);
  // scarf round the neck + a hanging tail with stripes
  shape(spline([[-70, -420], [0, -432], [72, -418], [78, -386], [0, -372], [-74, -386]]), { fill: PAL.scarf, lw: 7, shade: () => fillOnly(rect(20, -440, 80, 80), PAL.scarfS, { boil: .3 }) });
  shape(rr(26, -392, 38, 116, 14), { fill: PAL.scarf, lw: 6, shade: () => { for (const yy of [-350, -318]) fillOnly(rect(20, yy, 60, 10), PAL.stripe, { boil: .2 }); } });
  for (const xx of [32, 45, 58]) stroke([[xx, -276], [xx + 1, -258]], 4);
  // the prop in her hands: palms behind it, fingers over the top, thumbs in front
  const hF = arm(shF, armF), r = 20;
  if (holding) {
    const by = P.bite ? -26 : 0, py = -262 + by;
    palm(hB[0] + 2, py + 4, r, PAL.skinW, PAL.skinWs); palm(hF[0] - 2, py + 4, r, PAL.skinW, PAL.skinWs);
    if (P.hold === 'mug') mugW(-2, py); else sandwich(-2, py, P.bitten);
    fingersOver(hB[0] + 8, py - 2, 1, r, PAL.skinW); fingersOver(hF[0] - 8, py - 2, -1, r, PAL.skinW);
    thumbFront(hB[0] + 6, py + 10, 1, r, PAL.skinW); thumbFront(hF[0] - 6, py + 10, -1, r, PAL.skinW);
  } else { handOpen(hB[0], hB[1] + 14, Math.PI, r, PAL.skinW, PAL.skinWs); handOpen(hF[0], hF[1] + 14, Math.PI, r, PAL.skinW, PAL.skinWs); }
  // head
  push(); translate(12, -528); rotate(P.headTilt ?? 0.04);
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
    const hip = [sx * 28, -150], ank = [sx * 30, -26];
    shape(noodle(hip, ank, sx * 4, 34, 28), { fill: PAL.skinS, lw: 7 });
    shape(rr(ank[0] - 34, -10, 76, 12, 6), { fill: PAL.sandal, lw: 6 });
    stroke(quad([ank[0] - 14, -10], [ank[0] + 6, -30], [ank[0] + 24, -10], 8), 6, { line: PAL.sandalS });
  }
  push(); rotate(P.lean ?? -0.03);
  const shB = [-82, -392], shF = [80, -390];
  const armB = P.armL || { h: [-22, 150], bend: -14 }, armF = P.armR || { h: [-30, 120], bend: 34 };
  const arm = (sh, a, sleeve = true) => { const hp = [sh[0] + a.h[0], sh[1] + a.h[1]]; shape(noodle(sh, hp, a.bend ?? 0, 34, 28), { fill: PAL.skinS, lw: 7 }); if (sleeve) shape(noodle(sh, [sh[0] + a.h[0] * .28, sh[1] + a.h[1] * .28], 0, 52, 46), { fill: PAL.tee, lw: 7 }); return hp; };
  const hB = arm(shB, armB);
  handOpen(hB[0], hB[1] + 12, Math.PI - 0.15, 19, PAL.skinS, PAL.skinSs);
  // shorts
  shape(spline([[-82, -210], [82, -210], [88, -128], [8, -124], [0, -150], [-8, -124], [-88, -128]]), { fill: PAL.shorts, lw: 7, shade: () => fillOnly(rect(30, -220, 80, 120), PAL.shortsS, { boil: .3 }) });
  // T-shirt with sweat patches
  const tee = spline([[-30, -420], [-92, -398], [-104, -300], [-98, -196], [0, -188], [98, -196], [104, -300], [92, -398], [30, -420]]);
  shape(tee, { fill: PAL.tee, lw: 7, shade: () => { fillOnly(spline([[40, -430], [100, -400], [124, -300], [118, -180], [64, -180], [80, -300]]), PAL.teeS, { boil: .4 }); fillOnly(ell(-84, -332, 22, 30, 16), PAL.sweat, { boil: .3 }); fillOnly(ell(4, -300, 34, 22, 18), PAL.sweat, { boil: .3 }); } });
  stroke(quad([-30, -420], [0, -398], [30, -420], 10), 6);
  // neck + head
  shape(noodle([4, -416], [10, -446], 0, 40, 40), { fill: PAL.skinS, lw: 6 });
  push(); translate(16, -548); rotate(P.headTilt ?? -0.06);
  headS(P);
  pop();
  // front arm: holds the iced tea (or the chips)
  const hF = arm(shF, armF);
  if (P.hold === 'tea') { palm(hF[0] + 26, hF[1] - 6, 19, PAL.skinS, PAL.skinSs); icedTea(hF[0] - 6, hF[1] - 20, P.t || 0); fingersAround(hF[0] - 6, hF[1] - 4, 60, 19, PAL.skinS); }
  else if (P.hold === 'chips') { palm(hF[0] + 30, hF[1] - 6, 19, PAL.skinS, PAL.skinSs); chips(hF[0] - 4, hF[1] - 20); fingersAround(hF[0] - 4, hF[1], 100, 19, PAL.skinS); }
  else handOpen(hF[0], hF[1] + 12, Math.PI + 0.15, 19, PAL.skinS, PAL.skinSs);
  pop();
  if (P.sweat != null) { const u = P.sweat % 1; sweat(-70, -650 + u * 40, 1); sweat(130, -630 + ((u + .5) % 1) * 40, .8); }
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
