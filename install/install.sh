#!/usr/bin/env bash
# install/install.sh — copy the infographics skill into agent-harness skill dirs.
# Usage: bash install/install.sh [--project] [--list] [--all] [--dir path]
#
# Idempotent: overwrites skill files, never deletes an existing install.
# No sudo; installs only inside the user home / cwd / explicit --dir.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

USER_DIRS=("$HOME/.claude/skills" "$HOME/.opencode/skill" "$HOME/.config/opencode/skill")
USER_MARKERS=("$HOME/.claude" "$HOME/.opencode" "$HOME/.config/opencode")
PROJECT_DIRS=("$PWD/.claude/skills" "$PWD/.opencode/skill")
PROJECT_MARKERS=("$PWD/.claude" "$PWD/.opencode")

fail() { # machine-readable failure: one JSON line on stderr (SKILL.md protocol)
  printf '{"error": "%s", "stage": "install", "hint": "%s"}\n' "$1" "$2" >&2
  exit 1
}

usage() {
  echo "usage: bash install/install.sh [--project] [--list] [--all] [--dir path]"
}

is_detected() { # harness dir counts as detected when its root exists
  [ -d "$2" ] || [ -d "$1" ]
}

TARGETS=""

add_target() {
  TARGETS="$TARGETS
$1"
}

emit_targets() { # dedupe, drop empties
  printf '%s\n' "$TARGETS" | awk 'NF && !seen[$0]++'
}

install_to() {
  local dest="$1/infographics"
  mkdir -p "$dest"
  if command -v rsync >/dev/null 2>&1; then
    rsync -a --exclude .git --exclude node_modules --exclude out "$ROOT/" "$dest/"
  elif command -v tar >/dev/null 2>&1; then
    (cd "$ROOT" && tar -cf - \
      --exclude=./.git --exclude=.git \
      --exclude=./node_modules --exclude=node_modules \
      --exclude=./out --exclude=out .) | tar -C "$dest" -xf -
  else
    cp -R "$ROOT/." "$dest/"
  fi
  local abs
  abs="$(cd "$dest" && pwd)"
  echo "installed: $abs"
  echo "next: cd $abs && npm install   (puppeteer-core only; uses system Chrome)"
  echo "AGENTS.md snippet (for harnesses without skills support):"
  echo ""
  echo "## Skill: infographics"
  echo "When the user asks for an infographic, visual explainer, social graphic, poster or tier chart, read and follow $abs/SKILL.md"
  echo ""
}

MODE_LIST=0
MODE_ALL=0
MODE_PROJECT=0
CUSTOM_DIR=""

while [ $# -gt 0 ]; do
  case "$1" in
    --project) MODE_PROJECT=1 ;;
    --list) MODE_LIST=1 ;;
    --all) MODE_ALL=1 ;;
    --dir)
      [ $# -ge 2 ] || fail "--dir needs a path" "usage: bash install/install.sh --dir <path>"
      CUSTOM_DIR="$2"
      shift
      ;;
    -h|--help) usage; exit 0 ;;
    *) fail "unknown option $1" "usage: bash install/install.sh [--project] [--list] [--all] [--dir path]" ;;
  esac
  shift
done

show_dirs() { # $1 = dirs array name, $2 = markers array name
  local n i=0 d state marker
  eval "n=\${#$1[@]}"
  while [ "$i" -lt "$n" ]; do
    eval "d=\${$1[$i]}"
    eval "marker=\${$2[$i]}"
    if [ -f "$d/infographics/SKILL.md" ]; then
      state="installed"
    elif is_detected "$d" "$marker"; then
      state="detected (skill not installed)"
    else
      state="not detected"
    fi
    echo "  $state: $d"
    i=$((i + 1))
  done
}

if [ "$MODE_LIST" = 1 ]; then
  echo "harness skill dirs:"
  show_dirs USER_DIRS USER_MARKERS
  if [ "$MODE_PROJECT" = 1 ]; then
    echo "project skill dirs (cwd):"
    show_dirs PROJECT_DIRS PROJECT_MARKERS
  fi
  exit 0
fi

if [ -n "$CUSTOM_DIR" ]; then
  add_target "$CUSTOM_DIR"
else
  if [ "$MODE_ALL" = 1 ]; then
    for d in "${USER_DIRS[@]}"; do add_target "$d"; done
  else
    for i in 0 1 2; do
      if is_detected "${USER_DIRS[$i]}" "${USER_MARKERS[$i]}"; then
        add_target "${USER_DIRS[$i]}"
      fi
    done
  fi
  if [ "$MODE_PROJECT" = 1 ] || [ "$MODE_ALL" = 1 ]; then
    for d in "${PROJECT_DIRS[@]}"; do add_target "$d"; done
  fi
fi

FOUND_ANY=0
while IFS= read -r t; do
  [ -n "$t" ] || continue
  FOUND_ANY=1
  install_to "$t"
done < <(emit_targets)

if [ "$FOUND_ANY" = 0 ]; then
  fail "no harness skill dirs detected" "use --all to install everywhere, --project for this repo, or --dir <path>"
fi

exit 0
