# What's new upstream

The upstream product is [`HCW-MigrateOrchestrator_App`](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App). This
edition adopts its release tarballs (`@hybridcloudworks/migration-core` and `@hybridcloudworks/migration-ui`) and nothing else.

## How to use this file

Read it before you change behaviour, bump the upstream pin or review a `core-update` pull request: it says what changed
upstream, whether it reaches this edition, and what to run. Add an entry when a change lands upstream that reaches this
edition (the upstream `CLAUDE.md` asks for the same), newest first, and keep the table below true.

## Current upstream state (checked 2026-10-27; the first six rows re-read 2026-12-16; the first and sixth rows re-read 2026-12-20; the sixth again 2026-12-21)

| Question | Answer |
|---|---|
| Upstream `main` | `1171e6c` on 2026-12-20 (upstream pull request [HCW-MigrateOrchestrator_App#181](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/181), the move of its documentation to the docs site), read 2026-12-20 |
| Latest upstream release | `v0.4.3`, tagged 2026-11-23, tag commit `56cadb3` (annotated tag). `v0.4.2` was tagged the same day on `38f6f92` and published nothing (the upstream changelog says why) |
| What this edition pins | `v0.4.3` (adopted by [pull request 99](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/pull/99), which `core-update.yml` opened): `migration-core` and `migration-ui` as release tarballs, by URL in `package.json` and by integrity hash in `package-lock.json` |
| Drift between pin and latest release | None |
| Do the pinned hashes match the published assets? | Yes. `npm ci` on 2026-12-16 (and before it on 2026-12-02) downloaded the two `v0.4.3` tarballs and accepted them against the `integrity` entries in `package-lock.json` (`sha512-xGfWNN3d…` for core, `sha512-X7KqSX3w…` for ui); npm refuses a tarball whose hash differs |
| Unreleased upstream changes that touch the tarballs | Dependency ranges only, read 2026-12-16: `git diff v0.4.3 75db5c7 -- packages rules scripts/assemble-packages.mjs` upstream lists `packages/ui/package.json` (the `@radix-ui/react-dialog` and `@radix-ui/react-tabs` ranges and the development-only `@types/react`, upstream pull requests [#153](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/153), [#164](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/164) and [#166](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/166)) and the two rule-diff report files, which the core tarball does not ship. No source or rule changed. The provenance file (entry of 2026-11-24 below) is merged upstream and arrives with the next release; it does not change the tarballs. **Merged upstream on 2026-12-17, after that diff was read:** the optional "Use the sample" button (entry of 2026-12-17 below) is a source change to `migration-ui`. Read again on 2026-12-19: it is merged to upstream `main` (upstream commit `5482c95`, pull request [#170](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/170)) and is not in any release; `git diff v0.4.3 e82f402 -- packages rules scripts/assemble-packages.mjs` upstream lists the four `packages/ui/src` files it changes, its test file and the two rule-diff reports. **Merged upstream on 2026-12-20:** the documentation move (pull request [#181](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/181), entry of 2026-12-20 below) changes two strings in `migration-core`: a comment in `packages/contracts` and the error message of `DisabledWorkspaceProvider` in `packages/workspace-provider`. Neither is in a release yet, and there is nothing to adopt. **Merged upstream on 2026-12-21:** the second documentation change (pull request [#182](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/182)) changes the same `DisabledWorkspaceProvider` message again, to point at this edition's guided-lab page on the documentation site and to name `CODER_TEMPLATE_ID`, plus the comment in `packages/contracts`. Still in no release; nothing to adopt |
| Tags | Upstream has an active ruleset, "Protect release tags", on `v*` tags. It blocks creating, updating and deleting them except for a repository role that can bypass it (the owner's `v0.4.1` tag push reported "Bypassed rule violations"). Before 2026-10-24 the `v0.3.1` tag had been moved once; that release is no longer pinned. The `integrity` hashes in `package-lock.json` would catch a changed file under a pinned tag |

Dates in this file are in US Central time; GitHub shows UTC, so a release can appear a day later there.

How "nothing changed" was checked: `git diff v0.4.0 v0.4.1 -- packages rules scripts/assemble-packages.mjs` upstream lists
only the rule-diff report files `rules/reports/learn-diff.json` and `rules/reports/learn-diff.md`. The core tarball ships only
`rules/azure`, `rules/organization`, `rules/schemas` and `rules/snapshots` (`scripts/assemble-packages.mjs`), and none of those changed.
The extracted `v0.4.0` and `v0.4.1` tarballs differ only in the `version` of both `package.json` files and, in `migration-ui`, the exact `migration-core` version it depends on (107 files in core and 30 in ui, in both releases). Upstream CI on `main` at `b9fc763` passed (the `ci`, `security` and `scanners` runs).

## Entries (newest first)

### 2026-12-21: this edition reports `lab`, and the engine's `demo` mode is being renamed `lab` upstream

- **What changes here now:** `/api/health` answers `"edition": "lab"` (it said `"demo"`), the start-up log line says the
  same, and `apps/lab-api/openapi.yaml`, `INTEGRATION.md`, the README and both tests follow. The owner's word: "there is
  no demo, should be lab". The other three lab add-ons already report `lab`, and the website treats the value as opaque.
- **Upstream, not released yet:** the App renames the engine's non-enterprise edition from `demo` to `lab` (the
  `Edition` type, the banners, the bundle's not-for-production file). It keeps `"demo"` as a deprecated input for one
  release, so the core-update that adopts it compiles unchanged; that pull request should still change
  `new Orchestrator({ edition: "demo" })` and `demoPrincipal("demo")` in `apps/lab-api/src/app.ts` to the new names, and
  any test that names the old bundle file or banner text.
- **Also in the next upstream release:** the `workspace provider not configured` message points at this edition's
  guided-lab page on the documentation site (upstream pull request
  [#182](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/182)); the entry of 2026-12-20 below named
  `docs/deployment/coder.md`, which no longer exists here. Until that release, the installed `v0.4.3` package still names
  the old path.

### 2026-12-21: this edition's documentation moves to the HCW documentation site; two upstream strings follow it

- **What changes here:** the owner approved on 2026-12-21 moving the AddOns' own documentation to the HCW
  documentation site, as the App's moved the day before. This edition's long-form pages (site routes, lab-host
  deployment, the guided lab, the operations runbook, the threat model, the user guide and the output bundle) are now
  at [MigrateOrchestrator AddOn](https://docs.hybridcloudworks.com/addons/migrate-orchestrator/), and `docs/` is gone.
  This file moved from `docs/whats-new-upstream.md` to the root as `UPSTREAM.md`; the integration guide moved from
  `docs/website-integration/integration-guide.md` to the root as `INTEGRATION.md` (the guide-drift workflow reads it);
  the API contract moved from `docs/api/openapi.yaml` to `apps/lab-api/openapi.yaml`. The copies of the shared decision
  records that were in `docs/adr/` are deleted: the shared log on the site is the only copy, and this edition stops
  copying records into its own tree. A new check, `scripts/check-docs-location.mjs` (the App's, adapted), refuses
  documentation under `docs/` and any `wiki/` folder, and every broken relative link in this repository's Markdown.
- **What changes upstream, in the same piece of work (not released yet):** the App's `CLAUDE.md` now names this file as
  `UPSTREAM.md`. Two strings in the published `migration-core` change again: the `workspace provider not configured`
  error now points at the site's [Guided lab (Coder)](https://docs.hybridcloudworks.com/addons/migrate-orchestrator/coder/)
  page and names all three settings it needs (`CODER_URL`, `CODER_SESSION_TOKEN` and `CODER_TEMPLATE_ID`; it named only
  the first two), and the comment in the contracts package points at `apps/lab-api/openapi.yaml`. The App's
  `REQUIREMENTS.md` rows that named this edition's `docs/` pages now link the site.
- **Reaches this edition? Only as wording, at the next upstream release.** No behaviour, rule, export or type changes.
  Nothing to run here before `core-update.yml` brings the next release down; then `npm ci` and `npm test` as usual.

### 2026-12-20: the App's documentation moves to the HCW documentation site; nothing to adopt

- **What changes upstream:** the owner decided on 2026-12-20 that the App keeps no documentation in its `docs/`
  folder and that the GitHub wiki is retired. The App's long-form pages (architecture overview, editions, rules and
  rule coverage, the 19 agents, appliance deployment, release, Docker Hub and npm publishing) and all 35 decision
  records are now on the HCW documentation site, at [MigrateOrchestrator App](https://docs.hybridcloudworks.com/apps/migrate-orchestrator/). The requirement ledger and
  traceability matrix, which the App's tests read, move to the App's root `REQUIREMENTS.md`. A new upstream check
  refuses any documentation file under the App's `docs/`.
- **The shared ADR log:** it is the site's [decision records](https://docs.hybridcloudworks.com/apps/migrate-orchestrator/decisions/) page from now on. A new decision for
  either repository is written there first, with the next number, 0036; this edition keeps copying the ones that shape
  it into `docs/adr/`. The copies already here are unchanged; a path such as `docs/release/npm-publishing.md` inside one
  names the App's old folder.
- **Reaches this edition? Only as wording, at the next upstream release.** Two strings in the published packages
  change: the `workspace provider not configured` error in `migration-core` now names `docs/deployment/coder.md` in
  this repository (it used to name a page the App never had), and a comment in the contracts package now points at
  this repository's `docs/api/openapi.yaml`. No behaviour, rule, export or type changes. Nothing to run here before
  `core-update.yml` brings the next release down; then `npm ci` and `npm test` as usual.
- **Changed here in the same piece of work:** the links in `docs/README.md`, `docs/adr/README.md`,
  `docs/deployment/appliance.md`, `NOTICE` and `CLAUDE.md` now point at the site. This edition's own `docs/` pages
  (integration guide, routes, API contract, deployment, runbook, threat model, demo guides) stay where they are for now.

### 2026-12-20: upstream makes rule paths the same on every operating system; open, not released, nothing to adopt yet

- **What changes upstream:** `@hybridcloudworks/migration-core` keys each rule file by its path inside the rules folder
  (in the rule snapshot and in the rule report). On Windows that path used backslashes (`azure\compute.json`), so the
  same rules would read as "changed" there. Upstream
  [pull request 174](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/174) always writes forward
  slashes (`azure/compute.json`). On Linux, where this edition runs, nothing changes: upstream checked that the rule
  snapshot (1.1.35) and its checksum stay the same.
- **The same pull request** also makes upstream's own type check real and requires an execution level in one step of
  the never-published `azure-execution` package. Neither reaches this edition.
- **Reaches this edition? Only at the next upstream release, and with no visible change.** The pin stays on `v0.4.3`
  until `core-update.yml` brings a newer release down. Nothing to run here before then; when that pull request comes,
  `npm ci` and `npm test` are the checks, as for any release.

### 2026-12-19: this edition's release 0.3.8 is prepared; upstream is still `v0.4.3`, nothing to adopt

- **Reaches this edition? No upstream change.** `git ls-remote --tags` upstream still shows `v0.4.3` as the newest
  release, and the pin stays there. The "Use the sample" button (entry of 2026-12-17) is now on upstream `main` but in
  no release, so the pane does not change.
- **Why the release:** the lab image moves to `node:26-trixie-slim` with Node 26.15.1, so the lab host can leave
  `v0.3.7`, which Docker Scout flags for CVE-2026-143945, a critical flaw in Node.js below 26.15.1 (`CHANGELOG.md`,
  section 0.3.8).
- **What was run on 2026-12-19:** `npm ci` (which checks both tarballs against their hashes), `npm test` and the release
  guard's rehearsal; results are in `VALIDATION.md`.

### 2026-12-17: upstream adds an optional "Use the sample" button for the upload step; merged, not released, nothing to adopt yet

- **What changed upstream:** `MigrationExplorer` and `UploadStep` in `@hybridcloudworks/migration-ui` take a new optional
  setting, `sampleButton` (`true` or `false`, default `false`). With it on, the upload step shows a "Use the sample"
  button, so a visitor can try the built-in sample without downloading it and uploading it again. The button fetches
  the sample and treats it as a file the visitor chose: the same `.csv` and 5 MB checks, the same preview and
  questions, and the same upload with human verification when the assessment is run. Pressing the button uploads
  nothing. It is disabled while the sample loads, and if the sample cannot be fetched the step says "The sample could
  not be loaded. Try again, or choose your own file." and the file box keeps working. The upstream `CHANGELOG.md`
  (section "Unreleased") and `VALIDATION.md` describe it and the checks that were run.
- **Status:** opened upstream as [pull request 170](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/170) and merged to upstream
  `main` on 2026-12-17. It is **not** in a release. The newest release is still `v0.4.3` and the pin stays there.
- **Reaches this edition? Not until two things happen.** First an upstream release has to carry it and `core-update.yml`
  has to bring that release down. Even then the pane looks the same as today, because the setting is off unless the
  pane asks for it: with `sampleButton` left out the upload step renders exactly as it does now (upstream has a test
  for that).
- **What this edition does to use it, once a release carries it:**
  1. In `apps/lab-web/src/PaneApp.tsx`, add `sampleButton` to the `<MigrationExplorer … />` element. That is the only
     code change. To show the button only when the sample is being served, pass
     `sampleButton={health.capabilities?.includes("sample-csv")}` and add `capabilities?: string[]` to the `Health`
     type in that file; `/api/health` already lists `sample-csv` when the sample route is on.
  2. Nothing new is needed for the sample's address. The explorer builds it as `apiBaseUrl` followed by
     `/api/sample.csv`, the same address the "download a synthetic sample" link uses today. The pane passes
     `apiBaseUrl=""`, so that is this edition's own lab API route (`apps/lab-api/src/app.ts`, which serves
     `samples/resources-csv/sample-resources.csv`). The fetch goes through the `fetchImpl` the pane already passes. It
     is a same-origin GET, which the pane's content security policy (`connect-src 'self'`) already allows, and it is
     not one of the rate-limited upload routes.
  3. Add an end-to-end test for the button (press it, see the preview and the questions, run the assessment), because
     upstream has no browser test harness and checked the click by hand only. Check the pane's visitor text for vendor
     names as usual; the three new strings are "Use the sample", "Loads the synthetic sample here, with no download."
     and the error sentence above, and none names a vendor.
- **What to run then:** `npm ci`, `npm test`, `npm run typecheck` and `npm run e2e`.
- **What was run for this entry:** nothing here; this change is this file and one line in `CHANGELOG.md`. Upstream ran
  `npm test` (552 passed), `npm run rules:validate`, `npm run packages:verify` and `npm run typecheck` on the branch.

### 2026-12-16: this edition's release 0.3.7 is prepared; upstream is still `v0.4.3`, nothing to adopt

- **Reaches this edition? No upstream change.** `git ls-remote --tags` upstream still shows `v0.4.3` as the newest
  release, and the pin stays there. Since that tag, upstream `main` changed only dependency ranges in
  `packages/ui/package.json` and the rule-diff reports (see the table).
- **Why the release:** the lab image moves to `node:26-trixie-slim` with Node 26.15.0, so the lab host can leave
  `v0.3.6`, which the website's Docker Scout check flags for fixable HIGH findings in Node.js and glibc
  (`CHANGELOG.md`, section 0.3.7).
- **What was run on 2026-12-16 (Node 26.15.0, npm 11.21.3):** `npm ci` (which checks both tarballs against their
  hashes), `npm test` and `npm run typecheck`; results are in `VALIDATION.md`.

### 2026-12-02: this edition's release 0.3.6 is prepared; it is the first to carry upstream `v0.4.3` (adopted by pull request 99 on 2026-11-23)

- Upstream release [`v0.4.3`](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/releases/tag/v0.4.3) carries
  everything the entries below marked "unreleased" or "at the next upstream release": the ten corrected move rules
  (2026-11-16), the four rules marked conditional, the Learn parser changes, the fix for CSV types named `__proto__` or
  `constructor` (2026-11-22), the product-name rows (2026-11-23) and the MIT licence text in both tarballs. `v0.4.2`
  was tagged and never released; its changes are all in `v0.4.3`.
- **Reaches this edition? Yes, and it has been on `main` since 2026-11-23.** The `core-update`
  [pull request 99](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/pull/99) moved both pins from
  `v0.4.1` to `v0.4.3`. It added no entry here and no changelog line, and the table above still said `v0.4.1`; this
  entry, the table and the `CHANGELOG.md` section for 0.3.6 correct that. The published `v0.3.5` image still holds
  `v0.4.1`; the `v0.3.6` image will be the first with `v0.4.3`.
- **What was run on 2026-12-02 (Node 26.14.0):** `npm ci` (which checks both tarballs against their hashes),
  `npm test` and `npm run typecheck`; results are in `VALIDATION.md`. `npm run e2e` runs in CI on the pull request.
- **Action here:** none beyond the release. The release itself exists to rebuild the lab image for Debian's fixed
  `libzstd1` ([HCW-HybridCloudWorks#2009](https://github.com/saulpatinojr/HCW-HybridCloudWorks/issues/2009)).

### 2026-11-24: upstream releases will carry their build provenance as a file (merged upstream, not yet released; nothing here changes)

- From the first release after
  [HCW-MigrateOrchestrator_App#150](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/150) (merged 2026-11-24), an upstream
  release has an eleventh file, `amo-<version>.intoto.jsonl`. It holds the build provenance of the other ten files (the signed
  statements of which workflow built each one, from which commit), one signed bundle per line. Until now that proof was only in
  GitHub's attestation store. The decision is upstream ADR-0035.
- **Does it reach this edition? No.** `core-update.yml` reads the tag name of the latest release and downloads the two tarballs
  by their exact address; `package-lock.json` checks them by integrity hash. It never lists a release's files, the names of the
  two tarballs are unchanged, and no `packages/*` public surface changed.
- **What to run:** nothing. Optional, after the next upstream release: a tarball can be checked against the release's own file
  with `gh attestation verify hybridcloudworks-migration-core-<version>.tgz --repo saulpatinojr/HCW-MigrateOrchestrator_App --bundle amo-<version>.intoto.jsonl`.
  This edition does not verify attestations today; whether it should is its owner's decision.

### 2026-11-23: the Learn parser flags rows that name a product, not a resource type (merged upstream, not yet released; nothing here uses it)

- Microsoft Learn's move-support page
  ([Azure resource types for move operations](https://learn.microsoft.com/azure/azure-resource-manager/management/move-support-resources))
  has two rows whose first cell is a product name: "Cognitive Search" under Microsoft.CognitiveServices and "AKS cluster"
  under Microsoft.DevSpaces. The App's parser made them into types with a space in them. In
  [HCW-MigrateOrchestrator_App#144](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/144) such a row gets a new optional
  `notAResourceType: true` on `LearnMatrixRow`, and `diffRulesAgainstMatrix` leaves it out of the comparison and of the
  types without a rule, and returns it in a new `notTypes` list. On the live page the types without a rule go from 719 to
  718. No rule changes.
- **Reaches this edition? Yes, at the next upstream release, but nothing here calls it.** A search of this repository on
  2026-11-23 found no use of `parseLearnMoveSupport`, `diffRulesAgainstMatrix` or `LearnMatrixRow` outside this file, so
  no code, test or pane screen here changes.
- **Action here:** none until the release. The `core-update` pull request for it runs `npm ci` and `npm test` as usual.

### 2026-11-22: CSV types named `__proto__` or `constructor` no longer crash the upload (unreleased upstream fix to `migration-core`)

- Upstream's new property-based tests (random-input tests) found that a CSV row whose Type is `__proto__`, `constructor`
  or `Constructor` crashed `ingestResourcesCsv` ("finalType.toLowerCase is not a function"): the type lookup used a plain
  JavaScript object and found built-in members. Here, the lab API catches the error and the visitor gets a 500
  `internal_error` (`apps/lab-api/src/app.ts`) instead of a normal result. A tag named `__proto__` was also dropped. The fix,
  with fixes to two lookups of the same kind (Terraform state-impact files and the application-group tag), is in
  [HCW-MigrateOrchestrator_App#141](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/141).
- **Reaches this edition? Yes, at the next upstream release.** The pane's upload goes through `ingestResourcesCsv`. After
  the `core-update` pull request for that release, such a file gives a normal assessment. `learnLinkToUrl` also changes to
  return `string | undefined`; this edition does not call it.
- **Action here:** none until the release. When the `core-update` pull request arrives, run `npm ci`, `npm test` and
  `npm run e2e`.

### 2026-11-22: the Learn move-support parser drops the label after a resource type (reaches this edition at the next upstream release; nothing here uses it)

- Some rows of Microsoft Learn's move-support tables
  ([Azure resource types for move operations](https://learn.microsoft.com/azure/azure-resource-manager/management/move-support-resources))
  add a label in brackets after the type, such as `certificates (managed)` or `vpngateways (Virtual WAN)`. The App's
  `parseLearnMoveSupport` kept the label as part of the type (`microsoft.web/certificates (managed)`), so those rows never
  matched a rule. In [HCW-MigrateOrchestrator_App#134](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/134) the label moves to a
  new optional `variant` field on `LearnMatrixRow`; `diffRulesAgainstMatrix`, which since
  [HCW-MigrateOrchestrator_App#133](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/133) uses the first row for a type Learn lists twice, now prefers a row
  without a label to one with a label, and names a row's label in a new optional `learnVariant` field on `MatrixDiff`.
  On the live page the types without a rule go from 721 to 719. No rule changes.
- **Reaches this edition? Yes, at the next upstream release, but nothing here calls it.** The four names are exported by
  `@hybridcloudworks/migration-core`, which the core tarball ships. A search of this repository on 2026-11-22 found no
  use of `parseLearnMoveSupport`, `diffRulesAgainstMatrix`, `LearnMatrixRow` or `MatrixDiff` (only this file names
  them), so no code, test or pane screen here changes.
- **Action here:** none until the release. The `core-update` pull request for it runs `npm ci` and `npm test` as usual.

### 2026-11-22: four move rules marked conditional from Learn's move guidance (unreleased upstream change to the rules)

- The first real weekly Learn report upstream ([HCW-MigrateOrchestrator_App#135](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/135))
  listed rows where Learn's section points to a move-guidance page. Upstream checked each against
  [virtual machine special cases](https://learn.microsoft.com/azure/azure-resource-manager/management/move-limitations/virtual-machines-move-limitations)
  and [networking moves](https://learn.microsoft.com/azure/azure-resource-manager/management/move-limitations/networking-move-limitations)
  in [HCW-MigrateOrchestrator_App#136](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/136):
  virtual machines and virtual networks become "conditional" for resource group and subscription moves, network
  interfaces for subscription moves, and scale sets for both with human review. Each limit shows in an assessment as a
  "Constraint: …" line. Each changed rule is `ruleVersion` 1.1.0; the rules snapshot stays 1.1.35 with a new checksum.
- **Reaches this edition? Yes, at the next upstream release.** The core tarball ships `rules/azure` and
  `rules/snapshots`. A visitor who assesses a resource group or subscription move in the pane will see lower confidence
  (by 0.1) and the new constraints for those four types, and a human-review blocker on scale sets. Region moves are
  unchanged. No test here names these rules (searched 2026-11-22).
- **Action here:** none until the release. When the `core-update` pull request arrives, run `npm ci`, `npm test` and
  `npm run e2e`.

### 2026-11-18: the Learn move-support parser reads the live page (merged upstream 2026-11-22, not yet released)

- Upstream's weekly rules check compares the rules with Microsoft Learn's
  [move-support page](https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/move-support-resources).
  Since 2026-10-19 its parser had read 0 rows from that page, because the page's tables sit inside quote blocks (each line
  starts with `> `), so every weekly report said "0 disagreements". The ten rules that disagreed were fixed by hand in
  [HCW-MigrateOrchestrator_App#131](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/131) (entry below); the parser fix is in
  [HCW-MigrateOrchestrator_App#133](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/133): quoted lines are read, HTML comments are skipped, a type listed twice uses its first row,
  lower-case provider headings match, and a plain "Yes" under a note that links move guidance reads as `conditional`.
  No rule changed.
- **Reaches this edition? Only with the next upstream release, and only as types.** `parseLearnMoveSupport` and
  `diffRulesAgainstMatrix` are exported from `@hybridcloudworks/migration-core/evidence-engine`. In that release
  `LearnMatrixRow` gains the optional fields `tableInSection` and `guidance`, `MatrixDiff` gains the optional
  `learnGuidance`, a new function `learnLinkToUrl` is exported, and both functions return different results for the live
  page. This edition imports only `loadRules`
  and `defaultRulesDir` from that subpath (`apps/lab-api/src/app.ts`), so nothing here calls the changed functions. This
  change leaves the rules the core tarball ships as they are.
- **Action here:** none now. When `core-update` proposes the release that carries this, run `npm ci` and `npm test` as
  for any release.

### 2026-11-16: ten move-support rules corrected against Microsoft Learn (reaches this edition at the next upstream release)

- The App's weekly Learn report ([HCW-MigrateOrchestrator_App#130](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/130))
  said the rules and Learn agreed, but it had read no rows from Learn: the Learn page puts its tables inside quote blocks
  and the App's parser skips those lines. The comparison was run by hand against the live page
  ([Azure resource types for move operations](https://learn.microsoft.com/azure/azure-resource-manager/management/move-support-resources)),
  and the App changes ten rules in `rules/azure` in [HCW-MigrateOrchestrator_App#131](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/131): metric alerts,
  user-assigned managed identities, NAT gateways and application gateways become "unsupported" for resource group and
  subscription moves (recreate instead); private endpoints, load balancers (subscription), public IP addresses
  (subscription) and snapshots become "conditional"; VM extensions become "unsupported" for a region move; Azure SQL
  databases become "conditional" for a region move. Snapshots, load balancers and private endpoints also require human
  review, because what decides the move (full or incremental, Basic or Standard SKU, which private-link resource) is not
  in the inventory; such a resource shows the blocker "Rule requires human review before this disposition is accepted".
  Each is `ruleVersion` 1.1.0; the rules snapshot becomes 1.1.35.
- **Reaches this edition? Yes, at the next upstream release.** The core tarball ships `rules/azure` and
  `rules/snapshots` (`scripts/assemble-packages.mjs`), so the `core-update` pull request for that release brings the new
  rules. No application code or test in this repository names these rules or the snapshot version (searched 2026-11-16; only this file does), so no test here is
  expected to change, but an assessment a visitor runs in the pane will show the new support states, reason codes and
  sources for those resource types.
- **Action here:** none until the release. When the `core-update` pull request arrives, run `npm ci`, `npm test` and
  `npm run e2e`, and check that the pane shows snapshot 1.1.35 or later.

### 2026-11-14: the sample export moves to the HCW naming convention (sample data, not an upstream release)

- The owner decided on 2026-11-14 that the MigrateOrchestrator sample data uses the convention of the other HCW
  repositories: subscription id `00000000-0000-0000-0000-000000000001` and `hcw-sample-*` names (`hcwsamplest*` and
  `hcwsampleacr*` where Azure forbids hyphens). The App changes its sample export, its golden reports and its tests in
  [HCW-MigrateOrchestrator_App#126](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/126); the name mapping table and the golden-file comparison are there.
- **Reaches this edition? Not through a release.** The published tarballs do not contain `samples/`
  (`scripts/assemble-packages.mjs` packs `dist`, the rules, a README and the licence only), so no package or pin changes. This
  edition keeps its own copy of `samples/resources-csv/sample-resources.csv` (the pane's sample download and the input of
  the lab API tests and the browser suite), and it is replaced with the App's new copy in the same pull request as this
  entry, with the two tests that named the old storage account, VM and subscription id.
- **Action here:** done in that pull request. If the App's sample export changes again, copy it here the same way and
  run `npm test` and `npm run e2e`.

### 2026-11-14: the workflow runtime check is refreshed to the website's round five, the last planned round (a shared test, not an upstream release)

- `tests/security/workflow-runtime-setup.test.mjs`, the test that fails a workflow step that runs Node.js or Python
  before its job has chosen the version, is shared with the upstream App. Both copies come from the website's
  `scripts/workflow-runtime-setup.test.mjs`, which changed a fifth time in
  [HCW-HybridCloudWorks#1726](https://github.com/saulpatinojr/HCW-HybridCloudWorks/pull/1726): a step whose `shell:` is
  written but empty now uses the job's or the workflow's default shell, as GitHub's runner does (the Python copies
  changed the same way in [HCW-NetworkEyes_App#405](https://github.com/saulpatinojr/HCW-NetworkEyes_App/pull/405)). This
  edition's copy is brought up to that round in the same pull request as this entry; the App's copy moves in
  [HCW-MigrateOrchestrator_App#125](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/125), opened
  alongside this one.
- **The last planned round.** The owner decided on 2026-11-14 that round five is the last planned round. After it, this
  check changes only when (1) a real HCW workflow trips it or would get past it, or (2) a reviewer shows a way past it
  that a workflow could plausibly be written with. Any other edge case a reviewer raises is added to the known-limits
  list in the test file's header, not to a new round.
- **Reaches this edition? Yes, as a test only.** No package, pin, lab behaviour or workflow changes; every workflow here
  passes the stricter check as it is. See the `CHANGELOG.md` entry for what the check now catches.
- **Action here:** done in that pull request. When either copy changes again, change the other the same way: keep the
  logic identical to the website's and keep only the lists different.

### 2026-11-14: the workflow runtime check is refreshed to the website's round four (a shared test, not an upstream release)

- `tests/security/workflow-runtime-setup.test.mjs`, the test that fails a workflow step that runs Node.js or Python
  before its job has chosen the version, is shared with the upstream App. Both copies come from the website's
  `scripts/workflow-runtime-setup.test.mjs`, which changed a fourth time in [HCW-HybridCloudWorks#1725](https://github.com/saulpatinojr/HCW-HybridCloudWorks/pull/1725): it reads `coproc`,
  reads a step's `shell:` as the runner passes it on, treats a `shell:` holding a GitHub expression it cannot read
  as able to run either runtime, and holds Python to 3.15.2. The line reader both copies use now keeps whether a
  job's `shell:` is its own, as the Python copies' reader does ([HCW-NetworkEyes_App#403](https://github.com/saulpatinojr/HCW-NetworkEyes_App/pull/403)).
  This edition's copy is brought up to that round in the same pull request as this entry. The App's copy
  (`HCW-MigrateOrchestrator_App`) reached round four in
  [HCW-MigrateOrchestrator_App#123](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/123), merged on
  2026-11-14. It also carries this edition's later fix for a job whose `shell:` is empty
  ([pull request 80](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/pull/80)): compared on 2026-11-14,
  the two copies differ only in their header comment and in their lists of allowed exceptions with the comments above
  them.
- **Reaches this edition? Yes, as a test only.** No package, pin, lab behaviour or workflow changes; every workflow here
  passes the stricter check as it is. See the `CHANGELOG.md` entry for what the check now catches.
- **Action here:** done in that pull request. When either copy changes again, change the other the same way: keep the
  logic identical to the website's and keep only the lists different.

### 2026-11-14: the workflow runtime check is refreshed to the website's round three (a shared test, not an upstream release)

- `tests/security/workflow-runtime-setup.test.mjs`, the test that fails a workflow step that runs Node.js or Python
  before its job has chosen the version, is shared with the upstream App. Both copies come from the website's
  `scripts/workflow-runtime-setup.test.mjs`, which changed a third time in
  [HCW-HybridCloudWorks#1722](https://github.com/saulpatinojr/HCW-HybridCloudWorks/pull/1722); the line reader both
  copies use comes from the Python copies' third round
  ([HCW-NetworkEyes_App#399](https://github.com/saulpatinojr/HCW-NetworkEyes_App/pull/399)). This edition's copy was
  brought up to that round in its own pull request, and the App (`HCW-MigrateOrchestrator_App`) gets the same change in
  its own pull request: the logic, the reader and the test cases are the same in both, and only the lists of allowed
  exceptions and each repository's own tests differ.
- **Reaches this edition? Yes, as a test only.** No package, pin, lab behaviour or workflow changes; every workflow here
  passes the stricter check as it is. See the `CHANGELOG.md` entry for what the check now catches.
- Copilot's review of these pull requests found six more ways past the check, a review of those fixes one more, and
  Copilot's second round six more (a `sudo` inside a script `sudo` runs, a PATH replaced, removed or cleared for one
  command, the runner's interpreter named directly, one-line `case` clauses, `${{ matrix.* }}` in the workflow-level
  `env:`, pipx under a step's `shell:`, free-threaded Python names such as `python3.14t`, a listed step under a sudo
  `shell:`, and a `defaults:` written as a one-line mapping, which the line reader both copies use used to cut at its
  first `}`); the website fixed them first
  ([HCW-HybridCloudWorks#1723](https://github.com/saulpatinojr/HCW-HybridCloudWorks/pull/1723)), and both copies carry
  the fixes in their own pull requests, the line reader's part included.
- **Action here:** done in that pull request. When either copy changes again, change the other the same way: keep the
  logic identical to the website's and keep only the lists different.

### 2026-11-13: the workflow runtime check is refreshed to the website's round two (a shared test, not an upstream release)

- `tests/security/workflow-runtime-setup.test.mjs`, the test that fails a workflow step that runs Node.js or Python
  before its job has chosen the version, is shared with the upstream App. Both copies come from the website's
  `scripts/workflow-runtime-setup.test.mjs`, which changed a second time in
  [HCW-HybridCloudWorks#1719](https://github.com/saulpatinojr/HCW-HybridCloudWorks/pull/1719). This edition's copy was
  brought up to that round in its own pull request, and the App (`HCW-MigrateOrchestrator_App`) gets the same change in
  its own pull request: the logic and the test cases are the same in both, and only the lists of allowed exceptions
  differ (the App's names its `release-cli.yml` build step and reads its composite action, `self-merging-pr`).
- **Reaches this edition? Yes, as a test only.** No package, pin, lab behaviour or workflow changes; every workflow here
  passes the stricter check as it is. See the `CHANGELOG.md` entry for what the check now catches.
- **Action here:** done in that pull request. When either copy changes again, change the other the same way: keep the
  logic identical to the website's and keep only the lists different.

### 2026-11-05: the HCW Main Admin App is also used by two App repositories (credential notes only)

- On 2026-11-04 the lockfile workflow in two other App repositories, `HCW-CloudCrawler_App` and `HCW-CloudAssessor_App` (not this edition's
  upstream) were changed to push Dependabot's regenerated
  lockfile exports with the HCW Main Admin GitHub App, the App this repository's `core-update.yml` uses ([HCW-CloudCrawler_App#71](https://github.com/saulpatinojr/HCW-CloudCrawler_App/pull/71), [HCW-CloudAssessor_App#87](https://github.com/saulpatinojr/HCW-CloudAssessor_App/pull/87); owner decision on [HCW-CloudCrawler_App#70](https://github.com/saulpatinojr/HCW-CloudCrawler_App/issues/70)). Once the owner installs it there, the App is on six repositories, not four.
- **Reaches this edition? Only the notes.** No engine, pin, workflow behaviour or test changes here. Those two
  repositories hold a separate private key as Dependabot secrets, so rotating this repository's key is unchanged. The
  `core-update.yml` comment and `VALIDATION.md` now say where the App is installed.

### 2026-10-27: upstream release `v0.4.1` (the appliance is fixed; the tarballs' contents do not change)

- Upstream release [`v0.4.1`](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/releases/tag/v0.4.1) fixes the **appliance** API, which in `v0.4.0` cannot start against an Azure database (the database library discarded the sign-in token provider), and the appliance's Terraform. Pull requests [98](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/98) (Terraform names and the zone setting) and [99](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/99) (the API's database connection). Pull request [100](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/100) raises the version and adds one more API fix (a repeated option in `DATABASE_URL` is refused). Also in this range, none of it reaching this edition: [95](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/95) (the image-publish workflow), [96](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/96) (a rules report) and [97](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/97) (a Terraform database-subnet setting).
- **Reaches this edition? Only version numbers.** The appliance API (`apps/appliance-api`) and the Terraform are not in the two tarballs, and this edition cannot construct an Azure credential. The extracted `v0.4.0` and `v0.4.1` tarballs differ in nothing but the `version` in both tarballs' `package.json` and, in `migration-ui`, the exact version of `migration-core` it depends on (107 files in core and 30 in ui, in both releases); the file names carry the version too.
- **Action here:** done. The `core-update` [pull request 54](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/pull/54) moved both pins from `v0.4.0` to `v0.4.1` and merged after its required checks passed. The downloaded tarballs' hashes were compared with the lock file (see the table).

### 2026-10-25: upstream release `v0.4.0` (adopted here on 2026-10-26; this entry was added late, on 2026-10-27)

- Upstream release [`v0.4.0`](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/releases/tag/v0.4.0), tagged 2026-10-25. Upstream commits since `v0.3.1` in `packages/`, `rules/` or the assembly script (from `git log v0.3.1..v0.4.0 -- packages rules scripts/assemble-packages.mjs`), split by whether they reach the two tarballs. **They do:** log redaction (JWTs and PEM private keys are hidden, upstream pull request [81](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/81); values are redacted by structure, pull request [90](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/90), a wider security hardening change), the per-cell length cap and the expression and escaping fixes ([88](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/88)), the UI dependency ranges (Radix UI and react-dom, pull requests [29](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/29), [33](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/33), [37](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/37) and [38](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/38)) and the new repository address that the assembly script writes into the tarballs' `package.json` ([68](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/68)). **They do not:** the Entra `nbf` check ([67](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/67)), more refused credential variables ([64](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/64)) and a comment that follows this edition's new name ([70](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/70)), which are in `azure-auth` and `azure-arm`, two packages that are never published (`NEVER_PUBLISHED` in `scripts/assemble-packages.mjs`).
- **Reaches this edition? Yes.** The two behaviours announced in the next two entries (redaction of tokens and private keys in logs; the 65,536-character cell limit and the expression fixes) arrived with this release. It was adopted by [pull request 49](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/pull/49), merged on 2026-10-26 after its `ci` run passed.
- **Action here:** none now. This entry only closes the follow-up the next two entries asked for ("add that release to this file").

### 2026-10-25: the next core release limits one CSV cell to 65,536 characters and fixes slow expressions (upstream pull request 88)

- **Update 2026-10-27:** this arrived with upstream `v0.4.0` (adopted by [pull request 49](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/pull/49) on 2026-10-26); see the `v0.4.0` entry above.
- Upstream [pull request 88](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/88) (ticket [77](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/issues/77)) changes three published modules. (1) `csv-ingestion`: `ingestResourcesCsv()` now skips a row that has a cell longer than 65,536 characters, with a warning that names the row and column, and refuses a file whose header cell is that long. Until now the only limits were the whole upload (5 MB) and the row count (5,000), so one cell could be 5 MB. (2) `terraform-generator`: the function that turns a resource name into a Terraform identifier no longer has a regular expression that a long run of underscores could make very slow. (3) `report-engine`: a backslash in a name or note is now doubled in the Markdown reports so it cannot cancel the escape of a `|` and split a table row.
- **Reaches this edition? Yes; it arrived with `v0.4.0`.** (Written while `v0.3.1` was pinned, which still has the old behaviour.) This edition's upload path (`apps/lab-api/src/app.ts`) passes only `maxRows` and `maxBytes`, so it gets the new cell limit as the default without a code change. The limits this edition must never weaken (5 MB, 5,000 rows) are untouched. Visible effect for a visitor: a CSV with a 65,537-character cell loses that one row and sees the warning; a normal export is not affected (the longest real value, the tags cell, is about 40,000 characters at most).
- **Action here (as written on 2026-10-25; done, see the update above):** none now. When the `core-update` pull request for the release that carries it arrives, run `npm ci`, `npm test` and `npm run e2e`, and add that release to this file.

### 2026-10-25: the next core release hides sign-in tokens and private keys in logs (upstream pull request 81)

- **Update 2026-10-27:** this arrived with upstream `v0.4.0` (adopted by [pull request 49](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/pull/49) on 2026-10-26); see the `v0.4.0` entry above.
- Upstream [pull request 81](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/81) fixes `redact()` in `@hybridcloudworks/migration-core/observability`, the function that hides secrets before a log line is written. Before, a JWT (a sign-in token that starts `eyJ`) and a PEM private key block were not hidden: the old code kept everything before the first `=` or `:` of the match, and those two have neither, so the token or key stayed in the log with `=[REDACTED]` added after it. Now both are replaced whole with `[REDACTED]`, values such as `password=...` still keep their key name, and the patterns cannot be slowed down by a very long line. The ticket is [upstream issue 77](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/issues/77).
- **Reaches this edition? Yes; it arrived with `v0.4.0`.** (Written while `v0.3.1` was pinned, which still has the old function.) The lab API builds its logger with `createLogger` from that module (`apps/lab-api/src/app.ts`), and `createLogger` runs every message and every text attribute through `redact()`. This edition's own log lines carry request ids, counts and error messages, never a request body or a CSV row, so no leak is known here; the change closes the gap for any token or key that does reach a message (an error message, for example).
- **Action here (as written on 2026-10-25; done, see the update above):** none now. When the `core-update` pull request for the release that carries it arrives, run `npm ci`, `npm test` and `npm run e2e`, and add that release to this file. Nothing in this edition's code needs to change.

### 2026-10-25: this edition's lab image was renamed (now `img-mo-lab-addon`)

- The lab image is now `docker.io/hybridcloudworks/img-mo-lab-addon` (owner naming convention `img-<short name>-<job>-<type>`), and its tag is the full release tag (`v0.3.1`, not `0.3.1`). The container name on the lab host is unchanged.
- **Reaches this edition? Only the image name.** The release tarball pins, hashes and the `core-update` workflow are unchanged. The Docker OIDC connection must allow this repository to push to the new Docker Hub repository before the next `v*` tag; see `CHANGELOG.md` and `docs/deployment/lab-host.md`.

### 2026-10-24: the upstream repository was renamed (now `HCW-MigrateOrchestrator_App`)

- The upstream product `saulpatinojr/HCW-AzMigrateOrchestrator_App` is now `saulpatinojr/HCW-MigrateOrchestrator_App`
  (upstream pull request [68](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/68) updates its own references).
  GitHub redirects the old address, including release downloads, so nothing broke at the moment of the rename.
- **Reaches this edition? Yes, and it is a change here.** `package.json` and `package-lock.json` now name the new address in the two
  `v0.3.1` tarball URLs. The release tag is the same and the `integrity` hashes were not touched, because the files are the
  same files; only the address in front of them changed. `core-update.yml` now looks for releases at the new name
  (`UPSTREAM`); the way it reads the pinned tag and rewrites it does not depend on the repository name. The rest are links
  and descriptions in the documents.
- This edition was renamed on 2026-10-24 from `HCW-AzMigrateOrchestrator_Addon` to `HCW-MigrateOrchestrator_AddOn`, to match the upstream App and the other add-ons. GitHub redirects the old address.
- Left as written on purpose: the older changelog entry that records what happened at the time, and the ADR copies, which say
  where they were copied from.
- From upstream `v0.4.0` on (update 2026-10-27), the tarballs' `package.json` files name the new repository address (the upstream assembly script was updated).
  That is metadata only. Nothing to run beyond the usual `core-update` check.
- The old address keeps redirecting only while nobody creates a repository with the old name. Do not reuse it.

### 2026-10-24: documentation, repository protection and CI upstream

| Upstream change | Reaches this edition? | Action here |
|---|---|---|
| [#62](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/62): README, plan, validation record and manifest label brought up to date; adds the rule that asks for entries in this file | No code. Docs only | None. This file exists because of it |
| [#61](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/61): `appliance-image` is a required check on upstream `main` | No. It guards the appliance image, which this edition does not build or ship | None |
| [#60](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/60): the appliance's Terraform `image_ref` has no `:latest` default and must be an exact `@sha256:` digest | **No.** The Terraform root `infrastructure/terraform/appliance-azure` is upstream-only. This edition deploys its own image, `docker.io/hybridcloudworks/img-mo-lab-addon`, by digest through the website's `addons` Ansible role (`docs/deployment/lab-host.md`), and that path is unchanged | None |
| [#59](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/59): pull requests upstream now build, lint (hadolint), scan (Trivy) and start the appliance image | No. Same reason as #61 | None |
| [#58](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/58): documentation drift after the repository split fixed upstream; the ledger and matrix now mark `apps/lab-api`, `apps/lab-web`, `apps/ui-harness`, `docs/demo/*` and `infrastructure/coder` as owned by this edition | Docs only; confirms what this edition owns | None |
| [#57](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/57): a manual administration workflow applies upstream rulesets for `main` and for `v*` tags | **Yes, in effect.** Release tags upstream can no longer be deleted, updated or created by anyone without the ruleset's bypass role (see the Tags row), so the release URLs and integrity hashes pinned here stay valid | Keep pinning by exact tag. Never point the pin at `main` or at a tag that is not a published release |
| [#41](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/41) and [#56](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/56): plain-language rules for talking to the owner in upstream `CLAUDE.md` | No | None |

Published but not changed: the appliance image upstream was **not** published for `v0.3.0` or `v0.3.1` (the `publish-images`
job is skipped while `DOCKERHUB_ENABLED` is not set; upstream ticket [#42](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/issues/42)).
That affects only the enterprise appliance. This edition's own image publishes from this repository.

### 2026-10-18 and 2026-10-19: dependency updates upstream (merged Dependabot pull requests)

| Upstream change | Reaches this edition? | Action here |
|---|---|---|
| [#29](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/29) and [#38](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/38) `@radix-ui/react-dialog` to 1.3.1, [#33](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/33) `@radix-ui/react-tabs` to ^1.2.1, [#37](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/37) `react-dom` to 19.3.1 | **Yes; arrived with upstream `v0.4.0` (update 2026-10-27).** `packages/ui/package.json` now declares `@radix-ui/react-dialog` ^1.3.1, `@radix-ui/react-tabs` ^1.2.1 and a `react-dom` peer of ^19.3.1 (they were ^1.1.6, ^1.1.3 and ^19.0.0 in `v0.3.1`). This edition's lock held dialog 1.1.23 and tabs 1.1.21 before the `v0.4.0` re-lock; it now holds dialog 1.3.1 and tabs 1.2.1. Its `react-dom` is already 19.3.1, which satisfies the new peer | Done when [pull request 49](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/pull/49) adopted `v0.4.0` (2026-10-26). The two places the explorer uses them are the decision-detail dialog (`DecisionDetail`) and the generated-files tabs (`GeneratedFiles`) |
| [#36](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/36) `@azure/msal-browser`, [#35](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/35) dev group, GitHub Actions updates ([#26](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/26), [#27](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/27), [#28](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/28), [#31](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/31), [#40](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/40)) | No. Appliance web app, upstream dev tooling and upstream workflows only | None |
| [#34](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/34): a refreshed Microsoft Learn move-support diff report | No. It is a report under `rules/reports/`, outside the shipped rule corpus; the rules and snapshot (35 rules, 1.0.35) are unchanged | None |

### 2026-10-11: build tooling upstream

| Upstream change | Reaches this edition? | Action here |
|---|---|---|
| [#23](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/23): upstream builds with TypeScript 7, Vite 8 and `@vitejs/plugin-react` 6 | **Yes; arrived with upstream `v0.4.0` (update 2026-10-27).** The published `dist/` and type declarations are compiled by the release workflow, and the upstream root `package.json` moved from TypeScript ^5.6.3 (`v0.3.1`) to ^7.0.2 (`v0.4.0`). `v0.3.1` was built before this change | Done when [pull request 49](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/pull/49) adopted `v0.4.0` (2026-10-26). This edition's code consumes the published `.d.ts` files, so `npm run typecheck` is the check that matters here |
| [#24](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/24) and [#25](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/pull/25): upstream workflow credentials and README | No | None |

### 2026-10-11: release `v0.3.1` (adopted here then; since replaced by `v0.4.0` and `v0.4.1`)

`v0.3.1`: the questionnaire keeps focus, destination region is a select, and portal exports without a RESOURCE ID column derive ids from RESOURCE LINK
(upstream `CHANGELOG.md`, section 0.3.1). This edition adopted it (`package.json` pin and `package-lock.json` integrity at the time).

## Upstream decisions that affected this edition (all closed as of 2026-10-27)

All five are closed upstream (#42 on 2026-10-26, #44, #46 and #52 on 2026-10-25, #53 on 2026-10-26; UTC dates from the tickets). None of them blocked this edition.

| Upstream ticket | What it decides | Why it matters here |
|---|---|---|
| [#42](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/issues/42) | Whether and when the enterprise appliance image is published to Docker Hub | None for the pane. Closed: the appliance image is published from a `v*` tag; `v0.4.0` and `v0.4.1` have one, `v0.3.x` has none |
| [#52](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/issues/52) | Release hygiene: per-job permissions, one job creating the release, an SBOM, a post-release check of the tarballs | Closed. The tag half is done (see #57 above). Two SBOM files (`amo-cli-<version>.cdx.json` and `hybridcloudworks-migration-packages-<version>.cdx.json`) are now published next to the tarballs on `v0.4.0` and `v0.4.1`; the URLs this edition pins did not change |
| [#44](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/issues/44) | Whether the appliance API gets an origin allow-list or is documented as same-origin only | None. This edition has its own exact-origin CORS and must not copy any wildcard |
| [#46](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/issues/46) | Role model for the appliance's Entra sign-in | None. This edition has no sign-in by design |
| [#53](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/issues/53) | Appliance Terraform hardening (subnet firewalls, backup, private endpoint) | None. Upstream infrastructure only |

## Known documentation errors outside this repository

- The GitHub Release notes for this edition's `v0.3.1` say it adopts "`@amo/migration-core` and `@amo/report-templates`". The
  packages are `@hybridcloudworks/migration-core` and `@hybridcloudworks/migration-ui`. Release notes are published text, so this
  was not edited; an owner can correct it on the [release page](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/releases/tag/v0.3.1).
