# Workflow

The agent-facing pipeline, expanded from [SKILL.md](../SKILL.md). Seven steps, one rule:
**content only in `content.json`, design only in templates.** Never fix a render by editing
`template.html`/`template.css` — fix the JSON.

```
pick template → write content.json → validate → render → overflow-check → visual QA (≤2) → deliver
```

## 1. Pick a template

Choose by the *shape and count* of the content, not the topic:

| Content shape | Template | Why |
|---|---|---|
| N concepts grouped into 1–6 themed bands, each card needs a small diagram | `concept-grid` | Sectioned cards with visual blocks; 3×N grid — pick N ≡ 0 (mod 3) |
| Flat list of numbered items where each needs a caption and a category | `technique-cards` | Dense numbered panels with captions; flat 3-col grid — pick N ≡ 0 (mod 3) |
| Odd count (7, 8, 10…), mixed item weights, or a hero figure wanted | `bento` | 3×4 = 12-cell dense grid; tile spans (w×h) must sum to exactly 12, 2–8 tiles |
| A binary stance, debate, or A-vs-B decision | `compare` | Two-column face-off with a verdict band |
| Items that must be ranked/graded into groups | `tier-table` | Graded rows of icon cells; built for S/A/B/C boards |
| A sequenced plan (phases over time) | `roadmap` | Phased timeline slide, landscape |
| A reference image the user wants matched | `custom` | Follow [`new-templates.md`](new-templates.md) — but map to an existing template first (see below) |

### Count arithmetic (hard, enforced by validate for bento)

Fixed grids punish wrong counts with empty cells — an unfinished-looking board:

- `concept-grid` / `technique-cards`: cards fill a 3-column grid. Use **6 or 9** cards
  (7 items? pad with a framing card — the thesis or the CTA — or switch to `bento`).
- `bento`: 3×4 grid, dense flow. Spans must cover all 12 cells: `four w:2 + four 1×1`,
  `one w2h2 + one w:2 + six 1×1`, `one w2h2 + two w:2 + four 1×1`, or `five w:2 + two 1×1`
  (order the tiles so wide tiles start rows; dense flow backfills the rest).
- `tier-table` ≤ 6 rows · `roadmap` 2–5 phases · `compare` 3–6 points per side.

### Visual × container fit

Visuals render into a fixed strip per template. Match shape to space:

| Visual | Needs | Safe in |
|---|---|---|
| `loop` | a square-ish area (ring + rim dots are height-bound) | any card ≥ ~130px tall strip |
| `hub` | width for spokes | wide cards (w:2 tiles, 3-col cards) |
| `bars` / `flow` row | width | wide cards; ≤ 3–4 nodes in narrow ones |
| `stack`, `dots`, `compare`, `iconrow` | compact | small cards and tiles |

### Punch checklist (score before delivering; target ≥ 8.5/10 overall)

1. Thesis readable in 3 seconds (title + hero) — ×2 weight
2. Diagrams encode meaning, not decoration — ×2
3. Ink-per-area density: no dead zones — ×2
4. Variety without noise (don't repeat one diagram type) 
5. Focal hierarchy (one accent, clear reading order)
6. Memorability: quotables in verdict/footer, numbers in visuals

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
