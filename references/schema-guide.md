# Schema guide

Field-by-field reference for `content.json`, validated against
[`schema/content-spec.schema.json`](../schema/content-spec.schema.json).

The split is the product: **content lives only in `content.json`, design lives only in
templates**. Every field below is enforced by `node scripts/validate.mjs content.json` —
the char budgets are hard limits, not advice.

```bash
node scripts/validate.mjs content.json   # repeat until exit 0
```

On failure, each error line carries `{field, error, fix}`. Read the `fix`, edit the JSON, re-run.

---

## Top-level fields

| Field | Type | Required | Limits | Notes |
|---|---|---|---|---|
| `template` | string | **yes** | — | `concept-grid` \| `technique-cards` \| `tier-table` \| `bento` \| `compare` \| `roadmap` \| `custom` |
| `size` | object | no | `w` 320–4000, `h` 320–6000 | Canvas px. See [§Sizes](#sizes) |
| `palette` | string or object | no | — | `cream` \| `paper` \| `slate`, or a custom object. See [§Palettes](#palettes) |
| `header` | object | **yes** | — | See [§Header](#header) |
| `sections` | array | no | 1–6 items | Used by `concept-grid` and `technique-cards`. See [§Sections & cards](#sections--cards) |
| `tiers` | array | no | ≤ 6 items | Used by `tier-table` only. See [§Tiers](#tiers-tier-table-only) |
| `tiles` | array | no | 2–8 items | Used by `bento` only. See [§Tiles](#tiles-bento-only) |
| `versus` | object | no | — | Used by `compare` only. See [§Versus](#versus-compare-only) |
| `phases` | array | no | 2–5 items | Used by `roadmap` only. See [§Phases](#phases-roadmap-only) |
| `footer` | object | no | — | `{ left, right }`. See [§Footer](#footer) |

`template` and `header` are the only required fields; everything else is optional and each
template decides what it uses. `"custom"` means the agent authors a template in a temp dir
following [`new-templates.md`](new-templates.md).

## Header

| Field | Type | Max | Notes |
|---|---|---|---|
| `title` | string | 60 | Required. Use `[[text]]` to accent a span, e.g. `"AI Engineering in [[9 concepts]]"` |
| `subtitle` | string | 90 | One supporting line under the title |
| `chip` | string | 30 | Optional small pill top-right, e.g. your handle |
| `legend` | array | ≤ 4 items | Each item `{ label (≤ 24), tone (1–5) }` — a tone key for the card's visual language |

Accent rule: at most one `[[...]]` span per title. The span is the accent word; everything
else stays ink.

## Sections & cards

Used by `concept-grid` and `technique-cards`. One section = one labeled band of cards.

| Field | Applies to | Type | Max | Notes |
|---|---|---|---|---|
| `sections[].label` | both | string | 20 | Section band label, e.g. `KNOWLEDGE` (uppercase reads best) |
| `sections[].kicker` | both | string | 36 | Mono text after the label dot |
| `sections[].tone` | both | int | 1–5 | Accent for the label dot and card tags |
| `sections[].cards` | both | array | 1–12 | The cards |
| `card.num` | both | string | 4 | Corner index, e.g. `01` |
| `card.title` | both | string | 28 | Required |
| `card.tag` | both | string | 32 | Mono accent line under the title |
| `card.chip` | technique-cards | string | 12 | Right-aligned category pill |
| `card.foot` | both | string | 28 | Card footer, e.g. `PICK / ORDER` |
| `card.caption` | technique-cards | string | 140 | Bottom caption sentence |
| `card.visual` | both | object | — | `{ type: "...", ... }`. See [§Visual blocks](#visual-blocks) |

## Visual blocks

Every visual block is rendered by `templates/_base/visuals.mjs` (`window.VISUALS[type](v)` —
see [`../templates/_base/visuals.mjs`](../templates/_base/visuals.mjs)). There are **twelve types**:
`stack`, `scatter`, `flow`, `hub`, `loop`, `bars`, `dots`, `compare`, `iconrow`, `timeline`,
`vs`, `quadrant`.

Rule of thumb: numbers and units belong in visual data (`bars` `note`, `dots` `score`),
not in free text.

### `stack`

Ordered pills — good for pipelines, option lists, layer stacks.

| Field | Type | Notes |
|---|---|---|
| `items` | array of string \| `{label, tone}` | Each item becomes a pill |
| `tone` | int 1–5 | Default tone for items without their own |
| `note` | string | Small caption under the stack |

```json
{ "type": "stack",
  "items": [
    { "label": "retrieve", "tone": 1 },
    { "label": "rerank", "tone": 2 },
    { "label": "generate", "tone": 3 }
  ],
  "note": "the classic loop, in order" }
```

### `scatter`

Blobs + points on a percentage grid — clusters, embeddings, trade-off space.

| Field | Type | Notes |
|---|---|---|
| `groups` | array | Each: `{ tone, points, cx?, cy?, r? }` |
| `groups[].points` | array of `[x, y, core?]` | Percent coords; third value truthy marks a core point |
| `groups[].cx / cy / r` | number | Blob center + radius in % (defaults: 30 / 40 / 46) |
| `labels` | array of `{x, y, text}` | Free-floating labels in % coords |

```json
{ "type": "scatter",
  "groups": [
    { "tone": 1, "cx": 32, "cy": 38, "r": 40,
      "points": [[28, 34], [38, 30], [30, 44, true]] },
    { "tone": 3, "cx": 68, "cy": 62, "r": 34,
      "points": [[66, 58], [74, 66, true]] }
  ],
  "labels": [{ "x": 30, "y": 22, "text": "docs" },
             { "x": 70, "y": 80, "text": "code" }] }
```

### `flow`

Directional chain with arrows — process steps, request paths.

| Field | Type | Notes |
|---|---|---|
| `dir` | `"row"` \| `"col"` | Default `row` |
| `nodes` | array of string \| `{label, shape}` | Shape: `rect` \| `pill` \| `dark` \| `a1` \| `a2` (default `rect`) |

```json
{ "type": "flow", "dir": "row",
  "nodes": [
    { "label": "query", "shape": "pill" },
    { "label": "index", "shape": "dark" },
    { "label": "answer" }
  ] }
```

### `hub`

Center node with wired spokes — architecture maps, tool graphs.

| Field | Type | Notes |
|---|---|---|
| `center` | `{label}` | Falls back to the literal text `hub` if omitted |
| `spokes` | array | Each: `{ label, icon?, tone?, x, y }` — `x`/`y` are % coords |
| `wires` | boolean | Dashed wires are drawn by default; `false` turns them off |

```json
{ "type": "hub",
  "center": { "label": "agent" },
  "spokes": [
    { "label": "search", "icon": "search", "tone": 1, "x": 20, "y": 25 },
    { "label": "code",   "icon": "terminal", "tone": 2, "x": 80, "y": 25 },
    { "label": "files",  "icon": "file", "tone": 3, "x": 50, "y": 85 }
  ] }
```

### `loop`

Ring with placed steps and a center figure — iterations, feedback cycles.

| Field | Type | Notes |
|---|---|---|
| `steps` | array of `{label, x, y}` | % coords around the ring |
| `center` | `{big, small}` | Big figure + small caption, e.g. `{ "big": "×3", "small": "per task" }` |
| `ring` | number | Ring diameter as % of container (default 62) |

```json
{ "type": "loop",
  "steps": [
    { "label": "plan",  "x": 50, "y": 8 },
    { "label": "act",   "x": 92, "y": 50 },
    { "label": "check", "x": 50, "y": 92 }
  ],
  "center": { "big": "×3", "small": "per task" } }
```

### `bars`

Labeled horizontal bars — ranked comparisons, scores.

| Field | Type | Notes |
|---|---|---|
| `rows` | array | Each: `{ label, value, tone?, note? }` — `value` is 0–100, `note` is the printed value text |
| `highlight` | int | Row index rendered dark when the row has no `tone` of its own |
| `marker` | number | Vertical marker line at a % position |

```json
{ "type": "bars",
  "rows": [
    { "label": "rerank",   "value": 84, "note": "+12" },
    { "label": "hybrid",   "value": 71, "note": "+7" },
    { "label": "bigger k", "value": 44, "note": "+1" }
  ],
  "highlight": 0, "marker": 50 }
```

### `dots`

Dot grid of pass/fail/neutral cells — eval results, coverage, reliability.

| Field | Type | Notes |
|---|---|---|
| `cols` | int | Columns in the grid (default 8) |
| `total` | int | Cell count (default 24) |
| `pass` | int | Cells `0..pass-1` render as passing |
| `fail` | array of int | Indices that render as failing (overrides `pass`) |
| `tag` | string | Small label above the grid |
| `score` | string | Big figure beside the grid, e.g. `"79%"` |
| `sub` | string | Caption under `score` |

```json
{ "type": "dots", "cols": 8, "total": 24, "pass": 19,
  "fail": [4, 11, 17],
  "score": "79%", "sub": "recall@5" }
```

### `compare`

Check/cross rows — do's and don'ts, supports/doesn't.

| Field | Type | Notes |
|---|---|---|
| `items` | array | Each: `{ label, ok?, icon? }` — `ok: false` renders the cross badge; default is a check |

```json
{ "type": "compare",
  "items": [
    { "label": "cites sources", "ok": true,  "icon": "book" },
    { "label": "invents numbers", "ok": false }
  ] }
```

### `iconrow`

Icon + label pairs in a row — capability strips, prerequisites.

| Field | Type | Notes |
|---|---|---|
| `items` | array | Each: `{ icon, label }` — `icon` must be a name from [§Icons](#icons) |

```json
{ "type": "iconrow",
  "items": [
    { "icon": "database", "label": "vector DB" },
    { "icon": "bolt", "label": "fast" },
    { "icon": "shield", "label": "safe" }
  ] }
```

### `timeline`

Horizontal axis with evenly spaced milestone dots; labels alternate above/below the line —
phases, release steps, maturity ladders.

| Field | Type | Notes |
|---|---|---|
| `items` | array | 2–6 items, each `{ label, date?, sub?, tone? }` |
| `items[].label` | string ≤ 16 | Required |
| `items[].date` | string ≤ 10 | Mono caption above the label |
| `items[].sub` | string ≤ 14 | Mono caption under the label |
| `items[].tone` | int 1–5 | Dot fill |

```json
{ "type": "timeline",
  "items": [
    { "label": "Prototype", "date": "wk 1-2", "tone": 3 },
    { "label": "Pilot", "date": "wk 3-6", "tone": 4 },
    { "label": "Harden", "date": "wk 7-10", "tone": 2 },
    { "label": "Ship", "date": "wk 11+", "tone": 1 }
  ] }
```

### `vs`

Two mirrored columns around a center rule with a "VS" badge — head-to-head comparisons.

| Field | Type | Notes |
|---|---|---|
| `left` / `right` | object | Each: `{ title, tone?, points }` |
| `*.title` | string ≤ 16 | Required; tone underline under the title |
| `*.points` | array | 2–5 points, each `{ label, note? }` |
| `*.points[].label` | string ≤ 22 | Required |
| `*.points[].note` | string ≤ 14 | Mono value beside the label |

Left column reads right-aligned, right column left-aligned — the classic versus layout.

```json
{ "type": "vs",
  "left": { "title": "RAG", "tone": 3,
    "points": [{ "label": "fresh data", "note": "live" }, { "label": "no retraining" }] },
  "right": { "title": "SFT", "tone": 1,
    "points": [{ "label": "low latency", "note": "-40%" }, { "label": "needs GPUs" }] } }
```

### `quadrant`

2×2 grid with plotted dots — trade-off maps, positioning charts.

| Field | Type | Notes |
|---|---|---|
| `axes` | object | `{ x: {low, high}, y: {low, high} }` — labels ≤ 10 chars, drawn on the edges |
| `items` | array | 2–8 items, each `{ label, x, y, tone? }` |
| `items[].x / .y` | number 0–100 | Percent coords inside the plot |
| `items[].label` | string ≤ 18 | Mono label beside the dot |

```json
{ "type": "quadrant",
  "axes": { "x": { "low": "slow", "high": "fast" }, "y": { "low": "cheap", "high": "pricey" } },
  "items": [
    { "label": "rerank", "x": 72, "y": 30, "tone": 3 },
    { "label": "finetune", "x": 30, "y": 78, "tone": 1 }
  ] }
```

## Icons

Icons are hand-authored strokes in [`templates/_base/icons.mjs`](../templates/_base/icons.mjs)
(24×24, `stroke=currentColor`, `sw=2`, round caps/joins, `fill=none`). Icons must exist in
`window.ICONS` — **if none fits, drop the icon; never invent an icon name.** An unknown name
silently falls back to the generic `box` icon.

The complete list (43 names, exactly as in `icons.mjs`):

`database`, `cpu`, `network`, `box`, `lock`, `book`, `diamond`, `truck`, `award`, `tag`,
`layers`, `git`, `terminal`, `shield`, `check`, `x`, `gear`, `file`, `chat`, `search`,
`coin`, `key`, `server`, `bolt`, `eye`, `clock`, `sparkles`, `globe`, `users`, `wrench`,
`target`, `plug`, `flag`, `scale`, `route`, `brain`, `swaph`, `filter`, `grid`, `arrowup`,
`arrowright`, `flame`, `snowflake`

`check` and `x` are reserved by the `compare` block's badges but may also be used anywhere
else by name.

## Tiers (tier-table only)

| Field | Type | Max | Notes |
|---|---|---|---|
| `tiers[]` | array | 6 rows | One row per tier |
| `tier.grade` | string | 3 | e.g. `S`, `A+` |
| `tier.color` | string | — | Tier cell background, any CSS color |
| `tier.cells` | array | ≤ 6 | One cell per graded item |
| `cell.label` | string | 26 | Required |
| `cell.icon` | string | — | Name from [§Icons](#icons) |
| `cell.mark` | string | — | `up` \| `down` \| `left` \| `right` |
| `cell.checked` | boolean | — | Adds a check badge on the cell |

```json
{ "tiers": [
    { "grade": "S", "color": "#d9a441",
      "cells": [
        { "label": "rerank", "icon": "filter", "checked": true },
        { "label": "hybrid", "icon": "swaph", "mark": "up" }
      ] },
    { "grade": "B", "color": "#8a8878",
      "cells": [ { "label": "long prompts", "icon": "file" } ] }
  ] }
```

## Tiles (bento only)

Mixed-size tile dashboard on a 3×4 grid — one-screen status boards, metric summaries.
Grid flows dense: `w: 2` spans two columns, `h: 2` spans two rows. Tile spans **must cover
all 12 cells** (enforced by `validate.mjs`): with a spread of 1×1 / 2×1 / 1×2 / 2×2 tiles
the grid fills without holes (count spans: Σ w×h = 12).
Palette default `cream`, canvas 1080×1350.

| Field | Type | Max | Notes |
|---|---|---|---|
| `tiles[]` | array | 2–8 | One object per tile |
| `tile.w` / `tile.h` | int | 1–2 | Column / row span (default 1) |
| `tile.title` | string | 24 | Required |
| `tile.big` | string | 8 | Hero figure, e.g. `$4.12` — 44px display |
| `tile.bigSub` | string | 20 | Mono caption under `big` |
| `tile.tag` | string | 28 | Mono accent line under the title |
| `tile.visual` | object | — | `{ type: "...", ... }` — see [§Visual blocks](#visual-blocks) |
| `tile.foot` | string | 24 | Mono footer pinned to the tile bottom |

```json
{ "tiles": [
    { "w": 2, "title": "Token burn", "big": "$4.12", "bigSub": "per day · v13",
      "visual": { "type": "bars", "rows": [{ "label": "prompt", "value": 100, "tone": "dark" }] } },
    { "h": 2, "title": "Context load", "big": "8.2k", "bigSub": "of 128k",
      "visual": { "type": "stack", "items": [{ "label": "system", "tone": 1 }] } }
  ] }
```

## Versus (compare only)

Two-column face-off board — technology A vs B, approach vs approach.
Palette default `paper`, canvas 1080×1350.

| Field | Type | Max | Notes |
|---|---|---|---|
| `versus.left` / `versus.right` | object | — | Required. Each: `{ name, tone?, points }` |
| `*.name` | string | 16 | Required; 22px display + tone underline |
| `*.tone` | int | 1–5 | Underline color per side |
| `*.points` | array | 3–6 | Rows: label 15px/600 + mono note |
| `*.points[].label` | string | 22 | Required |
| `*.points[].note` | string | 14 | Mono value beside the label |
| `versus.verdict` | string | 60 | One-line take in the full-width dark band |

```json
{ "versus": {
    "left": { "name": "RAG", "tone": 3,
      "points": [{ "label": "fresh data", "note": "live" }] },
    "right": { "name": "Fine-tuning", "tone": 1,
      "points": [{ "label": "low latency", "note": "-40%" }] },
    "verdict": "RAG for knowledge, fine-tuning for behavior — ship both" } }
```

## Phases (roadmap only)

Phased timeline slide — prototype-to-production plans, launch plans.
Palette default `slate` (dark), landscape canvas 1920×1080. Phases plot on the big header
timeline AND render as one light card column each.

| Field | Type | Max | Notes |
|---|---|---|---|
| `phases[]` | array | 2–5 | One object per phase, in order |
| `phase.label` | string | 18 | Required; also the timeline milestone label |
| `phase.date` | string | 10 | Mono range, e.g. `wk 1-2` |
| `phase.tone` | int | 1–5 | Timeline dot + card top border |
| `phase.items` | array | ≤ 4 | Rows: icon + label |
| `phase.items[].label` | string | 22 | Required |
| `phase.items[].icon` | string | — | Name from [§Icons](#icons) |

```json
{ "phases": [
    { "label": "Prototype", "date": "wk 1-2", "tone": 3,
      "items": [{ "label": "prompt + vibe eval", "icon": "sparkles" }] },
    { "label": "Production", "date": "wk 11+", "tone": 1,
      "items": [{ "label": "evals in CI", "icon": "check" }] }
  ] }
```

## Sizes

| Format | `size` | Use for |
|---|---|---|
| Social post (default for X/LinkedIn-style cards) | `1080 × 1350` | Portrait feed posts |
| Square | `1080 × 1080` | Square feeds, avatars-adjacent cards |
| OG image | `1200 × 630` | Link previews |
| Slide | `1920 × 1080` | Deck inserts, screenshots |

`w` must be 320–4000, `h` must be 320–6000. Omit `size` when a template's built-in canvas
is what you want.

## Palettes

Three named palettes ship in [`templates/_base/tokens.css`](../templates/_base/tokens.css),
selected per render via the `palette` string. A template opts in through `data-palette` on
`#canvas`; tokens resolve to CSS variables (`--bg`, `--surface`, `--ink`, `--muted`,
`--line`, `--dark`, `--a1`…`--a5`).

| Token | cream | paper | slate |
|---|---|---|---|
| `bg` | `#f2f0e6` | `#edeae0` | `#16160f` |
| `surface` | `#fbfaf4` | `#ffffff` | `#f4f2e8` |
| `ink` | `#22211b` | `#17170f` | `#f4f2e8` |
| `muted` | `#8a8878` | `#6b6b60` | `#8f8d7f` |
| `line` | `#e3e0d2` | `#d8d8cc` | `#2e2e24` |
| `dark` | `#2a2a24` | `#1c1c14` | `#0e0e09` |
| `a1` | `#8b7fd4` violet | `#e6d98a` yellow tint | `#f26b5e` red |
| `a2` | `#e8845e` orange | `#cfe0b8` green tint | `#f2a65e` orange |
| `a3` | `#5b8a6b` green | `#d9d2f0` purple tint | `#e8d45e` yellow |
| `a4` | `#d9a441` amber | `#6b8f3c` green | `#9db95e` lime |
| `a5` | `#4a7a8c` teal | `#c0392b` red | `#7fb0a8` teal |

`slate` is a dark theme: `--ink` is light on a near-black `--bg`. Templates must style text
with `var(--ink)`/`var(--muted)`, never hard-coded dark gray, or dark palettes break.

**Custom palette object** — all keys are strings (CSS colors); `accents` is 1–5 colors that
fill the accent tokens `a1`–`a5`:

```json
{ "palette": {
    "bg": "#f5f1e8",
    "surface": "#ffffff",
    "ink": "#1a1a16",
    "muted": "#8a8578",
    "line": "#e2ddce",
    "dark": "#22221c",
    "accents": ["#7c5cff", "#ff8a5c"]
  } }
```

To build a palette from a reference image, run `node scripts/palette.mjs <reference.png>`
(see [`new-templates.md`](new-templates.md) step 1).

## Footer

| Field | Type | Max | Notes |
|---|---|---|---|
| `left` | string | 48 | Left footer text, e.g. source or series name |
| `right` | string | 32 | Right footer text, e.g. handle or page marker |

Keep the footer consistent across a series — it is part of the template's visual signature.
