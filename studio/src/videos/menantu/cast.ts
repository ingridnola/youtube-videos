// Menantu yang Diremehkan: the cast, as Outfit presets for toon.ts (front view). Skin: sawo matang range.
import { Outfit, Expr, Prop } from "./toon";

const BLACK = "#1c1617";
export type CastMember = { id: string; name: string; role: string; o: Outfit; seed: number; prop?: Prop; expr: Expr; exprs: Expr[]; arm?: "chest" | "point" };

export const CAST: CastMember[] = [
  { id: "raka", name: "Raka", role: "28, menantu, ojol (diam-diam Dirut)", seed: 11, prop: "helmet", expr: "smile", exprs: ["smile", "neutral", "sad", "sly"],
    o: { jacket: "#1f9e8f", zip: "#155f57", stripe: "#d8dde0", standCollar: true, pants: "#3a3f4b", boots: "#2b2b2b", hat: "hair", hair: BLACK, skin: "#b9794c", nose: true } },
  { id: "sari", name: "Sari", role: "27, istri Raka", seed: 23, prop: "envelope", expr: "smile_closed", exprs: ["smile_closed", "nervous", "sad", "angry"],
    o: { jacket: "#f0e2cc", dress: "#6f86a6", pants: "#6f86a6", boots: "#8a5a44", hat: "hijab", hijab: "#e8a08c", hijabTrim: "#f6d9cc", skin: "#cf9a6c", nose: true } },
  { id: "ratmi", name: "Bu Ratmi", role: "60, mertua", seed: 37, prop: "fan", expr: "stern", exprs: ["stern", "suspicious", "laugh", "shock"],
    o: { jacket: "#6b3f8f", pattern: "lace", patternCol: "#b994d6", jarik: "#7a4a2a", pants: "#5a3b2a", boots: "#c9a27a", hat: "hair", hair: "#2a2224",
      hairdo: "bun", hairpin: true, earrings: true, bangles: true, build: "stout", skin: "#c98c60", nose: true } },
  { id: "bayu", name: "Bayu", role: "33, ipar, sok sukses", seed: 41, prop: "phone", expr: "sly", exprs: ["sly", "laugh", "grin", "shock"],
    o: { jacket: "#8a3b2a", pattern: "batik", patternCol: "#e7c37a", shirtCollar: true, watch: true, pants: "#2f3442", boots: "#3b2a22", hat: "hair", hair: "#141012",
      slick: true, build: "stout", skin: "#bf8255", nose: true } },
  { id: "mira", name: "Mira", role: "31, kakak Sari", seed: 53, prop: "bag", expr: "suspicious", exprs: ["suspicious", "grin", "whistle", "shock"],
    o: { jacket: "#f4efe9", tunic: true, kulot: true, pants: "#3d4d63", boots: "#e2c9b0", hat: "hijab", pashmina: true, hijab: "#c98aa0", hijabTrim: "#f3dfe5", brooch: true, bangles: true, skin: "#ddb08a", nose: true } },
  { id: "hendra", name: "Hendra", role: "36, suami Mira", seed: 67, expr: "grin", exprs: ["grin", "laugh", "nervous", "dazed"], arm: "chest",
    o: { jacket: "#2c5f7a", pattern: "floral", patternCol: "#e8e0c8", shirtCollar: true, chain: true, watch: true, pants: "#c9b79a", boots: "#5a3b2a",
      hat: "hair", hair: "#18120f", moustache: "#18120f", skin: "#a96f45", nose: true } },
];

export const EXTRAS: CastMember[] = [
  { id: "ibu1", name: "Bu Endang", role: "teman arisan", seed: 71, expr: "whistle", exprs: [],
    o: { jacket: "#e7d7b8", pattern: "check", patternCol: "#c9b38a", dress: "#4a6a4a", pants: "#4a6a4a", boots: "#6a4a3a", hat: "hijab", hijab: "#3f8f6f", hijabTrim: "#d6eadf", skin: "#c48a5c", nose: true } },
  { id: "ibu2", name: "Bu Tini", role: "teman arisan", seed: 83, expr: "sly", exprs: [],
    o: { jacket: "#d96c3c", pattern: "batik", patternCol: "#f2d59a", jarik: "#3f3328", pants: "#3f3328", boots: "#c9a27a", hat: "hair", hair: "#231c1c", hairdo: "bun", earrings: true, build: "stout", skin: "#b7774a", nose: true } },
];
