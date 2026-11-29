#!/usr/bin/env bash
# Postcard ops: build, run and test the demo app. Run `./ops.sh help`.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")"

export POSTCARD_PORT="${POSTCARD_PORT:-8780}"
URL="http://localhost:${POSTCARD_PORT}"

wait_for_app() {
  local tries=60
  until curl -fsS -o /dev/null "$URL/"; do
    tries=$((tries - 1))
    if [ "$tries" -le 0 ]; then
      echo "Postcard did not answer at $URL" >&2
      docker compose logs --tail 40 web >&2 || true
      return 1
    fi
    sleep 1
  done
}

case "${1:-help}" in
  build) # Build the app image.
    docker compose build
    ;;
  stack-up) # Start the stack and wait until the app answers.
    docker compose up -d --build
    wait_for_app
    echo "Postcard is up at $URL"
    ;;
  stack-down) # Stop the stack and remove its containers and volumes.
    docker compose down --volumes --remove-orphans
    ;;
  test) # Unit tests, on this machine.
    pnpm install --frozen-lockfile
    pnpm test
    ;;
  e2e) # Playwright specs, on this machine, against a running stack. Extra args go to Playwright.
    shift
    pnpm install --frozen-lockfile
    pnpm exec playwright install chromium
    POSTCARD_URL="$URL" pnpm e2e "$@"
    ;;
  status) # What the stack is running (read-only).
    docker compose ps
    ;;
  help | -h | --help) # This text.
    cat <<'EOF'
Usage: ./ops.sh <target>

Targets:
  build       Build the app image
  stack-up    Start the stack and wait until the app answers
  stack-down  Stop the stack and remove its containers and volumes
  test        Run the unit tests
  e2e         Run the Playwright specs against the running stack
  status      Show what the stack is running
  help        Show this help

POSTCARD_PORT sets the port on this machine (default 8780).
EOF
    ;;
  *)
    echo "Unknown command: $1 (try ./ops.sh help)" >&2
    exit 1
    ;;
esac
