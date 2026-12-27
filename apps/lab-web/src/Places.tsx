import { useEffect, useState, type RefObject } from "react";

interface Place { label: string; icon: string }

/** The explorer's headings, without their step number, and what the row of places calls each. A heading not listed here gets no place. */
export const PLACES: Record<string, Place> = {
  "Upload an inventory": { label: "Inventory", icon: "M12 16V4M7 9l5-5 5 5M4 20h16" },
  "A few questions": { label: "Questions", icon: "M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 16.5v.5M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" },
  Summary: { label: "Summary", icon: "M4 20V10M10 20V4M16 20v-7M21 20H3" },
  Resources: { label: "Resources", icon: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" },
  "Waves (preliminary)": { label: "Waves", icon: "M3 6h11M3 12h15M3 18h18" },
  "Generated examples": { label: "Files", icon: "M6 3h8l5 5v13H6zM14 3v5h5" },
};

interface Found { id: string; place: Place }

/** The headings on the page that have a place, in order. Each gets an id, so a link can reach it. */
function read(root: HTMLElement): Found[] {
  return [...root.querySelectorAll<HTMLElement>("h2")].flatMap((h) => {
    const place = PLACES[(h.textContent ?? "").replace(/^\d+\.\s*/, "")];
    if (!place) return [];
    h.id ||= `place-${place.label.toLowerCase()}`;
    return [{ id: h.id, place }];
  });
}

/** The heading nearest above the upper third of the window; the last one at the end of the page. */
function openPlace(found: Found[]): string | undefined {
  const page = document.documentElement;
  if (window.scrollY > 0 && window.innerHeight + window.scrollY >= page.scrollHeight - 2) return found.at(-1)?.id;
  return (found.filter((f) => (document.getElementById(f.id)?.getBoundingClientRect().top ?? Infinity) <= window.innerHeight / 3).at(-1) ?? found[0])?.id;
}

/** The row of places at the top of the pane. It lists a part of the assessment once that part is on the page. */
export function Places({ root }: { root: RefObject<HTMLElement | null> }) {
  const [found, setFound] = useState<Found[]>([]);
  const [open, setOpen] = useState<string>();
  useEffect(() => {
    if (!root.current) return;
    let current: Found[] = [];
    const mark = () => setOpen(openPlace(current));
    const list = () => {
      const next = read(root.current!);
      if (next.map((f) => f.id).join() !== current.map((f) => f.id).join()) { current = next; setFound(next); }
      mark();
    };
    const watcher = new MutationObserver(list);
    watcher.observe(root.current, { childList: true, subtree: true });
    window.addEventListener("scroll", mark, { passive: true });
    window.addEventListener("resize", mark);
    list();
    return () => { watcher.disconnect(); window.removeEventListener("scroll", mark); window.removeEventListener("resize", mark); };
  }, [root]);
  if (found.length < 2) return null; // one place needs no row
  return (
    <nav className="places" aria-label="Places">
      <ul>
        {found.map(({ id, place }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={id === open ? "true" : undefined}>
              <span className="mark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={place.icon} /></svg></span>{place.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
