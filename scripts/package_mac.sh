#!/usr/bin/env bash
# Ad-hoc sign each .app that electron-builder wrote to dist/mac (Intel) and dist/mac-arm64 (Apple Silicon), then zip it.
# Apple Silicon refuses to run an unsigned app, and an ad-hoc signature (no Apple account needed) satisfies that.
# The result is still not notarized, so Gatekeeper asks the user to approve it once (see README).
# usage: scripts/package_mac.sh VERSION
set -euo pipefail
version="${1:?usage: package_mac.sh VERSION}"
shopt -s nullglob
n=0
for dir in dist/mac dist/mac-arm64; do
  apps=("$dir"/*.app)
  [ "${#apps[@]}" -eq 1 ] || continue
  app="${apps[0]}"
  case "$dir" in *-arm64) arch=arm64 ;; *) arch=x64 ;; esac
  codesign --force --deep --sign - "$app"
  codesign --verify --deep --strict "$app"
  ditto -c -k --keepParent "$app" "dist/RadioFoundry-Desktop-$version-mac-$arch.zip"
  echo "built dist/RadioFoundry-Desktop-$version-mac-$arch.zip"
  n=$((n + 1))
done
[ "$n" -gt 0 ] || { echo "error: no .app found in dist/mac or dist/mac-arm64" >&2; exit 1; }
