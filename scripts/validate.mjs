#!/usr/bin/env node
/* validate.mjs — schema + char-budget validator for content.json.
   Zero browser, zero deps (Node builtins only). Collects ALL issues, then
   prints one JSON line per issue {"field","error","fix"} and exits 1. */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  ROOT, KNOWN_TEMPLATES, isPlainObj, fail, reportFailure, takeValue,
  parseIconNames, parseVisualTypes,
} from "./lib.mjs";

const USAGE = "usage: node scripts/validate.mjs content.json [--template-dir path]";

function parseArgs(argv) {
  let contentPath = null;
  let templateDir = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--template-dir") templateDir = takeValue(argv, i++, "--template-dir");
    else if (a === "-h" || a === "--help") { process.stdout.write(USAGE + "\n"); process.exit(0); }
    else if (a.startsWith("-")) fail({ error: `unknown option ${a}`, stage: "args", hint: USAGE });
    else if (contentPath === null) contentPath = a;
    else fail({ error: `unexpected argument ${a}`, stage: "args", hint: USAGE });
  }
  if (!contentPath) fail({ error: "missing content.json argument", stage: "args", hint: USAGE });
  return { contentPath, templateDir };
}

/* ------------------------------ check helpers ---------------------------- */

const NEW_TEMPLATES = ["bento", "compare", "roadmap"];

const issues = [];
const add = (field, error, fix) => issues.push({ field, error, fix });

const isStr = (v) => typeof v === "string";
const isInt = (v) => Number.isInteger(v);
const isNum = (v) => typeof v === "number" && Number.isFinite(v);

function len(field, v, max, fix, required = false) {
  if (v === undefined || v === null) {
    if (required) add(field, "missing", fix || `add ${field}`);
    return;
  }
  if (typeof v === "number") v = String(v);
  if (!isStr(v)) { add(field, "must be a string", `set ${field} to text`); return; }
  if (v.length > max) add(field, `too long (${v.length} > ${max})`, fix || `shorten ${field} to ${max} chars or fewer`);
}

function intIn(field, v, min, max, fix, required = false) {
  if (v === undefined || v === null) {
    if (required) add(field, "missing", fix || `set ${field} to an integer ${min}..${max}`);
    return;
  }
  if (!isInt(v) || v < min || v > max) add(field, `must be an integer ${min}..${max}`, fix || `set ${field} to an integer ${min}..${max}`);
}

function numIn(field, v, min, max, fix, required = false) {
  if (v === undefined || v === null) {
    if (required) add(field, "missing", fix || `set ${field} to a number ${min}..${max}`);
    return;
  }
  if (!isNum(v) || v < min || v > max) add(field, `must be a number ${min}..${max}`, fix || `set ${field} to a number ${min}..${max}`);
}

function arr(field, v, min, max, fix) {
  if (!Array.isArray(v)) { add(field, "must be an array", fix); return null; }
  if (v.length < min || v.length > max) {
    add(field, `must have ${min}..${max} items (got ${v.length})`, fix);
    return null;
  }
  return v;
}

function toneIn(field, v, required = false) {
  if (v === undefined || v === null) {
    if (required) add(field, "missing", `set ${field} to an integer 1..5`);
    return;
  }
  if (!isInt(v) || v < 1 || v > 5) add(field, "must be an integer 1..5", `set ${field} to 1..5`);
}

/* ------------------------------ visual checks ---------------------------- */

function checkVisual(vf, v, icons, types) {
  if (!isPlainObj(v)) { add(vf, "visual must be an object", "give the visual a type + data"); return; }
  if (!isStr(v.type) || !types.has(v.type)) {
    add(
      `${vf}.type`,
      isStr(v.type) ? `unknown visual type "${v.type}"` : "missing visual type",
      `use one of: ${[...types].join(", ")}`,
    );
    return;
  }
  const t = v.type;

  if (t === "stack") {
    const items = arr(`${vf}.items`, v.items, 1, 6, "stack needs 1..6 items");
    if (items) items.forEach((it, i) => {
      const label = isStr(it) ? it : isPlainObj(it) ? it.label : undefined;
      len(`${vf}.items[${i}].label`, label, 18, "shorten the stack label to 18 chars or fewer", true);
    });

  } else if (t === "scatter") {
    const groups = arr(`${vf}.groups`, v.groups, 1, 4, "scatter needs 1..4 groups");
    if (groups) groups.forEach((g, i) => {
      if (!isPlainObj(g)) { add(`${vf}.groups[${i}]`, "must be an object with points", "write groups as {tone, points: [[x, y], ...]}"); return; }
      const pts = g.points;
      if (!Array.isArray(pts) || pts.length < 1 || pts.length > 7) {
        add(`${vf}.groups[${i}].points`, `must be 1..7 points (got ${Array.isArray(pts) ? pts.length : "non-array"})`, "give each scatter group 1..7 [x, y] points");
      } else {
        pts.forEach((p, j) => {
          if (!Array.isArray(p) || p.length < 2 || !isNum(p[0]) || !isNum(p[1])) {
            add(`${vf}.groups[${i}].points[${j}]`, "must be [x, y] numbers", "write points as [x, y] percent pairs");
          }
        });
      }
    });
    if (v.labels != null) {
      const labels = arr(`${vf}.labels`, v.labels, 0, 6, "scatter allows up to 6 labels");
      if (labels) labels.forEach((l, i) => {
        if (!isPlainObj(l)) { add(`${vf}.labels[${i}]`, "must be an object with x, y, text", "write labels as {x, y, text}"); return; }
        numIn(`${vf}.labels[${i}].x`, l.x, 0, 100, "label x is a 0..100 percent");
        numIn(`${vf}.labels[${i}].y`, l.y, 0, 100, "label y is a 0..100 percent");
        len(`${vf}.labels[${i}].text`, l.text, 16, "shorten the scatter label to 16 chars or fewer", true);
      });
    }

  } else if (t === "flow") {
    if (v.dir !== undefined && v.dir !== "row" && v.dir !== "col") {
      add(`${vf}.dir`, 'must be "row" or "col"', "set dir to row or col");
    }
    const nodes = arr(`${vf}.nodes`, v.nodes, 2, 4, "flow needs 2..4 nodes");
    if (nodes) nodes.forEach((n, i) => {
      const label = isStr(n) ? n : isPlainObj(n) ? n.label : undefined;
      len(`${vf}.nodes[${i}].label`, label, 22, "shorten the flow node label to 22 chars or fewer", true);
    });

  } else if (t === "hub") {
    if (v.center != null) {
      if (!isPlainObj(v.center)) add(`${vf}.center`, "must be an object", "write center as {label}");
      else len(`${vf}.center.label`, v.center.label, 8, "shorten the hub center label to 8 chars or fewer");
    }
    const spokes = arr(`${vf}.spokes`, v.spokes, 2, 6, "hub needs 2..6 spokes");
    if (spokes) spokes.forEach((s, i) => {
      if (!isPlainObj(s)) { add(`${vf}.spokes[${i}]`, "must be an object with label, x, y", "write spokes as {label, x, y}"); return; }
      len(`${vf}.spokes[${i}].label`, s.label, 16, "shorten the spoke label to 16 chars or fewer", true);
      numIn(`${vf}.spokes[${i}].x`, s.x, 0, 100, "spoke x is a 0..100 percent", true);
      numIn(`${vf}.spokes[${i}].y`, s.y, 0, 100, "spoke y is a 0..100 percent", true);
      if (s.icon != null && !icons.has(s.icon)) add(`${vf}.spokes[${i}].icon`, `unknown icon "${s.icon}"`, "use a name from window.ICONS or drop the icon");
    });

  } else if (t === "loop") {
    const steps = arr(`${vf}.steps`, v.steps, 2, 4, "loop needs 2..4 steps");
    if (steps) steps.forEach((s, i) => {
      if (!isPlainObj(s)) { add(`${vf}.steps[${i}]`, "must be an object with label, x, y", "write steps as {label, x, y}"); return; }
      len(`${vf}.steps[${i}].label`, s.label, 12, "shorten the loop step label to 12 chars or fewer", true);
      numIn(`${vf}.steps[${i}].x`, s.x, 0, 100, "step x is a 0..100 percent", true);
      numIn(`${vf}.steps[${i}].y`, s.y, 0, 100, "step y is a 0..100 percent", true);
    });
    if (v.center != null) {
      if (!isPlainObj(v.center)) add(`${vf}.center`, "must be an object", "write center as {big, small}");
      else {
        len(`${vf}.center.big`, v.center.big, 3, "center.big is 3 chars or fewer (e.g. 5, x3)");
        len(`${vf}.center.small`, v.center.small, 10, "shorten center.small to 10 chars or fewer");
      }
    }

  } else if (t === "bars") {
    const rows = arr(`${vf}.rows`, v.rows, 2, 6, "bars needs 2..6 rows");
    if (rows) rows.forEach((r, i) => {
      if (!isPlainObj(r)) { add(`${vf}.rows[${i}]`, "must be an object with label + value", "write rows as {label, value}"); return; }
      len(`${vf}.rows[${i}].label`, r.label, 14, "shorten the bar label to 14 chars or fewer", true);
      numIn(`${vf}.rows[${i}].value`, r.value, 0, 100, "bar value is a number 0..100", true);
      len(`${vf}.rows[${i}].note`, r.note, 10, "shorten the bar value note to 10 chars or fewer");
    });

  } else if (t === "dots") {
    intIn(`${vf}.cols`, v.cols, 4, 12, "dots cols is an integer 4..12", true);
    intIn(`${vf}.total`, v.total, 1, 60, "dots total is an integer 60 or fewer", true);
    if (!isInt(v.pass)) add(`${vf}.pass`, "must be an integer", "set pass to the number of passing cells (total or fewer)");
    else if (isInt(v.total) && (v.pass < 0 || v.pass > v.total)) add(`${vf}.pass`, `must be an integer 0..${v.total}`, "pass cannot exceed total");
    if (v.fail != null) {
      const fails = arr(`${vf}.fail`, v.fail, 0, 60, "fail is an array of cell positions");
      if (fails && isInt(v.total)) {
        fails.forEach((p, i) => {
          if (!isInt(p) || p < 0 || p >= v.total) add(`${vf}.fail[${i}]`, `must be an integer 0..${v.total - 1} (position < total)`, "fail positions index cells starting at 0");
        });
      }
    }
    len(`${vf}.score`, v.score, 4, "score is 4 chars or fewer (e.g. 12, 9/10)");
    len(`${vf}.sub`, v.sub, 16, "shorten the score sub-label to 16 chars or fewer");
    len(`${vf}.tag`, v.tag, 24, "shorten the dots tag to 24 chars or fewer");

  } else if (t === "compare") {
    const items = arr(`${vf}.items`, v.items, 1, 5, "compare needs 1..5 items");
    if (items) items.forEach((it, i) => {
      if (!isPlainObj(it)) { add(`${vf}.items[${i}]`, "must be an object with label", "write compare items as {label, ok?, icon?}"); return; }
      len(`${vf}.items[${i}].label`, it.label, 26, "shorten the compare label to 26 chars or fewer", true);
      if (it.icon != null && !icons.has(it.icon)) add(`${vf}.items[${i}].icon`, `unknown icon "${it.icon}"`, "use a name from window.ICONS or drop the icon");
      if (it.ok != null && typeof it.ok !== "boolean") add(`${vf}.items[${i}].ok`, "must be a boolean", "set ok to true or false");
    });

  } else if (t === "iconrow") {
    const items = arr(`${vf}.items`, v.items, 1, 6, "iconrow needs 1..6 items");
    if (items) items.forEach((it, i) => {
      if (!isPlainObj(it)) { add(`${vf}.items[${i}]`, "must be an object with icon + label", "write iconrow items as {icon, label}"); return; }
      if (it.icon != null && !icons.has(it.icon)) add(`${vf}.items[${i}].icon`, `unknown icon "${it.icon}"`, "use a name from window.ICONS or drop the icon");
      len(`${vf}.items[${i}].label`, it.label, 24, "shorten the iconrow label to 24 chars or fewer", true);
    });

  } else if (t === "timeline") {
    const items = arr(`${vf}.items`, v.items, 2, 6, "timeline needs 2..6 items");
    if (items) items.forEach((it, i) => {
      if (!isPlainObj(it)) { add(`${vf}.items[${i}]`, "must be an object with label", "write timeline items as {label, date?, sub?, tone?}"); return; }
      len(`${vf}.items[${i}].label`, it.label, 16, "shorten the timeline label to 16 chars or fewer", true);
      len(`${vf}.items[${i}].date`, it.date, 10, "shorten the timeline date to 10 chars or fewer");
      len(`${vf}.items[${i}].sub`, it.sub, 14, "shorten the timeline sub to 14 chars or fewer");
      toneIn(`${vf}.items[${i}].tone`, it.tone);
    });

  } else if (t === "vs") {
    ["left", "right"].forEach((side) => {
      const sf = `${vf}.${side}`;
      const s = v[side];
      if (!isPlainObj(s)) { add(sf, "must be an object", `write ${side} as {title, tone?, points}`); return; }
      len(`${sf}.title`, s.title, 16, "shorten the vs title to 16 chars or fewer", true);
      toneIn(`${sf}.tone`, s.tone);
      const pts = arr(`${sf}.points`, s.points, 2, 5, "vs needs 2..5 points per side");
      if (pts) pts.forEach((p, i) => {
        if (!isPlainObj(p)) { add(`${sf}.points[${i}]`, "must be an object with label", "write vs points as {label, note?}"); return; }
        len(`${sf}.points[${i}].label`, p.label, 22, "shorten the vs point label to 22 chars or fewer", true);
        len(`${sf}.points[${i}].note`, p.note, 14, "shorten the vs point note to 14 chars or fewer");
      });
    });

  } else if (t === "quadrant") {
    if (!isPlainObj(v.axes)) {
      add(`${vf}.axes`, "must be an object", "write axes as {x: {low, high}, y: {low, high}}");
    } else {
      for (const ax of ["x", "y"]) {
        const a = v.axes[ax];
        const af = `${vf}.axes.${ax}`;
        if (!isPlainObj(a)) { add(af, "must be an object", `write axes.${ax} as {low, high}`); continue; }
        len(`${af}.low`, a.low, 10, "shorten the axis label to 10 chars or fewer", true);
        len(`${af}.high`, a.high, 10, "shorten the axis label to 10 chars or fewer", true);
      }
    }
    const items = arr(`${vf}.items`, v.items, 2, 8, "quadrant needs 2..8 items");
    if (items) items.forEach((it, i) => {
      if (!isPlainObj(it)) { add(`${vf}.items[${i}]`, "must be an object with label, x, y", "write quadrant items as {label, x, y, tone?}"); return; }
      len(`${vf}.items[${i}].label`, it.label, 18, "shorten the quadrant label to 18 chars or fewer", true);
      numIn(`${vf}.items[${i}].x`, it.x, 0, 100, "quadrant x is a 0..100 percent", true);
      numIn(`${vf}.items[${i}].y`, it.y, 0, 100, "quadrant y is a 0..100 percent", true);
      toneIn(`${vf}.items[${i}].tone`, it.tone);
    });
  }
}

/* ------------------------------ content walk ----------------------------- */

function checkCard(cf, c, icons, types) {
  if (!isPlainObj(c)) { add(cf, "card must be an object", "write cards as {title, ...}"); return 0; }
  let hasVisual = 0;
  len(`${cf}.num`, c.num, 4, "num is 4 chars or fewer (e.g. 01)");
  len(`${cf}.title`, c.title, 28, "shorten the card title", true);
  len(`${cf}.tag`, c.tag, 32, "shorten the card tag to 32 chars or fewer");
  len(`${cf}.chip`, c.chip, 12, "shorten the card chip to 12 chars or fewer");
  len(`${cf}.foot`, c.foot, 28, "shorten the card foot to 28 chars or fewer");
  len(`${cf}.caption`, c.caption, 140, "shorten the card caption to 140 chars or fewer");
  if (c.visual != null) {
    checkVisual(`${cf}.visual`, c.visual, icons, types);
    hasVisual = 1;
  }
  return hasVisual;
}

function checkSection(si, s, icons, types) {
  const sf = `sections[${si}]`;
  if (!isPlainObj(s)) { add(sf, "section must be an object", "write sections as {label?, kicker?, tone?, cards}"); return 0; }
  let visuals = 0;
  len(`${sf}.label`, s.label, 20, "shorten the section label to 20 chars or fewer");
  len(`${sf}.kicker`, s.kicker, 36, "shorten the section kicker to 36 chars or fewer");
  toneIn(`${sf}.tone`, s.tone);
  const cards = s.cards;
  if (!Array.isArray(cards) || cards.length < 1 || cards.length > 12) {
    add(`${sf}.cards`, `must have 1..12 cards (got ${Array.isArray(cards) ? cards.length : "none"})`, "give the section 1..12 cards");
  } else {
    cards.forEach((c, ci) => { visuals += checkCard(`${sf}.cards[${ci}]`, c, icons, types); });
  }
  return visuals;
}

/* ---------------------------------- main --------------------------------- */

async function main() {
  const { contentPath, templateDir } = parseArgs(process.argv.slice(2));

  let raw;
  try { raw = readFileSync(contentPath, "utf8"); }
  catch {
    fail({
      error: `cannot read ${contentPath}`,
      stage: "load",
      hint: "pass the path to content.json — " + USAGE,
    });
  }
  let content;
  try { content = JSON.parse(raw); }
  catch (e) {
    fail({
      error: `invalid JSON in ${contentPath}: ${e && e.message ? e.message : e}`,
      stage: "load",
      hint: "content.json is not valid JSON — fix the syntax error, then re-run validate.mjs",
    });
  }
  if (!isPlainObj(content)) {
    fail({ error: "content must be a JSON object", stage: "load", hint: "content.json must hold an object with template + header" });
  }

  const icons = parseIconNames();
  const types = parseVisualTypes();

  /* template */
  const tpl = content.template;
  if (!isStr(tpl)) {
    add("template", "missing (required)", "set content.template to concept-grid | technique-cards | tier-table | custom");
  } else if (tpl === "custom") {
    if (!templateDir) {
      add("template", "custom requires --template-dir", "pass --template-dir pointing at your template dir");
    } else {
      const dir = path.resolve(templateDir);
      const missing = ["template.html", "template.js"].filter((f) => !existsSync(path.join(dir, f)));
      if (missing.length) add("template", `missing ${missing.join(", ")} in ${dir}`, `create ${missing.join(" and ")} in the template dir (see references/new-templates.md)`);
    }
  } else if (!KNOWN_TEMPLATES.includes(tpl) && !NEW_TEMPLATES.includes(tpl)) {
    add("template", `unknown template "${tpl}"`, `use one of: ${KNOWN_TEMPLATES.concat(NEW_TEMPLATES).join(", ")} — or custom with --template-dir`);
  }

  /* header */
  const header = content.header;
  if (!isPlainObj(header)) {
    add("header", "missing (required)", "add a header object with a title");
  } else {
    len("header.title", header.title, 60, "shorten the header title to 60 chars or fewer", true);
    len("header.subtitle", header.subtitle, 90, "shorten the subtitle to 90 chars or fewer");
    len("header.chip", header.chip, 30, "shorten the chip to 30 chars or fewer");
    if (header.legend != null) {
      const legend = arr("header.legend", header.legend, 0, 4, "legend allows up to 4 items");
      if (legend) legend.forEach((l, i) => {
        if (!isPlainObj(l)) { add(`header.legend[${i}]`, "must be an object with label + tone", "write legend items as {label, tone}"); return; }
        len(`header.legend[${i}].label`, l.label, 24, "shorten the legend label to 24 chars or fewer", true);
        toneIn(`header.legend[${i}].tone`, l.tone, true);
      });
    }
  }

  /* sections (concept-grid / technique-cards render them; custom may too) */
  const needsSections = tpl === "concept-grid" || tpl === "technique-cards";
  if (needsSections && !Array.isArray(content.sections)) {
    add("sections", "missing", `add 1..6 sections with cards — template ${tpl} renders sections`);
  }
  let cards = 0;
  let visuals = 0;
  if (content.sections != null) {
    const sections = arr("sections", content.sections, 1, 6, "give 1..6 sections");
    if (sections) {
      sections.forEach((s, i) => {
        visuals += checkSection(i, s, icons, types);
        if (isPlainObj(s) && Array.isArray(s.cards)) cards += s.cards.length;
      });
    }
  }

  /* tiers (tier-table only) */
  if (tpl === "tier-table") {
    const tiers = content.tiers;
    if (!Array.isArray(tiers) || tiers.length < 1 || tiers.length > 6) {
      add("tiers", `tier-table needs 1..6 tiers (got ${Array.isArray(tiers) ? tiers.length : "none"})`, "add one object per tier: {grade, color?, cells}");
    } else {
      tiers.forEach((t, i) => {
        const tf = `tiers[${i}]`;
        if (!isPlainObj(t)) { add(tf, "tier must be an object", "write tiers as {grade, color?, cells}"); return; }
        len(`${tf}.grade`, t.grade, 3, "grade is 3 chars or fewer (S, A, B...)", true);
        if (t.color != null && !/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(t.color)) {
          add(`${tf}.color`, "must be a #rgb or #rrggbb hex color", "use hex like #e8845e");
        }
        const cells = t.cells;
        if (!Array.isArray(cells) || cells.length > 6) {
          add(`${tf}.cells`, "must be an array of 0..6 cells", "give each tier 0..6 cells");
        } else {
          cells.forEach((c, ci) => {
            const cf = `${tf}.cells[${ci}]`;
            if (!isPlainObj(c)) { add(cf, "cell must be an object", "write cells as {label, icon?, mark?, checked?}"); return; }
            len(`${cf}.label`, c.label, 26, "shorten the cell label to 26 chars or fewer", true);
            if (c.icon != null && !icons.has(c.icon)) add(`${cf}.icon`, `unknown icon "${c.icon}"`, "use a name from window.ICONS or drop the icon");
            if (c.mark != null && !["up", "down", "left", "right"].includes(c.mark)) add(`${cf}.mark`, "must be one of up, down, left, right", "use a valid mark direction");
            if (c.checked != null && typeof c.checked !== "boolean") add(`${cf}.checked`, "must be a boolean", "set checked to true or false");
          });
        }
      });
    }
  }

  /* tiles (bento only) */
  if (tpl === "bento") {
    const tiles = content.tiles;
    if (!Array.isArray(tiles) || tiles.length < 2 || tiles.length > 8) {
      add("tiles", `bento needs 2..8 tiles (got ${Array.isArray(tiles) ? tiles.length : "none"})`, "add one object per tile: {w?, h?, title, big?, bigSub?, tag?, visual?, foot?}");
    } else {
      tiles.forEach((tl, i) => {
        const tf = `tiles[${i}]`;
        if (!isPlainObj(tl)) { add(tf, "tile must be an object", "write tiles as {w?, h?, title, ...}"); return; }
        if (tl.w != null) intIn(`${tf}.w`, tl.w, 1, 2, "tile w is a column span: 1 or 2");
        if (tl.h != null) intIn(`${tf}.h`, tl.h, 1, 2, "tile h is a row span: 1 or 2");
        len(`${tf}.title`, tl.title, 24, "shorten the tile title to 24 chars or fewer", true);
        len(`${tf}.big`, tl.big, 8, "big is 8 chars or fewer (e.g. $4.12)");
        len(`${tf}.bigSub`, tl.bigSub, 20, "shorten the tile bigSub to 20 chars or fewer");
        len(`${tf}.tag`, tl.tag, 28, "shorten the tile tag to 28 chars or fewer");
        len(`${tf}.foot`, tl.foot, 24, "shorten the tile foot to 24 chars or fewer");
        if (tl.visual != null) {
          checkVisual(`${tf}.visual`, tl.visual, icons, types);
          visuals++;
        }
      });
      const cells = tiles.reduce((n, tl) => n + (tl.w || 1) * (tl.h || 1), 0);
      if (cells !== 12) {
        add("tiles", `tile spans cover ${cells} of 12 grid cells`, "adjust w/h so (w*h) sums to exactly 12 — e.g. four w:2 + four 1x1, or one w2h2 + one w:2 + six 1x1");
      }
    }
  }

  /* versus (compare only) */
  if (tpl === "compare") {
    const vs = content.versus;
    if (!isPlainObj(vs)) {
      add("versus", "missing", "compare needs versus: {left, right, verdict?}");
    } else {
      for (const side of ["left", "right"]) {
        const sf = `versus.${side}`;
        const s = vs[side];
        if (!isPlainObj(s)) { add(sf, "must be an object", `write ${side} as {name, tone?, points}`); continue; }
        len(`${sf}.name`, s.name, 16, "shorten the side name to 16 chars or fewer", true);
        toneIn(`${sf}.tone`, s.tone);
        const pts = arr(`${sf}.points`, s.points, 3, 6, "versus needs 3..6 points per side");
        if (pts) pts.forEach((p, i) => {
          if (!isPlainObj(p)) { add(`${sf}.points[${i}]`, "must be an object with label", "write points as {label, note?}"); return; }
          len(`${sf}.points[${i}].label`, p.label, 22, "shorten the point label to 22 chars or fewer", true);
          len(`${sf}.points[${i}].note`, p.note, 14, "shorten the point note to 14 chars or fewer");
        });
      }
      len("versus.verdict", vs.verdict, 60, "shorten the verdict to 60 chars or fewer");
    }
  }

  /* phases (roadmap only) */
  if (tpl === "roadmap") {
    const phases = content.phases;
    if (!Array.isArray(phases) || phases.length < 2 || phases.length > 5) {
      add("phases", `roadmap needs 2..5 phases (got ${Array.isArray(phases) ? phases.length : "none"})`, "add one object per phase: {label, date?, tone?, items}");
    } else {
      phases.forEach((p, i) => {
        const pf = `phases[${i}]`;
        if (!isPlainObj(p)) { add(pf, "phase must be an object", "write phases as {label, date?, tone?, items}"); return; }
        len(`${pf}.label`, p.label, 18, "shorten the phase label to 18 chars or fewer", true);
        len(`${pf}.date`, p.date, 10, "shorten the phase date to 10 chars or fewer");
        toneIn(`${pf}.tone`, p.tone);
        if (!Array.isArray(p.items) || p.items.length > 4) {
          add(`${pf}.items`, "must be an array of 0..4 items", "give each phase up to 4 items");
        } else {
          p.items.forEach((it, ii) => {
            const itf = `${pf}.items[${ii}]`;
            if (!isPlainObj(it)) { add(itf, "item must be an object", "write items as {label, icon?}"); return; }
            len(`${itf}.label`, it.label, 22, "shorten the item label to 22 chars or fewer", true);
            if (it.icon != null && !icons.has(it.icon)) add(`${itf}.icon`, `unknown icon "${it.icon}"`, "use a name from window.ICONS or drop the icon");
          });
        }
      });
    }
  }

  /* footer */
  if (content.footer != null) {
    if (!isPlainObj(content.footer)) add("footer", "must be an object", "write footer as {left, right}");
    else {
      len("footer.left", content.footer.left, 48, "shorten the footer left text to 48 chars or fewer");
      len("footer.right", content.footer.right, 32, "shorten the footer right text to 32 chars or fewer");
    }
  }

  /* size */
  if (content.size != null) {
    if (!isPlainObj(content.size)) add("size", "must be an object", "write size as {w, h}");
    else {
      intIn("size.w", content.size.w, 320, 4000, "size.w is an integer 320..4000");
      intIn("size.h", content.size.h, 320, 6000, "size.h is an integer 320..6000");
    }
  }

  /* palette */
  if (content.palette != null) {
    if (isStr(content.palette)) {
      if (!["cream", "paper", "slate"].includes(content.palette)) {
        add("palette", `unknown palette "${content.palette}"`, "use cream, paper or slate — or a palette object from scripts/palette.mjs");
      }
    } else if (isPlainObj(content.palette)) {
      for (const k of ["bg", "surface", "ink", "muted", "line", "dark"]) {
        if (content.palette[k] != null && !isStr(content.palette[k])) add(`palette.${k}`, "must be a CSS color string", "use a hex color");
      }
      if (content.palette.accents != null) {
        const acc = content.palette.accents;
        if (!Array.isArray(acc) || acc.length < 1 || acc.length > 5) {
          add("palette.accents", "must be an array of 1..5 colors", "give 1..5 accent colors (scripts/palette.mjs output)");
        } else {
          acc.forEach((a, i) => { if (!isStr(a)) add(`palette.accents[${i}]`, "must be a CSS color string", "use a hex color"); });
        }
      }
    } else {
      add("palette", "must be a palette name or object", 'use "cream" | "paper" | "slate" or a palette object from scripts/palette.mjs');
    }
  }

  if (issues.length) {
    for (const it of issues) process.stdout.write(JSON.stringify(it) + "\n");
    process.exitCode = 1;
    return;
  }
  process.stdout.write(`OK: content.json valid (${cards} cards, ${visuals} visuals)\n`);
}

main().then(null, (e) => { reportFailure(e); process.exitCode = 1; });
