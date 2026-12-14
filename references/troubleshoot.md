# Troubleshooting

Symptom → cause → fix. All scripts exit nonzero with machine-readable `{error, stage, hint}`;
the `hint` is usually the fix. If nothing here helps, open an issue with the failing
`content.json` and the exact command output.

| Symptom | Cause | Fix |
|---|---|---|
| `validate.mjs` exits 1 with `{field, error, fix}` lines | Spec violates the schema — char budget, wrong enum, missing required field | Read each line's `fix`, edit `content.json`, re-run until exit 0. Budgets are enforced, not advisory |
| `render.mjs`: "no browser found" | No Chrome/Chromium located | Run `node scripts/doctor.mjs`; install Chrome or point `CHROME_PATH` at the binary (e.g. `export CHROME_PATH=/usr/bin/chromium`) |
| `npm install` fails or downloads a browser | Node too old, or a global puppeteer setting tries to fetch Chromium | Use Node ≥ 18; the repo pins `puppeteer-core` precisely so no browser downloads |
| Text clipped at card edges; overflow-check exits 1 repeatedly | Text too long for the layout slot | Shorten the text at the reported `data-path` in `content.json`. Never edit CSS or shrink fonts. Re-check captions against the 140-char budget |
| Overflow "fixed" but next render clips elsewhere | One card got shorter, another grew (or palette/size changed wrap width) | Re-run overflow-check after **every** render — it is mandatory per render, not once per spec |
| Custom template renders a blank canvas | `/*__CONTENT__*/null` marker mistyped — content stayed `null` | Restore the exact string `/*__CONTENT__*/null` (own line, exactly once) in `template.html` |
| Custom template renders but with no styles/icons, or JS error about missing `TPL`/`VISUALS` | `/*__BUNDLE__*/` marker mistyped or moved — runtime never injected | Restore the exact string `/*__BUNDLE__*/` (own line, exactly once), before the `window.TPL.render(CONTENT)` call |
| Fonts render as fallback serif/system faces | `file://` load can't resolve font URLs — template or `_base` was moved, or base path differs from the repo layout | Keep the repo layout intact: `tokens.css` resolves fonts at `../../assets/fonts/` relative to its own location. If the browser blocks the file URL, check `node scripts/doctor.mjs` output and render from the repo checkout, not a copied-out template |
| Palette looks off / accents missing | Custom `palette` object uses wrong keys (e.g. `a1` instead of `accents`), or `#canvas`'s `data-palette` doesn't match | Use the schema keys: `bg, surface, ink, muted, line, dark, accents` (1–5 colors → tokens `a1`–`a5`). Verify `accents` has 1–5 entries |
| Dark theme (`slate`) shows dark text on dark background | Template hard-coded dark text colors instead of tokens | Style all text with `var(--ink)` / `var(--muted)`; on `slate`, `--ink` is light (`#f4f2e8` on `#16160f`) |
| Icons render as generic boxes | An icon name that doesn't exist in `window.ICONS` — the fallback is `box` | Use only names from [`schema-guide.md` § Icons](schema-guide.md#icons); if none fits, drop the icon |
| Validate passes but the wrong template's fields are ignored (e.g. `tiers` on `concept-grid`) | Fields are template-specific | `tiers` is `tier-table`-only; `sections`/`cards` are for `concept-grid`/`technique-cards`. Match fields to the chosen template |
| CI render differs from local (font metrics, wrapping, overflow flips) | Different Chrome version / platform fonts between machines | Pin the Chrome version used in CI, set `CHROME_PATH` explicitly, and rely on the committed fonts in `assets/fonts/` (they remove system-font variance). Trust overflow-check's exit code within a single environment rather than comparing PNG bytes across them |
| PNG size isn't what was requested | `size` out of schema range or omitted | `w` must be 320–4000, `h` 320–6000. For social formats use the [§ Sizes](schema-guide.md#sizes) table |
| Render is stale / doesn't reflect edited JSON | Reused an old `out.png` path or didn't re-run render after editing | The loop is render → overflow-check → view, every time; `content.json` edits do nothing until re-rendered |

## Quality gate (audit.mjs)

`node scripts/audit.mjs content.json` is the machine quality gate — run it after
every render (SKILL.md workflow step 6). Exit 0 prints `AUDIT OK: <n> elements
checked, 0 issues`; exit 1 prints one JSON issue per line
`{"check","path","detail","fix"}` plus a hint on stderr, and collects ALL issues
before exiting. `path` is the DOM path from `#canvas` to the offending element.

Deliberate exceptions (set on the element or any ancestor):
`data-overlap="ok"` waives collision, `data-bleed` waives containment,
`data-margin-ratio` on `#canvas` overrides the margin ratio,
`data-visual="none"` on a card allows zero visuals in that card.

| Check | Cause | Fix |
|---|---|---|
| `clip` | The `[data-text]` element's own box clips its content (`scrollWidth/Height` > `clientWidth/Height`) | Text too long for its slot — shorten it in `content.json`; never edit CSS |
| `outside` | Element bounding box crosses the `#canvas` edge (beyond ±1px) — canvas `overflow:hidden` would crop it | Shorten text or shrink/reposition the visual in `content.json` |
| `collision` | Two leaf text elements' rects intersect with overlap > 16px² | Template bug (bad spacing/positioning) — report it, or adjust content placement; if the overlap is intentional, set `data-overlap="ok"` on their shared container |
| `align` | Direct children of a `[data-align="row"]`/`[data-align="col"]` container differ by more than 2px in top/left | Template bug — fix the container's layout, or drop the `data-align` marker if alignment isn't required |
| `contain` | A `[data-text]` element escapes its `offsetParent`'s padding box (e.g. absolutely-positioned notes sticking out of a card) | Keep the text inside its container, or mark the deliberate escape with `data-bleed` on the element/ancestor |
| `contrast` | Text color vs its effective composited background is below WCAG 4.5:1 (3:1 allowed only for ≥24px bold) | Change the tone/label color via `palette` in `content.json`, or fix the container background in the template |
| `minfont` | Computed font-size below 11px on a text element | Raise the template's font token to ≥11px, or shorten the label so it fits at readable size |
| `margin` | `#canvas` `padding-left` is under 6% of canvas width | Increase canvas padding in the template, or set `data-margin-ratio` if the tight margin is intentional |
| `anchor` | A card container holds ≠1 `[data-visual]` element (0 without `data-visual="none"`, or ≥2) | Give each card exactly one visual, tag visual-free cards `data-visual="none"` — template-side fix |

## Golden drift

`tests/golden/<template>.png` + `tests/golden/hashes.json` are committed
perceptual baselines. `node scripts/golden.mjs check` re-renders every
`templates/<t>/example.json` at scale 1 in a temp dir, computes an 8×8
grayscale average-hash, and compares it to the baseline: hamming distance ≤ 6
passes; > 6 exits 1 with
`{"check":"golden","template":...,"distance":...,"hint":...}`.

Distance is a coarse guard: small text edits, sub-pixel wrapping or font
rounding stay under the threshold; layout shifts, palette changes or structural
template edits blow past it. On drift, diff `tests/golden/<template>.png`
against a fresh `out/` render of the same example to see what moved.

Accept procedure (only after confirming the change is intentional):

```bash
node scripts/golden.mjs accept   # re-renders baselines + hashes.json
git add tests/golden             # then commit together with the change
```

When NOT to accept: the drift appeared without a deliberate design change
(unrelated template edit, dependency bump, CI-only font difference), or the
new render itself fails overflow-check/audit. Accepting then would silently
bless a regression — fix the cause first and let `check` pass without
regenerating.
