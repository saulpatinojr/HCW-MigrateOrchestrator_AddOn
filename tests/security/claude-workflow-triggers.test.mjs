import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// What starts claude.yml (the `@claude` mention workflow), read from the workflow text. The workflow used to start on
// pull_request_review and pull_request_review_comment as well. Every Copilot review started both, and GitHub holds a run
// that Copilot starts until a person approves it
// (https://github.blog/changelog/2025-04-15-upcoming-breaking-changes-and-releases-for-github-actions/). The hold comes
// before any job, so the job's `if:` cannot prevent it; in the website repository each review left a held run per line
// comment and a red "failure" run with no jobs (https://github.com/saulpatinojr/HCW-HybridCloudWorks/issues/1946). No
// review here had asked for `@claude`, so both triggers were removed. `@claude` still works in an issue and in any
// comment on an issue or on a pull request's conversation tab (both are issue_comment). These tests fail if either
// review trigger comes back, or if any way in stops checking who wrote the comment or issue. If a review trigger is
// really needed again, read the header of claude.yml first: the held runs will return with it.

const text = readFileSync(".github/workflows/claude.yml", "utf8").replace(/\r\n/g, "\n");
// Comment lines, and comments at the end of a line, are removed first, so a comment can never satisfy an assertion.
const code = text
  .split("\n")
  .filter((line) => !line.trimStart().startsWith("#"))
  .map((line) => line.replace(/\s+#\s.*$/, ""))
  .join("\n");
// The `on:` block: every line after `on:` up to the next top-level key.
const on = code.match(/^on:\n([\s\S]*?)(?=^\S)/m)[1].replace(/^\n+|\n+$/g, "");
// The job's `if: |` block: the lines indented deeper than `if:` itself.
const jobIf = code.match(/^ {4}if: \|\n((?: {6,}.*\n)+)/m)[1];
// One branch per event, joined by `||` at the end of a line (the `||` inside the issues branch sits mid-line).
const branches = jobIf
  .split(/\|\|\s*\n/)
  .map((branch) => branch.trim())
  .filter(Boolean);
// Which payload object holds the author for each event.
const AUTHOR_OF = { issue_comment: "comment", issues: "issue" };
const gate = (subject) =>
  `contains(fromJSON('["OWNER", "MEMBER", "COLLABORATOR"]'), github.event.${subject}.author_association)`;
const eventOf = (branch) => branch.match(/github\.event_name == '([a-z_]+)'/)?.[1];

test("claude.yml starts only on a new comment and on an issue opened or assigned", () => {
  assert.equal(on, "  issue_comment:\n    types: [created]\n  issues:\n    types: [opened, assigned]");
});

test("claude.yml has no review trigger, so a Copilot review starts no held run", () => {
  assert.doesNotMatch(code, /pull_request_review/, "a review trigger, or an if: branch for one, is back");
});

test("claude.yml still answers a comment from the owner, a member or a collaborator only", () => {
  // issue_comment covers comments on issues and on a pull request's conversation tab.
  assert.ok(jobIf.includes("github.event_name == 'issue_comment' && contains(github.event.comment.body, '@claude')"));
  assert.ok(jobIf.includes(gate("comment")));
  assert.ok(jobIf.includes(gate("issue")));
});

test("claude.yml checks who wrote it on every way in", () => {
  // A branch without the author check would let any commenter start the job, and the job holds the sign-in secret.
  assert.ok(branches.length > 0);
  for (const branch of branches) {
    const event = eventOf(branch);
    assert.ok(Object.hasOwn(AUTHOR_OF, event), `unknown event in: ${branch}`);
    assert.ok(branch.includes(gate(AUTHOR_OF[event])), `no author check in the ${event} branch`);
  }
  assert.deepEqual(branches.map(eventOf).sort(), Object.keys(AUTHOR_OF).sort());
});

test("claude.yml never uses pull_request_target", () => {
  // pull_request_target runs with a token that can write, on code from a fork.
  assert.doesNotMatch(code, /pull_request_target/);
});
