#!/usr/bin/env bash
# Run a command with a usable Playwright browser cache.
# Cursor sets PLAYWRIGHT_BROWSERS_PATH to a sandbox folder. That folder is
# missing when the command runs outside the sandbox, so Playwright exits
# before the test starts. Drop the variable and use the normal cache.

set -euo pipefail

browsers_path="${PLAYWRIGHT_BROWSERS_PATH:-}"
if [[ -n "$browsers_path" ]]; then
  shopt -s nullglob
  installed_chromium=("$browsers_path"/chromium*)
  installed_firefox=("$browsers_path"/firefox*)
  if [[ ${#installed_chromium[@]} -eq 0 || ${#installed_firefox[@]} -eq 0 ]]; then
    unset PLAYWRIGHT_BROWSERS_PATH
  fi
fi

exec "$@"
