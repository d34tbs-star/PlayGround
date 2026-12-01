#!/usr/bin/env bash
set -euo pipefail
PROJECT_DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
export PORT PROJECT_DIR

if [[ -f package.json && ! -d node_modules ]]; then
  /usr/bin/time -p npm install --no-audit --no-fund
fi
/usr/bin/time -p node scripts/build.mjs
/usr/bin/time -p node scripts/static-server.mjs
