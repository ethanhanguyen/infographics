# Workflow

The agent-facing pipeline, expanded from [SKILL.md](../SKILL.md). Seven steps, one rule:
**content only in `content.json`, design only in templates.** Never fix a render by editing
`template.html`/`template.css` — fix the JSON.

```
pick template → write content.json → validate → render → overflow-check → visual QA (≤2) → deliver
```

## 1. Pick a template

Choose by the *shape of the content*, not the topic:

| Content shape | Template | Why |
|---|---|---|
| N concepts grouped into 1–6 themed bands, each card needs a small diagram | `concept-grid` | Sectioned cards with visual blocks; built for 3×N educational grids |
| Flat list of numbered items where each needs a caption and a category | `technique-cards` | Dense numbered panels with captions; built for comparison / reference charts |
| Items that must be ranked/graded into groups | `tier-table` | Graded rows of icon cells; built for S/A/B/C boards |
| A reference image the user wants matched | `custom` | Follow [`new-templates.md`](new-templates.md) — but map to an existing template first (see below) |

Before authoring anything custom: if the reference is ≥ ~80% similar to an existing template's
layout, keep the template and write a `content.json` (with a palette from
`node scripts/palette.mjs <reference.png>`). Templates are expensive to maintain; content is cheap.

## 2. Write `content.json`

Follow [`schema-guide.md`](schema-guide.md) field-by-field. The char budgets below are
**enforced** — validate rejects anything over. Budget for less than the max: shorter text
renders better.

| Field | Max chars |
|---|---|
| `header.title` | 60 |
| `header.subtitle` | 90 |
| `header.chip` | 30 |
| `header.legend[].label` | 24 (≤ 4 items) |
| `section.label` / `kicker` | 20 / 36 |
| `card.num` / `title` / `tag` / `chip` / `foot` | 4 / 28 / 32 / 12 / 28 |
| `card.caption` | 140 |
| `tier.grade` / tier `cell.label` | 3 / 26 (≤ 6 cells, ≤ 6 tiers) |
| `footer.left` / `right` | 48 / 32 |

Structural budgets: ≤ 6 sections, ≤ 12 cards per section. One `[[accent]]` span per title.
Icons must exist in `window.ICONS` (see [`schema-guide.md` § Icons](schema-guide.md#icons)) —
if none fits, drop the icon rather than inventing a name.

## 3. Validate — repeat until exit 0

```bash
node scripts/validate.mjs content.json
```

Every failure prints `{field, error, fix}`. Fix all of them in one pass, then re-run. Do not
attempt to render with a failing spec.

## 4. Render

```bash
node scripts/render.mjs content.json -o out.png
```

First run: `npm install` in the skill dir — installs `puppeteer-core` only, no browser download
(uses your system Chrome). If no browser is found, run `node scripts/doctor.mjs` and follow its
hint (install Chrome or set `CHROME_PATH`). All scripts exit nonzero with machine-readable
`{error, stage, hint}` — read the hint, fix, retry. Never silently continue past a failed render.

## 5. Overflow check — mandatory, every render

```bash
node scripts/overflow-check.mjs content.json
```

Exit 1 = clipped text. The report names the offending `data-path` (a dotted JSON path like
`sections.0.cards.2.caption`). Fix by **shortening the text in `content.json`** — never by
editing CSS or shrinking fonts below token size. Then re-render and re-check. A render that
hasn't passed overflow-check is not deliverable.

## 6. Visual QA — max 2 rounds

If you can view images: open `out.png`, compare against `templates/<name>/preview.png`,
then fix `content.json` and re-render. **Hard cap: 2 critique rounds**, then deliver the best
render and note remaining defects in one line. Without vision: rely on step 5's exit code only.

Check, in order:

1. **Hierarchy** — does the eye land on the title, then the accent span, then the first card?
   Is any card accidentally louder than the title?
2. **Spacing** — consistent gutters; no card crowded against the canvas edge; nothing colliding.
3. **Tone discipline** — ≤ 2 accents per card; tone dots/pills match the section legend; no
   rainbow drift (see [`style-guide.md`](style-guide.md)).
4. **Footer** — present, small, consistent with the series.

Common one-line fixes: swap a tone number, shorten a caption, move a number from prose into
visual data (`bars.note`, `dots.score`).

## 7. Deliver

Return the absolute PNG path plus one line on what to tweak. Offer a **copy-edit variant** —
same spec, new words, re-render costs seconds. This is usually what the user actually wants.

## Batch mode

For N posts in one series (carousel, multi-part thread, chapter series):

- **One template for the whole series.** Lock `template`, `size`, `palette`, and footer style
  before writing any spec; consistency is the point of a series.
- **N content.json files**, one per post — `post-01.json`, `post-02.json`, …
- Validate and overflow-check each; render each to its own PNG (`-o post-01.png`, …).
- Vary only what should vary: section content, tones within the legend, captions.
- Keep `header.chip` and `footer` identical across the series so the posts read as a set.

## Art module (optional, experimental)

Spot illustrations — small decorative fills inside cards. **Optional and experimental**: use
it only when the user supplies an image-generation endpoint (vllm-omni, ComfyUI, or Ollama).
Without a user-supplied endpoint, skip this section entirely.

Safety rules, all mandatory:

1. **Art never carries text.** Prompt for subjects, objects, textures — never letters, numbers,
   or word-like shapes. If a generated image contains any glyph-like marks, discard it.
2. **Art is decorative only.** It fills space or sets mood. It never replaces a visual block
   (`stack`, `bars`, `dots`, …) that carries data, and never replaces caption text.
3. **Content stays authoritative.** All meaning still lives in `content.json`; art is not part
   of the spec's contract and losing it must not lose information.
4. **Verify the rendered PNG.** If art introduces visual noise behind text, drop the art, not
   the text.

Default to no art. A clean diagram-only card beats a noisy decorated one, and the art module
adds a moving part the QA loop then has to police.
