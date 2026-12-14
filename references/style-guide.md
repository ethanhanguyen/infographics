# Style guide

The design language the templates share. Read this when writing content that should look
premium, and when authoring or reviewing templates. Tokens live in
[`templates/_base/tokens.css`](../templates/_base/tokens.css).

## Foundations

- **Fonts.** Inter (variable, weights 100–900) for display and body; JetBrains Mono
  (variable, 100–800) for microcopy — tags, kickers, footers, axis labels. Both ship in
  `assets/fonts/` under the SIL Open Font License (`assets/fonts/OFL.txt`).
- **Radii and lines.** Card radius `--r-card: 18px`, small radius `--r-sm: 10px`, hairline
  borders `--bw: 1px`. No shadow stacks; lines and fills do the separating.
- **Color.** Everything comes from the palette tokens (`--bg`, `--surface`, `--ink`,
  `--muted`, `--line`, `--dark`, `--a1`…`--a5`). No hard-coded hex in templates. See
  [`schema-guide.md` § Palettes](schema-guide.md#palettes) for the three palettes and the
  custom-object form.

## Typography scale

Set type in a small fixed scale; sizes step by ~1.25×. Microcopy is uppercase, tracked, and
mono; body/caption text is sentence case and never all-caps.

| Role | Size | Face | Treatment |
|---|---|---|---|
| Display title | 56–72 | Inter | Tight tracking; one `[[accent]]` span |
| Subtitle | 18–22 | Inter | `--muted` |
| Section label | 13 | Inter | Uppercase, wide tracking, with tone dot |
| Kicker / tag / chip | 11–12 | JetBrains Mono | Uppercase, tracked |
| Card title | 20–24 | Inter | Semibold |
| Caption | 14–15 | Inter | `--muted`, sentence case |
| Footer / microcopy | 10–11 | JetBrains Mono | Uppercase, tracked, `--muted` |

Body-text floor: never shrink a font to make overflow disappear — shorten the content instead.

## Spacing scale

Base 4/8: `4, 8, 12, 16, 24, 32, 48, 64`. Card padding is a multiple of 8 (16 or 24 typical).
Gutters between cards match card padding or step one level down. Generous whitespace is the
signature of these templates: when in doubt, remove an element or add air — never tighten
below 8px between unrelated elements.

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
4. **Consistent radius** — 18px cards, 10px pills, everywhere, no exceptions per template.
5. **Hairline borders + flat fills** — separation by 1px lines and tone fills, not shadows or gradients.
6. **Aligned grids** — cards snap to the same column rhythm; nothing floats freely.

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
