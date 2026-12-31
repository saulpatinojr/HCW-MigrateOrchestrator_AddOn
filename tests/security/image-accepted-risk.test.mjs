import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

// The lab image's accepted-risk register (.trivyignore.yaml) and the two Trivy passes in publish-images.yml.
//   the gate           a HIGH or CRITICAL finding that has a fix fails the run. It never reads the register, so an entry
//                      there can never hide a finding that an update would remove.
//   the register pass  lists each HIGH or CRITICAL finding with no fix that the register does not accept. It never fails
//                      the run, and a broken pass shows a warning.
// An entry needs an id, a reason a stranger can check, an owner and an expiry date at most 180 days ahead, and this test
// turns red once that date is reached. The three sibling add-ons hold the same rules in Python
// (tests/security/test_image_accepted_risk.py). These are checks of the files and of the summary step's own script; how
// Trivy and GitHub behave is recorded in VALIDATION.md.

const read = (path) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const MAX_DAYS_AHEAD = 180;
const REQUIRED = ["id", "statement", "owner", "expired_at"];
const VULN_ID = /^(CVE-\d{4}-\d{4,}|GHSA(-[23456789cfghjmpqrvwx]{4}){3}|DSA-\d+-\d+|DLA-\d+-\d+)$/;

// Deliberately narrow: a flat list, values plain, quoted or folded with >-. A line that does not fit is an error.
function parseRegister(text) {
  const entries = [];
  let key = "";
  let block = false;
  let root = false;
  for (const [n, raw] of text.split("\n").entries()) {
    const line = raw.trimEnd();
    if (!line || line.trimStart().startsWith("#")) continue;
    if (line === "vulnerabilities:" && !root) {
      root = true;
      continue;
    }
    const found = line.match(/^(?: {2}(- )| {4})(\w+): ?(.*)$/);
    if (root && found) {
      if (found[1]) entries.push({});
      const entry = entries.at(-1);
      key = found[2];
      if (!entry || key in entry) throw new Error(`line ${n + 1}: ${key} is outside an entry or repeated`);
      const value = found[3].trim();
      block = value === ">-";
      entry[key] = block ? "" : value.replace(/^["']|["']$/g, "");
    } else if (root && block && line.startsWith("      ")) {
      entries.at(-1)[key] = `${entries.at(-1)[key]} ${line.trim()}`.trim();
    } else {
      throw new Error(`line ${n + 1}: not an entry, a field or a folded line`);
    }
  }
  if (!root) throw new Error("no vulnerabilities: list");
  return entries;
}

function problems(entries, today) {
  const found = [];
  const seen = new Set();
  const day = (text) => Date.parse(`${text}T00:00:00Z`);
  for (const entry of entries) {
    const label = entry.id || "an entry";
    for (const name of REQUIRED) if (!entry[name]?.trim()) found.push(`${label}: no ${name}`);
    for (const name of Object.keys(entry)) if (!REQUIRED.includes(name)) found.push(`${label}: unknown field ${name}`);
    if (entry.id && !VULN_ID.test(entry.id)) found.push(`${label}: not a vulnerability id`);
    if (seen.has(entry.id)) found.push(`${label}: listed more than once`);
    seen.add(entry.id);
    if (entry.statement && entry.statement.split(/\s+/).length < 12) found.push(`${label}: the reason is too short`);
    if (entry.owner && entry.owner !== "saulpatinojr") found.push(`${label}: wrong owner`);
    if (!entry.expired_at) continue;
    const time = /^\d{4}-\d{2}-\d{2}$/.test(entry.expired_at) ? day(entry.expired_at) : NaN;
    if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== entry.expired_at) found.push(`${label}: not a YYYY-MM-DD date`);
    else if (time <= day(today)) found.push(`${label}: expired`);
    else if (time > day(today) + MAX_DAYS_AHEAD * 86_400_000) found.push(`${label}: too far ahead`);
  }
  return found;
}

test("every entry of the register has an id, a reason, an owner and a date that has not passed", () => {
  const entries = parseRegister(read(".trivyignore.yaml"));
  assert.ok(entries.length > 0);
  assert.deepEqual(problems(entries, new Date().toISOString().slice(0, 10)), []);
});

test("each way an entry can be wrong is reported", () => {
  const today = "2026-12-31";
  const good = {
    id: "CVE-2026-0001",
    statement: "the flawed tool is installed but nothing in the lab image runs it and nobody can start it",
    owner: "saulpatinojr",
    expired_at: "2027-01-23",
  };
  assert.deepEqual(problems([good], today), []);
  assert.deepEqual(problems([{ ...good, expired_at: "2027-06-29" }], today), [], "180 days ahead is the last allowed day");
  for (const [change, expected] of [
    [{ id: "" }, "no id"],
    [{ id: "made up" }, "not a vulnerability id"],
    [{ statement: "" }, "no statement"],
    [{ statement: "not reachable" }, "too short"],
    [{ owner: "" }, "no owner"],
    [{ owner: "someone-else" }, "wrong owner"],
    [{ expired_at: "" }, "no expired_at"],
    [{ expired_at: "2027-1-23" }, "not a YYYY-MM-DD date"],
    [{ expired_at: "2027-02-30" }, "not a YYYY-MM-DD date"],
    [{ expired_at: today }, "expired"],
    [{ expired_at: "2027-06-30" }, "too far ahead"],
    [{ reason: "extra" }, "unknown field reason"],
  ]) {
    const found = problems([{ ...good, ...change }], today);
    assert.ok(found.some((line) => line.includes(expected)), `${expected}: ${found.join("; ")}`);
  }
  assert.ok(problems([good, good], today).some((line) => line.includes("more than once")));
});

test("a register the parser cannot read is an error, not a pass", () => {
  for (const text of [
    "- id: CVE-2026-0001\n",
    "vulnerabilities:\n    id: CVE-2026-0001\n",
    "vulnerabilities:\n  - id: CVE-2026-0001\n    id: CVE-2026-0002\n",
    "vulnerabilities:\n  - id: CVE-2026-0001\n  stray: line\n",
    "misconfigurations:\n  - id: AVD-1\n",
  ]) {
    assert.throws(() => parseRegister(text), text);
  }
});

test("no file Trivy reads by default can change the gate", () => {
  for (const name of [".trivyignore", "trivy.yaml", "trivy.yml"]) assert.ok(!existsSync(name), name);
});

const split = (workflow) => workflow.split("\njobs:\n")[1].split(/^ {6}- /m).slice(1);
const code = (step) => step.split("\n").filter((line) => !line.trimStart().startsWith("#")).join("\n");
const SUMMARY = "name: Register pass summary";

function workflowProblems(workflow) {
  const found = [];
  const need = (ok, what) => ok || found.push(what);
  const steps = split(workflow).map(code);
  const scans = steps.flatMap((step, i) => (/uses: aquasecurity\/trivy-action@/.test(step) ? [i] : []));
  if (scans.length !== 2) return ["there must be two Trivy passes"];
  const [gate, register] = scans.map((i) => steps[i]);
  const pin = (step) => step.match(/trivy-action@([0-9a-f]{40}) # v/)?.[1];
  need(pin(gate) && pin(gate) === pin(register), "both passes use one pinned action");
  need(/exit-code: "1"/.test(gate) && /ignore-unfixed: true/.test(gate) && /severity: "HIGH,CRITICAL"/.test(gate), "the gate fails on fixable findings");
  // Trivy reads these settings from the environment too, so one set on the gate, the job, the workflow or through
  // GITHUB_ENV would make the gate read a list. None may appear anywhere in the file.
  for (const name of ["TRIVY_IGNOREFILE", "TRIVY_CONFIG", "TRIVY_IGNORE_POLICY"]) need(!workflow.includes(name), `${name} is set nowhere`);
  need(!/trivyignore|ignore-policy|trivy-config|continue-on-error|^ {8}if:/m.test(gate), "the gate never reads the register and is never skipped");
  const version = gate.match(/ version: v(\d+)\.(\d+)\.(\d+)/)?.slice(1).map(Number);
  need(version && (version[0] > 0 || version[1] >= 72), "the gate pins Trivy at 0.72.0 or later");
  for (const line of [
    "        id: register", "        continue-on-error: true", '          exit-code: "0"', '          severity: "HIGH,CRITICAL"',
    "          ignore-unfixed: false", "          scanners: vuln", "          trivyignores: .trivyignore.yaml",
    "          skip-setup-trivy: true", '          cache: "false"', "          format: json",
    "          output: ${{ runner.temp }}/trivy-register.json",
    '        env: { TRIVY_SKIP_DB_UPDATE: "true", TRIVY_SKIP_JAVA_DB_UPDATE: "true" }',
  ]) {
    need(register.split("\n").includes(line), `the register pass has ${line.trim()}`);
  }
  need(!/ version:/.test(register), "the register pass sets no Trivy version of its own");
  need(scans[1] === scans[0] + 1, "the register pass runs right after the gate");
  need((steps[scans[1] + 1] ?? "").startsWith(SUMMARY) && /^ {8}if: always\(\)$/m.test(steps[scans[1] + 1]), "the summary follows and always runs");
  const login = steps.findIndex((step) => /docker\/login-action@/.test(step));
  need(login > scans[1] + 1, "all of it runs before the login");
  return found;
}

const publish = read(".github/workflows/publish-images.yml");

test("the gate stays the gate, and the register pass only reports", () => {
  assert.deepEqual(workflowProblems(publish), []);
});

test("each way the two passes could be weakened is noticed", () => {
  for (const [from, to] of [
    ["ignore-unfixed: true, version", "ignore-unfixed: true, trivyignores: .trivyignore.yaml, version"],
    ['exit-code: "1"', 'exit-code: "0"'],
    ["ignore-unfixed: true, version: v0.76.1", "ignore-unfixed: true"],
    ["version: v0.76.1", "version: v0.70.0"],
    ["        continue-on-error: true\n", ""],
    ["          ignore-unfixed: false\n", ""],
    ["          trivyignores: .trivyignore.yaml\n", ""],
    ["        if: always()\n", ""],
    ["ignore-unfixed: true, version", "ignore-unfixed: true, ignore-policy: x.rego, version"],
    ["ignore-unfixed: true, version", "ignore-unfixed: true, trivy-config: x.yaml, version"],
    ...["TRIVY_IGNOREFILE", "TRIVY_CONFIG", "TRIVY_IGNORE_POLICY"].flatMap((name) => [
      ["      - name: Scan before publishing", `      - env: { ${name}: x }\n        name: Scan before publishing`],
      ["\n    steps:\n", `\n    env: { ${name}: x }\n    steps:\n`],
      ["\njobs:\n", `\nenv: { ${name}: x }\njobs:\n`],
      ["        run: bash scripts/ci/check_unfixed_base_findings.sh", `        run: echo "${name}=x" >> "$GITHUB_ENV"; bash scripts/ci/check_unfixed_base_findings.sh`],
    ]),
  ]) {
    assert.ok(publish.includes(from), from);
    assert.notDeepEqual(workflowProblems(publish.replace(from, () => to)), [], `${from} -> ${to}`);
  }
});

test("the summary names each finding that is not accepted, never fails, and never calls a broken report clean", () => {
  const script = split(publish)
    .find((step) => step.startsWith(SUMMARY))
    .split("run: |\n")[1]
    .split("\n")
    .map((line) => line.slice(10))
    .join("\n")
    .split("\n# ")[0];
  const run = (outcome, report) => {
    const dir = mkdtempSync(join(tmpdir(), "mo-register-"));
    try {
      if (report !== undefined) writeFileSync(join(dir, "trivy-register.json"), report);
      const env = { ...process.env, OUTCOME: outcome, RUNNER_TEMP: dir.replaceAll("\\", "/"), GITHUB_STEP_SUMMARY: `${dir.replaceAll("\\", "/")}/summary.md` };
      // A file, not -c: Windows changes backslashes in an argument.
      writeFileSync(join(dir, "summary.sh"), script);
      const result = spawnSync("bash", [`${dir.replaceAll("\\", "/")}/summary.sh`], { env, encoding: "utf8" });
      assert.equal(result.status, 0, result.stderr);
      return result.stdout + read(join(dir, "summary.md"));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
  const finding = { VulnerabilityID: "CVE-2026-0001", Severity: "HIGH", PkgName: "libthing0", InstalledVersion: "1.0", Status: "affected" };
  const report = (list) => JSON.stringify({ SchemaVersion: 2, Results: [{ Vulnerabilities: list }] });
  assert.match(run("success", report([])), /Every HIGH or CRITICAL finding with no fix is accepted/);
  const listed = run("success", report([finding, { ...finding, PkgName: "thing-bin" }]));
  assert.match(listed, /::warning title=Not in the accepted-risk register::CVE-2026-0001 \(HIGH\) in libthing0 thing-bin 1\.0 has no fix/);
  assert.match(listed, /1 finding\(s\) with no fix are not accepted/);
  for (const bad of ["{}", '{"SchemaVersion":2,"Results":null}', "not json"]) assert.match(run("success", bad), /could not be read/);
  for (const [outcome, text] of [["failure", report([])], ["success", undefined]]) assert.match(run(outcome, text), /did not finish/);
});

test("register-expiry.yml looks at the register every week with the smallest rights and can open one issue", () => {
  const workflow = read(".github/workflows/register-expiry.yml");
  for (const part of [
    '\non:\n  schedule:\n    - cron: "41 3 * * 1"\n  workflow_dispatch:\npermissions: {}\n',
    "    permissions:\n      contents: read\n      issues: write\n    steps:\n",
    "register=.trivyignore.yaml", "date -u -d '+14 days'", "persist-credentials: false", "gh issue list --label",
  ]) {
    assert.ok(workflow.includes(part), part);
  }
  assert.doesNotMatch(workflow, /secrets\./);
});
