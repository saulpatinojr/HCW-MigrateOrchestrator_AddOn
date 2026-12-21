# AGENTS.md — guidance for coding agents (Copilot coding agent, Codex, Claude)

This is `saulpatinojr/HCW-MigrateOrchestrator_AddOn`: the downstream web-front edition (CSV lab API, the pane app
`apps/lab-web` the website frames at `/tools/migration`, e2e, lab image, site integration). Keep the pane protocol and the
`/api/health` envelope described in `INTEGRATION.md`. The engine, rules, CLI and UI components are **not in this tree**; they come from
`saulpatinojr/HCW-MigrateOrchestrator_App` as release tarballs pinned by URL in `package.json` and integrity hash in `package-lock.json` (ADR-0028, ADR-0030).

Build/test: `npm ci && npm test` (the upstream packages are release tarballs pinned by URL and integrity hash);
browser suite: `npm run e2e`. Conventions and invariants: `CLAUDE.md`. Review expectations: `.github/copilot-instructions.md`.
Read `UPSTREAM.md` before changing behaviour or bumping the pin. Long-form documentation is on the HCW documentation site
(https://docs.hybridcloudworks.com/addons/migrate-orchestrator/); there is no `docs/` folder or wiki here (`CLAUDE.md`, "Documentation model").
Engine or rule changes belong upstream. AI-created changes go through the review → fix → current-head verification cycle in
`.github/setup/HANDSHAKE.md`.
