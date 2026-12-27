import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Places } from "./Places.js";
import { reportPaneState, requestNavigate, setSiteOrigins } from "./pane.js";
import { TurnstileWidget } from "./turnstile.js";

/** The one sentence shared by the site page, this pane and the host's 503 body (contract decision 12). */
export const UNAVAILABLE_SENTENCE = "This tool isn't available right now.";
/** Site path handed to the host for the enterprise CTA; a literal chosen here, never read from the API. */
const CONTACT_PATH = "/contact";

interface Health { ok: boolean; id: string; version: string; siteOrigins?: string[]; turnstile?: { required: boolean; siteKey: string | null } }

// Same pattern the site uses for client-only islands: lazy, so nothing from the UI package runs at module evaluation.
const MigrationExplorer = lazy(() => import("@hybridcloudworks/migration-ui").then((m) => ({ default: m.MigrationExplorer })));

/** Mounted beside the explorer inside the same Suspense boundary: its effect runs once the explorer is on screen. */
function Mounted() {
  useEffect(() => { reportPaneState("ready"); }, []);
  return null;
}

function TurnstileSlot({ widget }: { widget: TurnstileWidget }) {
  const ref = useCallback((el: HTMLDivElement | null) => { if (el) void widget.mount(el); else widget.unmount(); }, [widget]);
  return <div ref={ref} className="min-h-16" aria-label="Human verification" />;
}

function Header() {
  return (
    <header className="bar mb-6">
      <div className="brand">
        <img src="/logo.svg" alt="Hybrid Cloud Works" width={56} height={56} />
        <div>
          <h1>MigrateOrchestrator</h1>
          <span className="badge">Azure migration assessment</span>
          <span className="badge">Not production</span>
        </div>
      </div>
    </header>
  );
}

export function PaneApp() {
  const [health, setHealth] = useState<Health | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const widget = useRef<TurnstileWidget | null>(null);
  const explorer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    // Interim until the UI package confirms deletion without a modal: the site's sandbox has no `allow-modals`, so the
    // browser answers the explorer's `confirm()` with false and "Delete my data now" would do nothing. Framed, the question
    // is skipped and the delete proceeds (the data is the visitor's own upload). Recorded in VALIDATION.md.
    if (window.parent !== window) window.confirm = () => true;
    reportPaneState("loading");
    fetch("/api/health", { cache: "no-store" })
      .then(async (r) => { if (!r.ok) throw new Error(String(r.status)); return (await r.json()) as Health; })
      .then((h) => {
        if (cancelled) return;
        if (!h.ok || h.id !== "migration") throw new Error("unexpected health");
        setSiteOrigins(h.siteOrigins ?? []);
        if (h.turnstile?.required && h.turnstile.siteKey) widget.current = new TurnstileWidget(h.turnstile.siteKey);
        setHealth(h);
      })
      .catch(() => { if (!cancelled) { setUnavailable(true); reportPaneState("unavailable"); } });
    return () => { cancelled = true; };
  }, []);

  // Every POST the explorer makes is the assessment (or a workspace request) running: `working` while it is in flight, `ready` after.
  const fetchImpl = useMemo<typeof fetch>(() => async (input, init) => {
    const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const working = method === "POST" && url.includes("/api/assessments");
    if (working) reportPaneState("working");
    try { return await fetch(input, init); } finally { if (working) reportPaneState("ready"); }
  }, []);

  if (unavailable) {
    return (
      <main>
        <Header />
        <p className="notice" role="status">{UNAVAILABLE_SENTENCE}</p>
      </main>
    );
  }
  if (!health) {
    return (
      <main>
        <Header />
        <p className="small" role="status" aria-live="polite">Loading the assessment…</p>
      </main>
    );
  }
  return (
    <main data-addon="migration" data-addon-version={health.version}>
      <Header />
      <Places root={explorer} />
      <div ref={explorer}>
        <Suspense fallback={<p role="status" aria-live="polite" className="small">Loading the assessment…</p>}>
          <MigrationExplorer
            apiBaseUrl=""
            partners={false}
            contactPath={CONTACT_PATH}
            onNavigate={requestNavigate}
            fetchImpl={fetchImpl}
            turnstile={widget.current ? <TurnstileSlot widget={widget.current} /> : undefined}
            getTurnstileToken={widget.current ? widget.current.getToken : undefined}
          />
          <Mounted />
        </Suspense>
      </div>
    </main>
  );
}
