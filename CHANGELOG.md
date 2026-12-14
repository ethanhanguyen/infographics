# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0] - 2026-12-13

Quality gate + design polish + gallery.

### Added

- `audit.mjs` — machine quality gate rendered pages must pass: text clipping,
  out-of-canvas elements, element collisions, row/column alignment, contrast ≥4.5:1,
  minimum font size, canvas margin ratio, and one-visual-anchor-per-card. Waivers via
  `data-bleed` / `data-overlap="ok"` / `data-visual="none"` / `data-margin-ratio`.
- `golden.mjs` — perceptual-hash golden renders (`render` / `check` / `accept`) so
  visual drift fails CI and intentional changes are explicit.
- CI gate (`gallery.yml`): validate → render → overflow → audit → golden on every PR,
  plus automatic gallery-preview commit-back on main.
- Display typeface: Bricolage Grotesque (SIL OFL) as `--font-display`; spacing scale
  tokens `--s1…--s6`; refined borders/radius rhythm.
- Visual punch criteria codified in `references/style-guide.md` (automated checks marked).
- Three new templates: `bento` (mixed-tile metrics dashboard), `compare` (versus board
  with verdict band), `roadmap` (phased timeline, 1920×1080 slide format).
- Three new visual blocks: `timeline`, `vs`, `quadrant` (12 total).

### Fixed

- 73 audit violations across the three launch templates: muted/accent contrast on cream
  (38), tinted-chip pills, bar value notes clipped 41px, note/pill collision, loop-step
  seating, uneven grid rows, hub spoke overlaps.
- Roadmap phase columns: capped card height so 2-item phases don't float in dead space.

## [0.1.0] - 2026-12-13

Initial public release.

### Added

- Three built-in templates: `concept-grid` (sectioned cards with small diagrams),
  `technique-cards` (dense numbered panels with captions), `tier-table` (graded rows of icon cells)
- Nine visual blocks shared by all templates: `stack`, `scatter`, `flow`, `hub`, `loop`,
  `bars`, `dots`, `compare`, `iconrow`
- Agent skill definition (`SKILL.md`) implementing the fill → validate → render → check →
  deliver workflow, with a visual QA loop capped at 2 rounds
- Scripts: `validate.mjs` (schema + char-budget enforcement with `{field, error, fix}` errors),
  `render.mjs` (headless Chrome via `puppeteer-core`, no browser download), `overflow-check.mjs`
  (mandatory per-render clipped-text detection), `palette.mjs` (extract a palette object from a
  reference image), `doctor.mjs` (environment diagnostics)
- Content spec schema (`schema/content-spec.schema.json`) with three named palettes
  (`cream`, `paper`, `slate`) plus custom palette objects, and the `[[...]]` title accent syntax
- Install for Claude Code (plugin/marketplace), OpenCode, and generic harnesses
  (`install/install.sh`, auto-detects `.claude/` / `.opencode/`)
- Optional, experimental art module for spot illustrations via user-supplied image endpoints
  (vllm-omni / ComfyUI / Ollama) — decorative only, never text-bearing
- Bundled fonts: Inter + JetBrains Mono (SIL OFL)
