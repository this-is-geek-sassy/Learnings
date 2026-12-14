#!/usr/bin/env bash
# Start Lecturo: builds the frontend if needed, then serves everything on one port.
#   ./run.sh            -> http://127.0.0.1:8765
#   ./run.sh --no-open  -> don't open a browser
#   LECTURO_PORT=9000 ./run.sh
#   LECTURO_HOST=127.0.0.1 ./run.sh  -> only reachable from this machine
set -euo pipefail
cd "$(dirname "$0")"

PORT="${LECTURO_PORT:-8765}"
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0

# Rebuild the SPA when any frontend source is newer than the build.
if [ ! -f frontend/dist/index.html ] || [ -n "$(find frontend/src frontend/index.html -newer frontend/dist/index.html -print -quit)" ]; then
  echo "› Building frontend…"
  (cd frontend && { [ -d node_modules ] || corepack pnpm install; } && corepack pnpm build)
fi

if [ "${1:-}" != "--no-open" ]; then
  (sleep 1.5 && xdg-open "http://127.0.0.1:${PORT}" >/dev/null 2>&1 || true) &
fi

# Listen on all interfaces so other devices on the network can watch too.
# Use LECTURO_HOST=127.0.0.1 ./run.sh to keep it local to this machine.
HOST="${LECTURO_HOST:-0.0.0.0}"
echo "› Lecturo running at http://127.0.0.1:${PORT}  (Ctrl+C to stop)"
if [ "$HOST" = "0.0.0.0" ]; then
  for ip in $(hostname -I 2>/dev/null); do
    case "$ip" in 172.1[7-9].*|10.9.*|*:*) continue ;; esac  # skip docker bridges / IPv6
    echo "  on your network: http://${ip}:${PORT}"
  done
fi
exec uv run uvicorn backend.main:app --host "$HOST" --port "$PORT"
