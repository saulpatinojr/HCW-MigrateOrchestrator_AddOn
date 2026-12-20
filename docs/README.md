# Documentation index

This repository documents the web-front edition only. The upstream App's long-form pages (architecture overview, rule
documentation, deployment and release guides) and the canonical ADR log shared by both repositories are on the HCW
documentation site, at [docs.hybridcloudworks.com/apps/migrate-orchestrator](https://docs.hybridcloudworks.com/apps/migrate-orchestrator/) (moved there from the App's
`docs/` folder on 2026-12-20). The App's working plan and requirement ledger stay in its repository
([`WORKING-PLAN.md`](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/blob/main/WORKING-PLAN.md),
[`REQUIREMENTS.md`](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App/blob/main/REQUIREMENTS.md)).

| Document | Purpose |
|---|---|
| [`website-integration/integration-guide.md`](website-integration/integration-guide.md) | How hybridcloudworks.com frames the AddOn as a pane at `/tools/migration`: catalogue row, status-proxy shape, sandbox, pane protocol, human verification, env table, what a release hands the site |
| [`website-integration/routes.md`](website-integration/routes.md) | The site route, AddOn origin, status route, app setting, container and vault-key names |
| [`api/openapi.yaml`](api/openapi.yaml) | The lab API contract (`tests/contract` keeps it aligned with the implementation) |
| [`deployment/lab-host.md`](deployment/lab-host.md) · [`deployment/coder.md`](deployment/coder.md) · [`deployment/appliance.md`](deployment/appliance.md) | Hosting on the website's lab host through its `addons` role (image, env, owner steps, rollback by digest); the Coder guided lab; pointer to the upstream Azure appliance |
| [`operations/runbook.md`](operations/runbook.md) | Health over SSH, `docker logs hcw-addon-migration`, restart/upgrade/rollback, kill switches, abuse bounds |
| [`security/threat-model.md`](security/threat-model.md) | Assets, threats and controls (in-memory inventories, owner tokens, TTL, framing and sandbox, fail-closed verification, rate limit and concurrency, trust-proxy, no execution surface) |
| [`demo/user-guide.md`](demo/user-guide.md) · [`demo/output-bundle.md`](demo/output-bundle.md) | What a user does in the explorer and what the output bundle contains |
| [`whats-new-upstream.md`](whats-new-upstream.md) | What changed upstream, whether it reaches this edition, and what to run: read it before bumping the upstream pin |
| [`adr/`](adr/) | Copies of the upstream decisions that shape this edition (ADR-0028, ADR-0030, the pane model) |
| [`../VALIDATION.md`](../VALIDATION.md) | What was executed and what was not; limitations |
