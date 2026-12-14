# infographics

**Deterministic, text-perfect infographics for AI agents. Any harness. No API keys.**

[![CI](https://img.shields.io/github/actions/workflow/status/ethanhanguyen/infographics/gallery.yml?label=CI)](https://github.com/ethanhanguyen/infographics/actions/workflows/gallery.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)](https://nodejs.org)
[![Agent Skill](https://img.shields.io/badge/agent_skill-agentskills.io_spec-8b7fd4)](https://agentskills.io)

<a href="examples/preview-concept-grid.png"><img src="examples/preview-concept-grid.png" alt="Infographic rendered end-to-end by the skill" width="100%"></a>

<p align="center"><sub><i>Rendered end-to-end by the skill from one prompt — content JSON + template, no design tool.</i></sub></p>

<!--  -->

An [Agent Skill](SKILL.md) that turns a topic prompt into a publication-ready infographic PNG.
Your agent fills a JSON **content spec**; this repo's **templates** own the design; rendering runs
through headless Chrome. The text is real text — pixel-exact, every render identical.

- **Text-perfect by construction** — text is rendered by a browser engine, never painted by a diffusion model.
- **Template-locked brand consistency** — every post from a template looks like its siblings.
- **Diffable, versioned content specs** — `content.json` is data: review it, edit it, re-render in seconds.
- **Uses the harness's own model** — zero API keys, zero model serving.
- **Agent QA loop** — validate and overflow checks emit machine-readable errors; visual critique is capped at 2 rounds.
- **2-minute time-to-first-PNG** — no GPU, no model download; the first run installs `puppeteer-core` only and uses your system Chrome.

## Why not just use an image model?

Diffusion models paint atmosphere. Infographics are layout graphics: dense small text, exact
numbers, aligned grids, repeated labels. Image models garble exactly those things — small type
becomes gibberish, numbers drift, columns wobble. Closed SaaS tools (Napkin, Gamma) produce
polished infographics but behind their own editor and accounts.

infographics keeps everything local and free. Content lives in JSON, design lives in templates,
and the PNG is rendered by the same engine that renders web pages — so the words are simply correct.

## Gallery

Real renders from the included templates — not mockups. Expand a cell to see the exact `content.json` each prompt produced.

<table>
  <tr>
    <td width="33%" align="center">
      <a href="examples/preview-concept-grid.png"><img src="examples/preview-concept-grid.png" width="300" alt="concept-grid template output"></a>
      <br><sub><b>concept-grid</b> — sectioned concept cards</sub><br>
      <sub>Prompt: <i>"Make an infographic: AI Engineering in 9 concepts"</i></sub><br>
      <details><summary><sub>view the exact content.json</sub></summary><pre>
{
  "template": "concept-grid",
  "palette": "cream",
  "header": { "title": "AI Engineering in [[9 concepts]]",
              "subtitle": "The model is one part. The work is everything around it." },
  "sections": [{ "label": "KNOWLEDGE", "tone": 1, "cards": [{
    "num": "01", "title": "Context engineering",
    "tag": "what the model sees", "foot": "PICK / ORDER",
    "visual": { "type": "stack", "items": [
      { "label": "instructions", "tone": 1 },
      { "label": "history", "tone": 3 },
      { "label": "docs", "tone": 2 }, … ] } }] …</pre>
      <sub>Full spec: <a href="templates/concept-grid/example.json">templates/concept-grid/example.json</a></sub></details>
    </td>
    <td width="33%" align="center">
      <a href="examples/preview-technique-cards.png"><img src="examples/preview-technique-cards.png" width="300" alt="technique-cards template output"></a>
      <br><sub><b>technique-cards</b> — dense numbered panels with captions</sub><br>
      <sub>Prompt: <i>"Turn these 15 fine-tuning techniques into a reference chart"</i></sub><br>
      <details><summary><sub>view the exact content.json</sub></summary><pre>
{
  "template": "technique-cards",
  "palette": "paper",
  "header": { "title": "15 [[LLM Fine-Tuning]] Techniques",
              "legend": [{ "label": "Frozen", "tone": 3 },
                         { "label": "Trainable", "tone": 2 }] },
  "sections": [{ "label": "PEFT", "tone": 1, "cards": [{
    "title": "LoRA", "chip": "PEFT",
    "visual": { "type": "flow", "dir": "col", "nodes": [
      { "label": "W (frozen) → B·A", "shape": "rect" },
      { "label": "merge → h", "shape": "pill" } ] },
    "caption": "Freezes W and learns a low-rank update BA; merges back in with zero added latency." } }] …</pre>
      <sub>Full spec: <a href="templates/technique-cards/example.json">templates/technique-cards/example.json</a></sub></details>
    </td>
    <td width="33%" align="center">
      <a href="examples/preview-tier-table.png"><img src="examples/preview-tier-table.png" width="300" alt="tier-table template output"></a>
      <br><sub><b>tier-table</b> — graded tier board (S/A/B/C)</sub><br>
      <sub>Prompt: <i>"Rank these moats S/A/B/C for an AI product"</i></sub><br>
      <details><summary><sub>view the exact content.json</sub></summary><pre>
{
  "template": "tier-table",
  "palette": "slate",
  "header": { "title": "What actually compounds",
              "subtitle": "Moat audit of an AI product" },
  "tiers": [{ "grade": "S", "color": "#F26B5E", "cells": [
      { "label": "Brand", "icon": "award", "mark": "up", "checked": true },
      { "label": "Distribution", "icon": "truck", "mark": "up" },
      { "label": "Proprietary data", "icon": "database", "mark": "up" },
      { "label": "Scarce assets", "icon": "diamond", "mark": "up" } ] }] …</pre>
      <sub>Full spec: <a href="templates/tier-table/example.json">templates/tier-table/example.json</a></sub></details>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="examples/preview-bento.png"><img src="examples/preview-bento.png" width="300" alt="bento template output"></a>
      <br><sub><b>bento</b> — mixed-tile metrics dashboard</sub><br>
      <sub>Prompt: <i>"Show our agent stack: tokens, cache, guardrails, evals"</i></sub><br>
      <details><summary><sub>view the exact content.json</sub></summary><pre>
{
  "template": "bento",
  "palette": "cream",
  "header": { "title": "The [[agent stack]], measured",
              "subtitle": "the whole stack on one screen" },
  "tiles": [{ "w": 2, "title": "Token burn", "big": "$4.12",
              "bigSub": "per day · v13",
              "visual": { "type": "bars", "rows": [
                { "label": "prompt", "value": 100, "tone": "dark" },
                { "label": "retrieve", "value": 32, "tone": "a1",
                  "note": "442ms" }, … ] } }, …</pre>
      <sub>Full spec: <a href="templates/bento/example.json">templates/bento/example.json</a></sub></details>
    </td>
    <td width="33%" align="center">
      <a href="examples/preview-compare.png"><img src="examples/preview-compare.png" width="300" alt="compare template output"></a>
      <br><sub><b>compare</b> — versus board with verdict</sub><br>
      <sub>Prompt: <i>"When do I reach for RAG vs fine-tuning?"</i></sub><br>
      <details><summary><sub>view the exact content.json</sub></summary><pre>
{
  "template": "compare",
  "palette": "paper",
  "header": { "title": "[[RAG]] vs [[Fine-tuning]]",
              "subtitle": "when to reach for which" },
  "versus": { "left": { "name": "RAG", "tone": 3, "points": [
                { "label": "fresh data", "note": "live" },
                { "label": "cheap to add", "note": "$" }, … ] }, …</pre>
      <sub>Full spec: <a href="templates/compare/example.json">templates/compare/example.json</a></sub></details>
    </td>
    <td width="33%" align="center">
      <a href="examples/preview-roadmap.png"><img src="examples/preview-roadmap.png" width="300" alt="roadmap template output"></a>
      <br><sub><b>roadmap</b> — phased timeline (slide format)</sub><br>
      <sub>Prompt: <i>"Plan our path from prototype to production"</i></sub><br>
      <details><summary><sub>view the exact content.json</sub></summary><pre>
{
  "template": "roadmap",
  "palette": "slate",
  "size": { "w": 1920, "h": 1080 },
  "header": { "title": "From [[prototype]] to [[production]]",
              "subtitle": "an 11-week path that survives contact with users" },
  "phases": [{ "label": "Prototype", "date": "wk 1-2", "tone": 3,
               "items": [{ "label": "prompt + vibe eval", "icon": "sparkles" }, … ] }, …</pre>
      <sub>Full spec: <a href="templates/roadmap/example.json">templates/roadmap/example.json</a></sub></details>
    </td>
  </tr>
</table>

## Install

**1. Claude Code (plugin)**

```
/plugin marketplace add ethanhanguyen/infographics
/plugin install infographics
```

**2. Skills CLI**

```bash
npx skills add ethanhanguyen/infographics
```

**3. Manual (any harness)**

```bash
git clone https://github.com/ethanhanguyen/infographics
cd infographics
bash install/install.sh   # auto-detects .claude/ and .opencode/ dirs
```

On the first render, run `npm install` inside the skill directory — it installs
`puppeteer-core` only (no Chromium download; rendering uses your system Chrome).

## 60-second quickstart

Open your agent inside any project and paste:

```text
Make an infographic: "AI Engineering in 9 concepts" style, topic: RAG in 5 concepts.
```

What the agent does (the workflow in [SKILL.md](SKILL.md)):

1. Picks the `concept-grid` template (sectioned cards, 3×N educational grid).
2. Creates `infographics/rag-in-5-concepts/` and writes `content.json` in it, per [references/schema-guide.md](references/schema-guide.md) — char budgets are enforced, not advisory.
3. `node scripts/validate.mjs infographics/rag-in-5-concepts/content.json` until it exits 0.
4. `node scripts/render.mjs infographics/rag-in-5-concepts/content.json`
5. `node scripts/overflow-check.mjs infographics/rag-in-5-concepts/content.json` — exit 1 means clipped text; the agent shortens the JSON and re-renders.
6. Visual QA against `templates/concept-grid/preview.png` (max 2 rounds), then hands you the PNG.

The result lands at `infographics/<slug>/render.png`, with `content.json` and the render report beside it — one folder per infographic, nothing scattered in your repo root. Want different words? Same spec, new copy, re-render costs seconds.

## Templates

| Template | Use for | Preview |
|---|---|---|
| `concept-grid` | Sectioned cards with small diagrams — 3×N educational grids | [`templates/concept-grid/preview.png`](templates/concept-grid/preview.png) |
| `technique-cards` | Dense numbered panels with captions — comparison / reference charts | [`templates/technique-cards/preview.png`](templates/technique-cards/preview.png) |
| `tier-table` | Graded rows of icon cells — S/A/B/C boards | [`templates/tier-table/preview.png`](templates/tier-table/preview.png) |
| `bento` | Mixed-size tile dashboard with a hero — 3×4 grid, spans sum to 12 | [`templates/bento/preview.png`](templates/bento/preview.png) |
| `compare` | Two-column face-off with a verdict band — binary A vs B | [`templates/compare/preview.png`](templates/compare/preview.png) |
| `roadmap` | Phased timeline slide — 2–5 phases, landscape | [`templates/roadmap/preview.png`](templates/roadmap/preview.png) |
| `custom` | A new style authored from your reference screenshot | [`references/new-templates.md`](references/new-templates.md) |

## How it works

```mermaid
flowchart LR
    A["content.json"] --> B["validate.mjs"]
    B --> C["render.mjs<br/>(puppeteer-core + system Chrome)"]
    C --> D["overflow-check.mjs"]
    D -- "clipped text" --> A
    D -- "clean" --> E["visual QA<br/>max 2 rounds"]
    E --> F["PNG"]
```

Templates are self-contained HTML/CSS/JS with two injection markers; `render.mjs` splices your
content in and screenshots the page at the requested size. Nothing calls the network at render time.

## The content spec

One JSON file describes the whole image: template, size, palette, header, sections/cards, footer.
Design decisions (spacing, type, layout) stay in the template, so a spec is portable, diffable,
and safe for an agent to regenerate. Field-by-field reference: [references/schema-guide.md](references/schema-guide.md).

```json
{
  "template": "concept-grid",
  "size": { "w": 1080, "h": 1350 },
  "palette": "cream",
  "header": {
    "title": "RAG in [[5 concepts]]",
    "subtitle": "What actually moves retrieval quality",
    "chip": "@yourhandle"
  },
  "sections": [
    {
      "label": "RETRIEVE",
      "kicker": "get the right context in",
      "tone": 1,
      "cards": [
        {
          "num": "01",
          "title": "Chunking",
          "tag": "structure beats size",
          "visual": {
            "type": "stack",
            "items": [
              { "label": "fixed 512", "tone": 1 },
              { "label": "semantic", "tone": 2 }
            ],
            "note": "start semantic, measure, then tune"
          }
        }
      ]
    }
  ],
  "footer": { "left": "infographics skill", "right": "v0.1" }
}
```

`[[5 concepts]]` marks the accent span inside the title. Everything else above is plain schema.

## Harness compatibility

| Harness | Status | Notes |
|---|---|---|
| Claude Code | ✅ Full | Plugin/marketplace install; can view images, so the visual QA loop runs |
| OpenCode | ✅ Full | Skills install via `install/install.sh`; image viewing supported |
| Codex | ⚠️ Works | File + shell is enough; QA loop relies on overflow exit codes if image viewing is unavailable |
| Cursor | ⚠️ Works | Point the agent at `SKILL.md`; image QA optional |
| Any file + shell agent | ✅/⚠️ | Needs file read/write, Node ≥ 18, system Chrome; vision optional |

## FAQ

**Do I need a GPU?** No. Rendering is HTML/CSS in headless Chrome on CPU. The only model involved
is the one already inside your agent harness.

**Do I need an API key?** No. There is no model serving and no external service. The scripts
(`validate.mjs`, `render.mjs`, `overflow-check.mjs`, `palette.mjs`, `doctor.mjs`) are plain Node.

**Can it match my brand?** Yes. Pass a custom `palette` object in the spec, or extract one from
your brand screenshot with `node scripts/palette.mjs reference.png`. For a distinctive layout,
author a template: [references/new-templates.md](references/new-templates.md).

**Why not diffusion?** Small text garbles — see [the section above](#why-not-just-use-an-image-model).
Diffusion remains useful for decorative spot art, which the optional art module covers
([references/workflow.md](references/workflow.md) § Art module), never for text-bearing surfaces.

**How do I add a template?** Follow [references/new-templates.md](references/new-templates.md):
extract a palette from a reference image, scaffold `template.html` + `template.css` +
`template.js`, run the verify loop, then open a PR with the four files.

## Roadmap

- [ ] More built-in templates (timeline, process, stat-row)
- [ ] Art module: optional spot illustrations via a user-supplied image endpoint (vllm-omni / ComfyUI / Ollama) — decorative only, never text-bearing. *Experimental.*
- [ ] Video export (Remotion) for animated variants
- [ ] Palette-extraction improvements (contrast checks, auto tone assignment)

## Contributing

PRs welcome — see [CONTRIBUTING.md](CONTRIBUTING.md). Templates, visual blocks, and docs are all
good first contributions. Bug reports: open an issue with the failing `content.json` attached.

## License

[MIT](LICENSE). Fonts under `assets/fonts/` ship under the SIL Open Font License (see `assets/fonts/OFL.txt`).

## Credits

Built by [SpeedAI LLC](https://github.com/ethanhanguyen). Icon set and templates are original work (MIT).

If this saved you an hour, a star helps other agents — and their humans — find it.
