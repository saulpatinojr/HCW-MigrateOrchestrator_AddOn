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
//
// The author check is read from the shape of the `if:`, not from where its lines break (the website repository's copy
// had the same two gaps, https://github.com/saulpatinojr/HCW-HybridCloudWorks/issues/1950). The condition is cut at
// every `||` that is outside all brackets and quotes, however deep a branch is nested, and each piece must be an `&&`
// chain that names its event and asks who wrote it. The workflow must also hold no job but `claude`, because a second
// job would have its own `if:` that nothing here reads. The last tests feed the checks edited copies of the workflow
// text, the edits the old cut (only at a `||` that ends a line, only the `claude` job) let through, so a check that
// stops working fails here too. The real workflow file is never edited by a test.

const TEXT = readFileSync(".github/workflows/claude.yml", "utf8").replace(/\r\n/g, "\n");
// Which payload object holds the author for each event.
const AUTHOR_OF = { issue_comment: "comment", issues: "issue" };
const gate = (subject) =>
  `contains(fromJSON('["OWNER", "MEMBER", "COLLABORATOR"]'), github.event.${subject}.author_association)`;

// The workflow without comment lines and end-of-line comments, so a comment can never satisfy an assertion.
const codeOf = (text) =>
  text
    .split("\n")
    .filter((line) => !line.trimStart().startsWith("#"))
    .map((line) => line.replace(/\s+#\s.*$/, ""))
    .join("\n");

const indentOf = (line) => line.length - line.trimStart().length;

// Every job in the workflow: the keys one level under `jobs:`, whatever their indent.
function jobNames(text) {
  const block = codeOf(text).match(/^jobs:[ \t]*\n([\s\S]*?)(?=^\S|$(?![\s\S]))/m)[1];
  const lines = block.split("\n").filter((line) => line.trim());
  const indent = Math.min(...lines.map(indentOf));
  return lines
    .filter((line) => indentOf(line) === indent)
    .map((line) => line.trim().match(/^["']?([^"':]+)["']?\s*:/)[1]);
}

// Every job but `claude`: each would have an `if:` this file does not read.
const otherJobs = (text) => jobNames(text).filter((name) => name !== "claude");

// The `claude` job's `if: |` block: the lines indented deeper than `if:` itself.
const jobIfOf = (text) => codeOf(text).match(/^ {2}claude:\n(?:(?: {4}.*)?\n)*? {4}if: \|\n((?: {6,}.*\n)+)/m)[1];

// Cut `expr` at each `op` (`||` or `&&`) outside every bracket and quoted string, wherever it sits on its line.
function splitTopLevel(expr, op) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  for (let i = 0; i < expr.length; i += 1) {
    const ch = expr[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === "'" || ch === '"') {
      quote = ch;
    } else if (ch === "(" || ch === "[") {
      depth += 1;
    } else if (ch === ")" || ch === "]") {
      depth -= 1;
      if (depth < 0) throw new Error(`unbalanced brackets in: ${expr}`);
    } else if (depth === 0 && expr.startsWith(op, i)) {
      parts.push(expr.slice(start, i));
      start = i + op.length;
      i += op.length - 1;
    }
  }
  if (depth !== 0 || quote) throw new Error(`unbalanced brackets or quotes in: ${expr}`);
  parts.push(expr.slice(start));
  return parts.map((part) => part.trim());
}

// Where the bracket that opens `text` is closed, skipping quoted strings.
function closingBracket(text) {
  let depth = 0;
  let quote = null;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === "'" || ch === '"') quote = ch;
    else if (ch === "(") depth += 1;
    else if (ch === ")") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

// Drop brackets that wrap the whole expression, `((a && b))` to `a && b`, but not the two pairs of `(a) && (b)`.
function unwrap(expr) {
  let text = expr.trim();
  while (text.startsWith("(") && closingBracket(text) === text.length - 1) text = text.slice(1, -1).trim();
  return text;
}

// Every way the condition can be true, as the `&&` chains it is made of. A `||` at the top of a branch, even inside
// its outer brackets, makes more branches.
function branchesOf(expr) {
  const pieces = splitTopLevel(unwrap(expr), "||");
  if (pieces.length > 1) return pieces.flatMap(branchesOf);
  return [splitTopLevel(unwrap(expr), "&&").map((term) => unwrap(term).replace(/\s+/g, " "))];
}

// The event a branch names, when one of its terms is exactly `github.event_name == '...'`.
const eventOf = (terms) => terms.map((term) => term.match(/^github\.event_name == '([a-z_]+)'$/)?.[1]).find(Boolean);

// Each way into the `claude` job that does not name a known event, or does not ask who wrote it.
function unchecked(text) {
  return branchesOf(jobIfOf(text))
    .filter((terms) => {
      const event = eventOf(terms);
      return !(Object.hasOwn(AUTHOR_OF, event ?? "") && terms.includes(gate(AUTHOR_OF[event])));
    })
    .map((terms) => terms.join(" && "));
}

// A copy of the workflow text with one edit, which must be found exactly once. The file on disk is not touched.
function edited(from, to) {
  assert.equal(TEXT.split(from).length - 1, 1, `expected exactly one place to edit: ${from}`);
  return TEXT.replace(from, () => to);
}

test("claude.yml starts only on a new comment and on an issue opened or assigned", () => {
  // The `on:` block: every line after `on:` up to the next top-level key.
  const on = codeOf(TEXT).match(/^on:\n([\s\S]*?)(?=^\S)/m)[1].replace(/^\n+|\n+$/g, "");
  assert.equal(on, "  issue_comment:\n    types: [created]\n  issues:\n    types: [opened, assigned]");
});

test("claude.yml has no review trigger, so a Copilot review starts no held run", () => {
  assert.doesNotMatch(codeOf(TEXT), /pull_request_review/, "a review trigger, or an if: branch for one, is back");
});

test("claude.yml still answers a comment from the owner, a member or a collaborator only", () => {
  // issue_comment covers comments on issues and on a pull request's conversation tab.
  const jobIf = jobIfOf(TEXT);
  assert.ok(jobIf.includes("github.event_name == 'issue_comment' && contains(github.event.comment.body, '@claude')"));
  assert.ok(jobIf.includes(gate("comment")));
  assert.ok(jobIf.includes(gate("issue")));
});

test("claude.yml checks who wrote it on every way in", () => {
  // A branch without the author check would let any commenter start the job, and the job holds the sign-in secret.
  const branches = branchesOf(jobIfOf(TEXT));
  assert.ok(branches.length > 0);
  assert.deepEqual(unchecked(TEXT), []);
  assert.deepEqual(branches.map(eventOf).sort(), Object.keys(AUTHOR_OF).sort());
});

test("claude.yml has no job but claude, so no second job can skip the author check", () => {
  assert.deepEqual(jobNames(TEXT), ["claude"]);
  assert.deepEqual(otherJobs(TEXT), []);
});

test("the check catches a bare condition joined by || in the middle of a line", () => {
  // The edits the old cut (only at a `||` that ends a line) let through. First, a bare `contains(...)` after `||`
  // on the line of the comment branch: it would let anyone whose comment says "please" start the job.
  const bare = edited(
    "contains(github.event.comment.body, '@claude') &&",
    "contains(github.event.comment.body, '@claude') || contains(github.event.comment.body, 'please') &&",
  );
  assert.deepEqual(unchecked(bare), [
    "github.event_name == 'issue_comment' && contains(github.event.comment.body, '@claude')",
    `contains(github.event.comment.body, 'please') && ${gate("comment")}`,
  ]);
  // The same, outside the branch's brackets and still in the middle of the line.
  const after = edited(
    "github.event.comment.author_association)) ||",
    "github.event.comment.author_association)) || contains(github.event.comment.body, '@claude') ||",
  );
  assert.deepEqual(unchecked(after), ["contains(github.event.comment.body, '@claude')"]);
  // A whole extra branch that names its event but asks nothing about the author.
  const extra = edited(
    "github.event.comment.author_association)) ||",
    "github.event.comment.author_association)) || (github.event_name == 'issues') ||",
  );
  assert.deepEqual(unchecked(extra), ["github.event_name == 'issues'"]);
  // A bare `|| true` inside a branch's brackets.
  const always = edited("github.event.issue.author_association))", "github.event.issue.author_association) || true)");
  assert.deepEqual(unchecked(always), ["true"]);
});

test("the old cut at a line-ending || missed those edits", () => {
  // Why the cut changed: the old one, kept here only as a record, finds nothing wrong with the bare condition.
  const bare = edited(
    "contains(github.event.comment.body, '@claude') &&",
    "contains(github.event.comment.body, '@claude') || contains(github.event.comment.body, 'please') &&",
  );
  const oldBranches = jobIfOf(bare)
    .split(/\|\|\s*\n/)
    .map((branch) => branch.trim())
    .filter(Boolean);
  for (const branch of oldBranches) {
    assert.ok(branch.includes(gate(AUTHOR_OF[branch.match(/github\.event_name == '([a-z_]+)'/)[1]])));
  }
  assert.notDeepEqual(unchecked(bare), []);
});

test("the check catches a second job, the edit that reading only the claude job let through", () => {
  const second = "  other:\n    if: github.event_name == 'issue_comment'\n    runs-on: ubuntu-26.04\n    steps: []\n";
  const before = edited("\njobs:\n", `\njobs:\n${second}`);
  assert.deepEqual(otherJobs(before), ["other"]);
  // After the `claude` job as well, where the first `if:` in the file is still the checked one.
  assert.deepEqual(otherJobs(`${TEXT.trimEnd()}\n\n${second}`), ["other"]);
  // The `claude` job's own condition is still read correctly beside the extra job.
  assert.deepEqual(unchecked(before), []);
});

test("claude.yml never uses pull_request_target", () => {
  // pull_request_target runs with a token that can write, on code from a fork.
  assert.doesNotMatch(codeOf(TEXT), /pull_request_target/);
});

// Each actions/setup-node step's commit and the version it asks for.
const nodeSetups = (text) =>
  codeOf(text)
    .split(/^ {6}- /m)
    .filter((step) => step.includes("actions/setup-node@"))
    .map((step) => `${step.match(/setup-node@(\S+)/)[1]} ${step.match(/node-version: *["']?([\w.]+)/)?.[1]}`);

test("the claude job runs on the same Node.js as ci.yml and package.json", () => {
  // The runner's own Node.js is older, so a job that sets up none can fail for that reason alone.
  const ci = new Set(nodeSetups(readFileSync(".github/workflows/ci.yml", "utf8").replace(/\r\n/g, "\n")));
  assert.equal(ci.size, 1);
  assert.deepEqual(nodeSetups(TEXT), [...ci]);
  const { engines } = JSON.parse(readFileSync("package.json", "utf8"));
  assert.equal(engines.node, `>=${nodeSetups(TEXT)[0].split(" ")[1]}`);
});

test("Node.js is set up after the checkout and before Claude starts, with no package cache", () => {
  const code = codeOf(TEXT);
  const places = ["actions/checkout@", "actions/setup-node@", "anthropics/claude-code-action@"].map((s) => code.indexOf(s));
  assert.ok(!places.includes(-1));
  assert.deepEqual(places, [...places].sort((a, b) => a - b));
  // A failed set-up that is passed over would leave the runner's own Node.js in use.
  assert.doesNotMatch(code, /continue-on-error/);
  // A comment can start this job, and a cache it saved could be read by other workflows.
  assert.match(code, /package-manager-cache: false/);
  assert.doesNotMatch(code, /^\s*cache:|actions\/cache/m);
});

// The condition in the workflow's concurrency group: what stands before `&& github.event.issue.number`.
function groupConditionOf(text) {
  const block = codeOf(text).match(/^concurrency:\n {2}group: >-\n((?: {4}.*\n)+) {2}cancel-in-progress: false$/m);
  assert.ok(block, "claude.yml needs a concurrency block that never cancels a run in progress");
  const group = block[1]
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join(" ");
  const found = group.match(/^claude-\$\{\{ (.*) && github\.event\.issue\.number \|\| github\.run_id \}\}$/);
  assert.ok(found, "the group is the ticket's number for a request, and the run's own id for anything else");
  return found[1];
}

// The branches of a condition with their terms sorted, so two conditions compare whatever order they are in.
const waysOf = (expr) =>
  branchesOf(expr)
    .map((terms) => [...terms].sort())
    .sort((a, b) => a.join().localeCompare(b.join()));

test("requests on one ticket run one at a time, and the group asks what the job asks", () => {
  // A run the job's `if:` will skip must not share a ticket's group: GitHub keeps one waiting run in a group, so a
  // plain comment would replace a request that is waiting. The group's condition is the job's, term for term.
  assert.deepEqual(waysOf(groupConditionOf(TEXT)), waysOf(jobIfOf(TEXT)));
  // With the author check gone from the group, anyone's `@claude` comment would join the ticket's group again.
  const loose = edited(`${gate("comment")} &&\n    contains(`, "contains(");
  assert.notDeepEqual(waysOf(groupConditionOf(loose)), waysOf(jobIfOf(loose)));
});
