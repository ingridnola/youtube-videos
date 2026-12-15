// Gate-3 storyboard for Ep 1: 26 shots, flat 2D sets + the cast, drawn on a 2D canvas (contact sheet).
import { Pen, bodyFront, INK, Expr, Prop, Outfit } from "./toon";
import { CAST, EXTRAS, CastMember } from "./cast";

const PW = 480, PH = 853;
const ALL: Record<string, CastMember> = Object.fromEntries([...CAST, ...EXTRAS].map((m) => [m.id, m]));
type Arm = "hug" | "point" | "chest";
type Ch = { id: string; x: number; y: number; s: number; expr: Expr; facing?: -1 | 0 | 1; prop?: Prop; arm?: Arm; o?: Partial<Outfit> };
type Cam = { x: number; y: number; z: number };
type Shot = { dur: number; set?: "tamu" | "teras" | "dapur"; cam?: Cam; chars?: Ch[]; insert?: (g: CanvasRenderingContext2D) => void;
  fx?: (g: CanvasRenderingContext2D) => void; what: string; say: string };

const c = (id: string, x: number, y: number, s: number, expr: Expr, more: Partial<Ch> = {}): Ch => ({ id, x, y, s, expr, ...more });
/** framing helpers: medium close-up (head + chest), close-up (head), two-shot centred between two people */
const mcu = (ch: Ch, dx = 0): Cam => ({ x: ch.x + dx, y: ch.y - 520 * ch.s, z: PH / (720 * ch.s) });
const cu = (ch: Ch, dx = 0): Cam => ({ x: ch.x + dx, y: ch.y - 640 * ch.s, z: PH / (470 * ch.s) });
const two = (xa: number, xb: number, s = 0.55, y = 1000): Cam => ({ x: (xa + xb) / 2, y: y - 330 * s, z: 0.6 / s });
const WIDE: Cam = { x: 790, y: 830, z: 0.5 };

// ---------------- sets (world units; wall meets floor at y = 800) ----------------
const rect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string, line = 0) => {
  g.fillStyle = col; g.fillRect(x, y, w, h); if (line) { g.lineWidth = line; g.strokeStyle = INK; g.strokeRect(x, y, w, h); }
};
const floorTiles = (g: CanvasRenderingContext2D, col: string, lineCol: string) => {
  rect(g, -800, 800, 3200, 2000, col);
  g.strokeStyle = lineCol; g.lineWidth = 4;
  for (const y of [850, 920, 1010, 1130, 1290, 1500, 1780]) { g.beginPath(); g.moveTo(-800, y); g.lineTo(2400, y); g.stroke(); }
  for (let k = -12; k <= 12; k++) { g.beginPath(); g.moveTo(800 + k * 110, 800); g.lineTo(800 + k * 520, 2800); g.stroke(); }
};
const chair = (g: CanvasRenderingContext2D, x: number, col: string) => {
  const p = new Pen(g);
  p.poly([[x - 50, 560], [x + 50, 560], [x + 46, 690], [x - 46, 690]], col, 6);
  p.poly([[x - 60, 690], [x + 60, 690], [x + 56, 720], [x - 56, 720]], col, 6);
  for (const d of [-48, 48]) p.band([[x + d, 720], [x + d * 1.1, 800]], col, 10, 3);
};
const tamu = (g: CanvasRenderingContext2D) => {
  const p = new Pen(g);
  rect(g, -800, -1600, 3200, 2400, "#efdcb8");
  rect(g, -800, 640, 3200, 160, "#d4b386"); rect(g, -800, 640, 3200, 10, "#b8946a");
  floorTiles(g, "#e6d6b8", "#cdb994");
  // door on the left with daylight, a curtained window on the right
  rect(g, 230, 180, 260, 620, "#7a5232", 6); rect(g, 255, 205, 210, 595, "#fff1c9");
  rect(g, 1640, 260, 330, 260, "#bfe1f0", 6);
  p.poly([[1620, 240], [1720, 240], [1690, 560], [1610, 560]], "#c95a5a", 5); p.poly([[1890, 240], [1990, 240], [2000, 560], [1920, 560]], "#c95a5a", 5);
  // banner
  p.poly([[430, 90], [1090, 90], [1090, 220], [430, 220]], "#c0353a", 6);
  g.font = "bold 46px 'DejaVu Sans', sans-serif"; g.fillStyle = "#f6d36b"; g.textAlign = "center"; g.fillText("SELAMAT ULANG TAHUN IBU", 760, 172);
  for (const [bx, col] of [[400, "#e25c7a"], [1120, "#4f8fd1"], [1170, "#f2c84b"]] as const) { p.ell(bx, 120, 34, 42, col, 5); p.stroke([[bx, 162], [bx + 6, 260]], 3); }
  // table with the tumpeng, plastic chairs along the wall
  p.poly([[1250, 640], [1570, 640], [1570, 665], [1250, 665]], "#8a5a34", 5);
  for (const d of [1270, 1550]) p.band([[d, 665], [d, 800]], "#6a4426", 12, 3);
  p.ell(1410, 632, 120, 16, "#3f7a4a", 5); p.poly([[1350, 628], [1470, 628], [1410, 500]], "#f2c84b", 5);
  chair(g, 640, "#3f8f6f"); chair(g, 1000, "#c0353a"); chair(g, 1110, "#3f8f6f");
};
const teras = (g: CanvasRenderingContext2D) => {
  const p = new Pen(g);
  const sky = g.createLinearGradient(0, -1600, 0, 800); sky.addColorStop(0, "#6f6aa8"); sky.addColorStop(1, "#f3b27a");
  g.fillStyle = sky; g.fillRect(-800, -1600, 3200, 2400);
  rect(g, 1000, -200, 1400, 1000, "#e8d0a6", 6); rect(g, 1120, 220, 260, 260, "#ffe7a8", 6);
  for (let i = 0; i < 12; i++) p.poly([[-400 + i * 220, -120], [-180 + i * 220, -120], [-180 + i * 220, 40], [-400 + i * 220, 40]], i % 2 ? "#f4f1ea" : "#c0353a", 5);
  for (const x of [200, 1500]) p.band([[x, 40], [x, 800]], "#9aa0a8", 14, 3);
  floorTiles(g, "#b9b4ad", "#9d978f");
  for (const x of [380, 1300]) { p.poly([[x - 50, 700], [x + 50, 700], [x + 38, 800], [x - 38, 800]], "#b5653f", 5); for (const a of [-40, 0, 40]) p.ell(x + a, 640, 34, 70, "#3f7a4a", 4, 0, 360, a); }
  chair(g, 640, "#c0353a"); chair(g, 640, "#c0353a");
};
const dapur = (g: CanvasRenderingContext2D) => {
  const p = new Pen(g);
  rect(g, -800, -1600, 3200, 2400, "#cfe7e0");
  g.strokeStyle = "#a9cfc5"; g.lineWidth = 4;
  for (let y = -1600; y < 800; y += 80) { g.beginPath(); g.moveTo(-800, y); g.lineTo(2400, y); g.stroke(); }
  for (let x = -800; x < 2400; x += 80) { g.beginPath(); g.moveTo(x, -1600); g.lineTo(x, 800); g.stroke(); }
  rect(g, 40, 120, 230, 680, "#ffd98a", 6); // doorway to the living room: warm light, party chatter
  rect(g, 640, 120, 320, 240, "#e9f6ff", 6); p.band([[800, 120], [800, 360]], "#8a6a4a", 8, 2);
  floorTiles(g, "#c9c0b0", "#ada392");
  p.poly(rrectPts(1080, 470, 1240, 600, 24), "#f4f1ea", 5); p.ell(1160, 470, 70, 18, "#e6e1d6", 4); // rice cooker
  for (let i = 0; i < 4; i++) p.ell(420, 590 - i * 14, 70, 14, "#f4f1ea", 4);
};
/** kitchen counter in front of the cook (drawn over the characters) */
const counterFront = (g: CanvasRenderingContext2D) => {
  const p = new Pen(g);
  const y = 830; // counter top at the cook's waist
  p.poly([[200, y + 30], [1400, y + 30], [1400, 1700], [200, 1700]], "#8a6a4a", 6);
  p.poly([[180, y], [1420, y], [1420, y + 40], [180, y + 40]], "#e3d8c4", 6);
  p.poly([[620, y + 4], [980, y + 4], [960, y + 30], [640, y + 30]], "#3b4450", 4); // sink
  p.band([[960, y + 4], [960, y - 70], [890, y - 70]], "#c9ccd2", 10, 3);
  for (let i = 0; i < 3; i++) p.ell(1150, y - 8 - i * 12, 70, 12, "#f4f1ea", 4); // washed plates
  for (const x of [420, 1180]) p.dot(x, y + 200, 12, "#c9a27a");
};
const rrectPts = (x0: number, y0: number, x1: number, y1: number, r: number): [number, number][] => {
  const pts: [number, number][] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= 6; i++) { const t = ((a + 15 * i) * Math.PI) / 180; pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
  return pts;
};
const SETS = { tamu, teras, dapur };

// ---------------- inserts (panel units, 480 x 853) ----------------
const blurBg = (g: CanvasRenderingContext2D, a: string, b: string) => {
  const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
};
const trash = (g: CanvasRenderingContext2D) => {
  blurBg(g, "#efdcb8", "#d9c3a0");
  const p = new Pen(g); p.ol = 6;
  p.poly([[110, 470], [370, 470], [340, 853], [140, 853]], "#5f8fb0", 7); // bin
  for (const x of [170, 240, 310]) p.stroke([[x, 520], [x - 4, 820]], 5, "#4a7590");
  p.ell(240, 470, 136, 30, "#4a7590", 7);
  p.poly(rrectPts(190, 300, 290, 380, 8), "#4f8fd1", 6); p.band([[240, 300], [240, 380]], "#f2c84b", 14, 2); // the gift, falling
  for (const x of [205, 240, 275]) p.stroke([[x, 250], [x, 285]], 4);
  p.stroke([[480, 40], [330, 170]], 44, "#6b3f8f"); // kebaya sleeve
  p.ell(318, 182, 26, 12, "#e3b23c", 4, 0, 360, -40); p.ell(304, 196, 26, 12, "#e3b23c", 4, 0, 360, -40);
  p.dot(292, 210, 28, INK); p.dot(292, 210, 21, "#c98c60");
};
const hands = (g: CanvasRenderingContext2D) => {
  blurBg(g, "#b89a74", "#8f7656");
  const p = new Pen(g);
  p.stroke([[-20, 600], [230, 470]], 70, INK); p.stroke([[-20, 600], [230, 470]], 56, "#1f9e8f"); // Raka's jacket sleeve
  p.dot(262, 455, 44, INK); p.dot(262, 455, 36, "#b9794c");
  p.stroke([[500, 380], [300, 450]], 62, INK); p.stroke([[500, 380], [300, 450]], 48, "#f0e2cc"); // Sari's sleeve
  p.dot(282, 455, 38, INK); p.dot(282, 455, 30, "#cf9a6c");
  for (const k of [0, 1, 2]) p.arc(282, 440 + k * 12, 24, 10, 200, 340, 4, "#8a5a44");
};
const pocket = (g: CanvasRenderingContext2D) => {
  const p = new Pen(g);
  blurBg(g, "#1f9e8f", "#156e64");
  p.band([[-20, 120], [500, 120]], "#d8dde0", 60, 5);
  p.poly(rrectPts(140, 230, 340, 760, 24), "#2b2f38", 7);
  const gl = g.createRadialGradient(240, 400, 10, 240, 400, 280); gl.addColorStop(0, "rgba(220,245,255,0.85)"); gl.addColorStop(1, "rgba(220,245,255,0)");
  g.fillStyle = gl; g.fillRect(0, 100, PW, 650);
  p.poly(rrectPts(158, 250, 322, 740, 14), "#e9f6ff", 0);
  g.fillStyle = INK; g.textAlign = "center";
  g.font = "bold 24px 'DejaVu Sans', sans-serif"; g.fillText("Rapat Direksi", 240, 320);
  g.font = "20px 'DejaVu Sans', sans-serif"; g.fillText("Kamis 09.00", 240, 360); g.fillText("Ruang Direktur", 240, 400); g.fillText("Utama", 240, 426);
  p.poly([[50, 520], [430, 520], [410, 900], [70, 900]], "#188a7d", 7); // the pocket in front of the phone's lower half
  p.stroke([[70, 545], [410, 545]], 3, "#126b61");
};
const sparkle = (x: number, y: number, r: number) => (g: CanvasRenderingContext2D) => {
  const p = new Pen(g);
  for (const [dx, dy, k] of [[0, 0, 1], [-70, 40, 0.6], [80, 30, 0.7]] as const) {
    const cx = x + dx, cy = y + dy, R = r * k;
    p.poly([[cx, cy - R], [cx + R * 0.25, cy - R * 0.25], [cx + R, cy], [cx + R * 0.25, cy + R * 0.25], [cx, cy + R], [cx - R * 0.25, cy + R * 0.25], [cx - R, cy], [cx - R * 0.25, cy - R * 0.25]], "#fff3b0", 3);
  }
};
const speed = (g: CanvasRenderingContext2D) => {
  g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = 5;
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; g.beginPath(); g.moveTo(240 + Math.cos(a) * 330, 380 + Math.sin(a) * 330); g.lineTo(240 + Math.cos(a) * 600, 380 + Math.sin(a) * 600); g.stroke(); }
};
const endCard = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "rgba(20,14,22,0.55)"; g.fillRect(0, PH - 170, PW, 70);
  g.fillStyle = "#fff"; g.font = "bold 26px 'DejaVu Sans', sans-serif"; g.textAlign = "center"; g.fillText("Bersambung · Episode 2", PW / 2, PH - 124);
};

// ---------------- shots ----------------
const ratmi = c("ratmi", 800, 1000, 0.5, "stern", { facing: -1, prop: "fan" });
const ratmiChain = { chain: true };
const bayu = c("bayu", 780, 1000, 0.55, "sly", { facing: -1, prop: "phone" });
const raka = c("raka", 800, 1000, 0.55, "smile_closed");
export const SHOTS: Shot[] = [
  { dur: 1.6, insert: trash, what: "CU insert: tangan Bu Ratmi menjatuhkan kado ke tempat sampah", say: "SFX: duk. Hening." },
  { dur: 2.4, set: "tamu", chars: [c("ibu1", 1080, 880, 0.4, "shock", { facing: -1 }), ratmi], cam: mcu(ratmi), what: "MCU Bu Ratmi, kipas di tangan", say: "Bu Ratmi: \"Kado lima puluh ribu? Bikin malu Ibu saja.\"" },
  { dur: 1.5, set: "tamu", chars: [c("ibu1", 700, 1000, 0.5, "shock", { facing: 1 }), c("ibu2", 920, 1000, 0.5, "shock", { facing: -1 })], cam: two(700, 920, 0.5), what: "Reaksi: dua ibu arisan terkesiap", say: "SFX: \"ih!\"" },
  { dur: 2.6, set: "tamu", cam: WIDE, chars: [c("raka", 380, 810, 0.4, "sad", { prop: "helmet", facing: 1 }), c("ibu1", 640, 880, 0.42, "whistle", { facing: -1 }),
      c("ibu2", 1240, 880, 0.42, "sly", { facing: -1 }), c("sari", 520, 990, 0.5, "nervous", { facing: -1 }), c("ratmi", 900, 1030, 0.52, "stern", { facing: -1, prop: "fan" }),
      c("mira", 1250, 1150, 0.6, "suspicious", { facing: -1 }), c("hendra", 1130, 1180, 0.62, "grin", { facing: -1 }), c("bayu", 700, 1230, 0.64, "sly", { facing: -1 })],
    what: "WIDE ruang tamu arisan; Raka di pintu, jaket ojol, helm", say: "N: \"Di keluarga ini, harga seorang menantu diukur dari kadonya.\"" },
  { dur: 2.5, set: "tamu", chars: [c("hendra", 700, 1000, 0.55, "grin", { facing: 1, arm: "point" }), c("ratmi", 930, 1000, 0.52, "laugh", { facing: -1, o: ratmiChain })],
    cam: two(700, 930), what: "Hendra memasang kalung emas di leher Bu Ratmi", say: "N: \"Hendra memberi kalung emas sepuluh gram.\"" },
  { dur: 2.0, set: "tamu", chars: [c("ratmi", 800, 1000, 0.52, "smile_closed", { o: ratmiChain })], cam: { x: 800, y: 1000 - 560 * 0.52, z: PH / (470 * 0.52) }, fx: sparkle(240, 600, 50),
    what: "CU kalung berkilau, Bu Ratmi bangga", say: "SFX: ting + tepuk tangan" },
  { dur: 1.5, set: "tamu", chars: [c("ibu1", 700, 1000, 0.5, "grin", { facing: 1 }), c("ibu2", 920, 1000, 0.5, "laugh", { facing: -1 })], cam: two(700, 920, 0.5), what: "Reaksi: ibu-ibu tepuk tangan", say: "SFX: tepuk tangan" },
  { dur: 2.5, set: "tamu", chars: [c("bayu", 720, 1000, 0.55, "sly", { facing: -1, prop: "watchbox" }), c("ratmi", 950, 1000, 0.52, "grin", { facing: -1, o: ratmiChain })],
    cam: two(720, 950), what: "Bayu menyerahkan jam tangan, matanya melirik Raka", say: "N: \"Bayu memberi jam tangan.\"" },
  { dur: 1.6, set: "tamu", chars: [c("sari", 580, 1000, 0.52, "nervous", { facing: 1 }), c("raka", 790, 1000, 0.55, "neutral", { facing: 1, prop: "helmet" })],
    cam: two(580, 790), what: "Reaksi: Raka datar, Sari gelisah", say: "(diam)" },
  { dur: 3.0, set: "tamu", chars: [c("bayu", 690, 1000, 0.55, "laugh", { facing: 1, arm: "hug" }), c("raka", 890, 1000, 0.55, "smile", { facing: -1 })],
    cam: two(690, 890), what: "Bayu merangkul/menepuk pundak Raka, tertawa", say: "Bayu: \"Tukang ojek kok ikut arisan keluarga.\"" },
  { dur: 2.8, set: "tamu", chars: [c("ibu2", 650, 880, 0.4, "laugh", { facing: 1 }), c("ibu1", 960, 880, 0.4, "laugh", { facing: -1 }), bayu],
    cam: mcu(bayu, 30), what: "MCU Bayu, ibu-ibu terkikik di belakang", say: "Bayu: \"Antar makanan, Mas?\"  SFX: kikik" },
  { dur: 2.3, insert: hands, what: "CU insert: Sari meremas tangan Raka", say: "N: \"Raka tidak membela diri.\"" },
  { dur: 2.4, set: "tamu", chars: [c("sari", 600, 980, 0.5, "sad", { facing: 1 }), raka], cam: mcu(raka, -40), what: "MCU Raka tersenyum, tidak menjawab", say: "N: \"Tidak sekali pun.\"" },
  { dur: 2.4, set: "tamu", cam: WIDE, chars: [c("raka", 380, 820, 0.4, "neutral", { facing: 1 }), c("sari", 500, 840, 0.4, "nervous", { facing: 1 }),
      c("ibu1", 620, 900, 0.44, "aha", { facing: 1 }), c("ibu2", 1240, 900, 0.44, "aha", { facing: -1 }), c("ratmi", 1100, 1080, 0.55, "aha", { facing: -1, o: ratmiChain }),
      c("hendra", 520, 1170, 0.62, "shock", { facing: 1 }), c("mira", 1200, 1240, 0.64, "aha", { facing: -1 }), c("bayu", 800, 1060, 0.58, "grin", { prop: "phone" })],
    what: "WIDE: Bayu ke tengah ruangan, angkat HP, semua menoleh", say: "SFX: ting-ting (HP diketuk ke gelas)" },
  { dur: 2.8, set: "tamu", chars: [c("bayu", 800, 1000, 0.55, "grin", { prop: "phone" })], cam: mcu(c("bayu", 800, 1000, 0.55, "grin")), what: "MCU Bayu bangga", say: "Bayu: \"Kamis depan, pemilik perusahaan tempat saya kerja...\"" },
  { dur: 2.2, set: "tamu", chars: [c("bayu", 800, 1000, 0.55, "laugh", { prop: "phone" })], cam: { x: 800, y: 1000 - 600 * 0.55, z: PH / (520 * 0.55) }, fx: speed,
    what: "Punch-in cepat ke Bayu (whip)", say: "Bayu: \"...mau datang ke rumah ini!\"" },
  { dur: 2.2, set: "tamu", chars: [c("ratmi", 800, 1000, 0.52, "aha", { o: ratmiChain, prop: "fan" })], cam: cu(c("ratmi", 800, 1000, 0.52, "aha")), what: "CU Bu Ratmi: kaget lalu berbinar", say: "Bu Ratmi: \"Hah?\"" },
  { dur: 3.6, set: "tamu", chars: [c("ibu1", 560, 900, 0.44, "laugh", { facing: 1 }), c("ibu2", 1040, 900, 0.44, "shock", { facing: -1 }), c("hendra", 650, 1060, 0.52, "laugh", { facing: 1 }),
      c("mira", 960, 1070, 0.52, "grin", { facing: -1, prop: "bag" })], cam: { x: 800, y: 800, z: 0.8 }, what: "Ibu-ibu dan Hendra heboh", say: "N: \"Pemilik perusahaan yang tidak pernah muncul di depan karyawannya.\"" },
  { dur: 3.0, set: "tamu", chars: [c("raka", 680, 1000, 0.5, "sad", { facing: 1 }), c("ratmi", 910, 1000, 0.55, "stern", { facing: -1, prop: "fan", o: ratmiChain })],
    cam: two(680, 910), what: "Bu Ratmi menunjuk Raka dengan kipas, lalu ke arah dapur", say: "Bu Ratmi: \"Kamis nanti kamu di dapur saja.\"" },
  { dur: 2.6, set: "tamu", chars: [c("raka", 640, 960, 0.48, "neutral", { facing: 1 }), c("ratmi", 1060, 1420, 1.05, "angry", { facing: -1, o: ratmiChain })],
    cam: { x: 840, y: 820, z: 0.85 }, what: "OTS: Bu Ratmi besar di depan, Raka kecil, mengangguk", say: "Bu Ratmi: \"Jangan bikin malu.\"" },
  { dur: 2.6, insert: pocket, what: "Insert: HP di saku jaket Raka menyala. Hanya penonton yang lihat", say: "SFX: getar HP" },
  { dur: 2.4, set: "tamu", chars: [c("raka", 800, 1000, 0.55, "smile")], cam: mcu(c("raka", 800, 1000, 0.55, "smile")), what: "MCU Raka mengangguk pelan", say: "N: \"Raka mengangguk.\"" },
  { dur: 3.4, set: "teras", chars: [c("bayu", 760, 1000, 0.6, "grin", { facing: 1, prop: "phone" })], cam: { x: 760, y: 1000 - 470 * 0.6, z: PH / (900 * 0.6) },
    what: "Sementara itu, teras: Bayu menelepon atasannya", say: "Bayu: \"Siap, Pak. Nama Bapak Direktur Utama siapa, ya?\"" },
  { dur: 2.4, set: "teras", chars: [c("bayu", 760, 1000, 0.6, "nervous", { facing: 1, prop: "phone" })], cam: cu(c("bayu", 760, 1000, 0.6, "nervous")),
    what: "CU Bayu, senyumnya hilang", say: "Telepon: \"Nanti juga kamu tahu.\"" },
  { dur: 3.0, set: "dapur", chars: [c("raka", 800, 1000, 0.6, "neutral", { prop: "phone" })], cam: { x: 760, y: 1000 - 480 * 0.6, z: PH / (900 * 0.6) },
    what: "Dapur: Raka mencuci piring, angkat telepon pelan", say: "Raka: \"Kamis jam sembilan.\"" },
  { dur: 3.2, set: "dapur", chars: [c("raka", 800, 1000, 0.6, "sly", { facing: -1, prop: "phone" })], cam: cu(c("raka", 800, 1000, 0.6, "sly"), -20), fx: endCard,
    what: "CU Raka melirik ke ruang tamu. Potong. Kartu akhir", say: "Raka: \"Dan... jangan bilang Bayu dulu.\"" },
];

const drawShot = (g: CanvasRenderingContext2D, sh: Shot) => {
  if (sh.insert) { sh.insert(g); return; }
  const cam = sh.cam ?? WIDE;
  g.save(); g.translate(PW / 2, PH / 2); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
  SETS[sh.set ?? "tamu"](g);
  for (const ch of [...(sh.chars ?? [])].sort((a, b) => a.y - b.y)) {
    const m = ALL[ch.id];
    g.save(); g.translate(ch.x - 300 * ch.s, ch.y - 975 * ch.s); g.scale(ch.s, ch.s);
    g.fillStyle = "rgba(36,23,38,0.14)"; g.beginPath(); g.ellipse(300, 975, 140, 16, 0, 0, Math.PI * 2); g.fill();
    bodyFront(new Pen(g), { ...m.o, ...(ch.o ?? {}) }, { mode: "stand", expr: ch.expr, prop: ch.prop ?? null, seed: m.seed, facing: ch.facing ?? 0, arm: ch.arm });
    g.restore();
  }
  if (sh.set === "dapur") counterFront(g);
  g.restore();
  sh.fx?.(g);
};

const wrap = (g: CanvasRenderingContext2D, t: string, max: number) => {
  const out: string[] = []; let ln = "";
  for (const w of t.split(" ")) { const tr = ln ? ln + " " + w : w; if (g.measureText(tr).width > max) { out.push(ln); ln = w; } else ln = tr; }
  out.push(ln); return out;
};
export const sheet = (cv: HTMLCanvasElement, from: number, to: number, title: string) => {
  const cols = 5, cw = PW + 50, chh = PH + 230, list = SHOTS.slice(from, to), rows = Math.ceil(list.length / cols);
  cv.width = cols * cw + 50; cv.height = 150 + rows * chh;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#f6efe4"; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = INK; g.font = "bold 54px 'DejaVu Sans', sans-serif"; g.textAlign = "center"; g.fillText(title, cv.width / 2, 92);
  let t0 = SHOTS.slice(0, from).reduce((a, s) => a + s.dur, 0);
  list.forEach((sh, i) => {
    const x = 50 + (i % cols) * cw, y = 140 + Math.floor(i / cols) * chh;
    g.save(); g.beginPath(); g.roundRect(x, y, PW, PH, 18); g.clip(); g.translate(x, y); drawShot(g, sh); g.restore();
    g.lineWidth = 4; g.strokeStyle = INK; g.beginPath(); g.roundRect(x, y, PW, PH, 18); g.stroke();
    g.textAlign = "left"; g.fillStyle = INK; g.font = "bold 30px 'DejaVu Sans', sans-serif";
    g.fillText(`#${from + i + 1}   ${t0.toFixed(1)}–${(t0 + sh.dur).toFixed(1)} s`, x, y + PH + 42);
    g.font = "22px 'DejaVu Sans', sans-serif"; g.fillStyle = "#4a3a46";
    const a = wrap(g, sh.what, PW), b = wrap(g, sh.say, PW);
    a.forEach((l, k) => g.fillText(l, x, y + PH + 78 + k * 28));
    g.fillStyle = "#8a3b2a"; g.font = "italic 22px 'DejaVu Sans', sans-serif";
    b.forEach((l, k) => g.fillText(l, x, y + PH + 86 + a.length * 28 + k * 28));
    t0 += sh.dur;
  });
};
(window as any).BOARD = { sheet, total: SHOTS.reduce((a, s) => a + s.dur, 0), n: SHOTS.length };
