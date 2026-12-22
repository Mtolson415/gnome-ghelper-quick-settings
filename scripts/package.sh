#!/usr/bin/env bash
# SPDX-License-Identifier: GPL-3.0-or-later
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
uuid="$(node -p "require('./metadata.json').uuid")"
mkdir -p dist
archive="dist/${uuid}.shell-extension.zip"
rm -f -- "$archive"
zip -q -j "$archive" metadata.json extension.js responsiveLayout.js LICENSE
unzip -t "$archive"
printf 'Built %s\n' "$archive"
