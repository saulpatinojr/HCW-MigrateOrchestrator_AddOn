#!/usr/bin/env bash
# Check who built a new engine release before this repository takes it. core-update.yml runs this in both of its jobs:
# before the new engine's code runs for the first time, and again before the bump pull request is opened.
#
#   bash scripts/verify-engine-provenance.sh v0.5.0
#
# Why it exists: the hash in the lock file only proves that the file has not changed since the lock was written. It does
# not say who made the file. Build provenance does: it is a signed record, made by GitHub during the build, of which
# repository, which workflow file and which tag produced exactly these bytes. A file put on the release by any other
# route has no such record and is refused here.
#
# What it does, for the release tag it is given:
#   1. reads the engine's address and hash from the lock file in the current folder (just written by the bump);
#   2. downloads the two tarballs and the release's provenance file, and checks the hash;
#   3. runs `gh attestation verify`, which must find a valid signature made by UPSTREAM's own WORKFLOW, on this very
#      tag, on a GitHub-hosted runner (https://cli.github.com/manual/gh_attestation_verify).
# Exit 0 means all of that held. Exit 1 means it did not, or could not be checked: not being able to tell is a failure on
# purpose, so nothing is adopted. Exit 2 means the script was called wrongly.
#
# It needs no token and is given none: the release is public, and the signature comes from the provenance file.
# Releases before v0.4.4 have no provenance file, so they cannot be adopted through core-update.yml any more.
# Needs bash, curl, jq, openssl and gh, which GitHub's runners have.
set -euo pipefail

UPSTREAM=saulpatinojr/HCW-MigrateOrchestrator_App
WORKFLOW=.github/workflows/release-cli.yml

say_error() {
  if [ "${GITHUB_ACTIONS:-}" = "true" ]; then echo "::error::$*"; fi
  printf 'ERROR: %s\n' "$*" >&2
}
refuse() {
  say_error "the engine release ${TAG} is refused: $*. Nothing was adopted."
  exit 1
}

TAG="${1:-}"
if [ $# -ne 1 ] || ! [[ "$TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  say_error "usage: bash scripts/verify-engine-provenance.sh vMAJOR.MINOR.PATCH (got '${TAG}')"
  exit 2
fi
VERSION="${TAG#v}"
RELEASE="https://github.com/${UPSTREAM}/releases/download/${TAG}"
PROVENANCE="amo-${VERSION}.intoto.jsonl"

# The integrity npm wrote in package-lock.json for one tarball of this release: "sha512-<base64>".
locked() {
  jq -r --arg url "${RELEASE}/$1" '[.packages[] | select(.resolved == $url) | .integrity] | if length == 1 then .[0] else empty end' \
    package-lock.json 2>/dev/null | tr -d '\r' || true
}

dir="$(mktemp -d)"
trap 'rm -rf "$dir"' EXIT
fetch() {
  curl -fsSL --proto '=https' --proto-redir '=https' --retry 3 --max-time 120 -o "${dir}/$1" "${RELEASE}/$1" \
    || refuse "$1 could not be downloaded from the release"
}
verify() {
  # --cert-identity names the repository, the workflow file and the tag in one exact value.
  gh attestation verify "${dir}/$1" --repo "$UPSTREAM" --bundle "${dir}/${PROVENANCE}" \
    --cert-identity "https://github.com/${UPSTREAM}/${WORKFLOW}@refs/tags/${TAG}" --deny-self-hosted-runners \
    || refuse "$1 has no valid provenance from ${WORKFLOW} in ${UPSTREAM} for this tag"
  echo "ok: $1 was built by ${WORKFLOW} in ${UPSTREAM} for ${TAG}"
}

fetch "$PROVENANCE"
for package in migration-core migration-ui; do
  tarball="hybridcloudworks-${package}-${VERSION}.tgz"
  expected="$(locked "$tarball")"
  [[ "$expected" =~ ^sha512-[A-Za-z0-9+/]{86}==$ ]] || refuse "package-lock.json does not pin ${tarball} from this release exactly once, with a sha512"
  fetch "$tarball"
  actual="sha512-$(openssl dgst -sha512 -binary "${dir}/${tarball}" | openssl base64 -A)"
  [ "$actual" = "$expected" ] || refuse "${tarball} on the release is not the file package-lock.json pins"
  verify "$tarball"
done
