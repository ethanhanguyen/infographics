#!/usr/bin/env node
/* palette.mjs — derive a content-spec palette object from a reference image.
   Samples the image in the browser (64x64 canvas), quantizes, and emits
   {bg, surface, ink, muted, line, dark, accents} for content.json. */

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  fail, reportFailure, takeValue, launch, openPage, closeBrowser,
  writeTmpFile, cleanupTmp,
} from "./lib.mjs";

const USAGE = "usage: node scripts/palette.mjs reference.png [--out palette.json]";

/* Runs inside the page: load the image from its file URL, draw 64x64, return
   raw [r,g,b] samples. */
const SAMPLE = async (src) => {
  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = () => resolve(true);
    img.onerror = () => reject(new Error("image decode failed"));
    img.src = src;
  });
  const S = 64;
  const cv = document.createElement("canvas");
  cv.width = S;
  cv.height = S;
  const ctx = cv.getContext("2d");
  ctx.drawImage(img, 0, 0, S, S);
  const d = ctx.getImageData(0, 0, S, S).data;
  const px = [];
  for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
  return px;
};

/* ------------------------------ color math ------------------------------- */

const q16 = (c) => Math.min(255, Math.round(c / 16) * 16);
const rgbToHex = (rgb) => "#" + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const lum = ([r, g, b]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
const sat = ([r, g, b]) => {
  const mx = Math.max(r, g, b) / 255;
  const mn = Math.min(r, g, b) / 255;
  return mx === 0 ? 0 : (mx - mn) / mx;
};
const hue = ([r, g, b]) => {
  const R = r / 255, G = g / 255, B = b / 255;
  const mx = Math.max(R, G, B), mn = Math.min(R, G, B), d = mx - mn;
  if (d === 0) return 0;
  let h;
  if (mx === R) h = ((G - B) / d + 6) % 6;
  else if (mx === G) h = (B - R) / d + 2;
  else h = (R - G) / d + 4;
  return (h * 60 + 360) % 360;
};
const hueDist = (a, b) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};
const mix = (a, b, t) => a.map((ch, i) => ch + (b[i] - ch) * t);

/* --------------------------- palette derivation -------------------------- */

/** pixels: array of [r,g,b]. Returns the schema palette-object shape. */
export function derivePalette(pixels) {
  const buckets = new Map();
  for (const p of pixels) {
    const rgb = [q16(p[0]), q16(p[1]), q16(p[2])];
    const key = rgb.join(",");
    const e = buckets.get(key);
    if (e) e.count += 1;
    else buckets.set(key, { rgb, count: 1 });
  }
  const total = pixels.length || 1;
  const all = [...buckets.values()].sort((a, b) => b.count - a.count);
  const frequent = all.filter((e) => e.count / total > 0.01);
  const pool = frequent.length ? frequent : all.slice(0, 5);

  const bg = pool[0].rgb;
  const darkTheme = lum(bg) < 0.35;

  let inkRgb;
  if (darkTheme) {
    inkRgb = pool.reduce((best, e) => (lum(e.rgb) > lum(best) ? e.rgb : best), pool[0].rgb);
  } else {
    const darkest = pool.reduce((best, e) => (lum(e.rgb) < lum(best) ? e.rgb : best), pool[0].rgb);
    inkRgb = lum(darkest) < 0.03 ? [26, 26, 26] : darkest; // pure black -> near-black #1a1a1a
  }

  const accents = [];
  for (const e of pool) {
    if (accents.length >= 5) break;
    const l = lum(e.rgb);
    if (sat(e.rgb) <= 0.15 || l <= 0.25 || l >= 0.85) continue;
    const h = hue(e.rgb);
    if (accents.every((a) => hueDist(h, a.h) > 25)) accents.push({ rgb: e.rgb, h });
  }
  if (accents.length === 0) {
    // Grayscale reference: keep the most saturated frequent bucket, else a
    // neutral tint derived from ink/bg so the palette stays schema-valid.
    const best = pool.reduce((b, e) => (sat(e.rgb) > sat(b.rgb) ? e : b), pool[0]);
    accents.push({ rgb: sat(best.rgb) > 0.05 ? best.rgb : mix(inkRgb, bg, 0.4), h: 0 });
  }

  const white = [255, 255, 255];
  const black = [0, 0, 0];
  return {
    bg: rgbToHex(bg),
    surface: rgbToHex(mix(bg, white, darkTheme ? 0.12 : 0.55)),
    ink: rgbToHex(inkRgb),
    muted: rgbToHex(mix(inkRgb, bg, 0.55)),
    line: rgbToHex(mix(bg, inkRgb, 0.12)),
    dark: rgbToHex(mix(inkRgb, black, 0.35)),
    accents: accents.map((a) => rgbToHex(a.rgb)),
  };
}

/* ---------------------------------- main --------------------------------- */

function parseArgs(argv) {
  let imgPath = null;
  let out = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--out") out = takeValue(argv, i++, "--out");
    else if (a === "-h" || a === "--help") { process.stdout.write(USAGE + "\n"); process.exit(0); }
    else if (a.startsWith("-")) fail({ error: `unknown option ${a}`, stage: "args", hint: USAGE });
    else if (imgPath === null) imgPath = a;
    else fail({ error: `unexpected argument ${a}`, stage: "args", hint: USAGE });
  }
  if (!imgPath) fail({ error: "missing reference.png argument", stage: "args", hint: USAGE });
  return { imgPath, out };
}

async function main() {
  const { imgPath, out } = parseArgs(process.argv.slice(2));

  if (!existsSync(imgPath)) {
    fail({ error: `cannot read ${imgPath}`, stage: "load", hint: "pass the path to a reference image — " + USAGE });
  }
  const imgHref = pathToFileURL(path.resolve(imgPath)).href;

  const tmpHtml = writeTmpFile("html", '<!doctype html><meta charset="utf-8"><title>palette</title>\n');
  let browser = null;
  let pixels;
  try {
    try {
      browser = await launch({ width: 480, height: 320, scale: 1 });
    } catch (e) {
      if (e && e.name === "Fail") throw e;
      fail({
        error: `browser launch failed: ${e && e.message ? e.message : e}`,
        stage: "browser",
        hint: "run node scripts/doctor.mjs — install Chrome or set CHROME_PATH",
      });
    }
    const page = await openPage(browser, pathToFileURL(tmpHtml).href);
    try {
      pixels = await page.evaluate(SAMPLE, imgHref);
    } catch (e) {
      fail({
        error: `could not read pixels from ${imgPath}: ${e && e.message ? e.message : e}`,
        stage: "palette",
        hint: "pass a PNG/JPEG/WebP image Chromium can decode",
      });
    }
  } finally {
    cleanupTmp(tmpHtml);
    await closeBrowser(browser);
  }

  const palette = derivePalette(pixels);
  process.stdout.write(JSON.stringify(palette, null, 2) + "\n");

  if (out) {
    const outAbs = path.resolve(out);
    mkdirSync(path.dirname(outAbs), { recursive: true });
    writeFileSync(outAbs, JSON.stringify(palette, null, 2) + "\n");
  }
}

main().then(null, (e) => { reportFailure(e); process.exitCode = 1; });
