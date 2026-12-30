import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { spawnSync } from "node:child_process";

// A version that is already published is not published again. publish-images.yml builds the lab image on a version tag
// and pushes it to Docker Hub, where it can be pulled at once. Every build applies Debian's security updates, so a second
// build of the same commit is a different image. "Re-run jobs" on an old release run keeps the tag, so without a check it
// would build the version again and move the version tag to the new image. These tests hold what stops that:
//   1. scripts/refuse-published-tag.sh asks Docker Hub whether the version tag exists. It goes on only when the answer is
//      "no" (HTTP 404), refuses when it is "yes" (200), and also refuses when it cannot tell. It is run here with bash
//      against a stand-in `curl`, so nothing touches the network.
//   2. the workflow asks before it builds anything, pushes the image by digest with no tag, and gives the version tag
//      last, after the attestation; only a vX.Y.Z tag starts it.
//   3. a run started by hand is only allowed on main (the first step).
// tests/security/publish-images-dry-run.test.mjs holds the rest: a manual run never pushes, on any ref.

const SCRIPT = "scripts/refuse-published-tag.sh";
const REPOSITORY = "hybridcloudworks/img-mo-lab-addon";
const IMAGE = `docker.io/${REPOSITORY}`;
const JQ = spawnSync("bash", ["-c", "command -v jq"], { encoding: "utf8" }).stdout?.trim();
const needsBash = { skip: JQ ? false : "bash and jq are required" };

// --- 1. the script, against a stand-in registry ---

// A stand-in for curl. It logs each call, answers the token request with FAKE_TOKEN_JSON (or fails with
// FAKE_TOKEN_EXIT) and the manifest request with the status FAKE_STATUS (or fails with FAKE_REGISTRY_EXIT).
const FAKE_CURL = `#!/usr/bin/env bash
echo "curl $*" >> "$FAKE_LOG"
args=" $* "
if [[ "$args" == *"auth.docker.io/token"* ]]; then
  [ "\${FAKE_TOKEN_EXIT:-0}" = 0 ] || exit "$FAKE_TOKEN_EXIT"
  printf '%s' "\${FAKE_TOKEN_JSON-{\\"token\\":\\"hcw-sample-read-token\\"\\}}"
  exit 0
fi
if [[ "$args" == *"registry-1.docker.io/v2/"* ]]; then
  [ "\${FAKE_REGISTRY_EXIT:-0}" = 0 ] || exit "$FAKE_REGISTRY_EXIT"
  printf '%s' "\${FAKE_STATUS:-404}"
  exit 0
fi
exit 64
`;

function ask({ ref = `${IMAGE}:v0.1.2`, image = IMAGE, ...answers } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "refuse-published-"));
  const curl = join(dir, "curl");
  const log = join(dir, "curl.log");
  writeFileSync(curl, FAKE_CURL);
  chmodSync(curl, 0o755);
  const env = { PATH: `${dir}${delimiter}${process.env.PATH}`, FAKE_LOG: log, ...answers };
  if (image !== null) env.IMAGE = image;
  const r = spawnSync("bash", [SCRIPT, ref], { env, encoding: "utf8" });
  const calls = existsSync(log) ? readFileSync(log, "utf8") : null;
  rmSync(dir, { recursive: true, force: true });
  return { ...r, calls };
}

test("an image version that is not published yet may go on", needsBash, () => {
  const r = ask({ FAKE_STATUS: "404" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(r.stdout.includes(`ok: ${IMAGE}:v0.1.2 is not published yet`));
  assert.ok(r.calls.includes(`scope=repository:${REPOSITORY}:pull`), "a read-only token for this image");
  assert.ok(r.calls.includes(`https://registry-1.docker.io/v2/${REPOSITORY}/manifests/v0.1.2`));
  assert.ok(r.calls.includes("--head"), "a HEAD request: nothing is downloaded");
  assert.ok(!(r.stdout + r.stderr).includes("hcw-sample-read-token"), "the token is never printed");
});

test("an image version that is already published is refused, and the message says nothing was changed", needsBash, () => {
  const r = ask({ FAKE_STATUS: "200" });
  assert.equal(r.status, 1);
  assert.ok(r.stderr.includes("this version is already published; nothing was changed"));
  assert.ok(!r.stdout.includes("is not published yet"));
});

for (const [answers, words] of [
  [{ FAKE_STATUS: "401" }, "the registry answered HTTP 401"],
  [{ FAKE_STATUS: "403" }, "the registry answered HTTP 403"],
  [{ FAKE_STATUS: "429" }, "the registry answered HTTP 429"],
  [{ FAKE_STATUS: "500" }, "the registry answered HTTP 500"],
  [{ FAKE_STATUS: "503" }, "the registry answered HTTP 503"],
  [{ FAKE_STATUS: "301" }, "the registry answered HTTP 301"],
  [{ FAKE_STATUS: "000" }, "the registry answered HTTP 000"],
  [{ FAKE_STATUS: " " }, "the registry answered HTTP"],
  [{ FAKE_REGISTRY_EXIT: "6" }, "the registry did not answer"],
  [{ FAKE_REGISTRY_EXIT: "28" }, "the registry did not answer"],
  [{ FAKE_TOKEN_EXIT: "22" }, "Docker Hub gave no read token"],
  [{ FAKE_TOKEN_JSON: "{}" }, "the read token answer held no token"],
  [{ FAKE_TOKEN_JSON: '{"token":""}' }, "the read token answer held no token"],
  [{ FAKE_TOKEN_JSON: "<html>busy</html>" }, "the read token answer"],
]) {
  test(`not being able to ask the registry is a failure and never reads as "not published": ${JSON.stringify(answers)}`, needsBash, () => {
    const r = ask(answers);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.ok(r.stderr.includes("could not tell whether") && r.stderr.includes(words), r.stderr);
    assert.ok(r.stderr.includes("Nothing was built, pushed or changed"));
    assert.ok(!r.stdout.includes("is not published yet"), "fail closed");
  });
}

for (const ref of [
  "",
  IMAGE,
  `${IMAGE}:latest`,
  `${IMAGE}:vtest`,
  `${IMAGE}:v0.1`,
  `${IMAGE}:v0.1.2-rc.1`,
  `${IMAGE}:v0.1.2-dev`,
  `${IMAGE}@sha256:${"0".repeat(64)}`,
  "docker.io/hcw-sample/other:v0.1.2",
  `${IMAGE}-other:v0.1.2`,
  `${IMAGE}:v0.1.2/../../x`,
]) {
  test(`the script only looks at a version tag of the one image: ${JSON.stringify(ref)}`, needsBash, () => {
    const r = ask({ ref });
    assert.equal(r.status, 2, r.stdout + r.stderr);
    assert.ok(r.stderr.includes("expects"));
    assert.equal(r.calls, null, "nothing was asked of Docker Hub");
  });
}

test("the script needs the image name from the workflow, and only a docker.io one", needsBash, () => {
  const none = ask({ image: null });
  assert.equal(none.status, 2);
  assert.ok(none.stderr.includes("usage:"));
  assert.equal(none.calls, null);
  const other = ask({ image: `ghcr.io/${REPOSITORY}` });
  assert.equal(other.status, 2);
  assert.equal(other.calls, null);
});

test("only two status codes decide, and everything else fails closed", () => {
  const script = readFileSync(SCRIPT, "utf8").replace(/\r\n/g, "\n");
  assert.ok(script.startsWith("#!/usr/bin/env bash\n") && script.includes("\nset -euo pipefail\n"));
  assert.ok(!script.includes("curl -k") && !script.includes("--insecure"));
  const cases = script.split('case "$status" in')[1].split("esac")[0];
  assert.deepEqual(
    [...cases.matchAll(/^  (\S+)\)$/gm)].map((m) => m[1]),
    ["404", "200", "429", "*"],
    "404 goes on, 200 refuses, 429 and the rest cannot tell",
  );
  const tooMany = cases.split("  429)")[1].split("  *)")[0];
  assert.equal(tooMany.split("cannot_tell ").length - 1, 1, "429 cannot tell either; it only says where to look");
  const goOn = cases.split("  200)")[0];
  assert.ok(!goOn.includes("exit") && goOn.includes("is not published yet"), "only 404 goes on");
  const code = script
    .split("\n")
    .filter((line) => !line.trimStart().startsWith("#"))
    .join("\n");
  assert.ok(!code.includes("exit 0"), "the only way to exit 0 is to reach the end after a 404");
  assert.ok(script.includes("^v[0-9]+\\.[0-9]+\\.[0-9]+$"), "the same tag shape the workflow's filter lets through");
  assert.ok(script.includes(`IMAGE=${IMAGE} bash scripts/refuse-published-tag.sh`), "the header names this repository's image");
});

// --- 2. the workflow: where the check runs, and how the tag is given ---

const raw = readFileSync(".github/workflows/publish-images.yml", "utf8").replace(/\r\n/g, "\n");
// Comment lines are removed before anything is matched, so a comment can never satisfy an assertion.
const text = raw
  .split("\n")
  .filter((line) => !line.trimStart().startsWith("#"))
  .join("\n");
const job = text.split("\njobs:\n")[1];
const steps = job.split(/^ {6}- /m).slice(1);
const at = (needle) => {
  const found = steps.map((s, n) => (s.includes(needle) ? n : -1)).filter((n) => n >= 0);
  assert.equal(found.length, 1, `exactly one step holds ${JSON.stringify(needle)}`);
  return found[0];
};
const condition = (step) => step.match(/^(?: {8})?if: (.*)$/m)?.[1];
const PUBLISH_IF = "steps.gate.outputs.push == 'true' && github.event_name == 'push' && startsWith(github.ref, 'refs/tags/v')";

test("only a vX.Y.Z tag starts the workflow, and it is the only workflow a tag starts", () => {
  assert.ok(raw.includes('\non:\n  push:\n    tags: ["v[0-9]+.[0-9]+.[0-9]+"]\n  workflow_dispatch:\n'));
  assert.ok(!text.includes('"v*"'));
  const tagged = readdirSync(".github/workflows")
    .filter((name) => name.endsWith(".yml"))
    .filter((name) =>
      readFileSync(join(".github/workflows", name), "utf8")
        .replace(/\r\n/g, "\n")
        .split("\n")
        .some((line) => /^    tags:/.test(line)),
    );
  assert.deepEqual(tagged, ["publish-images.yml"], "a second workflow that starts on a tag needs the same checks");
});

test("a manual run is only allowed on main, and that is the first step", () => {
  const first = steps[0];
  assert.ok(first.startsWith("name: A manual run is only allowed on main\n"));
  assert.equal(condition(first), "github.event_name != 'push' && github.ref != 'refs/heads/main'");
  assert.ok(first.includes("exit 1") && !first.includes("continue-on-error"));
  const [before, run] = first.split("run: |\n");
  assert.ok(before.includes('env: { REF: "${{ github.ref }}" }'), "the ref reaches the script through env, not inline");
  assert.ok(!run.includes("${{"));
  assert.ok(at("uses: actions/checkout@") === 1, "nothing is checked out before it");
});

test("the workflow asks whether the version is published before it builds anything", () => {
  const guard = at("refuse-published-tag.sh");
  assert.deepEqual(steps[guard].trimEnd().split("\n"), [
    "name: This version is not already published (a published image tag is never moved)",
    "        if: vars.DOCKERHUB_ENABLED == 'true'",
    '        env: { VERSION: "${{ steps.version.outputs.version }}" }',
    '        run: bash scripts/refuse-published-tag.sh "${IMAGE}:v${VERSION}"',
  ]);
  assert.ok(text.includes(`\nenv:\n  IMAGE: ${IMAGE}\n`));
  const releaseGuard = at("--ancestor-of origin/main");
  const version = at("id: version\n");
  const firstBuild = steps.findIndex((s) => /^(?: {8})?uses: docker\/build-push-action@/m.test(s));
  const login = at("uses: docker/login-action@");
  assert.ok(releaseGuard < version && version < guard && guard < firstBuild && firstBuild < login, "release guard -> version -> already published? -> build -> login");
  assert.ok(!/continue-on-error/.test(steps[guard]));
});

test("the image is pushed by digest with no tag, and the version tag is given last, after the attestation", () => {
  const login = at("uses: docker/login-action@");
  const push = at("push-by-digest=true");
  const attest = at("uses: actions/attest-build-provenance@");
  const tag = at("name: Tag the attested digest");
  const record = at("### Published");
  assert.ok(login < push && push < attest && attest < tag && tag < record);
  assert.equal(record, steps.length - 1);
  assert.deepEqual(
    steps.map((s, n) => (condition(s) === PUBLISH_IF ? n : -1)).filter((n) => n >= 0),
    [login, push, attest, tag, record],
    "exactly the steps from the login on need a pushed v* tag",
  );
  const pushing = steps[push];
  assert.ok(pushing.includes("id: build\n"));
  assert.ok(!/^ {10}tags:/m.test(pushing) && !/^ {10}push: true/m.test(pushing), "no tag is given by the build");
  assert.ok(pushing.includes("outputs: type=image,name=${{ env.IMAGE }},push-by-digest=true,name-canonical=true,push=true\n"));
  assert.ok(steps[attest].includes("subject-digest: ${{ steps.build.outputs.digest }}"));
  const tagging = steps[tag];
  for (const line of ["DIGEST: ${{ steps.build.outputs.digest }}", "VERSION: ${{ steps.version.outputs.version }}", "TAGS: ${{ steps.meta.outputs.tags }}"]) {
    assert.ok(tagging.includes(`          ${line}\n`), line);
  }
  const run = tagging.split("run: |\n")[1];
  assert.ok(!run.includes("${{"), "values reach the script through env, never inline");
  assert.ok(run.includes("set -euo pipefail") && run.includes("=~ ^sha256:[0-9a-f]{64}$"));
  const versionTag = 'docker buildx imagetools create --tag "${IMAGE}:v${VERSION}" "${IMAGE}@${DIGEST}"';
  const otherTags = 'docker buildx imagetools create --tag "$tag" "${IMAGE}@${DIGEST}"';
  assert.ok(run.indexOf("exit 1") < run.indexOf(versionTag) && run.indexOf(versionTag) < run.indexOf(otherTags), "the version tag first");
  // Every refusal comes before the first tag is given: after the version tag exists nothing in the script can stop it but docker itself.
  assert.ok(run.lastIndexOf("exit 1") < run.indexOf(versionTag), "all checks before the first imagetools create");
  assert.ok(run.includes("is not among the tags the metadata step worked out; nothing was tagged"));
  assert.equal(run.split("imagetools create").length - 1, 2);
  assert.equal(text.split("imagetools create").length - 1, 2);
  // Nothing else can reach Docker Hub: the other build keeps the image on the runner.
  const builds = steps.map((s, n) => (s.includes("uses: docker/build-push-action@") ? n : -1)).filter((n) => n >= 0);
  assert.equal(builds.length, 2);
  assert.equal(builds[1], push);
  assert.ok(steps[builds[0]].includes("push: false\n") && steps[builds[0]].includes("load: true\n"));
  assert.ok(!text.includes("docker push") && !text.includes("docker tag "));
});

// The tag step's script, run with bash against a stand-in `docker` that logs what it is asked to tag.
function runTagStep({ digest, tags, version = "0.1.2" }) {
  const dir = mkdtempSync(join(tmpdir(), "tag-step-"));
  const docker = join(dir, "docker");
  const log = join(dir, "docker.log");
  writeFileSync(docker, '#!/usr/bin/env bash\necho "$*" >> "$FAKE_LOG"\n');
  chmodSync(docker, 0o755);
  const script = steps[at("name: Tag the attested digest")]
    .split("run: |\n")[1]
    .split("\n")
    .map((line) => line.slice(10))
    .join("\n");
  const env = { PATH: `${dir}${delimiter}${process.env.PATH}`, FAKE_LOG: log, IMAGE, DIGEST: digest, VERSION: version, TAGS: tags };
  const r = spawnSync("bash", ["-c", script], { env, encoding: "utf8" });
  const calls = existsSync(log) ? readFileSync(log, "utf8").trimEnd().split("\n") : [];
  rmSync(dir, { recursive: true, force: true });
  return { ...r, calls };
}

const DIGEST = `sha256:${"a".repeat(64)}`;

test("the tag step gives the version tag first, then the other tags, each once, all to the one digest", needsBash, () => {
  // The three tags the metadata step works out for a version tag: the short commit tag, the version and `latest`.
  const r = runTagStep({ digest: DIGEST, tags: `${IMAGE}:sha-0123abc\n${IMAGE}:v0.1.2\n${IMAGE}:latest` });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(r.calls, [
    `buildx imagetools create --tag ${IMAGE}:v0.1.2 ${IMAGE}@${DIGEST}`,
    `buildx imagetools create --tag ${IMAGE}:sha-0123abc ${IMAGE}@${DIGEST}`,
    `buildx imagetools create --tag ${IMAGE}:latest ${IMAGE}@${DIGEST}`,
  ]);
});

test("the tag step tags nothing without a digest, with a tag of another image, or without the version tag in the list", needsBash, () => {
  for (const digest of ["", "sha256:abc", `${DIGEST}\nx`]) {
    const r = runTagStep({ digest, tags: `${IMAGE}:v0.1.2` });
    assert.equal(r.status, 1, JSON.stringify(digest));
    assert.match(r.stdout, /^::error::the build reported no digest/m);
    assert.deepEqual(r.calls, []);
  }
  // A foreign tag anywhere in the list stops the step before anything is tagged: the version tag is not given either.
  for (const tags of [`${IMAGE}:v0.1.2\ndocker.io/hcw-sample/other:latest`, `docker.io/hcw-sample/other:latest\n${IMAGE}:v0.1.2`, `${IMAGE}:v0.1.2\n${REPOSITORY}:latest`]) {
    const other = runTagStep({ digest: DIGEST, tags });
    assert.equal(other.status, 1, JSON.stringify(tags));
    assert.match(other.stdout, /^::error::'[^']+' is not a tag of .*; nothing was tagged$/m);
    assert.deepEqual(other.calls, [], "zero docker calls");
  }
  for (const tags of ["", `${IMAGE}:sha-0123abc\n${IMAGE}:latest`, `${IMAGE}:v0.1.3`]) {
    const missing = runTagStep({ digest: DIGEST, tags });
    assert.equal(missing.status, 1, JSON.stringify(tags));
    assert.match(missing.stdout, /^::error::.*:v0\.1\.2 is not among the tags the metadata step worked out; nothing was tagged$/m);
    assert.deepEqual(missing.calls, []);
  }
});

test("no workflow can overwrite a file on a GitHub Release", () => {
  // This repository attaches no file to a release today. If a workflow ever does, it must not be able to replace one.
  for (const name of readdirSync(".github/workflows").filter((n) => n.endsWith(".yml"))) {
    const code = readFileSync(join(".github/workflows", name), "utf8")
      .split(/\r?\n/)
      .filter((line) => !line.trimStart().startsWith("#"))
      .join("\n");
    assert.ok(!code.includes("--clobber"), name);
    assert.ok(!code.includes("gh release upload") && !code.includes("gh release create"), `${name} writes to a GitHub Release: it needs its own already-published check first`);
  }
});

test("the README says what to do on a re-run and after a release that stopped half-way", () => {
  const readme = readFileSync("README.md", "utf8").replace(/\r\n/g, "\n");
  assert.ok(readme.includes("**If a release stops half-way"), "the workflow's comments point at this heading");
  const section = readme.split("**If a release stops half-way")[1].split("</details>")[0];
  for (const needle of ["next patch version", "Re-run", "could not tell", "refuse-published-tag.sh", "This version is not already published", "30 days", REPOSITORY]) {
    assert.ok(section.includes(needle), needle);
  }
  assert.ok(existsSync(SCRIPT));
});
