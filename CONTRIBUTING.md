# Contributing

Thanks for helping make infographics better. The project's core rule applies to contributions
too: **content lives in JSON, design lives in templates** — keep that split intact in any PR.

## Dev setup

- Node ≥ 18 (scripts use no flags newer than Node 18)
- A system Chrome/Chromium (rendering uses your browser, not a downloaded one)

```bash
git clone https://github.com/ethanhanguyen/infographics
cd infographics
npm install        # installs puppeteer-core only — no Chromium download
node scripts/doctor.mjs   # confirms the browser is reachable
```

## Repo layout

| Path | What it is |
|---|---|
| `SKILL.md` | The agent-facing skill definition — the workflow contract |
| `schema/content-spec.schema.json` | The content spec schema (single source of truth for fields) |
| `templates/_base/` | Shared machinery: `tokens.css` (palettes/type), `visuals.mjs` (9 visual blocks), `icons.mjs` (icon set) |
| `templates/<name>/` | One template = `template.html` + `template.css` + `template.js` + `preview.png` |
| `scripts/` | `validate.mjs`, `render.mjs`, `overflow-check.mjs`, `palette.mjs`, `doctor.mjs` |
| `references/` | Agent- and human-facing docs (`workflow.md`, `schema-guide.md`, `style-guide.md`, `new-templates.md`, `troubleshoot.md`) |
| `examples/` | Rendered preview PNGs used by the README |
| `assets/fonts/` | Inter + JetBrains Mono (SIL OFL, see `OFL.txt`) |
| `tests/` | Smoke and validation scripts |

## Add a template (the main contribution)

One template is exactly four files under `templates/<name>/`:

1. `template.html` — the scaffold with both injection markers verbatim
   (`/*__CONTENT__*/null` and `/*__BUNDLE__*/`) — copy the skeleton from
   [`references/new-templates.md`](references/new-templates.md), don't retype it
2. `template.css` — design, using tokens only (no hard-coded hex or px sizes)
3. `template.js` — `window.TPL.render(content)`, synchronous, `esc()` all text,
   `data-text` + `data-path` on every content text node
4. `preview.png` — a render of your example spec

Then extend the `template` enum in `schema/content-spec.schema.json` and add a row to the
README template table. Full protocol and constraints:
[`references/new-templates.md`](references/new-templates.md).

## Validation requirements

Before opening a PR, all of these must pass:

- `node --check` on every `.mjs`/`.js` file you touched
- `bash tests/smoke.sh` — the repo's smoke suite
- Example spec(s) validate: `node scripts/validate.mjs content.json` → exit 0
- Example spec(s) overflow-check clean: `node scripts/overflow-check.mjs content.json` → exit 0
- Render previews committed for any template/visual change (including a `slate` render —
  dark-theme regressions are the most common template bug)

## Commit style

Conventional Commits:

```
feat: add loop visual block
fix(templates): honor data-palette on custom canvas
docs: expand overflow-check section in workflow.md
chore: pin puppeteer-core to 24.x
```

Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`. Scope in parens when the change
is confined to one area (`templates`, `schema`, `scripts`, `references`).

## PR checklist

- [ ] Scope matches the commit message; no unrelated refactors
- [ ] `node --check` clean on touched JS
- [ ] `bash tests/smoke.sh` passes
- [ ] Specs validate and overflow-check clean
- [ ] Previews re-rendered and committed (cream + slate for template changes)
- [ ] Docs updated: `README.md` table, `references/schema-guide.md` (fields/icons/visuals), `SKILL.md` if the workflow changed
- [ ] No secrets, no new network calls at render time
- [ ] Follows [`references/style-guide.md`](references/style-guide.md) (≤ 2 accents per card, mono microcopy, no emoji icons)

## Reporting issues

Open a GitHub issue with: the failing `content.json`, the exact command, the full output
(including the `{error, stage, hint}` object), and your Node/Chrome versions. Security
issues: see [SECURITY.md](SECURITY.md) — please don't open a public issue for those.
