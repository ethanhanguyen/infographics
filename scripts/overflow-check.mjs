#!/usr/bin/env node
/* overflow-check.mjs — QA step: fails when any [data-text] element clips its
   box or escapes #canvas. Run after every render. SKILL.md workflow step 5. */

import { readFileSync } from "node:fs";
import {
  fail, reportFailure, takeValue, resolveTemplateDir,
  assembleHtml, launch, buildPage, closeBrowser, cleanupTmp,
} from "./lib.mjs";

const USAGE = "usage: node scripts/overflow-check.mjs content.json [--scale 1] [--template-dir path]";

/* Measured inside the page; element rects are compared against the canvas box. */
const MEASURE = () => {
  const canvas = document.getElementById("canvas");
  const cb = canvas.getBoundingClientRect();
  const bad = [];
  for (const el of canvas.querySelectorAll("[data-text]")) {
    const r = el.getBoundingClientRect();
    const clipX = el.scrollWidth - el.clientWidth, clipY = el.scrollHeight - el.clientHeight;
    const outside = r.left < cb.left - 1 || r.right > cb.right + 1 || r.top < cb.top - 1 || r.bottom > cb.bottom + 1;
    if (clipX > 1 || clipY > 1 || outside) bad.push({
      text: (el.textContent || "").trim().slice(0, 48),
      clipX, clipY, outside,
      box: { t: Math.round(r.top - cb.top), l: Math.round(r.left - cb.left) }
    });
  }
  return { count: bad.length, items: bad.slice(0, 20), canvas: { w: cb.width, h: cb.height } };
};

function parseArgs(argv) {
  let contentPath = null;
  let scale = 1;
  let templateDir = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--scale") scale = Number(takeValue(argv, i++, "--scale"));
    else if (a === "--template-dir") templateDir = takeValue(argv, i++, "--template-dir");
    else if (a === "-h" || a === "--help") { process.stdout.write(USAGE + "\n"); process.exit(0); }
    else if (a.startsWith("-")) fail({ error: `unknown option ${a}`, stage: "args", hint: USAGE });
    else if (contentPath === null) contentPath = a;
    else fail({ error: `unexpected argument ${a}`, stage: "args", hint: USAGE });
  }
  if (!contentPath) fail({ error: "missing content.json argument", stage: "args", hint: USAGE });
  if (!Number.isFinite(scale) || scale <= 0 || scale > 8) {
    fail({ error: `invalid --scale ${scale}`, stage: "args", hint: "--scale must be a number > 0 (default 1)" });
  }
  return { contentPath, scale, templateDir };
}

function loadContent(contentPath) {
  let raw;
  try { raw = readFileSync(contentPath, "utf8"); }
  catch {
    fail({
      error: `cannot read ${contentPath}`,
      stage: "load",
      hint: "pass the path to content.json — " + USAGE,
    });
  }
  try { return JSON.parse(raw); }
  catch (e) {
    fail({
      error: `invalid JSON in ${contentPath}: ${e && e.message ? e.message : e}`,
      stage: "load",
      hint: "content.json is not valid JSON — run validate.mjs",
    });
  }
}

function canvasSize(content) {
  const size = (content && content.size) || {};
  return {
    w: Number.isInteger(size.w) && size.w > 0 ? size.w : 1080,
    h: Number.isInteger(size.h) && size.h > 0 ? size.h : 1350,
  };
}

async function main() {
  const { contentPath, scale, templateDir } = parseArgs(process.argv.slice(2));

  const content = loadContent(contentPath);
  const dir = resolveTemplateDir(content, templateDir);
  const { w, h } = canvasSize(content);

  const htmlPath = assembleHtml(dir, content);
  let browser = null;
  try {
    try {
      browser = await launch({ width: w, height: h, scale });
    } catch (e) {
      if (e && e.name === "Fail") throw e;
      fail({
        error: `browser launch failed: ${e && e.message ? e.message : e}`,
        stage: "browser",
        hint: "run node scripts/doctor.mjs — install Chrome or set CHROME_PATH",
      });
    }

    const page = await buildPage(browser, htmlPath, { width: w, height: h });
    const result = await page.evaluate(MEASURE);

    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    if (result.count === 0) {
      process.stdout.write("OK: no overflow\n");
    } else {
      process.stderr.write(JSON.stringify({
        error: `${result.count} clipped or out-of-canvas text element(s)`,
        stage: "overflow-check",
        hint: "shorten the listed labels in content.json (never edit CSS)",
      }) + "\n");
      process.exitCode = 1;
    }
  } finally {
    cleanupTmp(htmlPath);
    await closeBrowser(browser);
  }
}

main().then(null, (e) => { reportFailure(e); process.exitCode = 1; });
