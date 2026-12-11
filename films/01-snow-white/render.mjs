// Frame-exact renderer for a shot: serves this folder (and the Noto Serif SC font) through request
// interception, calls window.renderAt(i / fps) per frame and pipes PNGs into ffmpeg (BT.709, capped bitrate).
// usage: node render.mjs <shot.html> <out.mp4|stills:dir> <WxH> [look=paper] [fps=24] [frames=all|i,j,k]
import { chromium } from "file:///C:/Users/ycd_1/Documents/ycdjry.com/tools/node_modules/playwright-core/index.mjs";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FONT = "C:/Users/ycd_1/Documents/ycdjry.com/tools/fonts-src/NotoSerifSC-600.ttf";
const [shot, out, size = "1920x1080", look = "paper", fpsArg = "24", frameList = "all"] = process.argv.slice(2);
const ON = Number(process.env.ON || 2);   // hold each drawing ON frames; only unique drawings are rendered
const [W, H] = size.split("x").map(Number), FPS = Number(fpsArg);
const MIME = { ".html": "text/html", ".js": "text/javascript", ".ttf": "font/ttf", ".png": "image/png", ".webp": "image/webp" };

const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const errors = [];
page.on("console", m => { if (m.type() === "error" || m.type() === "warning") errors.push(m.text()); });
page.on("pageerror", e => errors.push(e.message));
await page.route("http://film.local/**", route => {
  const p = decodeURIComponent(new URL(route.request().url()).pathname);
  const file = p === "/fonts/NotoSerifSC-600.ttf" ? FONT : path.join(HERE, p);
  if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: "not found" });
  route.fulfill({ status: 200, contentType: MIME[path.extname(file)] || "application/octet-stream", body: fs.readFileSync(file) });
});
await page.goto(`http://film.local/${shot}?t=0&look=${look}&on=${ON}`, { waitUntil: "load" });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
const DUR = await page.evaluate(() => window.DUR || 22);
const N = Math.round(DUR * FPS);
const frames = frameList === "all" ? [...Array(N).keys()] : frameList.split(",").map(Number);

let lastKey = -1, lastBuf = null;
const grab = async i => {
  const key = Math.floor(i / ON);
  if (key === lastKey) return lastBuf;
  await page.evaluate(t => window.renderAt(t), i / FPS);
  lastKey = key; lastBuf = await page.screenshot({ type: "png" }); return lastBuf;
};

if (out.startsWith("stills:")) {
  const dir = out.slice(7); fs.mkdirSync(dir, { recursive: true });
  for (const i of frames) fs.writeFileSync(path.join(dir, `${look}-${String(i).padStart(4, "0")}.png`), await grab(i));
  console.log(`${frames.length} stills -> ${dir}`);
} else {
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-",
    "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv",
    "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "18", "-maxrate", "10M", "-bufsize", "20M",
    "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });
  ff.stdin.on("error", e => errors.push("ffmpeg stdin: " + e.message));
  const done = new Promise(r => ff.on("close", r));
  for (const i of frames) { const buf = await grab(i); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once("drain", r)); }
  ff.stdin.end();
  const code = await done;
  if (code !== 0) { console.error("ffmpeg exit", code); process.exitCode = 1; }
  console.log(`${frames.length} frames -> ${out}`);
}
if (errors.length) console.log("page messages:", errors.slice(0, 10));
await browser.close();
