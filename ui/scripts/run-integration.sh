#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# This executor uses mockingbird's file replacements without npm's build hooks.
node scripts/pack-i18n.mjs
# Ignore local uv projects/sources and PYTHONPATH; require the released wheel.
uv run --isolated --no-project --no-config \
  --default-index https://pypi.org/simple \
  --no-build-package mastodon-mock \
  --with-requirements integration/requirements.txt \
  python -I -X utf8 integration/run.py
