#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node src/render.mjs
node src/build.mjs
