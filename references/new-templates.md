# New templates

Protocol for authoring a **new template** from a reference screenshot — the `custom` path,
and how to contribute a template back. Run this only after confirming no existing template
fits (see step 2).

A template is exactly four files in `templates/<name>/`:

```
templates/<name>/
├── template.html   # scaffold with the two injection markers
├── template.css    # the design
├── template.js     # window.TPL.render — builds DOM from CONTENT
└── preview.png     # reference render, committed
```

Shared machinery lives in `templates/_base/`: [`tokens.css`](../templates/_base/tokens.css)
(palette + type tokens), [`visuals.mjs`](../templates/_base/visuals.mjs) (the 12 visual blocks),
[`icons.mjs`](../templates/_base/icons.mjs) (the icon set). Never copy them into your template —
link or let the bundle include them.

## 1. Extract the palette

```bash
node scripts/palette.mjs <reference.png>
```

Returns a palette object (`bg`, `surface`, `ink`, `muted`, `line`, `dark`, `accents`) usable
directly as `content.palette`. Keep the output verbatim in your example `content.json` so the
template's first render matches the reference's feel.

## 2. Map to the closest existing template first

Analyze the reference's **layout structure**: sections? cards? table? Then compare against
`concept-grid` (sectioned cards + small diagrams), `technique-cards` (numbered panels +
captions), `tier-table` (graded icon rows). **If the reference is ≥ ~80% similar to one of
them, stop here** — write a `content.json` against that template with the extracted palette.
A new template is for a genuinely new layout grammar, not a recolor.

## 3. Scaffold

Create the four files. `template.html` must be **exactly** this skeleton — both injection
markers verbatim, on their own lines, each appearing once:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>NAME</title>
  <link rel="stylesheet" href="../_base/tokens.css">
  <link rel="stylesheet" href="../_base/base.css">
  <link rel="stylesheet" href="template.css">
</head>
<body>
  <div id="canvas"></div>
  <script>window.__CONTENT__=/*__CONTENT__*/null;</script>
  <script>/*__BUNDLE__*/</script>
</body>
</html>
```

This is the exact contract skeleton — copy it verbatim. `render.mjs` splices your content in
and screenshots the page: it replaces `/*__CONTENT__*/null` with the parsed `content.json`
object, and `/*__BUNDLE__*/` with the inlined runtime (icons + visuals + your `template.js` +
`boot.mjs`, in that order) — inlining is what makes the page work over `file://`. Typos in
either marker mean content stays `null` (blank canvas) or the runtime never loads. The exact
strings are `/*__CONTENT__*/null` and `/*__BUNDLE__*/` — copy them, don't retype.
`boot.mjs` applies palette/size and then calls `window.TPL.render(root, content)` — your
`template.js` only has to define `window.TPL`.

`template.js` defines the render entry point:

```js
/* template.js — the design logic. Synchronous, no modules, no fetch. */
window.TPL = {
  render(content) {
    const root = document.getElementById("canvas");
    root.dataset.palette = content.palette || "cream";
    // Build DOM from CONTENT here:
    //   esc() everything you interpolate (window.esc comes with the bundle)
    //   window.icon(name) for icons, window.VISUALS[type](visual) for blocks
  },
};
```

**Hard constraints:**

- **`data-text` everywhere.** Every element that renders content text gets `data-text` —
  the overflow checker measures these nodes.
- **`data-path` on text nodes.** Dotted JSON path (e.g. `sections.0.cards.1.title`) so
  overflow reports point straight at the field to shorten.
- **`esc()` all text.** Content is untrusted input; never interpolate it raw into `innerHTML`.
- **No `fetch`, no modules, no async.** The bundle is inlined as classic script; rendering
  must be synchronous from `window.TPL.render(CONTENT)`.
- **Sizes and colors from tokens.** `var(--r-card)`, `var(--r-sm)`, `var(--a1)`, `var(--ink)`,
  the 4/8 spacing scale — never hard-coded hex or px font sizes (see
  [`style-guide.md`](style-guide.md)).
- **Palettes via `data-palette`.** Support all three named palettes; style text with
  `var(--ink)`/`var(--muted)` so `slate` (dark theme) works.
- **Icons only from `window.ICONS`** — no emoji, no external icon fonts, no invented names.
- **Numbers/units in visual data** (`bars.note`, `dots.score`), not in free text.

## 4. Verify loop

With an example `content.json` in place, iterate — **max 3 rounds**, then stop and either
ship or simplify the design:

```bash
node scripts/render.mjs content.json -o out.png
node scripts/overflow-check.mjs content.json
```

Each round: render → overflow-check (exit 0 required) → view `out.png` against the reference
screenshot → adjust `template.css` (design) or `content.json` (text). Fix overflow by
shortening content, never by shrinking fonts. Render at least twice — once with the
`cream` palette and once with `slate` — before calling the template done; dark-theme text
bugs hide otherwise.

## 5. Contribute back

**File layout checklist** (the 4 files, plus the schema touch):

- [ ] `templates/<name>/template.html` — both markers verbatim
- [ ] `templates/<name>/template.css` — tokens only, no hard-coded colors
- [ ] `templates/<name>/template.js` — `window.TPL.render`, `data-text` + `data-path` on all text
- [ ] `templates/<name>/preview.png` — render of the example spec
- [ ] `schema/content-spec.schema.json` — extend the `template` enum with the new name
- [ ] `README.md` template table + this file's examples updated if the template introduces a new visual pattern

**PR checklist:**

- [ ] `node --check` passes on every `.mjs`/`.js` you touched
- [ ] Example `content.json` validates (`node scripts/validate.mjs`) and overflow-checks clean
- [ ] Renders at 1080×1350 and one alternate size (e.g. 1200×630) without layout breaks
- [ ] Renders correctly on `cream` and `slate`
- [ ] `preview.png` committed and matches the latest render
- [ ] Follows [`style-guide.md`](style-guide.md) — ≤ 2 accents per card, mono microcopy, no emoji icons
