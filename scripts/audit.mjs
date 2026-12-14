#!/usr/bin/env node
/* audit.mjs — machine quality gate for a rendered template + content pair.
   Builds the page exactly like render.mjs, then runs ALL checks inside the
   page and prints one JSON issue per line {check, path, detail, fix}.
   Exit 0 = "AUDIT OK: ...", exit 1 = issues found (all of them, collected).
   SKILL.md workflow step 6. Deliberate exceptions, set on elements/ancestors:
   data-overlap="ok" waives collision, data-bleed waives containment,
   data-margin-ratio on #canvas waives the margin ratio, data-visual="none"
   on a card waives its missing visual. */

import { readFileSync } from "node:fs";
import {
  fail, reportFailure, takeValue, resolveTemplateDir,
  assembleHtml, launch, buildPage, closeBrowser, cleanupTmp,
} from "./lib.mjs";

const USAGE = "usage: node scripts/audit.mjs content.json [--scale 1] [--template-dir path]";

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

/* All checks run inside the page; must be fully self-contained (serialized
   by the driver). Returns {elements, issues} — issues have check/path/detail/fix. */
const MEASURE = () => {
  const canvas = document.getElementById("canvas");
  const cb = canvas.getBoundingClientRect();
  const issues = [];

  const px = (v) => Math.round(v * 10) / 10;
  const pathOf = (el) => {
    const parts = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      let s = n.tagName.toLowerCase();
      if (n.id) s += "#" + n.id;
      else if (n.classList && n.classList.length) s += "." + n.classList[0];
      parts.unshift(s);
      if (n === canvas) break;
    }
    if (parts.length > 9) return parts.slice(0, 2).join(" > ") + " > ... > " + parts.slice(-5).join(" > ");
    return parts.join(" > ");
  };
  const textOf = (el) => (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40);
  /* walk el -> canvas (inclusive); stops at the canvas edge */
  const walkUp = (el, fn) => {
    for (let n = el; n; n = n.parentElement) {
      if (fn(n)) return true;
      if (n === canvas) return false;
    }
    return false;
  };
  const hasAttr = (el, attr) => walkUp(el, (n) => n.hasAttribute && n.hasAttribute(attr));
  const hasAttrVal = (el, attr, val) => walkUp(el, (n) => n.getAttribute && n.getAttribute(attr) === val);

  const parseColor = (s) => {
    if (typeof s !== "string") return null;
    s = s.trim().toLowerCase();
    if (s === "transparent" || s === "none") return [0, 0, 0, 0];
    let m = /^#([0-9a-f]{3,8})$/.exec(s);
    if (m) {
      const hx = m[1];
      const ex = hx.length <= 4 ? hx.split("").map((c) => c + c).join("") : hx;
      const r = parseInt(ex.slice(0, 2), 16), g = parseInt(ex.slice(2, 4), 16), b = parseInt(ex.slice(4, 6), 16);
      const a = ex.length >= 8 ? parseInt(ex.slice(6, 8), 16) / 255 : 1;
      return [r, g, b, a];
    }
    m = /^rgba?\(([^)]*)\)$/.exec(s);
    if (m) {
      const t = m[1].split(/[,\s/]+/).filter(Boolean);
      if (t.length < 3) return null;
      const n = (x) => (x.endsWith("%") ? parseFloat(x) * 2.55 : parseFloat(x));
      const r = n(t[0]), g = n(t[1]), b = n(t[2]);
      const a = t.length > 3 ? (t[3].endsWith("%") ? parseFloat(t[3]) / 100 : parseFloat(t[3])) : 1;
      if ([r, g, b, a].some((v) => Number.isNaN(v))) return null;
      return [r, g, b, a];
    }
    m = /^color\((srgb(?:-linear)?)\s+([^)]*)\)$/.exec(s);
    if (m) {
      const lin = m[1] === "srgb-linear";
      const t = m[2].split(/[\s/]+/).filter(Boolean);
      if (t.length < 3) return null;
      const g2s = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
      const ch = (x) => {
        let v = parseFloat(x);
        if (x.endsWith("%")) v = v / 100;
        if (Number.isNaN(v)) return 0;
        v = Math.min(1, Math.max(0, v));
        return Math.round((lin ? g2s(v) : v) * 255);
      };
      const a = t.length > 3 ? (t[3].endsWith("%") ? parseFloat(t[3]) / 100 : parseFloat(t[3])) : 1;
      return [ch(t[0]), ch(t[1]), ch(t[2]), a];
    }
    return null;
  };
  const lum = (r, g, b) => {
    const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const over = (top, bottom) => {
    const a = top[3];
    return [
      top[0] * a + bottom[0] * (1 - a),
      top[1] * a + bottom[1] * (1 - a),
      top[2] * a + bottom[2] * (1 - a),
      a + bottom[3] * (1 - a),
    ];
  };

  const els = [...canvas.querySelectorAll("[data-text]")];
  const rects = els.map((el) => el.getBoundingClientRect());
  const isLeaf = (el) => !el.querySelector("[data-text]");

  els.forEach((el, i) => {
    const r = rects[i];
    const path = pathOf(el);
    const text = textOf(el);
    const cs = getComputedStyle(el);

    /* 1. clip — element's own box clips its content */
    const clipX = el.scrollWidth - el.clientWidth;
    const clipY = el.scrollHeight - el.clientHeight;
    if (clipX > 1 || clipY > 1) {
      issues.push({
        check: "clip", path,
        detail: { text, clipX: px(clipX), clipY: px(clipY) },
        fix: "shorten this text in content.json (never edit CSS)",
      });
    }

    /* 2. outside — bbox beyond the canvas rect (±1px tolerance) */
    const dx = Math.max(cb.left - 1 - r.left, r.right - (cb.right + 1), 0);
    const dy = Math.max(cb.top - 1 - r.top, r.bottom - (cb.bottom + 1), 0);
    if (dx > 0 || dy > 0) {
      issues.push({
        check: "outside", path,
        detail: { text, dx: px(dx), dy: px(dy) },
        fix: "move the content back inside #canvas — shorten text or shrink the visual",
      });
    }

    /* 5. containment — must sit inside its offsetParent's padding box */
    if (!hasAttr(el, "data-bleed")) {
      const p = el.offsetParent;
      if (p) {
        const pr = p.getBoundingClientRect();
        const pcs = getComputedStyle(p);
        const bL = parseFloat(pcs.borderLeftWidth) || 0;
        const bT = parseFloat(pcs.borderTopWidth) || 0;
        const bR = parseFloat(pcs.borderRightWidth) || 0;
        const bB = parseFloat(pcs.borderBottomWidth) || 0;
        const L = pr.left + bL, T = pr.top + bT, R = pr.right - bR, B = pr.bottom - bB;
        const ex = Math.max(L - r.left, r.right - R, 0);
        const ey = Math.max(T - r.top, r.bottom - B, 0);
        if (ex > 1 || ey > 1) {
          issues.push({
            check: "contain", path,
            detail: { text, by: pathOf(p), ex: px(ex), ey: px(ey) },
            fix: "keep text inside its container, or mark deliberate bleed with data-bleed (template fix)",
          });
        }
      }
    }

    /* 6. contrast — computed color vs effective composited background */
    const col = parseColor(cs.color);
    if (col) {
      let alpha = col[3];
      for (let n = el; n; n = n.parentElement) {
        const op = parseFloat(getComputedStyle(n).opacity);
        alpha *= Number.isNaN(op) ? 1 : op;
        if (n === canvas) break;
      }
      if (alpha > 0.05) {
        const layers = [];
        for (let n = el; n; n = n.parentElement) {
          const ncs = getComputedStyle(n);
          const c = parseColor(ncs.backgroundColor);
          const op = parseFloat(ncs.opacity);
          if (c && c[3] > 0) {
            layers.push([c[0], c[1], c[2], Math.min(1, c[3] * (Number.isNaN(op) ? 1 : op))]);
          }
          if (n === canvas) break;
        }
        let acc = [255, 255, 255, 1]; /* page fallback behind #canvas */
        for (let k = layers.length - 1; k >= 0; k--) acc = over(layers[k], acc);
        const fs = parseFloat(cs.fontSize);
        const fwRaw = cs.fontWeight;
        const fw = /^\d+$/.test(fwRaw) ? parseInt(fwRaw, 10) : (fwRaw === "bold" ? 700 : 400);
        const required = fs >= 24 && fw >= 700 ? 3 : 4.5;
        const L1 = lum(col[0], col[1], col[2]);
        const L2 = lum(acc[0], acc[1], acc[2]);
        const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
        if (ratio < required) {
          issues.push({
            check: "contrast", path,
            detail: { text, ratio: px(ratio), required, fontSize: px(fs) },
            fix: "change the tone/label color via palette (content.json) or the container background (template)",
          });
        }
      }
    }

    /* 7. minfont — readable floor */
    const fs2 = parseFloat(cs.fontSize);
    if (fs2 < 11) {
      issues.push({
        check: "minfont", path,
        detail: { text, px: px(fs2) },
        fix: "raise the font token to >=11px (template) or shorten the label",
      });
    }
  });

  /* 3. collision — pairwise leaf [data-text] rects overlapping > 16px² */
  const leaves = els.filter(isLeaf);
  const lr = leaves.map((el) => el.getBoundingClientRect());
  for (let i = 0; i < leaves.length; i++) {
    for (let j = i + 1; j < leaves.length; j++) {
      const A = leaves[i], B = leaves[j];
      if (A.contains(B) || B.contains(A)) continue;
      const a = lr[i], b = lr[j];
      if (a.width <= 0 || a.height <= 0 || b.width <= 0 || b.height <= 0) continue;
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (w <= 0 || h <= 0) continue;
      const area = w * h;
      if (area <= 16) continue;
      if (hasAttrVal(A, "data-overlap", "ok") || hasAttrVal(B, "data-overlap", "ok")) continue;
      issues.push({
        check: "collision", path: pathOf(A),
        detail: { a: textOf(A), b: pathOf(B), bText: textOf(B), overlapPx: px(area) },
        fix: 'reposition one element, or set data-overlap="ok" on their shared container (template fix)',
      });
    }
  }

  /* 4. alignment — [data-align="row"] tops / "col" lefts within 2px */
  for (const box of canvas.querySelectorAll('[data-align="row"], [data-align="col"]')) {
    const kids = [...box.children];
    if (kids.length < 2) continue;
    const mode = box.getAttribute("data-align");
    const vals = kids.map((k) => (mode === "row" ? k.getBoundingClientRect().top : k.getBoundingClientRect().left));
    const delta = Math.max(...vals) - Math.min(...vals);
    if (delta > 2) {
      issues.push({
        check: "align", path: pathOf(box),
        detail: { mode, deltaPx: px(delta), children: kids.length },
        fix: "align the direct children of this [data-align] container (template fix)",
      });
    }
  }

  /* 8. margin — #canvas padding-left >= 6% of canvas width unless waived */
  if (!canvas.hasAttribute("data-margin-ratio")) {
    const pl = parseFloat(getComputedStyle(canvas).paddingLeft) || 0;
    const ratio = cb.width > 0 ? pl / cb.width : 0;
    if (ratio < 0.06) {
      issues.push({
        check: "margin", path: "#canvas",
        detail: { ratio: Math.round(ratio * 1000) / 1000, paddingLeft: px(pl), required: 0.06 },
        fix: "increase #canvas padding to >=6% of canvas width, or set data-margin-ratio on #canvas (template fix)",
      });
    }
  }

  /* 9. anchor — exactly one [data-visual] per card container. Containers that
     merely hold cards (.cards grids) are group boxes, not cards: only the
     innermost matching containers are treated as cards. */
  const matched = [...canvas.querySelectorAll('.card, [class*="card"], .cell')];
  const cards = matched.filter((m) => !matched.some((o) => o !== m && m.contains(o)));
  for (const card of cards) {
    const n = card.querySelectorAll("[data-visual]").length;
    if (n === 1) continue;
    if (n === 0 && card.getAttribute("data-visual") === "none") continue;
    issues.push({
      check: "anchor", path: pathOf(card),
      detail: { visuals: n },
      fix: n === 0
        ? 'give the card exactly one [data-visual] element, or set data-visual="none" on the card (template fix)'
        : "keep exactly one [data-visual] element per card (template fix)",
    });
  }

  return { elements: els.length, issues };
};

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

    if (result.issues.length === 0) {
      process.stdout.write(`AUDIT OK: ${result.elements} elements checked, 0 issues\n`);
      return;
    }
    for (const it of result.issues) process.stdout.write(JSON.stringify(it) + "\n");
    process.stderr.write(JSON.stringify({
      error: `${result.issues.length} audit issue(s)`,
      stage: "audit",
      hint: "fix each {check}: clip/contain/margin -> shorten text in content.json; collision/align -> template bug, report it or adjust content placement; contrast -> change tone/label color via palette; see references/troubleshoot.md § Quality gate",
    }) + "\n");
    process.exitCode = 1;
  } finally {
    cleanupTmp(htmlPath);
    await closeBrowser(browser);
  }
}

main().then(null, (e) => { reportFailure(e); process.exitCode = 1; });
