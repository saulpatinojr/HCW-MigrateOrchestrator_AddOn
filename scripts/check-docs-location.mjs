#!/usr/bin/env node
/**
 * Documentation location gate (owner decisions of 2026-12-20, "the wiki does not exist anymore and /docs should not [be]
 * documentation", and of 2026-12-21, which moved the AddOns' own documentation too). Adapted from the App's
 * scripts/check-docs-location.mjs, with the relative-link check the other HCW repositories' guards make.
 *
 * The long-form documentation of this edition (site routes, lab-host deployment, guided lab, runbook, threat model, user
 * guide, output bundle) lives on the HCW documentation site, https://docs.hybridcloudworks.com/addons/migrate-orchestrator/,
 * written in the docs/addons/migrate-orchestrator/ folder of the website repository saulpatinojr/HCW-HybridCloudWorks; the
 * decision records are the shared log in the App's section of that site. So:
 *  - no prose file (Markdown, reStructuredText, AsciiDoc or plain text) may sit under docs/; a data file a test or script
 *    reads (JSON, YAML, CSV) may, but none does today (the API contract is apps/lab-api/openapi.yaml);
 *  - there is no wiki/ folder (the GitHub wiki is retired);
 *  - every relative link in the Markdown that stays (the root files such as UPSTREAM.md and INTEGRATION.md, .github/,
 *    infrastructure/) points at a file or folder that exists, so a moved page cannot leave a dead link behind.
 *
 *   node scripts/check-docs-location.mjs     # checks the files git knows about; exits 1 and names each offender
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { pathToFileURL } from "node:url";

export const DOCS_SITE = "https://docs.hybridcloudworks.com/addons/migrate-orchestrator/";
const PROSE = /\.(md|markdown|mdx|rst|adoc|asciidoc|txt)$/i;
const MARKDOWN = /\.(md|markdown|mdx)$/i;
// [text](target) and [text](<target> "title"); images too. Reference-style definitions: [id]: target
const INLINE_LINK = /\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g;
const REFERENCE_LINK = /^\s{0,3}\[[^\]]+\]:\s*<?(\S+?)>?(?:\s+"[^"]*")?\s*$/gm;
const FENCE = /^(\s*)(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\2[^\S\n]*$/gm;

/** The problems in a list of repository-relative paths (forward slashes); empty when the tree is fine. */
export function problems(paths) {
  const out = [];
  for (const raw of paths) {
    const p = raw.replaceAll("\\", "/").replace(/^\.\//, "");
    const name = p.split("/").pop();
    if (/^docs\//i.test(p) && (PROSE.test(p) || /^readme$/i.test(name))) {
      out.push(`${p}: documentation does not live in docs/ here; write it on the documentation site (${DOCS_SITE}), in the website repository's docs/addons/migrate-orchestrator/ folder`);
    } else if (/^wiki\//i.test(p)) {
      out.push(`${p}: the wiki is retired; write it on the documentation site (${DOCS_SITE})`);
    }
  }
  return out;
}

/** decodeURI, but a malformed escape such as a lone % is kept as written, so it is reported as a broken link instead of throwing. */
function safeDecode(target) {
  try {
    return decodeURI(target);
  } catch {
    return target;
  }
}

/** The relative link targets in a Markdown text, without the ones inside fenced code blocks or inline code. */
export function relativeLinks(text) {
  const prose = text.replace(FENCE, "").replace(/`[^`\n]*`/g, "");
  const targets = [...prose.matchAll(INLINE_LINK), ...prose.matchAll(REFERENCE_LINK)].map((m) => m[1]);
  return targets.filter((t) => !/^([a-z][a-z0-9+.-]*:|#|\/\/)/i.test(t)).map((t) => safeDecode(t.split("#")[0].split("?")[0])).filter(Boolean);
}

/**
 * Broken relative links in the Markdown files among `paths`; `read(path)` returns a file's text and `exists(path)` says
 * whether a repository-relative path exists (both default to the working tree).
 */
export function brokenLinks(paths, { read = (p) => readFileSync(p, "utf8"), exists = existsSync } = {}) {
  const out = [];
  for (const raw of paths) {
    const p = raw.replaceAll("\\", "/");
    if (!MARKDOWN.test(p)) continue;
    for (const target of relativeLinks(read(p))) {
      const resolved = normalize(target.startsWith("/") ? target.slice(1) : join(dirname(p), target)).replaceAll("\\", "/");
      if (resolved.startsWith("../") || !exists(resolved)) out.push(`${p}: link target ${target} does not exist`);
    }
  }
  return out;
}

/** Tracked files plus new files git does not ignore, so a page added but not yet committed is caught too. */
export function repositoryFiles(cwd = process.cwd()) {
  return execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd, encoding: "utf8" })
    .split("\n")
    .filter(Boolean)
    .filter((p) => existsSync(join(cwd, p))); // a file deleted but not yet staged is gone
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const files = repositoryFiles();
  const found = [...problems(files), ...brokenLinks(files)];
  for (const p of found) console.error(`ERROR: ${p}`);
  if (found.length) process.exit(1);
  console.log("docs location: no documentation under docs/, no wiki/ folder, every relative Markdown link resolves");
}
