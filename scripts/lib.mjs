#!/usr/bin/env node
/* lib.mjs — shared internals for the infographics skill scripts.
   Module load touches Node builtins only; puppeteer-core / playwright are
   imported lazily inside loadPuppeteer(), so browser-free scripts
   (validate.mjs) can import this file with zero extra deps. */

import { existsSync, readFileSync, writeFileSync, unlinkSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/* --------------------------- failure protocol ---------------------------- */
/* Every CLI exits 0 on success and 1 with a single JSON line on stderr:
   {"error": "...", "stage": "...", "hint": "..."}                              */

export class Fail extends Error {
  constructor(data) {
    super((data && data.error) || "unknown error");
    this.name = "Fail";
    this.data = data || { error: "unknown error", stage: "unknown", hint: "" };
  }
}

/** Throw a structured failure; the CLI top-level handler prints it as JSON. */
export function fail(data) {
  throw new Fail(data);
}

/** Print any thrown value as the one-line JSON failure protocol on stderr. */
export function reportFailure(err) {
  const data = err && err.data
    ? err.data
    : {
        error: String((err && err.message) || err),
        stage: "internal",
        hint: "re-run the command; if it persists see SKILL.md Failure handling",
      };
  process.stderr.write(JSON.stringify(data) + "\n");
}

/* --------------------------------- paths --------------------------------- */

function findRoot(from) {
  let dir = from;
  for (let i = 0; i < 6; i++) {
    if (existsSync(path.join(dir, "SKILL.md"))) return dir;
    const up = path.dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  return path.resolve(from, "..");
}

/** Absolute skill root — the directory containing SKILL.md. */
export const ROOT = findRoot(path.dirname(fileURLToPath(import.meta.url)));

export const KNOWN_TEMPLATES = ["concept-grid", "technique-cards", "tier-table", "bento", "compare", "roadmap"];

export const isPlainObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

/* ------------------------------ CLI plumbing ----------------------------- */

/** Value of the flag at argv[i]; caller advances its index with `i++`. */
export function takeValue(argv, i, flag) {
  const v = argv[i + 1];
  if (v == null || v.startsWith("-")) {
    fail({ error: `missing value for ${flag}`, stage: "args", hint: `pass ${flag} <value>` });
  }
  return v;
}

/* --------------------------- browser discovery --------------------------- */

const DARWIN_CANDIDATES = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
];

const WIN_CANDIDATES = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
];

const PATH_NAMES = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge"];

function which(name) {
  for (const dir of (process.env.PATH || "").split(path.delimiter)) {
    if (!dir) continue;
    const p = path.join(dir, name);
    if (existsSync(p)) return p;
  }
  return null;
}

/** First usable Chromium-family executable, or null. Honors $CHROME_PATH first. */
export function findChrome() {
  const env = process.env.CHROME_PATH;
  if (env && existsSync(env)) return env;
  if (process.platform === "darwin") {
    for (const c of DARWIN_CANDIDATES) if (existsSync(c)) return c;
  } else if (process.platform === "win32") {
    for (const c of WIN_CANDIDATES) if (existsSync(c)) return c;
    const local = process.env.LOCALAPPDATA;
    if (local) {
      const c = path.join(local, "Google", "Chrome", "Application", "chrome.exe");
      if (existsSync(c)) return c;
    }
  }
  if (process.platform !== "win32") {
    for (const n of PATH_NAMES) {
      const p = which(n);
      if (p) return p;
    }
  }
  return null;
}

/* --------------------------- provider adapters --------------------------- */
/* Thin {launch, goto, waitReady, close} wrapper so puppeteer-core (primary)
   and playwright (fallback) share one call surface.                        */

function makePuppeteerProvider(lib) {
  return {
    name: "puppeteer",
    async launch(opts) {
      const base = {
        executablePath: opts.executablePath,
        headless: opts.headless,
        args: opts.args,
        defaultViewport: { width: opts.width, height: opts.height, deviceScaleFactor: opts.scale },
      };
      try {
        return await lib.launch(base);
      } catch (err) {
        // "shell" headless is unsupported on older puppeteer-core builds — fall back to true
        if (opts.headless !== true) return lib.launch({ ...base, headless: true });
        throw err;
      }
    },
    async goto(page, url) {
      await page.goto(url, { waitUntil: "networkidle0", timeout: 30000 });
    },
    async waitReady(page, timeoutMs) {
      await page.waitForFunction(() => window.__READY__ === true, { timeout: timeoutMs, polling: 120 });
    },
    async close(browser) {
      await browser.close();
    },
  };
}

function makePlaywrightProvider(pw) {
  return {
    name: "playwright",
    async launch(opts) {
      const browser = await pw.chromium.launch({
        executablePath: opts.executablePath || undefined,
        headless: opts.headless !== false,
        args: opts.args,
      });
      const ctx = await browser.newContext({
        viewport: { width: opts.width || 1080, height: opts.height || 1350 },
        deviceScaleFactor: opts.scale || 1,
      });
      const page = await ctx.newPage();
      return {
        newPage: async () => page,
        close: async () => {
          try { await ctx.close(); } catch { /* already closed */ }
          try { await browser.close(); } catch { /* already closed */ }
        },
      };
    },
    async goto(page, url) {
      await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
    },
    async waitReady(page, timeoutMs) {
      await page.waitForFunction(() => window.__READY__ === true, null, { timeout: timeoutMs });
    },
    async close(browser) {
      await browser.close();
    },
  };
}

let PROVIDER = null;

/** Load puppeteer-core, falling back to playwright; returns the provider. */
export async function loadPuppeteer() {
  if (PROVIDER) return PROVIDER;
  try {
    const mod = await import("puppeteer-core");
    PROVIDER = makePuppeteerProvider(mod.default || mod);
  } catch (puppeteerError) {
    try {
      const mod = await import("playwright");
      PROVIDER = makePlaywrightProvider(mod.default || mod);
    } catch {
      fail({
        error: `no browser driver available (puppeteer-core: ${puppeteerError && puppeteerError.message ? puppeteerError.message : "import failed"})`,
        stage: "deps",
        hint: "run: npm install (inside the skill dir) — installs puppeteer-core, no browser download",
      });
    }
  }
  return PROVIDER;
}

const CHROME_ARGS = [
  "--no-sandbox",
  "--disable-dev-shm-usage",
  "--allow-file-access-from-files",
  "--font-render-hinting=none",
  "--hide-scrollbars",
];

let ACTIVE = null;

/** Launch the system browser; viewport {width, height} at deviceScaleFactor scale. */
export async function launch({ width = 1080, height = 1350, scale = 2 } = {}) {
  const executablePath = findChrome();
  if (!executablePath) {
    fail({
      error: "no Chrome/Chromium/Edge executable found",
      stage: "browser",
      hint: "install Google Chrome, or set CHROME_PATH to a Chromium-based browser binary; run node scripts/doctor.mjs to diagnose",
    });
  }
  const provider = await loadPuppeteer();
  const browser = await provider.launch({
    executablePath,
    headless: provider.name === "puppeteer" ? "shell" : true,
    args: CHROME_ARGS,
    width,
    height,
    scale,
  });
  ACTIVE = provider;
  return browser;
}

/** Open a page on an arbitrary URL and wait for network idle. */
export async function openPage(browser, url) {
  if (!ACTIVE) fail({ error: "launch() must run before openPage()", stage: "internal", hint: "" });
  const page = await browser.newPage();
  await ACTIVE.goto(page, url);
  return page;
}

/** Navigate to file://<htmlPath>, wait for window.__READY__, fonts, then 250ms. */
export async function buildPage(browser, htmlPath, opts = {}) {
  if (!ACTIVE) fail({ error: "launch() must run before buildPage()", stage: "internal", hint: "" });
  const provider = ACTIVE;
  const page = await browser.newPage();
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(String((e && e.message) || e)));
  if (opts.width && opts.height) {
    if (provider.name === "puppeteer") await page.setViewport({ width: opts.width, height: opts.height });
    else await page.setViewportSize({ width: opts.width, height: opts.height });
  }
  const url = pathToFileURL(htmlPath).href;
  try {
    await provider.goto(page, url);
    await provider.waitReady(page, 15000);
  } catch (err) {
    const detail = pageErrors.length ? pageErrors[0] : String((err && err.message) || err);
    fail({
      error: `template did not become ready: ${detail}`,
      stage: "render",
      hint: "the template bundle threw — template.js must define window.TPL and boot.mjs sets window.__READY__; check template.js for errors",
    });
  }
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await new Promise((resolve) => setTimeout(resolve, 250));
  return page;
}

/** Close the browser, ignoring shutdown errors. */
export async function closeBrowser(browser) {
  if (!browser) return;
  try {
    if (ACTIVE) await ACTIVE.close(browser);
    else await browser.close();
  } catch { /* best effort */ }
}

/* ------------------------------ HTML assembly ---------------------------- */

const ESCAPED_SCRIPT_CLOSE = "<\\/script"; // keeps JS string literals intact

/** Write content to a uniquely named temp file; returns its path. */
export function writeTmpFile(ext, content) {
  const p = path.join(os.tmpdir(), `infographics-${process.pid}-${Math.random().toString(36).slice(2, 10)}.${ext}`);
  writeFileSync(p, content);
  return p;
}

/**
 * Inline the bundle (icons.mjs -> visuals.mjs -> template.js -> boot.mjs) and
 * the content JSON into template.html; write to a temp file; return its path.
 */
export function assembleHtml(templateDirArg, content) {
  const templateDir = path.resolve(templateDirArg);
  const html = readFileSync(path.join(templateDir, "template.html"), "utf8");
  const base = path.join(ROOT, "templates", "_base");
  const bundle = [
    readFileSync(path.join(base, "icons.mjs"), "utf8"),
    readFileSync(path.join(base, "visuals.mjs"), "utf8"),
    readFileSync(path.join(templateDir, "template.js"), "utf8"),
    readFileSync(path.join(base, "boot.mjs"), "utf8"),
  ].join("\n").split("</script").join(ESCAPED_SCRIPT_CLOSE);

  // Escape every "<" in the JSON as \u003c — same parsed value, but the text
  // can never close the inline <script> or open an <!-- comment state.
  const json = JSON.stringify(content).split("<").join("\\u003c");

  if (!html.includes("/*__BUNDLE__*/") || !html.includes("/*__CONTENT__*/null")) {
    fail({
      error: "template.html is missing an injection token",
      stage: "template",
      hint: 'template.html must contain <script>/*__BUNDLE__*/</script> and window.__CONTENT__ = /*__CONTENT__*/null — see references/new-templates.md',
    });
  }

  const head = /<head\b[^>]*>/i.exec(html);
  const baseTag = '<base href="' + pathToFileURL(templateDir + path.sep).href + '">';
  const withBase = head
    ? html.slice(0, head.index + head[0].length) + baseTag + html.slice(head.index + head[0].length)
    : baseTag + html;

  // Bundle first: content values that contain a token string stay data.
  let out = withBase.replace("/*__BUNDLE__*/", () => bundle);
  out = out.replace("/*__CONTENT__*/null", () => json);

  return writeTmpFile("html", out);
}

/** Remove a temp file written by writeTmpFile/assembleHtml. Best effort. */
export function cleanupTmp(p) {
  if (!p) return;
  try { unlinkSync(p); } catch { /* already gone */ }
}

/* --------------------------- template resolution ------------------------- */

/** Resolve + verify the template dir for a content object (fail-fast CLIs). */
export function resolveTemplateDir(content, templateDirArg) {
  const template = isPlainObj(content) ? content.template : undefined;
  let dir;
  if (templateDirArg) {
    dir = path.resolve(templateDirArg);
  } else if (template === "custom") {
    fail({
      error: "content.template = custom requires --template-dir",
      stage: "template",
      hint: "pass --template-dir <dir> containing template.html + template.js (see references/new-templates.md)",
    });
  } else if (typeof template === "string" && KNOWN_TEMPLATES.includes(template)) {
    dir = path.join(ROOT, "templates", template);
  } else {
    fail({
      error: `unknown template ${JSON.stringify(template == null ? null : template)}`,
      stage: "template",
      hint: "set content.template to concept-grid | technique-cards | tier-table, or custom with --template-dir",
    });
  }
  const missing = ["template.html", "template.js"].filter((f) => !existsSync(path.join(dir, f)));
  if (missing.length) {
    fail({
      error: `template dir ${dir} is missing: ${missing.join(", ")}`,
      stage: "template",
      hint: `add ${missing.join(" + ")} — see references/new-templates.md (never edit shipped templates)`,
    });
  }
  return dir;
}

/* --------------------- icon / visual-type discovery ---------------------- */

/** Icon names defined in templates/_base/icons.mjs (4-space `name: '<` lines). */
export function parseIconNames() {
  const src = readFileSync(path.join(ROOT, "templates", "_base", "icons.mjs"), "utf8");
  const names = new Set();
  for (const m of src.matchAll(/^ {4}(\w+):\s*'</gm)) names.add(m[1]);
  if (names.size === 0) {
    fail({
      error: "no icon names parsed from templates/_base/icons.mjs",
      stage: "icons",
      hint: "icons.mjs must define entries like `    name: '<svg path>'` (4-space indent)",
    });
  }
  return names;
}

/** Visual types defined in templates/_base/visuals.mjs (`V.<type> =` lines). */
export function parseVisualTypes() {
  const src = readFileSync(path.join(ROOT, "templates", "_base", "visuals.mjs"), "utf8");
  const types = new Set();
  for (const m of src.matchAll(/\bV\.(\w+)\s*=/g)) types.add(m[1]);
  if (types.size === 0) {
    fail({
      error: "no visual types parsed from templates/_base/visuals.mjs",
      stage: "visuals",
      hint: "visuals.mjs must define `V.<type> = (v) => ...` entries",
    });
  }
  return types;
}
