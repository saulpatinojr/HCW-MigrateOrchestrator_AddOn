import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

// A new upstream release is adopted only when its build provenance checks out. scripts/verify-engine-provenance.sh
// downloads the release's two tarballs and its signed provenance file (the record of which repository, workflow and tag
// built the files) and lets `gh attestation verify` check the signature. These tests run the script with a stand-in
// `curl` and a stand-in `gh`, so nothing here touches the network; they hold what the script does with each answer, and
// where core-update.yml runs it. Whether a real signature is accepted is decided by the real `gh` (VALIDATION.md has
// that run).

const SCRIPT = resolve("scripts/verify-engine-provenance.sh");
const UPSTREAM = "saulpatinojr/HCW-MigrateOrchestrator_App";
const TAG = "v9.8.7";
const TARBALLS = ["migration-core", "migration-ui"].map((p) => `hybridcloudworks-${p}-9.8.7.tgz`);
const RELEASE = `https://github.com/${UPSTREAM}/releases/download/${TAG}`;
const TOOLS = spawnSync("bash", ["-c", "command -v jq && command -v openssl"], { encoding: "utf8" });
const needsTools = { skip: TOOLS.status === 0 ? false : "bash, jq and openssl are required" };

const FAKE_CURL = `#!/usr/bin/env bash
echo "curl $*" >> "$FAKE_LOG"
[ "\${FAKE_CURL_EXIT:-0}" = 0 ] || exit "$FAKE_CURL_EXIT"
while [ $# -gt 0 ]; do if [ "$1" = -o ]; then out="$2"; fi; shift; done
printf 'a stand-in tarball' > "$out"
`;
// FAKE_GH_REFUSES names a tarball whose signature is not valid.
const FAKE_GH = `#!/usr/bin/env bash
echo "gh $*" >> "$FAKE_LOG"
if [ -n "\${FAKE_GH_REFUSES:-}" ] && [[ "$*" == *"$FAKE_GH_REFUSES"* ]]; then exit 1; fi
`;

const integrity = (content) => `sha512-${createHash("sha512").update(content).digest("base64")}`;
const lock = (change = () => {}) => {
  const packages = Object.fromEntries(
    TARBALLS.map((t) => [`node_modules/${t}`, { resolved: `${RELEASE}/${t}`, integrity: integrity("a stand-in tarball") }]),
  );
  change(packages);
  return JSON.stringify({ lockfileVersion: 3, packages });
};

function verify({ args = [TAG], lockText = lock(), ...answers } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "verify-provenance-"));
  for (const [name, text] of [["curl", FAKE_CURL], ["gh", FAKE_GH]]) {
    writeFileSync(join(dir, name), text);
    chmodSync(join(dir, name), 0o755);
  }
  writeFileSync(join(dir, "package-lock.json"), lockText);
  const log = join(dir, "calls.log");
  const env = { ...process.env, PATH: `${dir}${delimiter}${process.env.PATH}`, FAKE_LOG: log, ...answers };
  const r = spawnSync("bash", [SCRIPT, ...args], { cwd: dir, env, encoding: "utf8" });
  const calls = existsSync(log) ? readFileSync(log, "utf8") : "";
  rmSync(dir, { recursive: true, force: true });
  return { ...r, calls };
}

test("a release with valid signatures passes, and the signer is pinned exactly", needsTools, () => {
  const r = verify();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(r.calls.includes(`${RELEASE}/amo-9.8.7.intoto.jsonl`));
  const checks = r.calls.split("\n").filter((l) => l.startsWith("gh "));
  assert.equal(checks.length, TARBALLS.length, "both tarballs are checked");
  for (const [i, line] of checks.entries()) {
    assert.ok(line.startsWith("gh attestation verify ") && line.includes(`/${TARBALLS[i]} `));
    assert.ok(line.includes(` --repo ${UPSTREAM} `) && line.includes("/amo-9.8.7.intoto.jsonl "));
    assert.ok(line.includes(` --cert-identity https://github.com/${UPSTREAM}/.github/workflows/release-cli.yml@refs/tags/${TAG} `));
    assert.ok(line.endsWith(" --deny-self-hosted-runners"));
  }
});

for (const [what, options, words, askedGh] of [
  ["a bad signature on the core", { FAKE_GH_REFUSES: TARBALLS[0] }, "has no valid provenance", true],
  ["a bad signature on the components", { FAKE_GH_REFUSES: TARBALLS[1] }, "has no valid provenance", true],
  ["a file that does not download", { FAKE_CURL_EXIT: "22" }, "could not be downloaded", false],
  ["another file than the locked one", { lockText: lock((p) => (p[`node_modules/${TARBALLS[0]}`].integrity = integrity("other"))) }, "is not the file package-lock.json pins", false],
  ["a lock without the tarball", { lockText: lock((p) => delete p[`node_modules/${TARBALLS[0]}`]) }, "does not pin", false],
  ["a lock that names it twice", { lockText: lock((p) => (p.again = p[`node_modules/${TARBALLS[0]}`])) }, "does not pin", false],
  ["a lock that is not JSON", { lockText: "not JSON" }, "does not pin", false],
]) {
  test(`refused: ${what}`, needsTools, () => {
    const r = verify(options);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.ok(r.stderr.includes(words) && r.stderr.includes("Nothing was adopted"), r.stderr);
    assert.equal(r.calls.includes("gh attestation"), askedGh);
  });
}

test("only a plain release tag is accepted", needsTools, () => {
  for (const args of [[], [""], ["9.8.7"], [`${TAG}-rc.1`], [`${TAG}/../x`], [TAG, TAG]]) {
    const r = verify({ args });
    assert.equal(r.status, 2, args.join(" "));
    assert.ok(r.stderr.includes("usage:") && r.calls === "");
  }
});

test("core-update.yml verifies in both jobs: before the engine runs, and before the App token", () => {
  const text = readFileSync(".github/workflows/core-update.yml", "utf8").replace(/\r\n/g, "\n");
  const [bump, pullRequest] = text.split("\n  pull-request:\n");
  const call = 'run: bash scripts/verify-engine-provenance.sh "$LATEST"';
  for (const [job, before, after] of [
    [bump, "--package-lock-only", "id: compat"],
    [pullRequest, "id: apply", "uses: actions/create-github-app-token@"],
  ]) {
    assert.equal(job.split(call).length, 2, "exactly once");
    // The commands, not the comments: the flag is also named in the header.
    assert.ok(job.lastIndexOf(before) < job.indexOf(call) && job.indexOf(call) < job.indexOf(after));
    const step = job.split(/^ {6}- /m).find((s) => s.includes(call));
    assert.ok(!step.includes("continue-on-error"), "a refusal must stop the job");
    assert.ok(!/secrets\.|TOKEN/.test(step), "the check is given no token");
  }
});
