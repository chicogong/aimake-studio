#!/bin/sh
# Vercel ignoreCommand helper for chicogong/aimake-studio.
# Exit 0 -> skip build; exit 1 -> proceed with build.
# Kept in a script because vercel.json enforces a 256-char limit on ignoreCommand.
set -eu

BASE="${VERCEL_GIT_PREVIOUS_SHA:-HEAD^}"

# Never skip when there is no previous commit to compare against (initial or shallow clone).
if ! git rev-parse --verify "$BASE" >/dev/null 2>&1; then
  exit 1
fi

git diff --quiet "$BASE" HEAD -- \
  src/analytics \
  src/marketplace \
  src/publisher \
  src/renderer \
  src/samples \
  src/sanitizer \
  src/schema \
  src/site \
  src/speech \
  src/studio/calm-ui \
  src/studio/creator-ledger.ts \
  src/studio/v3-flagship.ts \
  src/studio/v3-media-hub.ts \
  src/studio/work-rating.ts \
  src/studio/works-hub.ts \
  src/version.ts \
  src/wiki \
  src/workspace \
  src/cli.ts \
  templates \
  assets/brand \
  examples \
  package.json \
  pnpm-lock.yaml \
  tsconfig.json \
  vercel.json \
  scripts/vercel-ignore.sh
