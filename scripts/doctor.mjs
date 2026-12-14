#!/usr/bin/env node
/* doctor.mjs — environment + templates + smoke check.
   Prints one [ok]/[fail] line per check, a summary at the end, and exits 0
   only when every check passes. */

import { existsSync, readdirSync, unlinkSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, findChrome, reportFailure } from "./lib.mjs";

const results = [];

function check(name, ok, detail = "") {
  process.stdout.write(`[${ok ? "ok" : "fail"}] ${name}${detail ? ` — ${detail}` : ""}\n`);
  results.push(Boolean(ok));
  return Boolean(ok);
}

function firstLine(text) {
  const s = String(text || "").trim().split("\n")[0] || "no output";
  return s.length > 220 ? s.slice(0, 217) + "..." : s;
}

function cleanupSmokeArtifacts(png) {
  for (const f of [png, png.replace(/\.png$/i, "") + ".report.json"]) {
    try { unlinkSync(f); } catch { /* not written */ }
  }
}

function smokeCheck() {
  const example = path.join(ROOT, "templates", "concept-grid", "example.json");
  if (!existsSync(example)) {
    check("smoke (concept-grid render + overflow)", false, "templates/concept-grid/example.json not found");
    return;
  }
  const t0 = Date.now();
  const png = path.join(os.tmpdir(), `infographics-smoke-${process.pid}-${Math.random().toString(36).slice(2, 8)}.png`);
  const render = spawnSync(
    process.execPath,
    [path.join(ROOT, "scripts", "render.mjs"), example, "-o", png, "--scale", "1"],
    { encoding: "utf8", cwd: ROOT },
  );
  if (render.status !== 0) {
    check("smoke (concept-grid render + overflow)", false, `render failed: ${firstLine(render.stderr || render.stdout || render.error)}`);
    cleanupSmokeArtifacts(png);
    return;
  }
  const overflow = spawnSync(
    process.execPath,
    [path.join(ROOT, "scripts", "overflow-check.mjs"), example, "--scale", "1"],
    { encoding: "utf8", cwd: ROOT },
  );
  if (overflow.status !== 0) {
    check("smoke (concept-grid render + overflow)", false, `overflow: ${firstLine(overflow.stderr || overflow.stdout || overflow.error)}`);
  } else {
    check("smoke (concept-grid render + overflow)", true, `${Date.now() - t0}ms`);
  }
  cleanupSmokeArtifacts(png);
}

function main() {
  /* 1. node version */
  const nodeMajor = Number(process.versions.node.split(".")[0]);
  check(
    `node >= 18 (found ${process.versions.node})`,
    nodeMajor >= 18,
    nodeMajor >= 18 ? "" : "upgrade Node to 18 or newer",
  );

  /* 2. puppeteer-core */
  const pptrPkg = path.join(ROOT, "node_modules", "puppeteer-core", "package.json");
  check("puppeteer-core installed", existsSync(pptrPkg), existsSync(pptrPkg) ? "" : "hint: run: npm install");

  /* 3. browser executable */
  const chrome = findChrome();
  check("browser executable", Boolean(chrome), chrome || "none found — install Google Chrome or set CHROME_PATH");

  /* 4. fonts */
  const fonts = ["Inter-Variable.ttf", "JetBrainsMono-Variable.ttf"]
    .map((f) => path.join(ROOT, "assets", "fonts", f));
  const missingFonts = fonts.filter((f) => !existsSync(f));
  check("fonts", missingFonts.length === 0, missingFonts.length ? `missing: ${missingFonts.map((f) => path.relative(ROOT, f)).join(", ")}` : "");

  /* 5. template completeness */
  const tplRoot = path.join(ROOT, "templates");
  let templateDirs = [];
  try {
    templateDirs = readdirSync(tplRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory() && d.name !== "_base")
      .map((d) => d.name)
      .sort();
  } catch { /* templates/ missing entirely */ }
  if (templateDirs.length === 0) {
    check("templates", false, "no template dirs in templates/ (expected concept-grid, technique-cards, tier-table — see references/new-templates.md)");
  } else {
    for (const name of templateDirs) {
      const missing = ["template.html", "template.css", "template.js", "example.json"]
        .filter((f) => !existsSync(path.join(tplRoot, name, f)));
      check(`template ${name}`, missing.length === 0, missing.length ? `missing: ${missing.join(", ")}` : "");
    }
  }

  /* 6. smoke: render + overflow-check concept-grid */
  smokeCheck();

  const total = results.length;
  const okCount = results.filter(Boolean).length;
  const failed = total - okCount;
  process.stdout.write(`doctor: ${okCount}/${total} checks ok\n`);
  if (failed > 0) {
    process.stderr.write(JSON.stringify({
      error: `doctor: ${failed} check(s) failed`,
      stage: "doctor",
      hint: "fix the [fail] lines above, then re-run node scripts/doctor.mjs",
    }) + "\n");
    process.exitCode = 1;
  }
}

try {
  main();
} catch (e) {
  reportFailure(e);
  process.exitCode = 1;
}
