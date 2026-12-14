#!/usr/bin/env bash
# tests/smoke.sh — doctor + render/validate/overflow/audit every template
# example, then a golden-hash drift check (if baselines exist).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

FAILS=0
SMOKE_OUT="$(mktemp -d "${TMPDIR:-/tmp}/infographics-smoke.XXXXXX")"
trap 'rm -rf "$SMOKE_OUT"' EXIT

if [ ! -d node_modules ]; then
  echo "smoke: installing deps (npm install --no-audit --no-fund)"
  npm install --no-audit --no-fund
fi

echo "== doctor =="
if node scripts/doctor.mjs; then
  echo "PASS doctor"
else
  echo "FAIL doctor (see [fail] lines above)"
  FAILS=$((FAILS + 1))
fi

echo "== templates =="
for dir in templates/*/; do
  name="$(basename "$dir")"
  [ "$name" = "_base" ] && continue
  [ -f "$dir/example.json" ] || continue

  if ! out="$(node scripts/validate.mjs "$dir/example.json" 2>&1)"; then
    echo "FAIL $name (validate)"
    printf '%s\n' "$out" | head -5
    FAILS=$((FAILS + 1))
    continue
  fi
  if ! out="$(node scripts/render.mjs "$dir/example.json" -o "$SMOKE_OUT/smoke-$name.png" --scale 1 2>&1)"; then
    echo "FAIL $name (render)"
    printf '%s\n' "$out" | head -5
    FAILS=$((FAILS + 1))
    continue
  fi
  if ! out="$(node scripts/overflow-check.mjs "$dir/example.json" --scale 1 2>&1)"; then
    echo "FAIL $name (overflow)"
    printf '%s\n' "$out" | head -20
    FAILS=$((FAILS + 1))
    continue
  fi
  if ! out="$(node scripts/audit.mjs "$dir/example.json" 2>&1)"; then
    echo "FAIL $name (audit)"
    printf '%s\n' "$out" | head -5
    FAILS=$((FAILS + 1))
    continue
  fi
  echo "PASS $name"
done

echo "== golden =="
if [ -f tests/golden/hashes.json ]; then
  if ! out="$(node scripts/golden.mjs check 2>&1)"; then
    echo "FAIL golden"
    printf '%s\n' "$out" | head -10
    FAILS=$((FAILS + 1))
  else
    echo "PASS golden"
  fi
else
  echo "SKIP golden (no tests/golden/hashes.json — generate with: node scripts/golden.mjs render)"
fi

if [ "$FAILS" -gt 0 ]; then
  echo "smoke: $FAILS failure(s)"
  exit 1
fi
echo "smoke: all pass"
