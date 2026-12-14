#!/usr/bin/env node
/* render.mjs — content.json -> PNG via a template. SKILL.md workflow step 4. */

import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  fail, reportFailure, takeValue, resolveTemplateDir,
  assembleHtml, launch, buildPage, closeBrowser, cleanupTmp,
} from "./lib.mjs";

const USAGE = "usage: node scripts/render.mjs content.json [-o out.png] [--scale 2] [--template-dir path]\n"
  + "  without -o: content.json named content.json -> render.png beside it;\n"
  + "  otherwise -> infographics/<slug>/ (content.json snapshot + render.png + report)";

function parseArgs(argv) {
  let contentPath = null;
  let out = null;
  let scale = 2;
  let templateDir = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-o" || a === "--out") out = takeValue(argv, i++, "-o");
    else if (a === "--scale") scale = Number(takeValue(argv, i++, "--scale"));
    else if (a === "--template-dir") templateDir = takeValue(argv, i++, "--template-dir");
    else if (a === "-h" || a === "--help") { process.stdout.write(USAGE + "\n"); process.exit(0); }
    else if (a.startsWith("-")) fail({ error: `unknown option ${a}`, stage: "args", hint: USAGE });
    else if (contentPath === null) contentPath = a;
    else fail({ error: `unexpected argument ${a}`, stage: "args", hint: USAGE });
  }
  if (!contentPath) fail({ error: "missing content.json argument", stage: "args", hint: USAGE });
  if (!Number.isFinite(scale) || scale <= 0 || scale > 8) {
    fail({ error: `invalid --scale ${scale}`, stage: "args", hint: "--scale must be a number > 0 (default 2)" });
  }
  return { contentPath, out, scale, templateDir };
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

function slugify(s, fallback) {
  const slug = String(s || "")
    .replace(/\[\[|\]\]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/^-+|-+$/g, "");
  return slug || fallback;
}

// Default output resolution when -o is absent.
function defaultOut(content, contentPath) {
  const absContent = path.resolve(contentPath);
  if (path.basename(absContent) === "content.json") {
    // Run-dir mode: the caller set up infographics/<slug>/ with content.json in it.
    return path.join(path.dirname(absContent), "render.png");
  }
  // Ad-hoc mode: organize into infographics/<slug>/ under cwd, snapshot content.json.
  const template = content && content.template ? String(content.template) : "infographic";
  const slug = slugify(content && content.title, template);
  const root = path.resolve("infographics");
  let dir = path.join(root, slug);
  for (let n = 2; existsSync(dir); n++) dir = path.join(root, `${slug}-${n}`);
  mkdirSync(dir, { recursive: true });
  copyFileSync(absContent, path.join(dir, "content.json"));
  return path.join(dir, "render.png");
}

async function main() {
  const { contentPath, out, scale, templateDir } = parseArgs(process.argv.slice(2));
  const t0 = Date.now();

  const content = loadContent(contentPath);
  const dir = resolveTemplateDir(content, templateDir);
  const { w, h } = canvasSize(content);

  const outAbs = path.resolve(out || defaultOut(content, contentPath));
  mkdirSync(path.dirname(outAbs), { recursive: true });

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

    const canvas = await page.$("#canvas");
    if (!canvas) {
      fail({
        error: "rendered page has no #canvas element",
        stage: "canvas",
        hint: 'template.html must contain <div id="canvas"> — boot.mjs mounts the render there',
      });
    }

    try {
      await canvas.screenshot({ path: outAbs });
    } catch (e) {
      fail({
        error: `screenshot failed: ${e && e.message ? e.message : e}`,
        stage: "screenshot",
        hint: "check that #canvas has a non-zero size and the output path is writable",
      });
    }

    const ms = Date.now() - t0;
    const reportPath = outAbs.replace(/\.png$/i, "") + ".report.json";
    writeFileSync(reportPath, JSON.stringify({ template: content.template, w, h, scale, ms }, null, 2) + "\n");
    process.stdout.write(`rendered ${outAbs} (${w}x${h}@${scale}x, ${ms}ms)\n`);
  } finally {
    cleanupTmp(htmlPath);
    await closeBrowser(browser);
  }
}

main().then(null, (e) => { reportFailure(e); process.exitCode = 1; });
