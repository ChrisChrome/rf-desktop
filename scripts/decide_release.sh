#!/usr/bin/env bash
# Decide whether this run builds and whether it publishes a release.
#
# The release version is the short hash (7 chars) of the upstream RadioFoundry commit that was built. "Changed since the
# last release" means: no release with that tag exists yet in this repo.
#
# env in:  UPSTREAM_SHA  full commit hash of the upstream checkout
#          EVENT_NAME    github.event_name (schedule, workflow_dispatch, push, pull_request)
#          FORCE         "true" to release even when this upstream commit already has a release
#          RUN_NUMBER    github.run_number (used to make a unique tag when forcing)
#          GH_REPO       owner/name of this repo; GH_TOKEN for gh
# out:     short, version, release (true/false), build (true/false), as key=value lines on $GITHUB_OUTPUT (or stdout)
set -euo pipefail

: "${UPSTREAM_SHA:?}" "${EVENT_NAME:?}" "${RUN_NUMBER:?}" "${GH_REPO:?}"
FORCE="${FORCE:-false}"
short="${UPSTREAM_SHA:0:7}"

if ! tags="$(gh release list --repo "$GH_REPO" --limit 1000 --json tagName --jq '.[].tagName')"; then
  echo "error: could not list releases of $GH_REPO" >&2
  exit 1
fi

exists=false
if printf '%s\n' "$tags" | grep -qxF "$short"; then exists=true; fi

version="$short"
release=false
if [ "$EVENT_NAME" = "pull_request" ]; then
  release=false                                   # PRs build for checking only
elif [ "$exists" = false ]; then
  release=true                                    # upstream changed since the last release
elif [ "$FORCE" = "true" ]; then
  version="$short-r$RUN_NUMBER"                   # same upstream commit, rebuilt on purpose
  release=true
fi

# A scheduled run with nothing new has nothing to do; every other event still builds (to check the wrapper).
build=true
if [ "$EVENT_NAME" = "schedule" ] && [ "$release" = false ]; then build=false; fi

out="${GITHUB_OUTPUT:-/dev/stdout}"
{
  echo "short=$short"
  echo "version=$version"
  echo "release=$release"
  echo "build=$build"
} >> "$out"
echo "upstream $short: release=$release build=$build version=$version (release for this commit exists: $exists)" >&2
