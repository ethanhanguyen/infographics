# Security Policy

## Scope

infographics is a local rendering skill: JSON content spec in, PNG out, rendered by your own
system Chrome. There are no servers, no accounts, and **no network calls at render time by
design** — templates are inlined and rendered from local files over `file://`.

What's in scope:

- The render pipeline (`scripts/*.mjs`) — e.g. path traversal or injection via `content.json`
  into the rendered page
- Template sandboxing — untrusted `content.json` must not be able to execute arbitrary script
  beyond the renderer's own injection points
- The install script (`install/install.sh`)
- Supply-chain issues in the pinned dependencies (`puppeteer-core` and friends)

Out of scope: the security of your agent harness, your system Chrome installation, or any
optional art-generation endpoint you connect (vllm-omni / ComfyUI / Ollama are user-supplied
services outside this repo).

## Supply chain

- Dependencies are kept minimal and **pinned**; updates come as reviewed PRs, not floating ranges.
- The repo ships its own fonts (`assets/fonts/`, SIL OFL) rather than fetching webfonts at render time.
- Templates must not use `fetch`, modules, or async I/O (see `references/new-templates.md`) —
  treat template PRs that add network capability as security-relevant.

## Reporting a vulnerability

Use **GitHub Security Advisories** ("Report a vulnerability" on the repository's Security
tab) rather than a public issue, so details stay private until a fix ships.

Please include: affected script or template, a minimal `content.json` (or file) that
reproduces the issue, and the command line you ran.

## Response

This is a volunteer-maintained open-source project: reports are reviewed on a best-effort
basis with **no fixed SLA**. Accepted reports get a fix and a `CHANGELOG.md` entry; you'll be
credited in the release notes unless you prefer otherwise.
