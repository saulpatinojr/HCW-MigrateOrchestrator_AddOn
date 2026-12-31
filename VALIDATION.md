# VALIDATION.md

Web-front edition (`saulpatinojr/HCW-MigrateOrchestrator_AddOn`, ADR-0028). Everything below distinguishes what was executed
from what was not. Engine, rule and UI validation lives upstream in `saulpatinojr/HCW-MigrateOrchestrator_App/VALIDATION.md`.

## The image scan lists findings that have no fix (2026-12-31)

No application code, pane, image or version changed: `publish-images.yml`, a new weekly workflow, `.trivyignore.yaml`,
the tests and the notes. "Here" is the owner's Windows computer, with no Docker running and no Trivy installed.
Nothing was logged in to, pushed, tagged or started.

| Check | Executed here | Result |
| --- | --- | --- |
| The published image `v0.4.1` (`sha256:5dfb05c07bab...`), its layers downloaded and read, not run; its Debian packages compared with Trivy's vulnerability database of 2026-12-31 | yes | 17 HIGH or CRITICAL findings with no fix; the same method on the three sibling images gives exactly what their own scans printed that day |
| Each reason in `.trivyignore.yaml` against that image's files | yes | as written in each entry |
| Node.js's own copy of SQLite (3.54.1) in that image: the 331 JavaScript files searched for `sqlite`, `localStorage` and `getBuiltinModule`, its environment for `NODE_OPTIONS` | yes | none found, so nothing loads it |
| `node --test tests/security/image-accepted-risk.test.mjs` (the entries, the two passes, and the summary step's script on made-up reports) | yes | all pass |
| Trivy itself with this register | **no**, not installed here | the next dry run of `publish-images.yml` on `main` is the first real one; its summary should say that every finding is accepted |
| `register-expiry.yml` on GitHub | **no** | its first Monday run after the merge; the same script runs in the three sibling add-ons |
| actionlint and zizmor on the workflows | **no**, not installed here | CI's lint steps run both |

## A new engine release is checked for who built it (2026-12-30)

No application code, pane, image, pin or version changed: `core-update.yml`, one new script, the tests and the notes.
"Here" is the owner's Windows computer (Git Bash, curl, the GitHub CLI 2.108.0). Nothing was logged in to, tagged or
started.

| Check | Executed here | Result |
| --- | --- | --- |
| `bash scripts/verify-engine-provenance.sh v0.5.0` against the real release this repository pins, with the GitHub CLI signed out | yes | exit 0: built by `release-cli.yml` in the App's repository for `v0.5.0` |
| The same `gh attestation verify` call on that real release with one byte added to the file, with a changed signature, with another tag, and with another workflow | yes | exit 1 each time |
| `node --test tests/security/verify-engine-provenance.test.mjs` (the script against a stand-in `curl` and `gh`, and where the workflow runs it) | yes | all pass |
| `node --test` on the three `core-update` test files | yes | 2 fail, also on an unchanged `main` on this computer (one needs the right to make a symbolic link) |
| actionlint and zizmor on the changed workflow | **no**, not installed here | CI's lint steps run both; this repository has no `.github/zizmor.yml`, so no ignore entry had to move |
| `core-update.yml` on GitHub with the new step | **no** | it only does this work when the App publishes a newer release; that run is the first real one |

## A release that is already published is not published again (2026-12-30)

No application code, pane, image or version changed: `publish-images.yml`, one new script, the tests and the notes.
"Here" is the owner's Windows computer (Git Bash, curl, jq, the GitHub CLI). Nothing was logged in to, pushed,
tagged or started.

| Check | Executed here | Result |
| --- | --- | --- |
| `IMAGE=docker.io/hybridcloudworks/img-mo-lab-addon bash scripts/refuse-published-tag.sh` against Docker Hub (a read without signing in) for `v0.4.0`, which exists | yes | exit 1, "this version is already published; nothing was changed" |
| The same for `v99.99.99`, which does not exist | yes | exit 0, "is not published yet" |
| `node --test tests/security/refuse-published-tag.test.mjs tests/security/publish-images-dry-run.test.mjs` (the script against a stand-in `curl`, the tag step against a stand-in `docker`, and the workflow's steps) | yes, Node.js 26.15.1 | 44 passed |
| `node --test "tests/**/*.test.mjs"` | yes, without `npm ci` | 302 passed, 26 failed; none of the failures is in a test of this change: they need `node_modules`, the right to make a symbolic link, or a Linux shell for the stand-in `docker` |
| `npm ci`, `npm test` in full, `npm run typecheck`, `npm run e2e` | **no** | no application code changed; the pull request's own jobs run them |
| `node scripts/check-docs-location.mjs` | yes | passes |
| The tags, releases, repository variables, tag ruleset and release runs of this repository, read from the GitHub API | yes | `DOCKERHUB_ENABLED` is `true`; no release holds a file a workflow attached; the release runs still inside GitHub's 30-day re-run window are listed in `CHANGELOG.md` and `README.md` |
| actionlint and zizmor on the changed workflow | **no**, not installed here | the `lint` job runs both (`build-test` in this repository's case holds the same steps); this repository has no `.github/zizmor.yml`, so no ignore entry names a line that moved |
| The image build, the scan, the push by digest, the attestation and the tag step on GitHub | **no** | nothing was started; the next dry run on `main` exercises the steps up to the scan, and the next version tag is the first real run of the push by digest and the tag step |
| "Re-run jobs" on an old release run | **no**, on purpose | it would publish; the older runs use the workflow as it was |

## Concurrency groups and time limits for the workflows (2026-12-30)

What changed: no application code, no image, no version. Each workflow has a `concurrency:` block (GitHub's rule that runs
sharing a group name go one at a time) and each job a `timeout-minutes:`; two test files gained four tests.

- **Environment:** the owner's Windows computer, Node 26.15.1, Python 3.15.2 with PyYAML 6.0.5, the GitHub CLI for reading
  run history. `npm ci` was not run, so there is no `node_modules`.
- **Executed:** every workflow file parsed as YAML, and each was checked for a `concurrency:` block and a `timeout-minutes:`
  on every job with `runs-on:`. Job durations of the last 30 runs of each workflow were read from the GitHub API to choose
  each limit (the pull request description lists them). The rulesets were read from the GitHub API: no job key or name
  changed, so the required checks are the same. `node --test` on the files under `tests/` (the `test:only` script without
  the built `apps/*/dist` tests): **265 pass, 26 fail** of 291. The 26 are the same ones, by name, that `origin/main` gives on this
  computer, which is Windows and has no `node_modules`. The four new tests pass.
  `node scripts/check-docs-location.mjs`: passes.
- **Not executed:** `npm ci`, `npm test` in full, `npm run typecheck`, `npm run e2e` and the image build, which the pull
  request's own jobs run. actionlint, zizmor and yamllint are not installed here; the `build-test` job runs actionlint and
  zizmor. No workflow ran with its new group or limit, because nothing was pushed.

## Release 0.4.0 prepared: the new HCW app look (2026-12-28)

What changed: only the version and the release notes. The version moves from 0.3.8 to 0.4.0 in the root and both workspace
`package.json` files, `package-lock.json` (its four `version` fields) and `repository.manifest.json`, and the Unreleased notes
become the dated 0.4.0 section of `CHANGELOG.md`. The upstream packages stay on `v0.4.4`, the newest release.

- **Environment:** Linux cloud session, Node 26.15.1, no Docker daemon.
- **Executed:** `npm ci`; `npm test` (**303 pass, 0 fail**); `npm run typecheck` (exit 0); `node scripts/check-docs-location.mjs`;
  `node scripts/check-release-version.mjs --rehearse` prints `release version consistent: 0.4.0, tag v0.4.0`.
- **Not executed:** `npm run e2e` and the image build, which the pull request's own jobs and the `publish-images.yml` dry run do.

## Documentation moved to the HCW documentation site (2026-12-21)

What changed: no code, no behaviour, no version. The long-form pages that were in `docs/` (site routes, lab-host
deployment, the Coder guided lab, the operations runbook, the threat model, the user guide, the output bundle, and the
`docs/README.md` and `docs/deployment/` index pages, which were folded into the site's index) are now at
https://docs.hybridcloudworks.com/addons/migrate-orchestrator/ (written in the website repository's
`docs/addons/migrate-orchestrator/`, in a website pull request of its own). `docs/whats-new-upstream.md` moved to
`UPSTREAM.md` and `docs/website-integration/integration-guide.md` to `INTEGRATION.md`, both at the root; `docs/api/openapi.yaml`
to `apps/lab-api/openapi.yaml`; the README screenshot to `.github/assets/`. The eight copies of shared decision records in
`docs/adr/` (and its README) are deleted, because the shared log on the site is the canonical copy; the two notes only this
edition's copy of ADR-0028 carried are kept, word for word, on the site's decision-records page for this edition. A new
check, `scripts/check-docs-location.mjs`, with `tests/end-to-end/docs-location.test.mjs`, refuses prose under `docs/`, any
`wiki/` folder and broken relative Markdown links.

- **Environment:** Linux cloud session, Node 26.15.0, no Docker daemon.
- **Executed:** `npm ci` (`found 0 vulnerabilities`); `npm test` — **301 pass, 0 fail** (295 before, plus the six new
  docs-location tests); `npm run typecheck` (exit 0); `node scripts/check-docs-location.mjs` prints
  `docs location: no documentation under docs/, no wiki/ folder, every relative Markdown link resolves`. The website's own
  drift script, run locally against the moved guide (`node scripts/addons/check-guide-drift.mjs --guide INTEGRATION.md
  --id migration` with the website's catalogue and `group_vars/all.yml`), prints `in step: 13 fields compared`, and the
  reusable workflow at the commit `guide-drift.yml` pins accepts the `guide-path` input (read with `gh api` from that
  commit).
- **Not executed:** `npm run e2e` (no pane or API code changed; only a comment in `apps/lab-api/src/config.ts`); the
  `guide-drift.yml` run itself, which happens on the pull request.

## Release 0.3.8 prepared: lab image on Node 26.15.1 for CVE-2026-143945 (2026-12-19)

What changed: only the version and the release notes. The base move itself (`node:26-trixie-slim@sha256:733cc443…`,
Node 26.15.1) merged on 2026-12-18 and is recorded in `CHANGELOG.md`. This change moves the version from 0.3.7 to 0.3.8
in the root and both workspace `package.json` files, `package-lock.json` (its four `version` fields) and
`repository.manifest.json`, folds the Unreleased notes into a dated `CHANGELOG.md` section for 0.3.8, names `v0.3.8` in
`docs/deployment/lab-host.md`, and adds an entry to `docs/whats-new-upstream.md` (with its table's upstream `main` row
re-read). The upstream packages are untouched (`v0.4.3`, still the newest release).

- **Environment:** Linux cloud session, Node 26.15.0 and npm 11.21.3, no Docker daemon. `engines.node` is `>=26`, so
  26.15.0 is accepted; the image itself runs Node 26.15.1 from its base.
- **Executed:** `npm ci` (both upstream tarballs accepted against the lock's hashes; `found 0 vulnerabilities`);
  `npm test` — **295 pass, 0 fail**; `npm run typecheck` (exit 0); `node scripts/check-release-version.mjs` prints
  `release version consistent: 0.3.8`; with `--rehearse --ancestor-of origin/main` and with `--tag v0.3.8` it prints
  `release version consistent: 0.3.8, tag v0.3.8`. The rehearsal ran on the working tree before the commit, while
  `HEAD` was still `origin/main`. `git ls-remote --tags origin` shows no `v0.3.8` yet.
- **Checked, read-only:** upstream `git ls-remote --tags` shows `v0.4.3` as the newest tag; upstream `main` is `e82f402`.
- **Not executed:** a local image build (no Docker daemon; the `publish-images.yml` dry run on the merged commit builds,
  checks and scans it); a Docker Scout scan of the new image (the website's weekly check does that once the lab host
  runs `v0.3.8`); `npm run e2e` locally (no pane or API code changed; CI's `e2e` job runs it).

## Unfixable base-image findings kept out of reach (2026-12-18)

What changed: a new step in `publish-images.yml`'s `build-scan-publish` job (the only job that builds the lab image; it
runs on every manual dry run and every `v*` tag) runs `CHECK_PULL_NEVER=1 bash scripts/ci/check_unfixed_base_findings.sh
"${IMAGE}:scan"` after the edition boundary step and before the Trivy scan. The script is the same file, byte for byte,
as in the upstream appliance repository and `HCW-NetworkEyes_App`. It starts the image once, with
`docker run --rm --network none --cap-drop ALL --security-opt no-new-privileges --entrypoint sh` (and `--pull never`,
because `CHECK_PULL_NEVER=1`: the `:scan` tag is local and nothing may be pulled in its place). A short script inside
prints one line per check and a last `PROBES-DONE`, and the image fails if the `sqlite3` program is on the `PATH` or its
package is installed (CVE-2026-119586, `libsqlite3-0`), if `dpkg-source` is or `dpkg-dev` is installed (CVE-2026-91094,
`dpkg`), or if `locale -a` lists, or `LANG`, `LC_ALL` or `LC_CTYPE` names, a yi_US, CP1255 or CP1258 locale
(CVE-2026-146838, glibc). A check that cannot run (no `dpkg-query`, `locale` or `grep`), a docker failure (a missing
image, a container stopped part-way), a missing answer and a missing `PROBES-DONE` fail too; no image is exit 2, and an
argument that is empty or starts with `-` is refused with exit 2 before docker runs. Debian will not fix these three in
Debian 13, and the Trivy step (`ignore-unfixed: true`) never shows them. No job name, Dockerfile line or dependency
changed.

- **Facts read from the base, without running it:** the base pinned in `Dockerfile.lab` (`node:26-trixie-slim@sha256:d1bc497d…`,
  the linux/amd64 manifest `sha256:162e49f4…`, Node 26.15.0, built 2026-12-09 on `debian:trixie-slim`) was fetched layer
  by layer from `mirror.gcr.io` (Docker Hub refused with its pull limit); every layer's sha256 matched the manifest, and
  the layers were only listed with `tar -tvzf`, never unpacked or run. It has `libsqlite3-0`, `dpkg`, `libc6` and
  `libc-bin` installed, and no `sqlite3` program, no `dpkg-dev` and no `dpkg-source`; its only compiled locale is
  `C.utf8`, with no `locale-archive` and no `/usr/share/i18n` to build another from. Trivy 0.69.3 (`--image-src remote`,
  offline database) on that manifest lists all three CVEs as HIGH, status `affected`. The final stage only runs
  `apt-get upgrade` (which never installs a new package) and copies the built app, so the three findings are present and
  out of reach today, and the check passes on day one.
- **Environment:** Linux cloud session, Node 26.15.0 and npm 11.21.3.
- **Executed:** `npm ci`; `npm test` — **295 pass, 0 fail** (271 before this change; 24 tests are in
  `tests/security/unfixed-base-findings.test.mjs`); `actionlint` 1.7.12 with `shellcheck` 0.12.0 on the `PATH`, on every
  workflow: no finding; `zizmor` 1.31.1 `--offline` on `.github/workflows`: no finding (1 ignored, 30 suppressed, as
  before); `bash -n` and `shellcheck` on the script: no finding.
- **How the test proves it bites:** the script is run with bash against a stand-in `docker` that plays an image whose
  `PATH` holds only what each case puts there. A clean image passes, and so does a package left only as config files.
  The `sqlite3` program or package, `dpkg-source` or the `dpkg-dev` package (installed or only unpacked), a yi_US or
  CP1258 locale in `locale -a`, one named in `LANG`, `LC_ALL` or `LC_CTYPE`, a failing or missing `locale`, no `grep`,
  no or a failing `dpkg-query`, a missing answer line, a missing `PROBES-DONE` and a container killed after it printed
  (exit 137) each fail with the image and the right CVE named. Nine copies of the script with one guard broken each let
  their case through, and two more show the `-` refusal and the `--pull never` switch matter. The placement test fails
  if the call is removed, commented out, given an `if:`, pointed at another image, or loses `CHECK_PULL_NEVER`.
- **Run against real images (Docker 29.9.3 in the sandbox):** the script passed on the base pinned here
  (`node:26-trixie-slim@sha256:d1bc497d…`), on the newer `node:26-trixie-slim@sha256:733cc443…` and on
  `python:3.15.3-slim-trixie@sha256:b70a7fb3…`, each pulled from `mirror.gcr.io` by digest; on an image built from that
  base with a planted `sqlite3` and `dpkg-source`, `sqlite3` and `dpkg-dev` marked installed and
  `LC_CTYPE=vi_VN.CP1258`, it failed with all five findings named; with `/usr/bin/locale` removed it failed with the
  locale check as `error`; on a missing image it failed with docker's exit 125.
- **Not executed:** `npm run e2e` (neither the pane nor the API changed); the new step on GitHub (the next manual dry run
  of `publish-images.yml` is its first run); `docker build` of `Dockerfile.lab` here (the apt mirrors are not reachable
  from this sandbox), so the check was not run inside the real lab image; hadolint (no Dockerfile changed).
- **Limits:** the probes look for a program on the `PATH` and for the locales `locale -a` lists; a copy off the `PATH`
  or a locale loaded from `LOCPATH` would not be seen, and nothing in the image does either today. The pull request's
  own CI does not build the lab image (`ci.yml` has no image job), so a Dockerfile change is first checked by the next
  dry run, as the Trivy scan already is.

## A picture of the tool in the README (2026-12-17)

What changed: `README.md` shows a picture of the pane after a run on the built-in synthetic sample, stored as
`docs/assets/migration-sample-result.png` and added to `repository.manifest.json`'s required files. No code, workflow
or dependency changed. The picture was taken from this repository's own build, run on this machine only
(`AMO_ALLOW_NO_TURNSTILE=1`, bound to `127.0.0.1`), with the sample the API serves at `/api/sample.csv`; the server was
stopped afterwards.

- **Environment:** Linux cloud session, Node 26.15.0 and npm 10.9.9; Chromium through Playwright 1.63.0, already
  installed in the session.
- **Executed:** `npm ci` (0 vulnerabilities); `npm test` — **271 pass, 0 fail**; `npm run build` (exit 0), to run the
  pane for the picture.
- **Not executed:** `npm run e2e`. The change touches neither the explorer nor the API, which is when the browser suite
  applies; CI's `build-test` job still runs it. actionlint, zizmor and hadolint are not installed here and no workflow
  or Dockerfile changed.
- **Seen while taking the picture, not changed here:** in a 1280-pixel-wide window the Resources table is wider than
  its box (1386 pixels in a 974-pixel box), so its last columns are reached by scrolling the box sideways. The table is
  the `DecisionTable` component of the upstream package `@hybridcloudworks/migration-ui`, so a change to it is made
  upstream.

## The workflow runtime check's Python floor moves to 3.15.3 (2026-12-17)

What changed: `PYTHON_FLOOR` in `tests/security/workflow-runtime-setup.test.mjs`, from `[3, 15, 2]` to `[3, 15, 3]`, and
the two comments that name it, so it matches the website's Python floor (`"floor": "3.15.3"` in
`scripts/version-floors.json` on the website's `main`, read with `gh api` on 2026-12-17; `checkedOn` 2026-12-09). The
boundary cases in "holds Python to the newest patch of its line" are built from `PYTHON_FLOOR`, so they now expect
3.15.0 and 3.15.2 to be below the floor and 3.15.3, 3.15.4, `3.15`, `3.15.x` and 3.16.0 to pass. The fixed examples
elsewhere in the file (3.15.0, `3.15.1t`, `python3.15.1t`) were below 3.15.2 and stay below 3.15.3, so none of them
changes. The only Python pin in the repository is `ci.yml`'s `actions/setup-python` step with `python-version: "3.15"`,
which names the line and resolves to its newest patch when it runs, so no workflow changes. The devcontainer and
`infrastructure/docker/Dockerfile.lab` install no Python.

- **Environment:** Linux cloud session, Node 22.23.5 and npm 10.9.9 (below the `>=26` engines range, which npm warned
  about; the tests do not depend on it).
- **Executed:** `npm ci`; `node --test tests/security/workflow-runtime-setup.test.mjs` — **105 pass, 0 fail**;
  `npm test` — **271 pass, 0 fail**; `npm run typecheck` (exit 0).
- **Not executed:** actionlint, zizmor and hadolint locally (not installed here; the `build-test` job runs all three).

## Release 0.3.7 prepared: lab image on Node 26.15.0 for Docker Scout's fixable HIGH findings (2026-12-16)

What changed: the lab image's base (`node:26-trixie-slim`, from `sha256:0266f6c9…` with Node 26.14.0 to
`sha256:d1bc497dd8ceb2b022365a924f667bca16d1cfe64079911ede70f426a8346818` with Node 26.15.0), the devcontainer's Node
(the Node feature at `26.15.0`), `check-latest: true` on the six `actions/setup-node` steps (CI's first run of this
change showed `node-version: 26` resolving to the runner's cached 26.13.1), the Node floor in `tests/security/workflow-runtime-setup.test.mjs` (26.11.0 to
26.13.0, with its four example versions), the version (0.3.6 to 0.3.7 in the root and both workspace `package.json`
files, `package-lock.json` and `repository.manifest.json`), the `CHANGELOG.md` section for 0.3.7, the README's upstream
badge (`v0.4.1` to `v0.4.3`), the release named in `docs/deployment/lab-host.md` and an entry in
`docs/whats-new-upstream.md`. The upstream packages are untouched (`v0.4.3`, still the newest release).

- **Environment:** Linux cloud session, Node 26.15.0 and npm 11.21.3 (the `node-v26.15.0-linux-x64.tar.xz` download
  from nodejs.org; its sha256 matched `SHASUMS256.txt`), no Docker daemon.
- **Executed:** `npm ci` (both upstream tarballs accepted against the lock's hashes); `npm test` — **271 pass, 0 fail**
  (includes `tests/contract/lab-image.test.mjs`, which holds the tag-and-digest shape of the base line, and the
  workflow floor test with the new Node floor); `npm run typecheck` (exit 0);
  `node scripts/check-release-version.mjs`, `--tag v0.3.7` and `--rehearse --ancestor-of origin/main` — each prints
  `release version consistent: 0.3.7` (with `, tag v0.3.7` for the last two). The rehearsal ran on the working tree
  before the commit, while `HEAD` was still `origin/main`.
- **Checked, read-only:** Docker Hub's registry answered the anonymous manifest request for `node:26-trixie-slim`
  with `Docker-Content-Digest: sha256:d1bc497d…` (an OCI index); `26.15.0-trixie-slim` gives the same digest. The
  index's `linux/amd64` image config carries `NODE_VERSION=26.15.0` and was created 2026-12-09. The NetworkEyes App's
  web image (`apps/network-assessment-web/Dockerfile`) pins the same digest. The `dpkg` status file in that amd64
  image's Debian layer lists `libc6` and `libc-bin` at `2.41-12+deb13u5`, one below the fixed `deb13u6`, so the
  glibc fix depends on the final stage's `apt-get upgrade` finding `deb13u6` on Debian's mirrors when the image is
  built. Microsoft's `devcontainers/typescript-node` images `26-bookworm` and `26-trixie` both carry
  `NODE_VERSION=26.13.1` (built 2026-11-20), which is why the devcontainer installs Node through the Node feature.
  Upstream: `git ls-remote --tags` shows `v0.4.3` as the newest tag; `git diff v0.4.3 75db5c7 -- packages rules
  scripts/assemble-packages.mjs` lists only `packages/ui/package.json` dependency ranges and the two rule-diff reports.
- **Not executed:** a local image build and a look at `libc6` inside it (no Docker daemon; the `build-test` job and the
  `publish-images.yml` dry run, whose Trivy step refuses fixable HIGH and CRITICAL findings, are the check); a Docker
  Scout scan of the new image (the website's weekly check does that once the lab host runs `v0.3.7`); `npm run e2e`
  locally (no pane or API code changed; CI's `e2e` job runs it); opening the devcontainer (no Docker daemon);
  actionlint, zizmor and hadolint locally (not installed here; the `build-test` job runs all three).

## Dependencies brought up to date (2026-12-05)

What changed: `@playwright/test` 1.65.2, `vite` 8.4.1 and `@vitejs/plugin-react` 6.3.1 (with a fresh `package-lock.json`
from `npm install`), the lab image's base digest (`node:26-trixie-slim`, Node 26.14.0), `actions/setup-node` v7.2.0,
`anthropics/claude-code-action` v1.0.295 and the website's reusable `addon-guide-check.yml` at the website's current
`main`. The upstream packages are untouched (`v0.4.3`, still the newest release).

- **Environment:** Linux authoring sandbox, Node 26.14.0 and npm 11.21.3, no Docker daemon, a preinstalled Chromium
  158 (Playwright revision 1243) and no network fetch of browsers.
- **Executed:** `npm outdated --workspaces --include-workspace-root` before (vite, @vitejs/plugin-react) and after (no
  output); `npm audit` — 0 vulnerabilities; `npm ci` (both upstream tarballs accepted against the lock's hashes);
  `npm test` — **271 pass, 0 fail** (includes `tests/contract/lab-image.test.mjs`, which holds the tag-and-digest shape
  of the base line, and the workflow tests under `tests/security/`); `npm run typecheck` (exit 0); `npm run build`;
  `npx playwright test` — **5 pass**, run through a temporary config (not committed) that only pointed Chromium at the
  sandbox's preinstalled Chromium 158, because Playwright 1.65.x expects revision 1255 and the sandbox may not download
  browsers. CI's `e2e` job installs revision 1255 with `npx playwright install --with-deps chromium`. The test servers
  stopped with the run; none was left running.
- **Checked, read-only:** Playwright 1.65.1 and 1.65.2 both name Chromium revision 1255 (`browsers.json` in each
  `playwright-core` package), so CI's browser does not change. Docker Hub's tag API gives the same digest for
  `26-trixie-slim`, `26.14.0-trixie-slim` and `26-slim`. Release commits came from `git ls-remote` (`v7.2.0` of
  `actions/setup-node` is a lightweight tag; `v1.0.295` of `anthropics/claude-code-action` is annotated, and the pin
  is the commit it points to). The website's compare from `813fa7ba…` to `main` lists
  `.github/workflows/addon-guide-check.yml` as changed (it now sparse-checks-out three script files instead of one;
  its inputs are unchanged).
- **Not executed:** a local image build (no Docker daemon; the `build-test` job and a `publish-images.yml` dry run are
  the check); actionlint, zizmor and hadolint (not installed here; the `build-test` job runs them); the `guide-drift`
  workflow against the new pin (it runs on this pull request because `guide-drift.yml` changed).

## Release 0.3.6 prepared: rebuild for Debian's libzstd1 fix, first image with upstream 0.4.3 (2026-12-02)

What changed: the version (0.3.5 to 0.3.6 in the root and both workspace `package.json` files, `package-lock.json`
and `repository.manifest.json`), the `CHANGELOG.md` section for 0.3.6, the release named in
`docs/deployment/lab-host.md`, and `docs/whats-new-upstream.md` (an entry and the status table, which had not been
updated when pull request 99 adopted upstream `v0.4.3`). This run publishes nothing. The release exists so a new
`v0.3.6` tag rebuilds the lab image with Debian's fixed `libzstd1` (`1.5.7+dfsg-1+deb13u1`) for CVE-2026-124851, which
the website's weekly image scan found in the published `v0.3.5` image (website run
https://github.com/saulpatinojr/HCW-HybridCloudWorks/actions/runs/46595476556, tracked in
https://github.com/saulpatinojr/HCW-HybridCloudWorks/issues/2009).

- **Environment:** Linux authoring sandbox, Node 26.14.0 and npm 11.21.3, no Docker daemon.
- **Executed:** the eight version lines were edited by hand, four in the manifests and four in `package-lock.json`
  (the lock diff is the four project version lines and nothing else, the same way as for 0.3.5); `npm ci` (it
  downloaded the two upstream `v0.4.3` tarballs and accepted them against the lock's integrity hashes); `npm test` —
  **271 pass, 0 fail** (includes `tests/version-alignment.test.mjs` and `tests/contract/lab-image.test.mjs`);
  `npm run typecheck` (exit 0); `node scripts/check-release-version.mjs --rehearse --ancestor-of origin/main` and
  `--tag v0.3.6` — both print `release version consistent: 0.3.6, tag v0.3.6`. The rehearsal ran on the working tree
  before the commit, while `HEAD` was still `origin/main`; on the branch its "commit is on main" check is expected to
  fail until the merge.
- **Checked, read-only:** `infrastructure/docker/Dockerfile.lab`'s final stage runs
  `apt-get -o Acquire::Retries=0 update --error-on=any` and `apt-get -o Acquire::Retries=0 upgrade -y`, with
  `ARG PUBLISH_CACHE_BUST=` printed in the same `RUN`, and `publish-images.yml` passes a per-run value to both builds,
  so a publish run cannot reuse an older upgrade layer; the build installs whatever `libzstd1` Debian's archive serves
  that day. The base pin has not moved since `v0.3.5` (`git diff v0.3.5 origin/main -- infrastructure/docker` is
  empty): `node:26-trixie-slim@sha256:e6bedef2…`. Docker Hub's registry answered the anonymous manifest request for
  `node:26-trixie-slim` with `Docker-Content-Digest: sha256:0266f6c9d930c7e62881a56f737231ea23fc02b0e96703da0784a09032f71389`,
  a newer build than the pin. It is not adopted here: the upgrade step does not depend on it, and what it contains
  (its Node.js version, its packages) was not inspected. Upstream: `git ls-remote --tags` shows `v0.4.3` as the newest
  tag, and `git diff v0.4.3 581d740 -- packages rules scripts/assemble-packages.mjs` in a shallow clone is empty.
- **Not executed:** `npm run e2e` (no pane or API code changed in this pull request; CI's `e2e` job runs it, and it is
  the first browser run recorded against upstream `v0.4.3` plus this version); a local image build and a look at
  `libzstd1` inside it (no Docker daemon); whether Debian's archive already serves the fixed `libzstd1` (the sandbox's
  proxy refuses `deb.debian.org` and `security-tracker.debian.org`; the scan itself lists the fixed version); the
  `publish-images.yml` dry run on GitHub (after the merge, on the merge commit the tag will point at; its Trivy step
  is the check); actionlint, zizmor and hadolint (no workflow or Dockerfile changed; the `build-test` job runs them).

## Release 0.3.5 prepared: rebuild for Debian's glibc fix (2026-11-23)

What changed: the version only (0.3.4 to 0.3.5 in the root and both workspace `package.json` files, `package-lock.json`
and `repository.manifest.json`), the `CHANGELOG.md` section for 0.3.5, and the release named in
`docs/deployment/lab-host.md`. This run publishes nothing. The release exists so a new `v0.3.5` tag rebuilds the lab
image with Debian's fixed `glibc` (`libc6` and `libc-bin` `2.41-12+deb13u5`) for CVE-2026-19499 and CVE-2026-5435, which
Docker Scout found in the published `v0.3.4` image (website run
https://github.com/saulpatinojr/HCW-HybridCloudWorks/actions/runs/45092780931, job "Scout migration").

- **Environment:** Linux authoring sandbox, Node 22.23.5 and npm 10.9.9 (the project asks for Node 26, so `npm ci`
  printed its engine warning; CI's `build-test` job runs the same commands on Node 26).
- **Executed:** the eight version lines were edited by hand, four in the manifests and four in `package-lock.json`
  (the lock diff is the four project version lines and nothing else; `npm version` was not used because this npm
  rewrites other lock fields); `npm ci`; `npm test` — **262 pass, 0 fail** (includes
  `tests/version-alignment.test.mjs` and `tests/contract/lab-image.test.mjs`); `npm run typecheck`;
  `node scripts/check-release-version.mjs --tag v0.3.5` and `--rehearse` — both print
  `release version consistent: 0.3.5, tag v0.3.5`.
- **Checked, read-only:** the Debian security tracker lists both CVEs as fixed for trixie in `glibc 2.41-12+deb13u5`, and
  the main `trixie` `Packages` index on deb.debian.org for amd64 and arm64 carries `libc6` and `libc-bin` at that version
  (its `Release` file says Debian 13.8, dated 2026-11-21). Docker Hub's tag record and mirror.gcr.io both still give
  `sha256:e6bedef2…` for `node:26-trixie-slim` and `node:26-slim`, the digest `Dockerfile.lab` pins; its linux/amd64
  image was pushed on 2026-11-11, ten days before Debian 13.8, so the base itself still carries the old packages and
  there is no newer base to pin. `infrastructure/docker/Dockerfile.lab`'s final stage runs
  `apt-get -o Acquire::Retries=0 update --error-on=any` and `apt-get -o Acquire::Retries=0 upgrade -y`, with
  `ARG PUBLISH_CACHE_BUST=` printed in the same `RUN`, and `publish-images.yml` passes a per-run value to both builds, so
  a publish run cannot reuse an older upgrade layer.
- **Not executed:** `npm run e2e` (no pane or API code changed; CI's `e2e` job runs it); a local image build and a look at `libc6` inside it (the sandbox has the Docker command but no
  Docker daemon); Docker Scout; the `publish-images.yml` dry run on GitHub (after the merge, on the merge commit the tag
  will point at); actionlint, zizmor and hadolint (no workflow or Dockerfile changed; the `build-test` job runs them).
  Docker Hub's registry answered the anonymous manifest request for the python and node repositories with HTTP 429
  (too many requests) after the first one, so the digests above come from its tag record and from mirror.gcr.io.

## The sample export on the HCW naming convention (2026-11-14, owner decision)

What changed: `samples/resources-csv/sample-resources.csv` (names and the subscription id only; byte for byte the App's
copy in [HCW-MigrateOrchestrator_App#126](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/126)), `apps/lab-api/src/api.test.ts` (the stats privacy check looks for the new id and any
`hcw-sample`/`hcwsample` name instead of `vm-billing-01`), `tests/e2e/lab.spec.ts` (the storage account row is clicked by
`hcwsamplestbilling`), and the notes in `CHANGELOG.md` and `docs/whats-new-upstream.md`.

- **Executed (Linux sandbox, Node 26.13.1):** `npm ci`; `npm test` — 262 passed, 0 failed; `npm run e2e` (build, then
  `npx playwright test`) — **5 passed** on Chromium headless shell 156 (`npx playwright install chromium` fetched the
  browser first); `npm run typecheck` — passed.
- **Not executed:** the workflows themselves on GitHub (they run on the pull request); actionlint, zizmor and hadolint
  (no workflow or Dockerfile changed).

## The workflow runtime check is brought up to the website's round five, the last planned round (2026-11-14, HCW-HybridCloudWorks#1707)

What changed: `tests/security/workflow-runtime-setup.test.mjs` only. Its checking logic and test cases are copied
unchanged from the website's `scripts/workflow-runtime-setup.test.mjs` as merged in
[HCW-HybridCloudWorks#1726](https://github.com/saulpatinojr/HCW-HybridCloudWorks/pull/1726) (`5a7e7f4a`; single quotes
written as double quotes, `expect` written as `assert`): `ownShell` in `givenShell` and `shellChoices`, five new tests,
and the header's round-five paragraph, the owner's stop rule and the relabelled known-limits list. This copy's own parts
(the lists, the floors, the line reader, the paths) do not change: its `stepKeys` already reads a null, empty or
comment-only step `shell:` as '', and its reader already gives a job with a null `defaults.run.shell` the workflow's. No
workflow changed. ([HCW-HybridCloudWorks#1707](https://github.com/saulpatinojr/HCW-HybridCloudWorks/issues/1707))

- **Environment:** Linux cloud session, Node 26.13.1, from `main` at `a0ec540`.
- **Executed:** `npm ci`; `npm test` — **262 pass, 0 fail**, 105 of them in this file (100 before). Parsed with acorn and compared declaration by declaration with the website's merged copy (quote style ignored, `expect` read as `assert`): `ownShell`, `givenShell` and the round-five tests are identical, and the declarations that differ are the same 30 as before this change. Equivalence with the website's copy (read with its `yaml` library): the same answer on all 94,952 generated cases of round five and the rounds before it, made-up workflows run through each copy's own reader included: 0 disagreements (10,000 before this change). On the 386 workflow and composite-action files of every HCW clone and worktree in this session, the findings are the same as the website's copy's, file by file.
- **Not executed:** the `build-test` job on GitHub (the pull request's own run is the check); actionlint, zizmor and hadolint (no workflow or Dockerfile changed); `npm run e2e` and `npm run typecheck` (nothing here touches the pane, the API or typed code).

## The workflow runtime check gives a job with an empty shell the workflow's (2026-11-14, HCW-HybridCloudWorks#1707)

What changed: `tests/security/workflow-runtime-setup.test.mjs` only, in this copy's own parts. An independent review
after [#79](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/pull/79) found that a job whose
`defaults: run: shell:` is null (`shell:`, `~`, `null`) under a workflow-level `defaults.run.shell` got the shell `""`
and `jobShell: true`, where the website's copy (`job.defaults.run.shell ?? defaults.run.shell`) falls back to the
workflow's shell. The line reader's `plain`, `scalar`, `flowMapping` and `mappingAt` now take an optional `nullAs`
(default `""`, so every other caller reads values exactly as before); `defaultShell` passes `null`, so a YAML null
(`shell:`, `~`, `null`, `Null`, `NULL`, a comment only), block or one-line, falls back to the workflow's shell, while a
quoted `''` or `""` stays the job's own empty shell (the runner's default), as the website's `??` keeps it (Copilot on
[#80](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/pull/80)). `scalar` also reads a value that is only a
comment (`shell: # x`) as null, as YAML does; before, it read the comment text as the value. One new test of this copy's
own. ([HCW-HybridCloudWorks#1707](https://github.com/saulpatinojr/HCW-HybridCloudWorks/issues/1707))

- **Environment:** Linux cloud session, Node 26.13.1.
- **Executed:** the new test fails on `main` (`jobShell` true for `shell:` under `sudo python3 {0}`) and on the pull
  request's first commit (`ab69a8b`, `jobShell` false for `shell: ''`), and passes with the change; `npm ci`;
  `npm test` — **257 pass, 0 fail**; `npm run typecheck` passes. Against the website's merged copy (`95b2aac5`, vitest
  taken out, read with its `yaml` library) on 51 made-up workflows: `main` gave a different answer on 15 (the null
  job shells, where it reported nothing), the first commit on 7 (the quoted empty ones), and this change on none; one
  form both copies refuse (a plain `${{ }}` inside a one-line mapping) is refused by both, with different messages. On
  the workflows and composite actions of every HCW clone and worktree in this session (25 folders, 233 files), the
  reader's output and the findings are identical before and after the change.
- **Not executed:** the `build-test` job on GitHub (the pull request's own run is the check); actionlint, zizmor and
  hadolint (no workflow or Dockerfile changed); `npm run e2e` (nothing here touches the pane or the API).

## The workflow runtime check is brought up to the website's round four (2026-11-14, HCW-HybridCloudWorks#1707)

What changed: `tests/security/workflow-runtime-setup.test.mjs` only. Its checking logic and test cases are copied
unchanged from the website's `scripts/workflow-runtime-setup.test.mjs` as merged in
[HCW-HybridCloudWorks#1725](https://github.com/saulpatinojr/HCW-HybridCloudWorks/pull/1725) (`95b2aac5`; single quotes written as double quotes, `expect` written as `assert`, `REPO` as `ROOT`).
This copy's own parts change in three places. The written-in Python floor moves from 3.15.0 to 3.15.2, and one of
its own tests changes its expected answer with it, as its Python twin did (`3.15.0` is now below the floor). The
line reader `readJobs`, which folds the workflow's `defaults.run.shell` into each job, now keeps whether a job's
shell is its own (`jobShell`, the Python copies' `job_shell` from
[HCW-NetworkEyes_App#403](https://github.com/saulpatinojr/HCW-NetworkEyes_App/pull/403)), and `shellChoices` reads it: the website's YAML library keeps the
two levels apart, so its `shellChoices` tells them apart without it, and GitHub fills a `${{ matrix.X }}` in only in
a job's own default. One new test of this copy's own checks that flag. No workflow changed.
([HCW-HybridCloudWorks#1707](https://github.com/saulpatinojr/HCW-HybridCloudWorks/issues/1707))

- **Environment:** Linux cloud session, Node 26.13.1.
- **Executed:** `npm ci`; `npm test` — **256 pass, 0 fail**, 99 of them in this file (89 before). Every function
  the change touches is the website's line for line (double quotes aside), except the one `jobShell` clause in
  `shellChoices`. Equivalence with the website's merged copy (`95b2aac5`, vitest taken out, read with its `yaml`
  library): the same answer on all 60,632 generated cases of round four and its review rounds, made-up workflows run
  through each copy's reader included: 0 disagreements. On the workflows of every HCW clone in this session
  (23 folders), the findings are the same as the website's copy's and the same as this copy's before round four.
  A workflow-level `defaults.run.shell` of `${{ matrix.shell }}` over a job whose matrix lists `shell: [bash]` is
  reported for Node.js and Python by the website's copy, the canonical Python copy and this one; with the
  `jobShell` clause taken out, this copy reported nothing for it.
- **Not executed:** the `build-test` job on GitHub (the pull request's own run is the check); actionlint, zizmor and
  hadolint (no workflow or Dockerfile changed); `npm run e2e` (nothing here touches the pane or the API).

## The workflow runtime check is brought up to the website's round three (2026-11-14, HCW-HybridCloudWorks#1707)

What changed: `tests/security/workflow-runtime-setup.test.mjs` only. Its checking logic and test cases are copied
unchanged from the website's `scripts/workflow-runtime-setup.test.mjs` as merged in
[HCW-HybridCloudWorks#1722](https://github.com/saulpatinojr/HCW-HybridCloudWorks/pull/1722) (`4be949fb`; single quotes
written as double quotes, `expect` written as `assert`). The line reader is ported again from the Python copies' round
three ([HCW-NetworkEyes_App#399](https://github.com/saulpatinojr/HCW-NetworkEyes_App/pull/399), `9b963961`): quoted
values decoded, comments dropped outside quotes, plain numbers in their shortest form, block values ended as YAML ends
them, `-   run:` steps, the step's and the default `shell:`, and the same refusals as the website's `readWorkflow`. This
repository's own parts stay: the written-in floors, the floor check on every workflow, its own tests and the lists, all
empty. One of its own tests changed its expected answer, as its Python twin did (a job-level `${{ env.OLD }}` is not
worked out by GitHub, so that set-up step's version is unreadable). No workflow changed.
([HCW-HybridCloudWorks#1707](https://github.com/saulpatinojr/HCW-HybridCloudWorks/issues/1707))

- **Environment:** Linux cloud session, Node 26.13.1 and npm 11.20.0.
- **Executed:** `npm ci`; `npm test` — **232 pass, 0 fail**, 75 of them in this file (at this pull request's first push;
  after the fixes below, 246 passed and 89 in this file). Equivalence with the website's
  merged copy (from its `origin/main`, vitest taken out, read with its `yaml` library): the same answer on every input of
  the 12,975, 348 and 66,583 case sets used for round three (72,356 distinct inputs, including 116 whole workflows run
  through each copy's reader), on 886 more recorded from the website's and this file's tests, and on all 100 workflow
  and composite-action files of the nine HCW repositories: 0 disagreements. Against the copy on `main`, no file of any
  of the nine repositories gains or loses a finding. The reader was also compared value by value with the `yaml`
  library on those 100 files (221 jobs, 1,360 steps): every value the check reads is the same, apart from the final
  line break of a block `run:` (which the check never reads), a matrix made of mappings and one matrix list given as
  a `${{ }}` expression (read as no entries by both).
- **Not executed:** the `build-test` job on GitHub (the pull request's own run is the check); actionlint, zizmor and
  hadolint (no workflow or Dockerfile changed); `npm run e2e` (nothing here touches the pane or the API).
- **Known:** CodeQL (in `security.yml`) may flag the test input `'sudo env PATH="${PATH}" python3 x'` as a template
  string written in an ordinary string, because this file defines a `PATH` constant. The `${PATH}` is shell text the
  test feeds to the check on purpose, so the line stays as it is; it was flagged the same way on the website.
- **After Copilot's review of the round-3 pull requests, a review of those fixes and Copilot's second round
  (2026-11-14):** the fixes the website made first (`9281f4e8` for a `sudo` inside a script `sudo` runs, `e5ac25e6` for
  five more, `ab74c787` for `env -u PATH`, `command -p` and free-threaded names, with a faster reading of long one-line
  `case` lines, `c2fdfc0d` and `1e85a206` for the second round; all merged in
  [HCW-HybridCloudWorks#1723](https://github.com/saulpatinojr/HCW-HybridCloudWorks/pull/1723)) are copied in. This
  copy's line reader `readJobs` applies the workflow-level rule (`workflowLevel`) where it folds the workflow's `env:`
  into each job's, and reads a one-line mapping by the Python copies' rules (`flowEnd`, `flowMapping`; it used to cut
  `defaults: {run: {shell: "python {0}"}}` at its first `}`). `npm test` — 246 passed, 0 failed, 89 of them in
  `tests/security/workflow-runtime-setup.test.mjs`; the new tests and changed cases, each added to the file as it was
  before them, fail 8 of 83 for the first six fixes, 4 of 86 for the review's (its longer timing test among them) and 6
  of 89 for Copilot's second round. Every function the change touches is the website's line for line (double quotes
  aside). The same answers as the website's copy on the 49,200 generated cases of these changes, the 4,844 nested-sudo
  cases and the 348 inputs of the round-three review: 0 disagreements, for this copy and the App's; of the 348, one
  answer moved with the pre-PR review's fix and moved back with Copilot's second round (`pipx run --python python3.15t
  x` is reported again). Before the reader change, this copy disagreed with the website on 11 of the 49,200 cases, every
  one a one-line `defaults:`; with the `readJobs` line for the workflow level taken out, 72 of the 19,584 generated
  cases of the first six fixes disagree. On the workflows of all nine HCW repositories the findings are the same before
  and after, and the same as the website's copy's.

## The workflow runtime check is brought up to the website's round two (2026-11-13, HCW-HybridCloudWorks#1707)

What changed: `tests/security/workflow-runtime-setup.test.mjs` only. Its checking logic and test cases are copied
unchanged from the website's `scripts/workflow-runtime-setup.test.mjs` as merged in HCW-HybridCloudWorks#1719 (single
quotes written as double quotes, `expect` written as `assert`). This repository's own parts stay: the written-in floors,
the line reader (now reading YAML null, block text with an indentation number, folded text and a block ending at a
comment line as YAML does, and refusing one-line steps), the floor check on every workflow, and the lists, all empty,
with the new `BELOW_FLOOR_ALLOWED`. No workflow changed.

- **Environment:** Linux cloud session, Node 26.13.1 (downloaded from nodejs.org, its sha256 matched `SHASUMS256.txt`)
  and npm 11.20.0.
- **Executed:** `npm ci`; `npm test` — **206 pass, 0 fail**, 49 of them in this file. Equivalence: the website's copy
  (from its `origin/main`, vitest and the tests taken out) and this port gave the same answer on 66,845 cases (the
  round-two case set plus every call the website's and both MigrateOrchestrator test files make) and on the 103 workflow
  and composite-action files of the nine HCW repositories and a folder of made-up workflows: 0 disagreements. On this
  repository's workflows the new copy reports nothing the copy on `main` did not. The reader was compared with the
  `yaml` library on the same 103 files (224 jobs, 1,361 steps): every value the check reads is the same, apart from a
  trailing YAML comment kept on five one-line `run:` values (the shell drops it too) and one matrix made of mappings,
  which the check never reads as a version. In a scratch copy, the reader without its comment-line rule failed the test
  written for it.
- **Not executed:** the `build-test` job on GitHub (the pull request's own run is the check); actionlint, zizmor and
  hadolint (no workflow or Dockerfile changed); `npm run e2e` (nothing here touches the pane or the API).
- **After review (2026-11-13):** the fixes for pipx's GitHub expressions, `pythonLocation`, resolved paths and `(a || b)
  && c` conditions, from the canonical Python copy (HCW-NetworkEyes_App commit `8ac31182`), were applied here and in the
  website's copy. `npm ci`; `npm test` — 211 passed, 0 failed, 54 of them in
  `tests/security/workflow-runtime-setup.test.mjs`. This copy, the website's and the Python copy gave the same answer on
  67,044 cases and on the 104 workflow and composite-action files of the nine HCW repositories and two folders of
  made-up workflows: 0 disagreements. On the real repositories nothing new is reported compared with `main`.
- **Limitation, on purpose:** the line reader refuses steps written on one line (`steps: [{...}]`, `- {...}`), which
  the website's YAML library reads; such a file fails the test rather than being read as having no steps.

## The workflow runtime check is ported from the website's finished copy (2026-11-13, HCW-HybridCloudWorks#1707)

What changed: `tests/security/workflow-runtime-setup.test.mjs` only. Its checking logic is copied unchanged from the
website's `scripts/workflow-runtime-setup.test.mjs` (merged as HCW-HybridCloudWorks#1716 at `ff5cbc29`), plus the empty
`PIPX_DEFAULT_PYTHON` fix the NetworkEyes App made after review (its commit `5a19ed0`), which the website is getting in
a follow-up. This repository's own parts stay: the written-in floors, the line reader, the set-up version checks, and the
empty `RUNNER_DEFAULT_ALLOWED`, `INDIRECT_RUNTIME` and `PIPX_ALLOWED` lists. No workflow changed.

- **Environment:** Linux cloud session, Node 26.13.1 and npm 11.20.0.
- **Executed:** `npm ci`; `npm test` — **183 pass, 0 fail** (157 plus the check's 26). The check alone under
  `node --test`: 26 pass. Every script a workflow step calls was read for a runtime it starts: `scripts/package-repository.sh`
  (zip, unzip only), `scripts/core-update-pin.mjs` and `scripts/check-release-version.mjs` (started with `node`, which the
  check sees; they start only git), so `INDIRECT_RUNTIME` is empty. Equivalence: the website's exported functions (taken
  from `origin/main`, vitest and the tests removed) and this port's were run on the shared case lists (172 `runsRuntime`
  rows; 365 rows of `runsRuntime`, `setupCovers` and `pipxWithoutPython`) and on the `run:` text of 733 real workflow
  steps from the website and the add-on and App repositories, in three saved snapshots (7,134 comparisons in all): no disagreement, with
  and without the empty-value fix applied to the website's copy. Of ten further `PIPX_DEFAULT_PYTHON` cases, five (each
  an empty value) differ from the website's `main`, exactly where the fix is meant to, and all ten match the website's
  copy with the fix applied. On copies of `ci.yml` held in memory, removing the
  setup-python step, removing the e2e job's setup-node step, or replacing the zizmor `python3 -m venv` with
  `pipx install zizmor` each made the check report the right step.
- **Not executed:** the `build-test` job on GitHub (the pull request's own run is the check); actionlint, zizmor and
  hadolint (no workflow or Dockerfile changed); `npm run e2e` (nothing here touches the pane or the API).

## The zizmor install runs on Python 3.15 (2026-11-12, HCW-HybridCloudWorks#1707)

What changed: one `actions/setup-python` step (Python `3.15`, no cache, `if: ${{ !cancelled() }}`) in the `build-test`
job of `.github/workflows/ci.yml`, before the step that makes zizmor's environment with `python3 -m venv`. Before it, that
environment used the runner's own Python (3.14 on `ubuntu-26.04`), below the program's floor of 3.15. A new test,
`tests/security/workflow-runtime-setup.test.mjs`, fails any workflow step that runs `node`, `npm`, `npx`, `python`,
`python3` or `pip` before its job has set the version up; it lists no exception here.

- **Environment:** Linux cloud session, Node 22.23.4 and its npm (not Node 26: the session has no Node 26, so `npm ci`
  warned `EBADENGINE`).
- **Executed:** a script over the parsed YAML of every workflow, listing each call of `node`, `npm`, `npx`, `python`,
  `python3` or `pip` as a command and whether a setup step chose the version first: the zizmor `python3 -m venv` was the
  only one on the runner's own version. actionlint 1.7.12 with shellcheck 0.11.0 and zizmor 1.31.1 `--offline`, the
  versions `ci.yml` pins: no findings. `npm ci`; `npm test` — 157 pass before the check existed. The check's own count
  grew as review added cases, so each total names its commit: **163 pass** at `948b477` (157 plus the check's 6),
  **167 pass** at `a2738cc` (its 10), **169 pass** at `6e63dfc` (its 12), and **170 pass, 0 fail** on the final head,
  the commit after `6e63dfc` (157 plus the check's 13; its new cases sit inside existing tests). The new check's workflow reader was compared with PyYAML (outside the test)
  on all 366 steps of the four add-ons' workflows: the same jobs, containers and step `name`, `uses` and `run` values.
  On a scratch worktree at `948b477` with the new setup-python step removed from `ci.yml`, the check failed (5 pass,
  1 fail), naming
  `ci.yml > build-test > Install actionlint, hadolint and zizmor (pinned, digests checked) > python`.
- **Not executed:** the `build-test` job on GitHub (the pull request's own run is the check); hadolint (no Dockerfile
  changed); `npm run e2e` (nothing here touches the pane or the API); the tests on Node 26.

## Release 0.3.4 prepared: rebuild for Debian's zlib fix (2026-11-09)

What changed: the version only (0.3.3 to 0.3.4 in the root and both workspace `package.json` files, `package-lock.json`
and `repository.manifest.json`), the `CHANGELOG.md` section for 0.3.4, and the release named in
`docs/deployment/lab-host.md`. This run publishes nothing. The release exists so a new `v0.3.4` tag rebuilds the lab
image with Debian's fixed `zlib` for CVE-2026-76844 and CVE-2026-85091, which Docker Scout found in the published
`v0.3.3` image (website issue saulpatinojr/HCW-HybridCloudWorks#1600).

- **Environment:** Linux authoring sandbox, Node 26.13.0, npm 11.20.0 run from its registry tarball (the npm of the runs
  below; the sandbox's own npm 10.9.9 rewrote the lock's `libc` fields, so it was not used).
- **Executed:** `npm version 0.3.4 --no-git-tag-version --workspaces --include-workspace-root` (the lock diff is the four
  project version lines and nothing else); `npm ci` — 0 vulnerabilities; `npm test` — **157 pass, 0 fail** (includes
  `tests/version-alignment.test.mjs` and `tests/contract/lab-image.test.mjs`); `npm run typecheck`; `npm run build`;
  `bash scripts/package-repository.sh` (190 files); `npx playwright test` — **5 pass** on Chromium headless shell 156;
  `node scripts/check-release-version.mjs --tag v0.3.4` and `--rehearse` — both print
  `release version consistent: 0.3.4, tag v0.3.4`.
- **Checked, read-only:** the Debian security tracker lists both CVEs as fixed for trixie in
  `zlib 1:1.3.dfsg+really1.3.1-1+deb13u1` (DSA-6613-1), and the `trixie-security` `Packages` index for amd64 and arm64
  carries `zlib1g` at that version. `infrastructure/docker/Dockerfile.lab`'s final stage runs
  `apt-get -o Acquire::Retries=0 update --error-on=any` and `apt-get -o Acquire::Retries=0 upgrade -y`, with
  `ARG PUBLISH_CACHE_BUST=` printed in the same `RUN`, and `publish-images.yml` passes a per-run value to both builds, so a
  publish run cannot reuse an older upgrade layer.
- **Not executed:** `npm run e2e` (no pane or API code changed; CI's `e2e` job runs it); a local image build and a look at `zlib1g` inside it (no Docker daemon in this sandbox); Docker Scout;
  the `publish-images.yml` dry run on GitHub (after the merge, on the merge commit the tag will point at); actionlint,
  zizmor and hadolint (no workflow or Dockerfile changed; the `build-test` job runs them).

## core-update runs from main only, and auto-merge ignores the bump job's report (2026-10-31)

What changed: the first step of both jobs refuses a run whose `github.ref` is not `refs/heads/main`, the `pull-request`
job's `if:` also requires it, both checkouts take `github.sha`, and `create-pull-request` gets `base: main`. The
auto-merge step's condition is now `CORE_AUTOMERGE == 'true'`, not a probe, the apply step succeeded and a pull request
number exists; it no longer reads the untrusted outcome.

- **Executed:** `npm ci`; `npm test` — **116 pass, 0 fail**; `node --test tests/security/core-update-app-token.test.mjs`
  — 22 pass, with three new or rewritten tests (the refusal is the first step of each job, has no `if:`, reads the ref
  through `env` and names it in an `::error::`; the `bump` job has no job-level `if:` and the `pull-request` job's
  requires `main`; both checkouts use `github.sha` and the pull request step names `base: main`; the auto-merge
  condition has the variable, the apply step and `!inputs.probe` and nothing that reads the outcome, and only the pull
  request step and a token-free warning read it). `actionlint` 1.7.12 on `core-update.yml`: no findings (shellcheck
  integration off, not installed).
- **Mutation check:** six breakages, each made at least one test fail: the `bump` job's refusal step removed, the
  `pull-request` job's refusal step removed, the `main` condition removed from the job's `if:`, the refusal's `exit 1`
  replaced with `true`, `ref: github.sha` removed from a checkout, and `steps.apply.outputs.outcome == 'success'` added
  back to the auto-merge condition. The workflow was restored byte for byte afterwards.
- **Checked, read-only:** `gh api repos/saulpatinojr/HCW-MigrateOrchestrator_AddOn/rules/branches/main` shows the active
  "Protect main" ruleset (id 25825144) with a `required_status_checks` rule for `build-test`, `codeql`, `secret-scan`,
  `e2e` and `dependency-review`, which covers what the `bump` job's compatibility check runs (unit tests, build, e2e).
  `peter-evans/create-pull-request` at the pinned commit throws "When the repository is checked out on a commit instead
  of a branch, the 'base' input must be supplied." without `base` (`src/create-pull-request.ts`), hence `base: main`.
- **Not executed:** the workflow on GitHub (neither a scheduled run nor a refused run from a branch); the value of the
  `CORE_AUTOMERGE` variable could not be read from this session.
- **Known limitation:** a manual run takes the workflow file itself from the branch it was started on, so a branch that
  also edits `core-update.yml` can delete these guards. Closing that needs the App key moved to an environment whose
  deployment branches are `main` only (a settings change, not made here).

## core-update in two jobs (2026-10-31)

What changed: `core-update.yml` now has a `bump` job, which installs the new upstream release and runs the tests and e2e
against it with no secret, and a `pull-request` job, which runs none of that code and only then mints the GitHub App
token. The second job rebuilds the bump with `scripts/core-update-pin.mjs` (from the checkout of `main`) and a
lock-only npm install, and refuses the first job's artifact unless its `package.json` and `package-lock.json` are
byte-identical. This repository records ADRs upstream with shared numbering, so this decision is recorded here and in
the pull request rather than under a new ADR number.

- **Environment:** Linux authoring sandbox, Node 22.23.4 (no Node 26 locally), npm 11.20.0 run from its registry tarball
  (sha256 `d1a92f40…a483`, which matches the registry's `sha512-dF3E…Ngw==`), the same npm that the `core-update` run of
  2026-10-27 used on Node 26.12.1 (run 40454829205, the one that opened pull request 54).
- **Executed:** `npm ci`; `npm test` — **114 pass, 0 fail**, including three new or rewritten files:
  `tests/security/core-update-app-token.test.mjs` (static checks of both jobs: no secret and a read-only token in
  `bump`; in `pull-request` no `npm`/`npx` command, `node` only for the pin script and the pinned npm, the lock command
  with every refusal flag, no package-manager cache, the same npm version and hash in both jobs, the token after the
  apply step); `tests/security/core-update-apply.test.mjs` (runs the workflow's own bump, collect and apply steps with a
  stand-in npm; 23 kinds of tampered artifact or regeneration, among them an extra dependency or an install script in
  `package.json`, a changed integrity or resolved URL in the lock, an extra file, a symbolic link and a bad or missing
  outcome, are each refused with the named error, nothing written to the step output and `git status` clean);
  `tests/security/core-update-pin.test.mjs` (the pin script on this repository's own files, hostile tags, and the lock
  check); `tests/security/core-update-tag-shape.test.mjs` unchanged and passing.
- **Mutation check:** 22 deliberate breakages of the workflow (for example `npm test`, `npm ci`, `npx` or the pinned
  npm's `ci` added to the `pull-request` job; `--ignore-scripts`, `--allow-git=none` or `--allow-remote=root` dropped;
  the package-manager cache turned back on; the byte comparison, the artifact listing, the outcome check, the tag check,
  the lock check or `git clean` removed; a token step placed before the apply step; a token given to the compatibility
  step; a different lock command in `bump`; the npm hash check made optional; auto-merge on the outcome alone) each
  made at least one test fail. The workflow was restored and compared byte for byte afterwards.
- **Dry run against a real release:** the tree as it was just before pull request 54 (`756dfb2^`, pinning `v0.4.0`) was
  bumped to `v0.4.1` with `scripts/core-update-pin.mjs` (its `package.json` equals `main`'s byte for byte) and re-locked
  with `npm-cli.js install --package-lock-only --ignore-scripts --allow-git=none --allow-remote=root --allow-file=none
  --allow-directory=root --no-audit --no-fund --no-update-notifier`, twice, in separate folders with separate npm caches.
  Both locks are byte-identical to each other and to `main`'s `package-lock.json` (the one the real workflow committed in
  pull request 54); npm left `package.json` untouched and created no `node_modules`. The two `v0.4.1` tarballs were
  downloaded again and their SHA-512 equals the lock's `integrity` entries (`sha512-hKnjvlbs…` core,
  `sha512-MQxLdcd2…` ui), so npm records the tarball's own hash. `check-lock` accepts `main`'s lock.
- **Experiment, the lock-only install runs no package code:** with the flags above, a dependency served from a local
  address with `preinstall`, `install`, `postinstall` and `prepare` scripts wrote none of their marker files and no
  `node_modules`; without `--ignore-scripts` the project's own `postinstall` ran (npm runs the root project's scripts
  even with `--package-lock-only`, `lib/commands/install.js`); a dependency that pulls a git dependency stopped with
  `EALLOWGIT` and one that pulls another URL with `EALLOWREMOTE`, before any fetch (npm's `pacote` checks these when
  it chooses a fetcher). `--allow-git=none` matters because preparing a git dependency runs `npm install` inside its
  clone (`pacote/lib/git.js`), which `--ignore-scripts` alone does not cover.
- **Checked:** `actionlint` 1.7.12 (release binary, checksum checked) on `core-update.yml`: no findings, with its
  shellcheck integration off because shellcheck is not installed here. The `upload-artifact` (v7.0.2) and
  `download-artifact` (v8.0.2) pins are the commits those tags point at (`git ls-remote`), the same pins the Cloud
  Assessor and NetworkEyes add-ons use; `setup-node` v7.1.0 has the `package-manager-cache` input (its `action.yml` at
  the pinned commit).
- **Not executed:** the two-job workflow on GitHub (it has not run yet, so it has not opened a bump pull request); the
  run on Node 26 (the dry run used Node 22 with the same npm); shellcheck and zizmor (installing them from PyPI was
  refused by this session's safety check); `npm run e2e` (nothing here touches the pane or the API).
- **Known limitation:** the two jobs ask the npm registry separately, minutes apart. If a new upstream release adds a
  dependency and the registry publishes a newer matching version between the two jobs, the locks differ and the
  `pull-request` job refuses; the run fails and a rerun fixes it. That is the safe direction.

## Pane model, 0.3.0 (2026-10-10)

- **Environment:** Linux authoring sandbox, Node 26.11.1 (a local `node@26` on PATH, never system-wide), npm 10.9.4, the sibling
  upstream at `APP_REF` v0.2.1 built and assembled; no Docker daemon.
- **Executed:** `npm run typecheck` (API project and the pane's `tsc -p apps/lab-web/tsconfig.json`); `npm test` — **23 pass,
  0 fail** (13 API tests including framing default vs configured, the flat health envelope, `x-addon-*` on JSON/static/error
  responses, rate limit 429 with `Retry-After` shared by the workspace route, overload 503 with `maxConcurrent: 0`,
  fail-closed verification 503 and the allow flag, start-up refusal without a site key, trust-proxy address selection,
  cache-control per path; 3 two-way OpenAPI contract tests; 4 edition-boundary tests; manifest; no-secrets); `npm run build`
  (API + pane, `apps/lab-web/dist`); **`npm run e2e` — 5 pass** on Chromium 153 (`npx playwright install chromium` succeeded
  here): the journey through the pane, the exact message sequence `loading → ready → working → ready` on a host page with
  the site's sandbox (four messages, none on re-render) plus delete through the sandbox, headers (`frame-ancestors` from env,
  no `x-frame-options`, `x-addon-*`), 403 without a verification token with the explorer's alert, no password inputs, no
  partner or vendor names; a smoke run of `apps/lab-api/dist/server.js` with `AMO_STATIC_DIR=apps/lab-web/dist
  AMO_ALLOW_NO_TURNSTILE=1 AMO_FRAME_ANCESTORS="'self' https://hybridcloudworks.com"`: health answers the flat envelope,
  `/` is `no-cache` with the configured `frame-ancestors` and no `x-frame-options`, `/assets/*` is immutable, the start-up
  warning names the allow flag; all workflow files parse; the `node:26-bookworm-slim` index digest was resolved from Docker
  Hub (`sha256:86f07bc9…`) and is the pin in `Dockerfile.lab` (marked [VERIFY] for the first production publish).
- **Review round 1 (Copilot, PR #4, 2026-10-10), same environment:** `npm run typecheck`; `npm test` — **26 pass, 0 fail**
  (the 23 above plus: the fail-closed 503 is answered before the body is read, with `connection: close`, and a 6 MB upload
  against it is cut or answered within the bound; a secret without a site key refuses to start even with the bypass flag;
  a stalled verification endpoint yields `403 siteverify-timeout` within the bound, holds one of the `maxConcurrent`
  slots so a second request gets `503 overloaded`, and a fetch that ignores the abort signal still times out — in
  `api.test.ts`; `config.test.ts` covers the environment mapping and the refusal of `0`, negative, fractional and
  non-numeric `AMO_RATE_LIMIT_POSTS`, `AMO_RATE_LIMIT_WINDOW_MINUTES`, `AMO_MAX_CONCURRENT` and TTL values; the contract test
  checks that every documented response carries the four AddOn header components); `npm run e2e` — **5 pass**;
  `docs/api/openapi.yaml` parses as YAML (PyYAML) with the shared `addon_headers` anchor resolving on all 26 responses.
- **Not executed locally (CI only):** `docker build` of `Dockerfile.lab` and the Trivy scan (no daemon); `publish-images.yml`
  against Docker Hub (the OIDC connection and the `DOCKERHUB_*` variables are owner steps); the website's `addons` role,
  Caddy route and status proxy (Phase 6, website repository); verification against the real siteverify endpoint.
- **`publish-images.yml` dry run (2026-11-05):** a manual run builds, checks the edition boundary inside the image and
  scans, and never logs in, pushes or attests; `scripts/check-release-version.mjs` runs before the build in `--rehearse`
  mode (on a tag, `--tag`). `npm test` covers the guard (`tests/check-release-version.test.mjs`) and the workflow's shape
  (`tests/security/publish-images-dry-run.test.mjs`, which also runs the gate script with bash), all passing locally except
  the one known Windows-only case in `tests/security/core-update-apply.test.mjs` (it spawns bash, which resolves to WSL here);
  `actionlint` was not run locally (not installed) and is covered by the `Workflow Lint` job. The
  boundary check inside the image and the skipped push steps are proven only by a run on GitHub (the first dry run on
  `main` after the merge).
- **Adopted with upstream v0.3.0** (2026-10-11): `partners={false}` replaces the CSS rule that hid the partner panel and
  `contactPath` + `onNavigate` replace the capture-phase click handler that turned the in-frame `/contact` link into a
  `navigate` request. **Still shims:** the pane derives `working`/`ready` from a `fetchImpl` wrapper around the explorer's
  POSTs rather than from `onStageChange` (one signal, already covered by e2e), and bypasses `window.confirm` when
  framed: the site's sandbox has no `allow-modals`, so the browser ignores the explorer's `confirm()` (`Ignored call to
  'confirm()'. The document is sandboxed, and the 'allow-modals' keyword is not set.`, observed in e2e) and "Delete my data
  now" would otherwise do nothing. The UI package should confirm deletion without a modal.
- **Known limitation:** `unavailable` cannot be posted when health itself fails, because the site origins come from health;
  the site's 30-second watchdog shows its own sentence, and the pane shows the same sentence in-frame.

## Flip to the downstream edition (2026-10-04)

- **Environment:** Windows 11, Node 26.5, npm 11.17, Docker Desktop 29.8 (CI targets Node 22 — this run is not evidence for Node 22).
- **Executed:** tree rebuilt from the post-split repositories with imports rewritten to the published packages; `.npmrc` `install-links=true` so the `file:` links are packed and installed like registry packages (their own dependencies included); `npm install` (new lockfile) and `npm ci` clean; `npm test` — **15 pass, 0 fail** (lab API, OpenAPI contract, manifest, no-secrets, rewritten `edition-boundary` against the installed core); harness `vite build` — chunk hashes identical to the pre-flip harness build; `docker build` of `Dockerfile.lab` from the two-tree context → nothing from the upstream tree at runtime, rules found inside `migration-core`, health 200, sample served, no `npm`, containerised Trivy (HIGH/CRITICAL, fixed only) exit 0; all 8 workflow files parse and every action is SHA-pinned; `terraform fmt -check` clean; PowerShell packaging 139 files, no leak.
- **Not executed locally:** Playwright e2e (CI job `e2e`; the first CI attempt failed because npm does not install a symlinked package's dependencies — fixed by `install-links`); `core-update.yml` end to end (no newer upstream release exists yet; trigger it manually with `workflow_dispatch` to rehearse).

## Node 26 runtime floor (2026-10-04, ADR-0029)

- **Executed (Node 26.5 locally):** `npm install` against the upstream packages declaring `engines.node >=26`; `npm test` — 15 pass; harness `vite build`; `docker build` of `Dockerfile.lab` on `node:26-bookworm-slim` → Node 26 at runtime, health 200, containerised Trivy (HIGH/CRITICAL, fixed only) exit 0; workflows parse with `setup-node 26`.
- **Not executed locally:** GitHub-hosted runners on Node 26 and the Playwright e2e (CI); the devcontainer image pull.

## Standing limitations

- Dependency contract (ADR-0030, 2026-10-11): the upstream packages are release tarballs pinned by URL and integrity hash.
  The pin and the lock move together through `core-update.yml`; a hand-edited URL without a re-lock fails `npm ci` on
  purpose. The pin moved `v0.3.0` to `v0.3.1`; both tags and their release assets exist and the lock carries the integrity
  entries. On 2026-10-24 the two `v0.3.1` tarballs were downloaded and their SHA-512 values equal the lock's entries (see
  `docs/whats-new-upstream.md`, which also lists what upstream changed since).
- `core-update` pull requests are opened with a GitHub App token (the HCW Main Admin App: its client ID is the repository variable
  `HCW_MAIN_ADMIN_CLIENT_ID`, its private key the repository secret `HCW_MAIN_ADMIN_PRIVATE_KEY`), not
  `GITHUB_TOKEN`, so the required checks (`ci`, `security`) run on the pull request itself; the `core-update` run linked in
  the PR body still gives the compatibility evidence (it decides the `compatible` / `needs-adaptation` label). The token step
  is covered by `tests/security/core-update-app-token.test.mjs` (static) and was linted with actionlint and zizmor in the
  earlier one-job layout, which opened the `v0.4.1` bump (pull request 54). The two-job layout of 2026-10-31 (section
  above) has not run on GitHub yet. To prove the credential without a release to adopt:
  `gh workflow run core-update.yml -R saulpatinojr/HCW-MigrateOrchestrator_AddOn --ref main -f probe=true`.
  The App key lives only as the repository secret `HCW_MAIN_ADMIN_PRIVATE_KEY` and is never printed. To rotate it,
  generate a new private key on the settings page of the App (https://github.com/settings/apps), replace the secret in every repository that holds the key (this one:
  https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/settings/secrets/actions; the App is installed on the four
  add-on repositories, so check the other three; HCW-CloudCrawler_App and HCW-CloudAssessor_App, where the owner decided on 2026-11-04
  to install it too, hold a separate key as Dependabot secrets and are rotated on their own), then delete the old key on the settings page of the App.
  The settings page can hold several keys, so a separate key per repository lets you revoke one without
  touching the others.
- Auto-merge of a bump (any bump since pull request 58; it then waits for the required checks) needs the repository
  setting "Allow auto-merge". It was off on 2026-10-26 (UTC), when
  the run that opened the first bump pull request ended with "Auto merge is not allowed for this repository". It has since been turned on (checked on 2026-10-26 UTC). If it is ever off again, `core-update` warns and leaves the pull request for a person to merge.
- Playwright e2e ran locally on 2026-10-10 (Chromium downloaded) and on GitHub-hosted runners; earlier sandboxes blocked the download.
- The standalone lab Terraform (`infrastructure/terraform/lab-hostinger`, `lab-cloudflare`), the tunnel edge notes
  (`infrastructure/reverse-proxy`) and `docs/deployment/vps.md` were retired on 2026-10-10 and deleted; `iac-validate`
  covers the Coder template only. ADR-0019 stays as the record of the retired edge.
- Human verification against the real siteverify endpoint, the website's `addons` role on the live host, Coder workspace
  creation against a live deployment and the workspace image build were not executed.
