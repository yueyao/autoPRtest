#!/usr/bin/env bash
set -euo pipefail

BASE_REF="${1:-origin/main}"
git diff --no-renames --name-only -z "$BASE_REF"...HEAD |
  while IFS= read -r -d '' file; do
    case "$file" in
      .github/*|eslint.config*|scripts/check-agent-diff.sh|tests/holdout/*|AGENTS.md)
        printf '%s\n' 'Guard failed: protected guardrails or holdout files were changed.' >&2
        exit 1
        ;;
    esac
  done

patch=$(git diff "$BASE_REF"...HEAD --unified=0)
added_lines=$(printf '%s\n' "$patch" | awk '/^diff --git / { hunk=0 } /^@@ / { hunk=1; next } hunk && /^\+/ { print substr($0, 2) }')
if printf '%s\n' "$added_lines" | grep -E 'eslint-disable|@ts-ignore|@ts-expect-error|test\.skip|describe\.skip|test\.only' >/dev/null; then
  printf '%s\n' 'Guard failed: added lines contain a forbidden suppression or test bypass.' >&2
  exit 1
fi

added_count=$(printf '%s\n' "$patch" | awk '/^diff --git / { hunk=0 } /^@@ / { hunk=1; next } hunk && /^\+/ { count++ } END { print count+0 }')
if (( added_count > 300 )); then
  printf 'Guard failed: %s added lines exceed the 300-line limit.\n' "$added_count" >&2
  exit 1
fi
printf 'Agent diff guard passed (%s added lines).\n' "$added_count"
