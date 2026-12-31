import { join } from "node:path";
import type { LabApiOptions } from "./app.js";

/** A space- or comma-separated list from the environment, as the host's Caddy configuration writes them. */
const list = (v: string | undefined, sep: RegExp): string[] => (v ?? "").split(sep).map((s) => s.trim()).filter(Boolean);

/**
 * A strictly positive safe integer, or the default when unset; anything else refuses the start with the variable named.
 * "Safe" matters: a long enough digit string passes a digit check and becomes Infinity, which would make a bucket,
 * a window or a TTL unbounded. Number.isSafeInteger rejects that, and the cap keeps the arithmetic (minutes * 60000) exact.
 */
export function positiveInt(env: NodeJS.ProcessEnv, name: string, dflt: number): number {
  const v = env[name];
  if (v === undefined || v.trim() === "") return dflt;
  const n = /^\d+$/.test(v.trim()) ? Number(v.trim()) : NaN;
  if (!Number.isSafeInteger(n) || n < 1 || n > MAX_SETTING) throw new Error(`${name} must be a positive integer between 1 and ${MAX_SETTING} (got ${JSON.stringify(v.length > 40 ? v.slice(0, 40) + "…" : v)}); the default is ${dflt}`);
  return n;
}

/** Upper bound for every numeric setting: large enough for any real deployment, small enough that every derived value stays a safe integer. */
export const MAX_SETTING = 1_000_000_000;

/** What a host sets when it offers a cloud identity, or what a client secret arrives in. The lab edition starts under none of them. */
const IDENTITY_VARIABLES = ["IDENTITY_ENDPOINT", "MSI_ENDPOINT", "AZURE_CLIENT_SECRET", "AZURE_FEDERATED_TOKEN_FILE", "AZURE_CLIENT_ID", "AZURE_TENANT_ID"];

/** Builds the API options from the environment. Throws, with a clear message, on any value that would weaken a bound. */
export function optionsFromEnv(env: NodeJS.ProcessEnv, repoRoot: string): LabApiOptions {
  const identity = IDENTITY_VARIABLES.filter((name) => env[name]?.trim());
  if (identity.length > 0) throw new Error(`the lab edition has no cloud connection by design and does not start with a cloud identity in its environment (${identity.join(", ")})`);
  return {
    staticDir: env.AMO_STATIC_DIR ?? join(repoRoot, "apps", "lab-web", "dist"),
    sampleCsvPath: join(repoRoot, "samples", "resources-csv", "sample-resources.csv"),
    ttlMinutes: positiveInt(env, "AMO_ASSESSMENT_TTL_MINUTES", 120),
    allowedOrigins: list(env.AMO_ALLOWED_ORIGINS, /[,\s]+/),
    turnstileSecret: env.TURNSTILE_SECRET || undefined,
    turnstileSiteKey: env.AMO_TURNSTILE_SITE_KEY || undefined,
    allowNoTurnstile: env.AMO_ALLOW_NO_TURNSTILE === "1",
    siteverifyUrl: env.AMO_TURNSTILE_SITEVERIFY_URL || undefined,
    publicBaseUrl: env.AMO_PUBLIC_BASE_URL,
    telemetry: env.AMO_TELEMETRY === "1",
    // Pane contract (INTEGRATION.md): space-separated lists.
    frameAncestors: list(env.AMO_FRAME_ANCESTORS, /\s+/),
    siteOrigins: list(env.AMO_SITE_ORIGINS, /\s+/),
    trustProxy: env.AMO_TRUST_PROXY === "1",
    // Abuse bounds: zero or garbage would disable a limit, so only positive integers are accepted (maxConcurrent >= 1).
    rateLimit: { postsPerWindow: positiveInt(env, "AMO_RATE_LIMIT_POSTS", 10), windowMs: positiveInt(env, "AMO_RATE_LIMIT_WINDOW_MINUTES", 10) * 60000 },
    maxConcurrent: positiveInt(env, "AMO_MAX_CONCURRENT", 2),
  };
}
