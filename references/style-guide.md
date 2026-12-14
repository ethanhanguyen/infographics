# Style guide

The design language the templates share. Read this when writing content that should look
premium, and when authoring or reviewing templates. Tokens live in
[`templates/_base/tokens.css`](../templates/_base/tokens.css).

## Foundations

- **Fonts.** Three faces, three jobs (see [Font roles](#font-roles)): Bricolage Grotesque
  (variable, 200–800) for display type only, Inter (variable, 100–900) for body, JetBrains
  Mono (variable, 100–800) for microcopy. All ship in `assets/fonts/` under the SIL Open
  Font License (`assets/fonts/OFL.txt`).
- **Radii and lines.** Radius rhythm: outer surfaces `--r-card: 18px`, inner elements
  `--r-sm: 10px`. Stroke rhythm: icons 2px, borders 1–1.5px. No shadow stacks; lines and
  fills do the separating.
- **Color.** Everything comes from the palette tokens (`--bg`, `--surface`, `--ink`,
  `--muted`, `--line`, `--dark`, `--a1`…`--a5`). No hard-coded hex in templates. See
  [`schema-guide.md` § Palettes](schema-guide.md#palettes) for the three palettes and the
  custom-object form.

## Font roles

| Role | Face | Token | Where it appears |
|---|---|---|---|
| Display | Bricolage Grotesque | `--font-display` | Titles ≥ 24px only: page titles, card titles, oversized grade letters |
| Body | Inter | `--font-sans` | Captions, labels, list text — anything small that must read fast |
| Microcopy | JetBrains Mono | `--font-mono` | Tags, kickers, footers, axis labels, chiplets |

Bricolage is the voice, Inter is the workhorse. If a string renders under ~24px it is not
display type — keep Inter on it so small sizes stay legible.

## Typography scale

Set type in a small fixed scale; display sizes step up with tight tracking. Microcopy is
uppercase and mono; body/caption text is sentence case and never all-caps.

| Role | Size | Face | Treatment |
|---|---|---|---|
| Display title | 44–72 | Bricolage Grotesque | Weight 750+, tracking −0.03em; one `[[accent]]` span |
| Subtitle | 15–22 | JetBrains Mono | `--muted` |
| Section label | 15 | Inter | Uppercase, wide tracking, with tone dot |
| Kicker / tag / chip | 11–13.5 | JetBrains Mono | Uppercase, tracked |
| Card title | 21–26 | Bricolage Grotesque | Weight 750, tracking −0.03em |
| Caption | 12.5–15 | Inter | `--muted`, sentence case |
| Footer / microcopy | 12–13 | JetBrains Mono | Uppercase, tracked, `--muted` |

Body-text floor: never shrink a font to make overflow disappear — shorten the content instead.

## Spacing scale

Base 4/8, encoded as tokens: `--s1: 4px`, `--s2: 8px`, `--s3: 12px`, `--s4: 16px`,
`--s5: 24px`, `--s6: 32px`. Use the tokens, never bare px that a token could express
(±2px snap is fine for fit values like 34px). Card padding is a multiple of 8 (16 or 24
typical). Gutters between cards match card padding or step one level down. Generous
whitespace is the signature of these templates: when in doubt, remove an element or add
air — never tighten below 8px between unrelated elements.

## Accent discipline

- **≤ 2 accents per card.** One accent usually wins: a tag, a bar fill, a tone dot.
- **Dots and pills carry tone.** The tone system (1–5 → `a1`–`a5`) is how the page encodes
  categories; let the small marks do it, not background floods.
- **One accent word per title.** The `[[...]]` span exists so the title has exactly one
  highlighted moment. Two spans is already noise.
- **Numbers live in data, not prose.** Values belong in `bars.note`, `dots.score`,
  `loop.center.big` — where they render as figures, not as sentences.

## What makes these look premium

1. **Generous whitespace** — density comes from structure (grids, rows), not from tight padding.
2. **Mono microcopy** — small uppercase JetBrains Mono labels give the editorial, spec-sheet feel.
3. **One accent word per title** — the `[[span]]` pattern; consistent across every card.
4. **Consistent radius** — 18px outer surfaces, 10px inner elements, everywhere, no exceptions per template.
5. **Hairline borders + flat fills** — separation by 1–1.5px lines and tone fills, not shadows or gradients.
6. **Aligned grids** — cards snap to the same column rhythm; nothing floats freely.

## Visual punch criteria

The bar for "unforgettable but disciplined". Ten criteria; each with its test. `audit.mjs`
automates four of them (marked **auto**) — the rest need eyes (human or VLM) on the PNG.

1. **Focal scale jump.** One element wins the first glance; primary display type is ≥3× the
   body size around it (a 66px title over 13px microcopy is ~5×). *Test: look at the PNG for
   3 seconds — name the first thing you saw; it must be the intended subject.* — human/VLM
2. **Accent discipline.** ≤ 2 accent colors per card; one accent word per title.
   *Test: count colored elements per card.* — human/VLM
3. **3-second hierarchy + grayscale scan.** Title → section labels → card titles → data must
   read in order; convert the PNG to grayscale and confirm the order survives without hue.
   — human/VLM
4. **Margins.** Canvas side margin ≥ 6–8% of width (some boards waive lower by design via
   `data-margin-ratio`). *Test:* **auto** — `audit.mjs` `margin`.
5. **One visual anchor per card.** Exactly one diagram/visual per card.
   *Test:* **auto** — `audit.mjs` `anchor`.
6. **4/8px rhythm.** Every padding/gap comes from `--s1…--s6`; no magic px within ±2 of a
   token. *Test: grep the template CSS for bare px spacing values.* — human + grep
7. **Micro-signatures.** Small repeated details that reward a second look: mono uppercase
   microcopy, `•` prefixes, corner mark triangles, tone dots. *Test: same detail appears in
   the same role on every card.* — human/VLM
8. **Contrast.** Body/microcopy ≥ 4.5:1; display ≥24px bold may use 3:1.
   *Test:* **auto** — `audit.mjs` `contrast`.
9. **Stroke & optical craft.** Icons stroke 2, borders 1–1.5px; radius rhythm 18 outer /
   10 inner; neighboring mono rows share baselines; nothing drifts 1–2px off the grid.
   *Test:* `align` is **auto** (`audit.mjs`); the rest human/VLM.
10. **One deliberate delight.** Exactly one playful move per canvas — a hand-drawn dotted
    title underline, a tilted highlight sticker, an oversized cropped grade letter — while
    everything else stays disciplined. Two delights is a circus; zero is a spreadsheet.
    *Test: point at it; if you can't find it, it's missing; if you find two, cut one.* — human/VLM

## Anti-patterns

- **Rainbow palettes.** More than 2 accents in one card, or using all five tones in one
  section with no legend. Tone is a *system*; scattered accents are noise.
- **> ~90-character lines of body text.** Long captions wrap into gray slabs. Split or cut —
  the schema caps captions at 140 chars for a reason.
- **Emoji as icons.** Emoji are font-dependent, render inconsistently in headless Chrome, and
  break the stroke-icon language. Use `window.ICONS` names only.
- **Centered everything.** These layouts are left-aligned editorial grids. Centering titles,
  cards, and captions flattens hierarchy into symmetry soup.
- **Shrinking fonts to fit.** Overflow is a content problem; fix `content.json`.
- **Decorative gradients and drop shadows everywhere.** Flat + hairline is the house style.
- **Inventing icon names.** Unknown names silently render the generic `box` icon.
- **Hard-coding colors or sizes in a template.** Breaks palette switching and dark themes.
