/**
 * One contract for every Hybrid Cloud Works add-on, checked against the app itself, in this process and offline.
 *
 * The rules are in `addon-contract.json`, each with its section of the AddOn integration standard and one plain sentence.
 * A failure starts with the rule that is broken. A rule with no check here, or a check with no rule, fails too.
 *
 * SHARED FILE. `addon-contract.json` is the same in all four add-on repositories. The three Python add-ons test it with
 * `tests/contract/test_addon_contract.py`, one file that is the same in all three; this is the Node version of those
 * checks. `addon-contract.sha256` holds the fingerprint of the shared file, and the last test here compares it, so a change
 * made in this repository alone stops there. To change a rule: make the same change in all four repositories, change both
 * tests, and put the new fingerprint (the failing test prints it) in each `addon-contract.sha256`. The note at the top of the
 * Python test has the command that prints all four fingerprint files, to see that they agree.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inspect } from "node:util";
import { createLogger, noopLogger } from "@hybridcloudworks/migration-core/observability";
import { createLabApi, ADDON_ID } from "../../apps/lab-api/dist/app.js";
import { optionsFromEnv } from "../../apps/lab-api/dist/config.js";

const CONTRACT = JSON.parse(readFileSync("tests/contract/addon-contract.json", "utf8"));
const { rules: RULES, values: VALUES } = CONTRACT;
const SITE = "https://hybridcloudworks.com";
const STRANGER = "https://hybridcloudworks.com.evil.example";
const GATED = { allowNoTurnstile: false, turnstileSecret: "secret-value", turnstileSiteKey: "site-key" };
const ROW = "NAME,TYPE,LOCATION\nvisitor-secret-0,microsoft.compute/disks,eastus\n";
const PANE_FILES = ["pane.ts", "PaneApp.tsx", "Places.tsx", "main.tsx", "turnstile.ts"].map((f) => join("apps", "lab-web", "src", f));

// A stand-in for the built pane: the page and one asset with a hash in its name, so no web build is needed.
const staticDir = mkdtempSync(join(tmpdir(), "addon-contract-"));
mkdirSync(join(staticDir, "assets"));
writeFileSync(join(staticDir, "index.html"), "<!doctype html><title>pane</title>");
writeFileSync(join(staticDir, "assets", "index-abc123.js"), "1");
process.on("exit", () => rmSync(staticDir, { recursive: true, force: true }));

/** Runs `use` against the app on a free port of this computer. */
async function running(options, use) {
  const { server, store } = createLabApi({ logger: noopLogger, allowNoTurnstile: true, staticDir, rateLimit: { postsPerWindow: 1000, windowMs: 600000 }, ...options });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = (path, init) => fetch(base + path, init);
  const upload = (headers = {}, body = ROW) => call("/api/assessments", { method: "POST", headers: { "content-type": "text/csv", ...headers }, body });
  const created = async () => {
    const answer = await upload();
    assert.equal(answer.status, 201, "a valid upload is accepted");
    const body = await answer.json();
    return { path: `/api/assessments/${body.assessmentId}`, owner: { headers: { "x-owner-token": body.ownerToken } }, body };
  };
  try { return await use({ call, upload, created, store }); } finally { server.closeAllConnections(); server.close(); }
}

async function expectError(answer, code, status = VALUES.errorStatus[code]) {
  assert.equal(answer.status, status, `expected ${status} ${code}, got ${answer.status}`);
  const body = await answer.json();
  assert.deepEqual(Object.keys(body), ["error"], `the ${status} answer is not {error: ...}`);
  for (const key of Object.keys(body.error)) assert.ok(["code", "message", "details"].includes(key), `the ${status} error has ${key}`);
  assert.equal(body.error.code, code, `the ${status} answer says ${body.error.code}, not ${code}`);
  assert.ok(typeof body.error.message === "string" && body.error.message.length > 0, "the message is missing");
  assert.doesNotMatch(body.error.message, /:\/\/|\bat .+:\d+|\.[jt]s\b|[A-Za-z]:\\|\/app\//, "the message shows internals");
}

/** A stand-in for the human-verification service: `good` is confirmed, anything else gets `answer`. */
const verification = (answer) => async (_url, init) => {
  if (String(init.body).includes("response=good")) return Response.json({ success: true });
  if (answer instanceof Error) throw answer;
  return Response.json(answer);
};

/** Makes the store fail in a way nobody planned for, with visitor text in the error. */
const breakStore = (store) => { store.put = () => { throw new Error("visitor-secret-0 /subscriptions/00000000-0000-0000-0000-000000000001"); }; };

const policy = (answer) => Object.fromEntries(answer.headers.get("content-security-policy").split(";").map((part) => part.trim().split(/\s+/)).map(([name, ...values]) => [name, values]));

const CHECKS = {
  "health-shape": () => running({ ...GATED, siteOrigins: [SITE] }, async ({ call }) => {
    const answer = await call("/api/health");
    const body = await answer.json();
    assert.equal(answer.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.id, ADDON_ID);
    assert.match(body.version, /^\d+\.\d+\.\d+$/);
    assert.ok(typeof body.edition === "string" && body.edition.length > 0 && body.edition.length <= 40, "edition");
    assert.ok(body.capabilities.length > 0 && body.capabilities.length <= 20 && body.capabilities.every((c) => typeof c === "string" && c.length > 0 && c.length <= 40), "capabilities");
    assert.ok(Math.abs(Date.now() - Date.parse(body.asOf)) < 60000, "asOf is not the time of the answer");
    assert.deepEqual(body.turnstile, { required: true, siteKey: "site-key" });
    assert.deepEqual(body.siteOrigins, [SITE]);
  }),

  "health-while-busy": async () => {
    let asked, release;
    const reached = new Promise((r) => { asked = r; });
    const held = new Promise((r) => { release = r; });
    await running({ ...GATED, fetchImpl: async () => { asked(); await held; return Response.json({ success: true }); } }, async ({ call, upload }) => {
      const waiting = upload({ "x-turnstile-token": "good" });
      await reached;
      const started = Date.now();
      assert.equal((await call("/api/health")).status, 200);
      const took = Date.now() - started;
      release();
      assert.equal((await waiting).status, 201);
      assert.ok(took < 1000, `health took ${took} ms while one upload waited`);
    });
  },

  "headers-everywhere": () => running({ allowedOrigins: [SITE] }, async ({ call, upload, store }) => {
    const { version } = await (await call("/api/health")).json();
    const preflight = (origin) => call("/api/assessments", { method: "OPTIONS", headers: { origin, "access-control-request-method": "POST" } });
    const answers = {
      "the page": await call("/"), "an asset": await call("/assets/index-abc123.js"), "health": await call("/api/health"), "a result": await upload(),
      "400": await upload({ "content-type": "application/json" }, "[{"), "404": await call("/api/nope"), "405": await call("/api/health", { method: "POST" }),
      "415": await upload({ "content-type": "application/xml" }, "<x/>"), "allowed preflight": await preflight(SITE), "refused preflight": await preflight(STRANGER),
    };
    breakStore(store);
    answers["500"] = await upload();
    assert.deepEqual([answers["a result"].status, answers["500"].status], [201, 500]);
    for (const [name, answer] of Object.entries(answers))
      for (const [header, value] of Object.entries({ ...VALUES.headers, "x-addon-id": ADDON_ID, "x-addon-version": version }))
        assert.equal(answer.headers.get(header), value, `${name}: ${header}`);
  }),

  "content-security-policy": async () => {
    for (const siteKey of [undefined, "site-key"]) await running({ turnstileSiteKey: siteKey }, async ({ call }) => {
      const directives = policy(await call("/"));
      for (const [name, listed] of Object.entries(VALUES.contentSecurityPolicy)) {
        const allowed = [...listed.map((v) => (v === "{verification}" ? (siteKey ? VALUES.verificationOrigin : "'none'") : v)), "'none'"];
        assert.ok(directives[name]?.length > 0 && directives[name].every((v) => allowed.includes(v)), `${name} is ${directives[name]}, the standard allows ${allowed}`);
      }
      assert.equal((directives["frame-src"] ?? []).includes(VALUES.verificationOrigin), Boolean(siteKey), "frame-src");
    });
  },

  "framing": async () => {
    await running({}, async ({ call }) => {
      const page = await call("/");
      assert.deepEqual(policy(page)["frame-ancestors"], ["'none'"]);
      assert.equal(page.headers.get("x-frame-options"), "DENY");
    });
    await running({ frameAncestors: [SITE] }, async ({ call }) => {
      const page = await call("/");
      assert.deepEqual(policy(page)["frame-ancestors"], [SITE]);
      assert.equal(page.headers.get("x-frame-options"), null);
    });
  },

  "cache-control": () => running({}, async ({ call, created, upload, store }) => {
    const { path, owner } = await created();
    assert.equal((await call("/")).headers.get("cache-control"), "no-cache", "the page");
    assert.equal((await call("/assets/index-abc123.js")).headers.get("cache-control"), "public, max-age=31536000, immutable", "an asset with a hash in its name");
    for (const answer of [await call("/api/health"), await call(path, owner), await call("/api/nope")]) assert.equal(answer.headers.get("cache-control"), "no-store", answer.url);
    breakStore(store);
    assert.equal((await upload()).headers.get("cache-control"), "no-store", "a 500");
  }),

  "cors-exact-origin": async () => {
    const allow = "access-control-allow-origin";
    const preflight = (call, origin) => call("/api/assessments", { method: "OPTIONS", headers: { origin, "access-control-request-method": "POST" } });
    await running({ allowedOrigins: [SITE] }, async ({ call }) => {
      const yes = await preflight(call, SITE);
      assert.deepEqual([yes.status, yes.headers.get(allow)], [204, SITE], "an origin on the list");
      assert.equal((await call("/api/health", { headers: { origin: SITE } })).headers.get(allow), SITE);
      const no = await preflight(call, STRANGER);
      assert.deepEqual([no.status, no.headers.get(allow)], [403, null], "an origin that is not on the list");
      assert.equal((await call("/api/health", { headers: { origin: STRANGER } })).headers.get(allow), null);
    });
    await running({}, async ({ call }) => assert.equal((await preflight(call, SITE)).status, 403, "an empty list lets nobody in"));
  },

  "error-shape": () => running({}, async ({ call, upload, store }) => {
    const json = { "content-type": "application/json" };
    await expectError(await upload(json, "[{"), "invalid_json");
    const nested = await upload(json, "[".repeat(200000)); // brackets nested too deep to read: a refusal, not a failure of ours
    assert.ok([400, 422].includes(nested.status), `JSON nested too deep answered ${nested.status}`);
    await expectError(await call("/api/nope"), "not_found");
    await expectError(await call("/api/health", { method: "POST" }), "method_not_allowed");
    await expectError(await upload({ "content-type": "application/xml" }, "<x/>"), "unsupported_media_type");
    breakStore(store);
    await expectError(await upload(), "internal_error");
  }),

  "upload-size-limit": () => running({}, async ({ upload, call }) => {
    await expectError(await upload({}, " ".repeat(VALUES.maxUploadBytes + 1)), "too_large");
    const far = await upload({}, " ".repeat(VALUES.maxUploadBytes + 1024 * 1024)).catch(() => null);
    if (far) await expectError(far, "too_large"); // past the hard limit the connection may simply be closed
    assert.equal((await call("/api/health")).status, 200, "health answers after it");
  }),

  "upload-row-limit": () => running({}, async ({ upload }) => {
    const rows = Array.from({ length: VALUES.maxRows + 1 }, (_, i) => `n${i},microsoft.compute/disks,eastus`);
    const answer = await upload({}, `NAME,TYPE,LOCATION\n${rows.join("\n")}\n`);
    if (answer.status === 422) return;
    const body = await answer.json();
    assert.equal(answer.status, 201);
    assert.ok(body.summary.resourceCount <= VALUES.maxRows, `${body.summary.resourceCount} rows were read`);
    assert.ok(body.ingestionWarnings.some((w) => w.includes(String(VALUES.maxRows))), "the answer does not say that rows were left out");
  }),

  "rate-limit": () => running({ rateLimit: { postsPerWindow: 2, windowMs: 600000 } }, async ({ upload, call }) => {
    assert.deepEqual([(await upload()).status, (await upload()).status], [201, 201]);
    const answer = await upload();
    assert.ok(Number(answer.headers.get("retry-after")) >= 1, "Retry-After");
    await expectError(answer, "rate_limited");
    assert.equal((await call("/api/health")).status, 200, "reading is not limited");
  }),

  "client-address": async () => {
    const rateLimit = { postsPerWindow: 1, windowMs: 600000 };
    const from = async (upload, address) => (await upload({ "x-forwarded-for": address })).status;
    await running({ rateLimit }, async ({ upload }) => assert.deepEqual([await from(upload, "203.0.113.1"), await from(upload, "203.0.113.2")], [201, 429], "the header was believed"));
    await running({ rateLimit, trustProxy: true }, async ({ upload }) => assert.deepEqual([await from(upload, "203.0.113.1, 10.0.0.1"), await from(upload, "203.0.113.1"), await from(upload, "203.0.113.2")], [201, 429, 201], "one place for each client"));
  },

  // Node evaluates on its one thread, so what can overlap here is the wait for the verification service; the limit counts it.
  "concurrency-limit": async () => {
    let release, both, inside = 0;
    const two = new Promise((r) => { both = r; });
    const held = new Promise((r) => { release = r; });
    await running({ ...GATED, maxConcurrent: 2, fetchImpl: async () => { if (++inside === 2) both(); await held; return Response.json({ success: true }); } }, async ({ upload }) => {
      const send = () => upload({ "x-turnstile-token": "good" });
      const first = [send(), send()];
      await two;
      const answer = await send();
      release();
      assert.ok(Number(answer.headers.get("retry-after")) >= 1, "Retry-After");
      await expectError(answer, "overloaded");
      assert.deepEqual((await Promise.all(first)).map((a) => a.status), [201, 201]);
      assert.equal((await send()).status, 201, "the place was not given back");
    });
  },

  "human-verification": async () => {
    await running({ allowNoTurnstile: false }, async ({ upload }) => expectError(await upload(), "turnstile_not_configured"));
    const refusals = [{ success: false, "error-codes": ["invalid-input-response"] }, { success: false, "error-codes": null }, ["yes"], new Error("no answer")];
    for (const answer of refusals) await running({ ...GATED, fetchImpl: verification(answer) }, async ({ upload }) => expectError(await upload({ "x-turnstile-token": "bad" }), "turnstile_failed"));
    await running({ ...GATED, fetchImpl: verification({}) }, async ({ upload }) => {
      await expectError(await upload(), "turnstile_failed");
      assert.equal((await upload({ "x-turnstile-token": "good" })).status, 201);
    });
  },

  "owner-token": () => running({}, async ({ call, created, store }) => {
    const { path, owner, body } = await created();
    assert.equal((await call(path, owner)).status, 200);
    const wrong = { headers: { "x-owner-token": "wrong" } };
    const refused = [await call(path), await call(path, wrong), await call(path, { ...wrong, method: "DELETE" }), await call("/api/assessments/00000000-0000-0000-0000-000000000001", owner)];
    const texts = await Promise.all(refused.map((answer) => answer.clone().text()));
    for (const answer of refused) await expectError(answer, "not_found");
    assert.equal(new Set(texts).size, 1, "the answers tell the cases apart");
    assert.equal((await call(path, owner)).status, 200, "a wrong token deleted the result");
    assert.ok(!inspect(store, { depth: 4, maxStringLength: null }).includes(body.ownerToken), "the token is kept in clear");
  }),

  "expiry": () => running({}, async ({ call, created }) => {
    const { path, owner, body } = await created();
    const lifetime = VALUES.ttlMinutes * 60000;
    assert.ok(Math.abs(Date.parse(body.expiresAt) - Date.now() - lifetime) < 60000, `expiresAt is ${body.expiresAt}`);
    const now = Date.now;
    try {
      Date.now = () => now() + lifetime - 60000;
      assert.equal((await call(path, owner)).status, 200, "gone a minute early");
      Date.now = () => now() + lifetime + 1000;
      await expectError(await call(path, owner), "not_found");
    } finally { Date.now = now; }
  }),

  "delete": () => running({}, async ({ call, created }) => {
    const { path, owner } = await created();
    assert.equal((await call(path, { ...owner, method: "DELETE" })).status, 200);
    await expectError(await call(path, owner), "not_found");
  }),

  "stored-limit": () => running({}, async ({ store }) => {
    const results = Array.from({ length: VALUES.maxStored + 1 }, () => store.put({}, { files: {} }));
    assert.equal(store.size, VALUES.maxStored);
    const [first, last] = [results[0], results.at(-1)];
    assert.equal(store.get(first.id, first.ownerToken), null, "the oldest should have gone");
    assert.ok(store.get(last.id, last.ownerToken), "the newest should have stayed");
  }),

  "nothing-in-the-browser": () => running({}, async ({ call, upload, created }) => {
    const { path, owner } = await created();
    for (const answer of [await call("/"), await call("/api/health"), await upload(), await call(path, owner)]) assert.equal(answer.headers.get("set-cookie"), null);
    for (const file of PANE_FILES) assert.doesNotMatch(readFileSync(file, "utf8"), /document\.cookie|localStorage|sessionStorage|indexedDB/, file);
  }),

  "content-free-logs": async () => {
    const lines = [];
    const logger = createLogger({}, (line) => lines.push(JSON.stringify(line)));
    await running({ ...GATED, logger, fetchImpl: verification({}) }, async ({ upload, store }) => {
      const body = await (await upload({ "x-turnstile-token": "good" })).json();
      await upload({ "x-turnstile-token": "bad-visitor-token" });
      breakStore(store);
      assert.equal((await upload({ "x-turnstile-token": "good" })).status, 500);
      const written = lines.join("\n");
      assert.ok(written.includes("request failed"), "an unexpected failure left no line in the log");
      for (const secret of ["visitor-secret", "bad-visitor-token", body.ownerToken, "secret-value"]) assert.ok(!written.includes(secret), "the log holds visitor content or a token");
    });
  },

  "edition-boundary": async () => {
    await running({}, async ({ call }) => assert.equal((await (await call("/api/health")).json()).azureConnectivity, "disabled-by-design"));
    assert.ok(optionsFromEnv({}, "."), "a plain environment starts");
    for (const name of VALUES.identityVariables) assert.throws(() => optionsFromEnv({ [name]: "x" }, "."), new RegExp(name), `it starts with ${name} set`);
  },

  "pane-protocol": () => {
    const pane = PANE_FILES.map((file) => readFileSync(file, "utf8")).join("\n");
    assert.ok(pane.includes(VALUES.unavailableSentence), "the unavailable sentence is missing or reworded");
    assert.ok(pane.includes('type: "hcw-addon"') && pane.includes(`ADDON_ID = "${ADDON_ID}"`), "the message type or the add-on's id is missing");
    assert.doesNotMatch(pane, /postMessage\([^;]*,\s*["']\*["']/, "a message is posted to every origin");
  },
};

for (const id of new Set([...Object.keys(RULES), ...Object.keys(CHECKS)].sort())) {
  test(`add-on contract: ${id}`, async () => {
    assert.ok(CHECKS[id], `addon-contract.json has the rule '${id}', and nothing here checks it`);
    assert.ok(RULES[id], `'${id}' is checked here, and addon-contract.json does not have it`);
    try {
      await CHECKS[id]();
    } catch (cause) {
      throw new Error(`RULE BROKEN: ${id}. ${RULES[id].text}\n${cause.message}\nThe standard: ${CONTRACT.standard}, section ${RULES[id].section}`, { cause });
    }
  });
}

test("add-on contract: the shared file was not changed here alone", () => {
  const [recorded, name] = readFileSync("tests/contract/addon-contract.sha256", "utf8").trim().split(/\s+/);
  const actual = createHash("sha256").update(readFileSync(`tests/contract/${name}`, "utf8").replaceAll("\r\n", "\n")).digest("hex");
  assert.equal(name, "addon-contract.json");
  assert.equal(actual, recorded, `tests/contract/${name} is shared by the four add-on repositories and was changed here. Make the same change in the others, then put ${actual} in addon-contract.sha256 in each of them.`);
});
