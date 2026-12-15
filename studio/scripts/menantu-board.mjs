// usage: node scripts/menantu-board.mjs <outDir>   draws the Ep 1 contact sheets (2 pages) with Chromium
import { build } from "esbuild";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)(process.env.PW_PATH || "playwright");
const out = path.resolve(process.argv[2] || "out/menantu");
fs.mkdirSync(out, { recursive: true });
const r = await build({ entryPoints: [path.resolve("src/videos/menantu/board.ts")], bundle: true, write: false, format: "iife", target: "chrome120" });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const page = await browser.newPage();
page.on("pageerror", (e) => console.log("[pageerror]", e.message));
await page.setContent("<html><body style='margin:0'></body></html>");
await page.addScriptTag({ content: r.outputFiles[0].text });
const info = await page.evaluate(() => ({ total: window.BOARD.total, n: window.BOARD.n }));
console.log("shots", info.n, "total", info.total.toFixed(1), "s");
for (const [name, a, b, t] of [["board_1", 0, 13, "Eps 1 · shot 1–13"], ["board_2", 13, 26, "Eps 1 · shot 14–26"]]) {
  const data = await page.evaluate(([a, b, t]) => { const c = document.createElement("canvas"); window.BOARD.sheet(c, a, b, t); return c.toDataURL("image/jpeg", 0.88); }, [a, b, t]);
  fs.writeFileSync(path.join(out, `${name}.jpg`), Buffer.from(data.split(",")[1], "base64"));
  console.log("wrote", name);
}
await browser.close();
