// usage: node scripts/menantu-sheet.mjs <outDir>   draws the Menantu cast sheets with Chromium (2D canvas only)
import { build } from "esbuild";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)(process.env.PW_PATH || "playwright");
import fs from "node:fs";
import path from "node:path";
const out = path.resolve(process.argv[2] || "out/menantu");
fs.mkdirSync(out, { recursive: true });
const r = await build({ entryPoints: [path.resolve("src/videos/menantu/sheet.ts")], bundle: true, write: false, format: "iife", target: "chrome120" });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const page = await browser.newPage();
page.on("console", (m) => m.type() === "error" && console.log("[err]", m.text()));
page.on("pageerror", (e) => console.log("[pageerror]", e.message));
await page.setContent("<html><body style='margin:0'></body></html>");
await page.addScriptTag({ content: r.outputFiles[0].text });
for (const name of ["lineup", "expressions"]) {
  const data = await page.evaluate((n) => { const c = document.createElement("canvas"); window.SHEETS[n](c); return c.toDataURL("image/jpeg", 0.9); }, name);
  fs.writeFileSync(path.join(out, `${name}.jpg`), Buffer.from(data.split(",")[1], "base64"));
  console.log("wrote", name);
}
await browser.close();
