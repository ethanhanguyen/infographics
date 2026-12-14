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
