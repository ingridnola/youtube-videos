// Gate-2 design sheet: cast lineup + expression rows, drawn straight onto a 2D canvas (no Remotion needed).
import { Pen, bodyFront, INK } from "./toon";
import { CAST, EXTRAS, CastMember } from "./cast";

const BG = "#f6efe4", CARD = "#fffaf2";
const label = (g: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, col = INK, weight = "700") => {
  g.font = `${weight} ${size}px "DejaVu Sans", sans-serif`; g.fillStyle = col; g.textAlign = "center"; g.fillText(t, x, y);
};
const draw = (g: CanvasRenderingContext2D, m: CastMember, x: number, y: number, s: number, expr = m.expr, prop = m.prop) => {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = "rgba(36,23,38,0.12)"; g.beginPath(); g.ellipse(300, 975, 150, 18, 0, 0, Math.PI * 2); g.fill();
  bodyFront(new Pen(g), m.o, { mode: "stand", expr, prop: prop ?? null, seed: m.seed, arm: m.arm });
  g.restore();
};

export const lineup = (c: HTMLCanvasElement) => {
  const all = [...CAST, ...EXTRAS], W = 3200, H = 1500;
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  label(g, "Mertua Malu Punya Menantu Ojol  ·  pemeran (gate 2)", W / 2, 90, 58);
  const cw = W / all.length;
  all.forEach((m, i) => {
    const cx = cw * i + cw / 2;
    g.fillStyle = CARD; g.beginPath(); g.roundRect(cx - cw / 2 + 14, 150, cw - 28, H - 190, 28); g.fill();
    draw(g, m, cx - 300 * 0.98, 200, 0.98);
    label(g, m.name, cx, 1240, 46);
    const words = m.role.split(" "), lines: string[] = []; let ln = "";
    for (const w of words) { if ((ln + " " + w).trim().length > 20) { lines.push(ln.trim()); ln = w; } else ln += " " + w; }
    lines.push(ln.trim());
    lines.forEach((l, k) => label(g, l, cx, 1300 + k * 40, 30, "#6a5a66", "400"));
  });
};

export const expressions = (c: HTMLCanvasElement) => {
  const W = 3200, rowH = 560, H = 140 + CAST.length * rowH;
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  label(g, "Ekspresi", W / 2, 90, 58);
  CAST.forEach((m, r) => {
    const y0 = 130 + r * rowH;
    label(g, m.name, 250, y0 + rowH / 2, 44);
    m.exprs.forEach((e, k) => {
      const cx = 820 + k * 640, s = 1.35;
      g.save(); g.fillStyle = CARD; g.beginPath(); g.roundRect(cx - 300, y0 + 10, 600, rowH - 80, 26); g.fill(); g.clip();
      draw(g, m, cx - 300 * s, y0 + 10 - 120 * s, s, e, null);
      g.restore();
      label(g, e.replace("_", " "), cx, y0 + rowH - 28, 32, "#6a5a66", "400");
    });
  });
};
(window as any).SHEETS = { lineup, expressions };
