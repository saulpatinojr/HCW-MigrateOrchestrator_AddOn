# ADRs

The canonical, complete ADR log for both repositories is on the HCW documentation site, under
[MigrateOrchestrator App, decision records](https://docs.hybridcloudworks.com/apps/migrate-orchestrator/decisions/) (written in `docs/apps/migrate-orchestrator/decisions/` of
`saulpatinojr/HCW-HybridCloudWorks`). It lived in the App's `docs/adr/` until 2026-12-20, when the owner moved the App's
documentation to the site. The files here are copies of the decisions that shape the web-front edition; a path such as
`docs/release/npm-publishing.md` inside a copy names the App's old folder, and the page is now on the site. New ADRs
are numbered in the shared sequence (next: 0036) and written on the site first (ADR-0028).

[ADR-0030](ADR-0030-web-front-edition-runs-as-a-site-pane.md) "the web-front edition runs as a site pane" is copied here from
upstream (accepted 2026-10-10). It supersedes ADR-0028's consequence that the website installs the UI package; the pane model
is described by `docs/website-integration/integration-guide.md` and the HCW AddOn Integration Standard in the website
repository. The "ADR-0032 / LAB-5" cited by the Coder template is the website's lab-host decision, not part of this numbering.
