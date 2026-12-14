# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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
