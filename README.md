<p align="center">
  <img src=".github/assets/banner.svg" alt="MigrateOrchestrator lab edition banner in the app's own pink: the Hybrid Cloud Works logo and name, a 'Lab edition' pill, the product name and the words 'Upload an inventory CSV and see how each resource moves. No sign-in, no Azure connection, by design', beside resources moving from a source estate to a destination, with one left for validation. It has a light and a dark version." width="100%">
</p>

<p align="center">
  <a href="https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/actions/workflows/ci.yml"><img src="https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/actions/workflows/ci.yml/badge.svg" alt="ci workflow status"></a>
  <a href="https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/actions/workflows/security.yml"><img src="https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/actions/workflows/security.yml/badge.svg" alt="security workflow status"></a>
  <a href="https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/actions/workflows/core-update.yml"><img src="https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/actions/workflows/core-update.yml/badge.svg" alt="core-update workflow status"></a>
  <a href="https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/releases/tag/v0.4.4"><img src="https://img.shields.io/badge/engine-App%20v0.4.4-8C3458?logo=github" alt="engine pinned to the App's v0.4.4 release"></a>
  <a href="https://docs.hybridcloudworks.com/apps/migrate-orchestrator/decisions/0029-node-26-runtime-floor/"><img src="https://img.shields.io/badge/node-%3E%3D26-339933?logo=node.js&logoColor=white" alt="Node 26 or newer"></a>
  <a href="https://hub.docker.com/r/hybridcloudworks/img-mo-lab-addon"><img src="https://img.shields.io/badge/docker.io-hybridcloudworks%2Fimg--mo--lab--addon-2496ED?logo=docker&logoColor=white" alt="lab image on Docker Hub"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/saulpatinojr/HCW-MigrateOrchestrator_AddOn" alt="MIT license"></a>
</p>

Most migration plans I have seen start as a spreadsheet export and a week of reading. I wanted an architect to see, in
a few minutes and without signing in anywhere, how each resource in that export would move and why, so I built this
small edition for the website.

This is the **lab edition** of [MigrateOrchestrator](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App), the
small version that runs on the Hybrid Cloud Works website at
[hybridcloudworks.com/tools/migration](https://hybridcloudworks.com/tools/migration). Upload the `resources.csv` the Azure
portal exports, answer a few questions or skip them, and see how every resource would move: the evidence, the confidence,
the prerequisites and risks, and generated Terraform, scripts and runbooks you can download as a bundle.

## Why a lab edition

The full App is an appliance you deploy into your own Azure tenant and sign in to. That is a lot to ask of someone who
only wants to see whether the answers are any good. The lab edition answers that question in two minutes: no account,
no sign-in, nothing installed, and nothing it could do to an Azure estate even if it tried.

- **It reads only the CSV you give it.** It never asks for credentials and has no code that can reach Azure.
- **It cannot execute anything.** The engine runs in its lab edition, whose highest level is planning; the approval
  gate refuses every Azure operation for it.
- **It forgets.** Inventories are held in memory only, and expire after two hours or when you press
  **Delete my data now**.
- **It is honest about what an export can tell you.** Conclusions from an inventory alone are capped below the "high"
  confidence band, and the pane says that only an exported inventory was analysed.

> [!IMPORTANT]
> **Not production.** This is a reference implementation for trying the engine on an inventory export. Its results are
> labelled as such, and every limitation is recorded in [`VALIDATION.md`](VALIDATION.md). For a signed-in assessment of
> a live estate, see the [full App](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App) and its
> [documentation](https://docs.hybridcloudworks.com/apps/migrate-orchestrator/).

![The Migration Explorer pane after a run on the built-in sample: summary tiles (29 resources, 1 that needs validation, high complexity, and how many resources fall under each way of moving, such as 7 native-move and 11 recreate-and-migrate), a notice that only an exported inventory was analysed and no Azure tenant was accessed, the "Download output bundle" and "Delete my data now" buttons, and the first rows of the resources table.](.github/assets/migration-sample-result.png)

*What a run looks like, on the built-in synthetic sample*
([`samples/resources-csv/sample-resources.csv`](samples/resources-csv/sample-resources.csv), also served at
`/api/sample.csv`): subscription `00000000-0000-0000-0000-000000000001`, every resource named `hcw-sample-*`. The
[user guide](https://docs.hybridcloudworks.com/addons/migrate-orchestrator/user-guide/) walks through the pane and the
[output bundle](https://docs.hybridcloudworks.com/addons/migrate-orchestrator/output-bundle/) page lists every file you
get back.

## Limits

Every number below is enforced in code.

| | Limit | What happens past it |
|:--:|---|---|
| **5 MB** | Largest upload | `413 too_large`, before anything is parsed |
| **5,000** | Rows read from one inventory | The rest are ignored, and the result carries a warning saying so |
| **120 min** | How long an assessment lives in memory | Swept away; its links stop working |
| **200** | Assessments held at once | The oldest is dropped to make room |
| **10 per 10 min** | Uploads from one client | `429 rate_limited` with `Retry-After` |
| **2** | Assessments running at once | `503 overloaded` with `Retry-After: 5` |
| **10 min** | Lifetime of a bundle download link | The link expires; ask for a new one |

The first three come from the engine's `API_LIMITS` (`@hybridcloudworks/migration-core/contracts`); the rest are in
[`apps/lab-api/src/store.ts`](apps/lab-api/src/store.ts) and [`apps/lab-api/src/app.ts`](apps/lab-api/src/app.ts). The
lifetime, rate limit and concurrency can be tuned with `AMO_ASSESSMENT_TTL_MINUTES`, `AMO_RATE_LIMIT_POSTS`,
`AMO_RATE_LIMIT_WINDOW_MINUTES` and `AMO_MAX_CONCURRENT`, which accept positive whole numbers only, so a typo cannot
switch a limit off ([`apps/lab-api/src/config.ts`](apps/lab-api/src/config.ts)).

## The boundary

| The lab edition does | It never does |
|---|---|
| Parse an uploaded CSV in memory | Hold an Azure credential, token or key |
| Run the App's engine, rules and agents in its lab edition | Import the App's Azure clients (`azure-auth`, `azure-arm`, `azure-execution`); they are not in the published packages |
| Answer only the exact origins it is configured for (CORS) | Allow itself to be framed by any page not listed in its `frame-ancestors` setting (default: none) |
| Accept anonymous uploads only after human verification | Accept an upload when verification is not configured: it answers `503` and fails closed |
| Return an assessment only to the browser holding its owner token | Show one person's assessment to another: tokens are stored hashed, compared in constant time, and a wrong one gets `404` |
| Write content-free log lines | Write an inventory to disk or to a log |

[`tests/security/edition-boundary.test.mjs`](tests/security/edition-boundary.test.mjs) fails the build if anything here
could reach Azure: an Azure SDK import, an Azure client subpath of the engine package, or an execution level.

## How it fits together

```mermaid
flowchart LR
  APP["MigrateOrchestrator App<br/>v* GitHub Release"] -- "migration-core and migration-ui<br/>tarballs, pinned by URL and hash" --> API
  subgraph Lab["This repository: lab image"]
    API["CSV lab API<br/>apps/lab-api"]
    PANE["Pane<br/>apps/lab-web"]
    API -- "serves" --> PANE
  end
  USER["Visitor's browser"] -- "uploads resources.csv" --> SITE["hybridcloudworks.com<br/>/tools/migration"]
  SITE -- "sandboxed frame" --> PANE
  PANE -- "same-origin /api/*" --> API
  API -- "plan and bundle,<br/>expires after two hours" --> USER
```

### What it runs

The engine, rules and UI components are not written here. They are the App's two packages,
`@hybridcloudworks/migration-core` and `@hybridcloudworks/migration-ui`, installed from the tarballs attached to one App
release. [`package.json`](package.json) names both by URL (today `v0.4.4`) and `package-lock.json` carries their
integrity hashes, so `npm ci` refuses a tarball that changed. A new App release arrives through
[`core-update.yml`](.github/workflows/core-update.yml): every six hours it checks for a newer release, checks
GitHub's signed record that the App's own release workflow built the tarballs (and stops if it did not), installs it, runs
this repository's unit tests and browser tests against it with no secrets present, and opens a pull request that moves
both URLs and the lock together, labelled `compatible` or `needs-adaptation`. Nothing is ever taken from the App's `main`
branch. [`UPSTREAM.md`](UPSTREAM.md) is the running note of what each release changed.

## Run it locally

You need Node 26 or newer. `npm ci` is the whole setup, because the two engine packages come from the pinned release
URLs.

```bash
npm ci && npm test                         # API, contract, boundary, manifest and no-secrets tests
npm run build                              # API (tsc) and pane (vite)
AMO_ALLOW_NO_TURNSTILE=1 npm run lab:api   # pane and API on http://localhost:8080, human verification off
npm run e2e                                # browser tests through a host page with the site's sandbox
```

The same in PowerShell:

```powershell
npm ci; npm test; npm run build; $env:AMO_ALLOW_NO_TURNSTILE="1"; npm run lab:api
```

> [!WARNING]
> `AMO_ALLOW_NO_TURNSTILE=1` turns human verification off. It is for a local machine and the browser tests only; a
> deployment without a verification secret refuses uploads instead.

The container image builds from the repository root with `docker build -f infrastructure/docker/Dockerfile.lab .` (see
[`docker-compose.yml`](docker-compose.yml)). A `vX.Y.Z` tag here publishes it to
`docker.io/hybridcloudworks/img-mo-lab-addon` after a vulnerability scan, with provenance and SBOM, and the website pins
the digest the run prints.

<details>
<summary><strong>Connecting the website</strong></summary>

The website frames this edition as a sandboxed pane; nothing from here is installed into the site.

| Concern | Where it is defined |
|---|---|
| Site route `/tools/migration`, origin `https://migration.lab.hybridcloudworks.com`, catalogue row, pane protocol (`loading`, `ready`, `working`, `unavailable`, `navigate`), sandbox and capabilities, environment table | [`INTEGRATION.md`](INTEGRATION.md), [site routes](https://docs.hybridcloudworks.com/addons/migrate-orchestrator/routes/) |
| The API behind the pane (`/api/health`, `/api/assessments`, bundle and file downloads, delete, 429 and 503) | [`apps/lab-api/openapi.yaml`](apps/lab-api/openapi.yaml) |
| Hosting on the website's lab host: image by digest, loopback port 18081, hardening, environment, health, logs, rollback | [Lab host deployment](https://docs.hybridcloudworks.com/addons/migrate-orchestrator/lab-host/), [threat model](https://docs.hybridcloudworks.com/addons/migrate-orchestrator/threat-model/) |

Only public configuration crosses the boundary: the origin and the verification site key. The verification secret lives
in the lab host's vault, never in the site bundle, Git or Terraform state.

</details>

<details>
<summary><strong>Repository map</strong></summary>

| Path | What |
|---|---|
| `apps/lab-api` | The CSV lab API: in-memory assessments with owner tokens and expiry, human verification, rate limit and concurrency cap, framing headers, the health envelope; serves the built pane |
| `apps/lab-web` | The pane the site frames: the App's explorer components against the same origin, and the `hcw-addon` pane protocol |
| `tests/e2e` · `tests/security` · `tests/contract` | Browser journey through a sandboxed host page; the edition boundary; OpenAPI checked against the routes both ways |
| [`infrastructure/`](infrastructure/README.md) | Lab Dockerfile, the guided-lab workspace template, monitoring notes |
| [`INTEGRATION.md`](INTEGRATION.md) · [`UPSTREAM.md`](UPSTREAM.md) | The integration guide the website's drift check reads; the note of what changed upstream |

Tags `v0.1.0` to `v0.1.3` predate this edition and are historical.

</details>

<details>
<summary><strong>Releases, and what to do if one stops half-way</strong></summary>

A `vX.Y.Z` tag runs `publish-images.yml`, which builds the image, proves the edition boundary inside it, scans it,
pushes `docker.io/hybridcloudworks/img-mo-lab-addon` and attests it. The tag is the owner's step; a run started by hand is a dry
run that pushes nothing. How the website picks the image up is in [`INTEGRATION.md`](INTEGRATION.md).

**If a release stops half-way, or someone presses Re-run jobs.** A published version never changes: the website's lab
host uses the image by its digest (the fingerprint of the image), and every build applies Debian's security updates,
so a second build of the same commit is a different image. So before it builds anything, `publish-images.yml` asks
Docker Hub whether the image tag `vX.Y.Z` already exists, in a step named "This version is not already published"
(`scripts/refuse-published-tag.sh`). The image is pushed without a tag first and gets its `vX.Y.Z` tag last, after the
attestation (the signed record of where the image was built), so a run that stops earlier leaves no version tag.

If the answer is yes, the step is red and says "this version is already published; nothing was changed". If it cannot
get an answer (Docker Hub did not reply, or replied with an error), the step is also red and says "could not tell": it
never guesses. A run started by hand (**Run workflow**) is only allowed on `main`, and it never pushes. Only a tag of
the form `vX.Y.Z` starts the workflow.

The check protects versions released from the commit that added it onward. A re-run uses the workflow as it was when
the run first started, so the older release runs do not have it: do not press **Re-run jobs** on
[v0.3.6](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/actions/runs/47458555490) (until 4 January 2027),
[v0.3.7](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/actions/runs/49745785423) (until 15 January 2027),
[v0.3.8](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/actions/runs/50557531371) (until 19 January 2027),
[v0.4.0](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_AddOn/actions/runs/52446831590) (until 28 January 2027).
GitHub allows a re-run for [30 days after a run started](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs),
so each button goes away by itself on the date shown.

| What happened | What a re-run does | What to do |
|---------------|--------------------|------------|
| The release finished, and someone pressed **Re-run jobs** | It stops at "This version is not already published". Nothing is rebuilt or moved. | Nothing. If a change is needed, release the next version. |
| The step says "could not tell" | Nothing was built or published. | Press **Re-run failed jobs**. An answer of "HTTP 429" (too many requests) often means the tag exists, so look at [`hybridcloudworks/img-mo-lab-addon` on Docker Hub](https://hub.docker.com/r/hybridcloudworks/img-mo-lab-addon/tags) first. |
| The run failed before the `vX.Y.Z` image tag was given (the build, a check, the scan, the push or the attestation) | It builds a new image and finishes. | If the cause was outside the repository (an outage), press **Re-run failed jobs**. If the cause is in the code or the workflow, a re-run cannot pick up a fix, because it runs the tagged commit: release the next patch version. Docker Hub may keep the first image as a digest that no tag points at; nothing uses it. |
| The run failed after the `vX.Y.Z` image tag was given | It stops: the version is published. | Nothing: the image is out and attested. Only the extra tags (the short commit tag `sha-<commit>` and `latest`, which this image also gets and which moves to each new release) or the run's summary can be missing; the digest is on the [Tags page on Docker Hub](https://hub.docker.com/r/hybridcloudworks/img-mo-lab-addon/tags). |

"Release the next patch version" means the usual release steps with the last number of `X.Y.Z` raised by one. A tag is
never deleted or moved to get a second try.

</details>

## Documentation

- This lab edition: **[docs.hybridcloudworks.com/addons/migrate-orchestrator](https://docs.hybridcloudworks.com/addons/migrate-orchestrator/)**
  (user guide, output bundle, site routes, lab-host deployment, operations, threat model).
- The full App: [github.com/saulpatinojr/HCW-MigrateOrchestrator_App](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App)
  and [docs.hybridcloudworks.com/apps/migrate-orchestrator](https://docs.hybridcloudworks.com/apps/migrate-orchestrator/),
  including the decision records the two repositories share.

This repository keeps no `docs/` folder and no wiki; `scripts/check-docs-location.mjs`, run by `npm test`, keeps it that
way and checks every relative link in its Markdown.

## Contributing, security, license

[`CONTRIBUTING.md`](CONTRIBUTING.md) · [`SECURITY.md`](SECURITY.md) · [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) ·
MIT ([`LICENSE`](LICENSE), [`NOTICE`](NOTICE)). Coding-agent guidance: [`AGENTS.md`](AGENTS.md), [`CLAUDE.md`](CLAUDE.md).
