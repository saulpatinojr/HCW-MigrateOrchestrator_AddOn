# CLAUDE.md — working agreement for Claude Code in this repository

This is `saulpatinojr/HCW-MigrateOrchestrator_AddOn`, the **downstream web-front edition** (ADR-0028): the CSV lab API, the
pane app the website frames (`apps/lab-web`), the browser e2e suite, the lab image and the integration guide (`INTEGRATION.md`). The engine, rules, CLI and UI
components live upstream in `saulpatinojr/HCW-MigrateOrchestrator_App` and arrive here as `@hybridcloudworks/migration-core`
and `@hybridcloudworks/migration-ui`. Nothing here may reach Azure; `tests/security/edition-boundary.test.mjs` enforces it.

- Dependency contract (ADR-0030): `package.json` pins both packages as the tarballs attached to the upstream GitHub
  Release of one `v*` tag, by URL; `package-lock.json` carries their integrity hash and `npm ci` verifies it. No sibling
  checkout, no registry. `core-update.yml` bumps both URLs and re-locks when a newer release exists; never edit the URLs
  by hand to `main` or to two different tags.
- **Read `UPSTREAM.md` before changing behaviour or bumping the upstream pin** (what changed upstream, whether
  it reaches this edition, what to run). Add an entry to it whenever an upstream change reaches this edition, including
  every `core-update` pull request you merge, and keep its "Current upstream state" table true.
- Do not change engine behaviour, rules or UI components here: change them upstream, release, and let `core-update` bring the
  release down. Only this edition's own code (lab API, harness, e2e, infra, the root documents) is edited here.
- Run `npm ci` then `npm test` and, for anything touching the
  explorer or the API, `npm run e2e` before claiming anything works. Never claim a check passed that you did not run.
- Never weaken: the lab's inability to construct an Azure provider, the unauthenticated confidence cap, owner-token isolation,
  the 5 MB / 5,000-row limits, exact-origin CORS, fail-closed human verification on uploads, the per-client rate limit and
  concurrency cap, `frame-ancestors` from env, the "not production" labels.
- The pane app is `apps/lab-web`; the site frames it at `/tools/migration`. Keep the pane protocol (`{ type: 'hcw-addon',
  id: 'migration', state }` posted to `/api/health.siteOrigins` on transitions only; states `loading|ready|working|unavailable`;
  `navigate`), the flat `/api/health` envelope and the `X-Addon-*` headers (`INTEGRATION.md`, the integration guide).
  No vendor names in anything a visitor can read in the pane.
- `tests/contract/addon-contract.test.mjs` holds this add-on to the rules all four add-ons share. `addon-contract.json`, the list of
  rules, is the same file in the other three: change it in all four, never here alone (the note at the top of the test says how).
- No secrets, tokens, customer inventories or real tenant/subscription IDs anywhere, including fixtures and tests.
- Owner-pasteable commands: no placeholders; bash and PowerShell both acceptable.
- A new credential (a token, key, password or certificate), or a workflow that reads one, is registered in the website repository
  in the same piece of work: a row in its credential register, which gives it a renewal reminder, and its rows in the two standards
  pages. The rule and the files are in that repository's `.claude/CLAUDE.md`, under "A new credential arrives with its register
  row, its test and its reminder". `CLAUDE_CODE_OAUTH_TOKEN`, which `.github/workflows/claude.yml` signs in with, is registered
  there as `gh-claude-code-oauth-token`; it expires a year after the owner makes it.
- ADRs share one numbering with the App and are written on the HCW documentation site, https://docs.hybridcloudworks.com/apps/migrate-orchestrator/decisions/ (the
  website repository's `docs/apps/migrate-orchestrator/decisions/`; next number 0036). Nothing is copied here: a record that shapes
  this edition gets a row on the site's https://docs.hybridcloudworks.com/addons/migrate-orchestrator/decision-log/ page instead.
  Record limitations in `VALIDATION.md`.

## Documentation model

Long-form documentation of this edition (site routes, lab-host deployment, the guided lab, the operations runbook, the threat
model, the user guide and the output bundle) is not written in this repository. It goes on the HCW documentation site,
https://docs.hybridcloudworks.com/addons/migrate-orchestrator/, which is written in the `docs/addons/migrate-orchestrator/`
folder of the website repository `saulpatinojr/HCW-HybridCloudWorks` (owner decisions of 2026-12-20, "the wiki does not exist
anymore and /docs should not [be] documentation", and of 2026-12-21, which moved the AddOns' own documentation). There is no
`docs/` folder here: `scripts/check-docs-location.mjs` (run by `npm test` through `tests/end-to-end/docs-location.test.mjs`)
refuses prose under `docs/` and any `wiki/` folder, and fails on a relative link in this repository's Markdown that points at
nothing. The GitHub wiki is retired: do not write to it or link to it. What stays here is what code, tests, workflows or the
people working on the code read: the root files (`README.md`, `CHANGELOG.md`, `VALIDATION.md`, `UPSTREAM.md`, `INTEGRATION.md`,
`AGENTS.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, this file), the `.github/` templates and skills, the short
READMEs under `infrastructure/`, and the API contract `apps/lab-api/openapi.yaml`. `INTEGRATION.md` stays because
`.github/workflows/guide-drift.yml` compares its catalogue row with the website's. Destination is decided by content, not
filename, and there must never be two sources of truth for one page. A change here that makes a site page wrong (a setting, a
route, a release step, a limit) comes with a pull request in the website repository that corrects the page.
