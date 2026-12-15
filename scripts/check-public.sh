#!/bin/sh
# Fails when the repository would show planning material or internal notes in public.
# Runs first in `npm run verify`, so the pre-push hook and CI both enforce it.
# Planning files live in notes/ and NEXT.md, which .gitignore keeps off git.
# Words that must never appear in tracked files or commit subjects are listed one per line
# in notes/public-deny.txt (also gitignored), so this script itself names none of them.
# Without that file (a fresh CI clone) only the file-name and co-author checks run.
set -u
fail=0

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "check-public: not a git repository, skipped"
  exit 0
fi

files=$(git ls-files | grep -iE '(^|/)(notes/|NEXT\.md$|PRD\.md$|decisions\.md$|PITCH|IDEA-SCORE|submission[^/]*\.md$|\.claude/)|^(CLAUDE|AGENTS)\.md$' || true)
if [ -n "$files" ]; then
  echo "check-public: private files are tracked:"
  echo "$files" | sed 's/^/  /'
  fail=1
fi

deny=notes/public-deny.txt
hits=""
if [ -s "$deny" ]; then
  hits=$(git ls-files -z | xargs -0 grep -nIiF -f "$deny" -- 2>/dev/null || true)
fi
if [ -n "$hits" ]; then
  echo "check-public: internal references in tracked files:"
  echo "$hits" | sed 's/^/  /'
  fail=1
fi

if git rev-parse HEAD >/dev/null 2>&1; then
  msgs=$( ( [ -s "$deny" ] && git log --format='%h %s' | grep -iF -f "$deny"; \
    git log --format='%h %(trailers:key=Co-authored-by,valueonly,separator=%x2C )' | grep -iE ' .*(claude|codex|copilot|gpt|anthropic|openai)') || true)
  if [ -n "$msgs" ]; then
    echo "check-public: commit messages mention internal tooling:"
    echo "$msgs" | sed 's/^/  /'
    fail=1
  fi
fi

[ "$fail" = 0 ] && echo "check-public: clean"
exit "$fail"
