import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { DOCS_SITE, brokenLinks, problems, relativeLinks, repositoryFiles } from "../../scripts/check-docs-location.mjs";

/**
 * The owner decided on 2026-12-20 that the HCW repositories keep no documentation in docs/ and no wiki, and on 2026-12-21
 * that the AddOns' own pages move too: this edition's long-form pages are on the HCW documentation site.
 * scripts/check-docs-location.mjs holds the tree to that, and to Markdown links that resolve; these tests run it on the real
 * tree and on made-up input, so a change that weakens the check fails here.
 */
test("the repository has no documentation under docs/, no wiki/ folder and no broken relative Markdown link", () => {
  const files = repositoryFiles();
  assert.deepEqual(problems(files), []);
  assert.deepEqual(brokenLinks(files), []);
});

test("the files that left docs/ are where the documents and tests say", () => {
  for (const f of ["UPSTREAM.md", "INTEGRATION.md", "apps/lab-api/openapi.yaml", ".github/assets/migration-sample-result.png"]) {
    assert.ok(existsSync(f), `${f} is missing`);
  }
});

test("the check refuses prose under docs/ and any wiki/ file, and leaves everything else alone", () => {
  const bad = ["docs/README.md", "docs/adr/ADR-0036-x.md", "docs/guide.MD", "docs/notes.txt", "docs/a.rst", "docs/b.adoc", "docs/README", "docs\\win\\page.md", "./docs/x.markdown", "wiki/Home.md"];
  const found = problems(bad);
  assert.equal(found.length, bad.length, found.join("\n"));
  for (const line of found) assert.ok(line.includes(DOCS_SITE), "each message names where documentation goes instead");
  const fine = ["README.md", "UPSTREAM.md", "INTEGRATION.md", ".github/pull_request_template.md", "infrastructure/README.md", "apps/lab-api/openapi.yaml", "docs/data.yml", "docs/api/contract.json", "apps/docs/src/index.ts", "mydocs/x.md"];
  assert.deepEqual(problems(fine), []);
});

test("the link check finds a dead relative link and ignores web links, anchors and code", () => {
  const text = [
    "[ok](INTEGRATION.md) [ok with anchor](UPSTREAM.md#entries) [dead](docs/gone.md) ![dead picture](docs/assets/x.png)",
    "[web](https://docs.hybridcloudworks.com/) [mail](mailto:x@example.com) [anchor](#top) [up](../outside.md)",
    "`[in code](docs/code.md)`",
    "```md",
    "[in a fence](docs/fenced.md)",
    "```",
    "[ref]: docs/reference.md",
  ].join("\n");
  assert.deepEqual(relativeLinks(text), ["INTEGRATION.md", "UPSTREAM.md", "docs/gone.md", "docs/assets/x.png", "../outside.md", "docs/reference.md"]);
  const files = { "README.md": text, "infrastructure/coder/README.md": "[back](../../INTEGRATION.md) [dead](../../docs/deployment/coder.md)" };
  const exists = (p) => ["INTEGRATION.md", "UPSTREAM.md"].includes(p);
  assert.deepEqual(brokenLinks(Object.keys(files), { read: (p) => files[p], exists }), [
    "README.md: link target docs/gone.md does not exist",
    "README.md: link target docs/assets/x.png does not exist",
    "README.md: link target ../outside.md does not exist",
    "README.md: link target docs/reference.md does not exist",
    "infrastructure/coder/README.md: link target ../../docs/deployment/coder.md does not exist",
  ]);
});

test("a link with a malformed escape is reported as broken instead of crashing the check", () => {
  assert.deepEqual(relativeLinks("[bad](100%.md)"), ["100%.md"]);
  assert.deepEqual(brokenLinks(["README.md"], { read: () => "[bad](100%.md)", exists: () => false }), [
    "README.md: link target 100%.md does not exist",
  ]);
});

test("the command-line form passes on this tree", () => {
  const out = execFileSync(process.execPath, ["scripts/check-docs-location.mjs"], { encoding: "utf8" });
  assert.match(out, /no documentation under docs\//);
});

test("the site URL the messages give is the MigrateOrchestrator AddOn section", () => {
  assert.equal(DOCS_SITE, "https://docs.hybridcloudworks.com/addons/migrate-orchestrator/");
});
