#!/usr/bin/env node
/* golden.mjs — zero-dep perceptual baseline guard for template examples.
   Modes:
     render  — render every templates/<t>/example.json to tests/golden/<t>.png
               (scale 1) and write tests/golden/hashes.json {template: hash}.
     check   — re-render each example to a temp dir, hash it, compare against
               hashes.json; hamming distance > 6 = visual drift, exit 1.
     accept  — regenerate the baselines (same as render, confirmation printed).
   Hash: 8×8 grayscale average-hash. The PNG is drawn into an 8×8 canvas
   inside the already-launched browser page (drawImage downsamples with
   smoothing = per-cell average), thresholded against its own mean → 64-bit
   hex. tests/golden/*.png + hashes.json are COMMITTED files. */

import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  ROOT, fail, reportFailure, resolveTemplateDir,
  assembleHtml, launch, buildPage, closeBrowser, cleanupTmp,
} from "./lib.mjs";

const GOLDEN_DIR = path.join(ROOT, "tests", "golden");
const HASHES_PATH = path.join(GOLDEN_DIR, "hashes.json");
const THRESHOLD = 6;
const USAGE = "usage: node scripts/golden.mjs render|check|accept";

function listTemplates() {
  const out = [];
  for (const name of readdirSync(path.join(ROOT, "templates")).sort()) {
    if (name.startsWith("_")) continue;
    const example = path.join(ROOT, "templates", name, "example.json");
    if (existsSync(example)) out.push({ name, example });
  }
  if (out.length === 0) {
    fail({ error: "no template examples found", stage: "golden", hint: "expected templates/<name>/example.json" });
  }
  return out;
}

/* Render one example to outPng (scale 1) with the shared lib pipeline. */
async function renderOne(browser, tpl, outPng) {
  let content;
  try { content = JSON.parse(readFileSync(tpl.example, "utf8")); }
  catch (e) {
    fail({
      error: `invalid JSON in ${tpl.example}: ${e && e.message ? e.message : e}`,
      stage: "golden",
      hint: "fix the example.json — it must stay valid",
    });
  }
  const dir = resolveTemplateDir(content, null);
  const size = content.size || {};
  const w = Number.isInteger(size.w) && size.w > 0 ? size.w : 1080;
  const h = Number.isInteger(size.h) && size.h > 0 ? size.h : 1350;

  const htmlPath = assembleHtml(dir, content);
  try {
    const page = await buildPage(browser, htmlPath, { width: w, height: h });
    const canvas = await page.$("#canvas");
    if (!canvas) {
      fail({
        error: `${tpl.name}: rendered page has no #canvas element`,
        stage: "golden",
        hint: 'template.html must contain <div id="canvas">',
      });
    }
    await canvas.screenshot({ path: outPng });
    await page.close();
  } finally {
    cleanupTmp(htmlPath);
  }
}

/* 8×8 grayscale average-hash of a PNG file, computed in the browser page. */
async function hashPng(page, pngPath) {
  const b64 = readFileSync(pngPath).toString("base64");
  return page.evaluate(async (dataUrl) => {
    const img = new Image();
    img.src = dataUrl;
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error("golden: PNG failed to load for hashing"));
    });
    const c = document.createElement("canvas");
    c.width = 8;
    c.height = 8;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, 8, 8);
    const d = ctx.getImageData(0, 0, 8, 8).data;
    const gray = [];
    for (let i = 0; i < 64; i++) gray.push((d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3);
    const mean = gray.reduce((a, b) => a + b, 0) / 64;
    let bits = 0n;
    for (let i = 0; i < 64; i++) if (gray[i] > mean) bits |= 1n << BigInt(i);
    return bits.toString(16).padStart(16, "0");
  }, "data:image/png;base64," + b64);
}

function hamming(a, b) {
  let v = BigInt("0x" + a) ^ BigInt("0x" + b);
  let d = 0;
  while (v) {
    if (v & 1n) d++;
    v >>= 1n;
  }
  return d;
}

async function main() {
  const mode = process.argv[2];
  if (!mode || !["render", "check", "accept"].includes(mode)) {
    fail({ error: `unknown mode ${JSON.stringify(mode == null ? null : mode)}`, stage: "args", hint: USAGE });
  }
  const templates = listTemplates();
  mkdirSync(GOLDEN_DIR, { recursive: true });

  const tmpPngs = [];
  let browser = null;
  try {
    browser = await launch({ scale: 1 });
    const hashPage = await browser.newPage();

    if (mode === "check") {
      let baselines;
      try { baselines = JSON.parse(readFileSync(HASHES_PATH, "utf8")); }
      catch {
        fail({
          error: `cannot read ${HASHES_PATH}`,
          stage: "golden",
          hint: "generate baselines first: node scripts/golden.mjs render",
        });
      }
      const issues = [];
      for (const tpl of templates) {
        const tmp = path.join(os.tmpdir(), `infographics-golden-${tpl.name}-${process.pid}.png`);
        tmpPngs.push(tmp);
        await renderOne(browser, tpl, tmp);
        const hash = await hashPng(hashPage, tmp);
        const base = baselines[tpl.name];
        if (base == null) {
          issues.push({
            check: "golden", template: tpl.name, distance: null,
            hint: "no baseline for this template — run: node scripts/golden.mjs accept",
          });
          continue;
        }
        const d = hamming(hash, base);
        process.stdout.write(`golden ${tpl.name}: distance ${d}\n`);
        if (d > THRESHOLD) {
          issues.push({
            check: "golden", template: tpl.name, distance: d,
            hint: "visual drift — if intentional run: node scripts/golden.mjs accept",
          });
        }
      }
      if (issues.length) {
        for (const it of issues) process.stdout.write(JSON.stringify(it) + "\n");
        process.stderr.write(JSON.stringify({
          error: `${issues.length} golden drift issue(s)`,
          stage: "golden",
          hint: "compare tests/golden/<template>.png against a fresh render; only run scripts/golden.mjs accept if the visual change is intentional",
        }) + "\n");
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`GOLDEN OK: ${templates.length} template(s) within threshold (max distance ${THRESHOLD})\n`);
      return;
    }

    /* render | accept — regenerate baselines */
    const hashes = {};
    for (const tpl of templates) {
      const png = path.join(GOLDEN_DIR, tpl.name + ".png");
      await renderOne(browser, tpl, png);
      hashes[tpl.name] = await hashPng(hashPage, png);
      process.stdout.write(`golden ${tpl.name}: ${hashes[tpl.name]}\n`);
    }
    writeFileSync(HASHES_PATH, JSON.stringify(hashes, null, 2) + "\n");
    process.stdout.write(
      `golden: ${mode === "accept" ? "baselines regenerated" : "baselines written"} — ` +
      `${templates.length} template(s) in tests/golden/ (PNG + hashes.json, committed files)\n`,
    );
  } finally {
    for (const p of tmpPngs) {
      try { rmSync(p, { force: true }); } catch { /* best effort */ }
    }
    await closeBrowser(browser);
  }
}

main().then(null, (e) => { reportFailure(e); process.exitCode = 1; });
