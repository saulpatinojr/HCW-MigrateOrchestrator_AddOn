import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

/**
 * The site frames the pane as `<origin>/?theme=dark|light` (integration standard, section 8). The pane must honour exactly
 * those two values and ignore everything else, set it before the stylesheet can paint, and have a dark and a light value for every color.
 */
const script = readFileSync("apps/lab-web/public/theme-init.js", "utf8");

function run(search) {
  const attrs = {};
  const sandbox = { window: { location: { search } }, URLSearchParams, document: { documentElement: { setAttribute: (k, v) => { attrs[k] = v; } } } };
  vm.runInNewContext(script, sandbox);
  return attrs;
}

test("theme-init.js accepts only dark and light", () => {
  assert.deepEqual(run("?theme=dark"), { "data-theme": "dark" });
  assert.deepEqual(run("?theme=light"), { "data-theme": "light" });
  assert.deepEqual(run("?a=1&theme=dark"), { "data-theme": "dark" });
  for (const search of ["", "?", "?theme=", "?theme=DARK", "?theme=blue", "?theme=dark%20", "?other=dark"]) {
    assert.deepEqual(run(search), {}, search);
  }
});

test("index.html loads theme-init.js as a classic script in <head>, before the page's module script", () => {
  const html = readFileSync("apps/lab-web/index.html", "utf8");
  const head = html.slice(html.indexOf("<head>"), html.indexOf("</head>"));
  assert.match(head, /<script src="\/theme-init\.js"><\/script>/, "classic script in head");
  assert.doesNotMatch(head, /type="module"/);
  assert.ok(html.indexOf("/theme-init.js") < html.indexOf("/src/main.tsx"));
});

test("every color is a light and dark pair, and the forced theme only switches color-scheme", () => {
  const css = readFileSync("apps/lab-web/src/styles.css", "utf8");
  assert.match(css, /:root\[data-theme="dark"\] \{ color-scheme: dark; \}/);
  assert.match(css, /:root\[data-theme="light"\] \{ color-scheme: light; \}/);

  // A color that is not a pair would stay the same in both themes. Shadows, sizes and fonts are not colors.
  const theme = readFileSync("apps/lab-web/src/theme.css", "utf8");
  const colors = [...theme.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)].filter(([, name, value]) => value.includes("#") || value.includes("light-dark(") || /^(rgb|hsl)/.test(value) && name !== "--shadow");
  assert.ok(colors.length > 20, "theme.css carries the colors");
  for (const [, name, value] of colors) assert.match(value, /^light-dark\(#[0-9a-f]{6}, #[0-9a-f]{6}\)$/, name);
});
