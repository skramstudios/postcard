#!/usr/bin/env bash
# Postcard ops: build, run and test the demo app. Run `./ops.sh help`.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")"

export POSTCARD_PORT="${POSTCARD_PORT:-8780}"
export ZITADEL_PORT="${ZITADEL_PORT:-8781}"
URL="http://localhost:${POSTCARD_PORT}"

# SESSION_SECRET signs the session cookie. skram passes it from the vault (secrets: in its config);
# without skram, export it yourself. No script here writes it to a file or prints it.
require_session_secret() {
  if [ -z "${SESSION_SECRET:-}" ]; then
    echo "SESSION_SECRET is not set. With skram, list postcard/SESSION_SECRET under the project's secrets:" >&2
    echo "(see README); without it, export SESSION_SECRET=<any long random string> first." >&2
    exit 1
  fi
}

# Starts Postgres and Zitadel, then creates the OIDC app and the two travellers. Prints ZITADEL_CLIENT_ID=<id>.
bootstrap_identity() {
  docker compose up -d --wait --wait-timeout 240 postgres zitadel >&2
  # stdout is the one id line (captured here); the script's progress goes to stderr and shows as it happens.
  docker compose run --rm -T bootstrap | sed -n 's/^\(ZITADEL_CLIENT_ID=.*\)$/\1/p' | tail -n 1
}

wait_for_app() {
  local tries=60
  until curl -fs -o /dev/null "$URL/"; do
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
  stack-up) # Start the stack, set up sign-in, wait until the app answers.
    require_session_secret
    line="$(bootstrap_identity)"
    [ -n "$line" ] || { echo "Zitadel setup did not report a client id" >&2; exit 1; }
    export "$line"
    # Under skram this file is the lane's value store: later jobs on the lane receive ZITADEL_CLIENT_ID.
    if [ -n "${SKRAM_LANE_ENV:-}" ]; then echo "$line" >>"$SKRAM_LANE_ENV"; fi
    docker compose up -d --build web
    wait_for_app
    echo "Postcard is up at $URL"
    echo "Sign in with the demo user from bootstrap/demo-user.json."
    echo "$line"
    ;;
  stack-down) # Stop the stack and remove its containers and volumes.
    docker compose down --volumes --remove-orphans
    ;;
  test) # Unit tests, on this machine.
    pnpm install --frozen-lockfile
    pnpm test
    ;;
  e2e) # Playwright tests, on this machine, against a running stack. N/M runs shard N of M; other args go to Playwright.
    shift
    # ZITADEL_CLIENT_ID must be the running stack's (stack-up's lane value under skram); the run stops at once, saying so, if not.
    # A bare N/M first argument is one shard of M: ./ops.sh e2e 1/4
    if [[ "${1:-}" =~ ^[1-9][0-9]*/[1-9][0-9]*$ ]]; then
      set -- "--shard=$1" "${@:2}"
    fi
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
  stack-up    Start the stack, set up sign-in, wait until the app answers
  stack-down  Stop the stack and remove its containers and volumes
  test        Run the unit tests
  e2e [N/M]   Run the Playwright tests against the running stack; N/M runs shard N of M (1/4 to 4/4);
              other arguments go to Playwright (e2e --workers 4)
  status      Show what the stack is running
  help        Show this help

POSTCARD_PORT sets the app's port on this machine (default 8780); ZITADEL_PORT the sign-in's (default 8781).
stack-up needs SESSION_SECRET in the environment and prints ZITADEL_CLIENT_ID=<id>; under skram
it also leaves the id as a lane value, which e2e receives and checks against the running stack.
EOF
    ;;
  *)
    echo "Unknown command: $1 (try ./ops.sh help)" >&2
    exit 1
    ;;
esac
