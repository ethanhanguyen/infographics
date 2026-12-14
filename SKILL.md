---
name: infographics
description: >-
  Generate publication-ready infographic images (concept grids, technique
  charts, tier tables, comparison cards) as PNG from a topic or document.
  Use when the user wants an infographic, visual explainer, social media
  graphic, poster, diagram card, or says "make it look like <reference
  image>". Fills a JSON content spec, renders via deterministic HTML/CSS
  templates, and QA-checks the rendered PNG in a visual loop.
license: MIT
compatibility: >-
  Requires any agent harness with file read/write + shell (Claude Code,
  OpenCode, Codex, Cursor, ...). Image viewing recommended for the QA loop;
  scripts still enforce overflow checks without vision.
metadata:
  version: 0.1.0
  runtime: node>=18
---

# Infographics

Fill schema → validate → render → check → deliver. Templates own the design;
content lives ONLY in `content.json`. Never hand-edit `template.html`/`template.css`
unless following the custom-template path.

## Workflow

1. **Pick template** by the *shape and count* of the content (see `references/workflow.md` §1):
   - `concept-grid` — sectioned cards with small diagrams (3×N educational grids; N ≡ 0 mod 3)
   - `technique-cards` — dense numbered panels with captions (flat 3-col grid; N ≡ 0 mod 3)
   - `bento` — mixed-size tile dashboard with a hero (3×4 = 12 cells; spans must sum to 12)
   - `compare` — two-column face-off with a verdict band (binary stances, A vs B)
   - `tier-table` — graded rows of icon cells (S/A/B/C boards, ≤ 6 rows)
   - `roadmap` — phased timeline slide (2–5 phases, landscape)
   - `custom` — new style from a reference image (step 6b of `references/new-templates.md`)
2. **Create a run dir and write `content.json`** in it: `mkdir -p infographics/<slug>`
   (`<slug>` = short topic slug, e.g. `rust-vs-go`; append `-2`, `-3` if the dir exists).
   Follow `references/schema-guide.md` field-by-field. Respect char budgets — they are enforced, not advisory.
3. **Validate** (repeat until exit 0):
   ```bash
   node scripts/validate.mjs infographics/<slug>/content.json
   ```
4. **Render** (defaults to `render.png` + `render.report.json` beside `content.json`):
   ```bash
   node scripts/render.mjs infographics/<slug>/content.json
   ```
   First run: `npm install` in the skill dir (installs puppeteer-core, no browser
   download — uses system Chrome). If no browser found, run `node scripts/doctor.mjs`.
5. **Overflow check** (mandatory, every render):
   ```bash
   node scripts/overflow-check.mjs infographics/<slug>/content.json
   ```
   Exit 1 = clipped text. Fix by shortening content, never by editing CSS.
6. **Audit** (machine quality gate):
   ```bash
   node scripts/audit.mjs infographics/<slug>/content.json
   ```
   Checks collisions, alignment, contrast, margins, anchors. Fix reported items
   by adjusting `content.json` (or report a template bug if the layout itself
   is wrong). Then visual QA (if you can view images): open
   `infographics/<slug>/render.png`, compare against `templates/<name>/preview.png`
   for spacing/hierarchy/tone. Fix content.json → re-render → re-audit. **MAX 2
   critique rounds**, then deliver the best render and note defects. Without
   vision: rely on step 5 exit code plus the audit output.
7. **Deliver**: absolute path of `infographics/<slug>/render.png` + one line on
   what to tweak. Offer a copy-edit variant (same spec, new words) — re-render
   costs seconds.

## Rules

- Content only in `content.json`; design only in templates. This split is the product.
- Text overflow → shorten the label in JSON. Never shrink fonts below token size.
- Icons must exist in `window.ICONS` (see `references/schema-guide.md` §Icons).
  If none fits, drop the icon; never invent icon names.
- Numbers/units go in `visual` data (bars `note`, dots `score`), not in free text.
- New style from reference screenshot: run `node scripts/palette.mjs <reference.png>`
  first, then `references/new-templates.md`.
- Optional spot-art (illustrative fills only, never text) — only when the user
  supplies an image-generation endpoint (vllm-omni / ComfyUI / Ollama). See
  `references/workflow.md` §Art module.
- All scripts exit nonzero with machine-readable `{error, stage, hint}` on failure.
  Read the hint, fix, retry. Never silently continue past a failed render.

## Failure handling

| Symptom | Fix |
|---|---|
| validate exit 1 | Read each `{field, error, fix}` line; edit content.json |
| render: no browser | `node scripts/doctor.mjs` → install Chrome or set `CHROME_PATH` |
| overflow exit 1 | Shorten the reported `data-path` text in content.json |
| audit exit 1 | Read each `{check}` item: clip/contain/margin → shorten text; collision/align → template bug — report issue or adjust content placement; contrast → change tone/label color via palette; golden → run `node scripts/golden.mjs accept` only if the change is intentional |
| Render looks wrong (with vision) | Compare vs template `preview.png`; max 2 fix rounds |
| Node < 18 | Upgrade Node; scripts use no flags newer than Node 18 |
