#!/usr/bin/env bash
# Maintainer only: refresh skills/ from the folder where the skills are edited, then review, commit and push.
#   ./update.sh <folder-with-the-skills>
set -euo pipefail
src=${1:?usage: ./update.sh <folder-with-the-skills>}
cd "$(dirname "$0")"
for s in pwa-frontend pocketbase-backend; do
  test -f "$src/$s/SKILL.md"
  mkdir -p "skills/$s"
  rsync -a --delete "$src/$s/" "skills/$s/"
done
git status --short
