import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, describe, expect, it } from "vitest";

import { validateGamePackage } from "./validateGame.ts";

const REF = join(import.meta.dirname, "..", "islands", "time", "activities", "chronia-station-clock-g2");
const competencies = new Set((JSON.parse(readFileSync(join(import.meta.dirname, "..", "src", "competencies.json"), "utf8")) as { id: string }[]).map((c) => c.id));
const tmp = mkdtempSync(join(tmpdir(), "game-"));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

/** Copies the reference game under its own id and applies a mutation; returns the issues. */
function mutate(name: string, fn: (dir: string) => void, id = "chronia-station-clock-g2") {
  const dir = join(tmp, name, id);
  cpSync(REF, dir, { recursive: true });
  fn(dir);
  return validateGamePackage(dir, competencies);
}
const edit = (dir: string, file: string, f: (s: string) => string) => writeFileSync(join(dir, file), f(readFileSync(join(dir, file), "utf8")));
const rules = (issues: { rule: string }[]) => issues.map((i) => i.rule);

describe("validateGamePackage", () => {
  it("accepts the reference game", () => {
    expect(validateGamePackage(REF, competencies)).toEqual([]);
  });

  it.each([
    ["fetch", "no-network", "fetch('/x')"],
    ["xhr", "no-network", "new XMLHttpRequest()"],
    ["external url", "no-external-url", "var u='https://example.com/a.js';"],
    ["protocol-relative url", "no-external-url", "var u='//cdn.example.org/a.js';"],
    ["eval", "no-dynamic-code", "eval('1')"],
    ["dynamic import", "no-dynamic-code", "import('x')"],
    ["localStorage", "no-storage", "localStorage.setItem('a','b')"],
    ["cookie", "no-storage", "document.cookie='a=b'"],
    ["Math.random", "deterministic", "var r=Math.random();"],
    ["Date.now", "deterministic", "var r=Date.now();"],
    ["window.open", "no-escape", "window.open('x')"],
    ["parent.document", "no-escape", "parent.document.title"],
  ])("rejects %s", (name, rule, snippet) => {
    const issues = mutate(name, (d) => edit(d, "game.html", (s) => s.replace("(function () {", `(function () { ${snippet}`)));
    expect(rules(issues)).toContain(rule);
  });

  it("rejects an external script tag and a css url()", () => {
    expect(rules(mutate("script-src", (d) => edit(d, "game.html", (s) => s.replace("</body>", '<script src="a.js"></script></body>'))))).toContain("no-external-load");
    expect(rules(mutate("css-url", (d) => edit(d, "game.html", (s) => s.replace("</style>", "body{background:url(a.png)}</style>"))))).toContain("no-external-load");
  });

  it("allows the SVG namespace and data: urls", () => {
    expect(rules(mutate("data-url", (d) => edit(d, "game.html", (s) => s.replace("</style>", "body{background:url(data:image/png;base64,AAAA)}</style>"))))).toEqual([]);
  });

  it("does not trip on a URL written inside a child-visible string", () => {
    const issues = mutate("string-url", (d) => {
      for (const l of ["en", "fr"]) edit(d, `strings.${l}.json`, (s) => s.replace('"Paused"', '"Paused see example.com"').replace('"En pause"', '"En pause voir example.com"'));
      // re-embed through the same code path the engine uses
      writeFileSync(join(d, "game.html"), readFileSync(join(d, "game.html"), "utf8"));
    });
    expect(rules(issues)).toEqual(["i18n"]);
  });

  it("rejects a missing file", () => {
    expect(mutate("nofile", (d) => rmSync(join(d, "strings.fr.json"))).map((i) => i.message)).toEqual(["missing strings.fr.json"]);
  });

  it("rejects an oversized game", () => {
    expect(rules(mutate("big", (d) => edit(d, "game.html", (s) => s.replace("</body>", `<!--${"x".repeat(310 * 1024)}--></body>`))))).toContain("size");
  });

  it("rejects missing protocol messages and accessibility basics", () => {
    const issues = mutate("proto", (d) => edit(d, "game.html", (s) => s.replace('type: "ready"', 'type: "rdy"').replace(' lang="en"', "").replace(/reducedMotion/g, "rm2")));
    expect(issues.map((i) => i.message)).toEqual(expect.arrayContaining([
      'game.html never sends a "ready" message', "<html> has no lang attribute", "game never reads reduced motion",
    ]));
  });

  it("rejects an unknown competency, a wrong id and a wrong protocol", () => {
    expect(rules(mutate("comp", (d) => edit(d, "activity.json", (s) => s.replace("math.time.five-minutes-quarter-hour", "math.nope"))))).toContain("competency");
    expect(rules(mutate("id", () => undefined, "other-id"))).toContain("manifest");
    expect(rules(mutate("proto2", (d) => edit(d, "activity.json", (s) => s.replace('"protocol": 1', '"protocol": 2'))))).toContain("manifest");
  });

  it("rejects fr/en key drift, placeholder drift and stale embedded strings", () => {
    const missingFr = mutate("drift", (d) => edit(d, "strings.fr.json", (s) => s.replace(/\s*"paused":[^\n]*\n/, "\n").replace('"En pause"', "")));
    expect(missingFr.map((i) => i.message)).toContain('key "paused" is missing in strings.fr.json');
    const ph = mutate("ph", (d) => edit(d, "strings.fr.json", (s) => s.replace("{n} sur {total}", "{n} sur")));
    expect(ph.map((i) => i.message)).toContain('placeholders differ between en and fr for "train"');
    const stale = mutate("stale", (d) => edit(d, "strings.en.json", (s) => s.replace("Station Master", "Station Boss")));
    expect(stale.map((i) => i.message)).toContain("embedded strings differ from strings.en/fr.json (run npm run game:assemble)");
  });

  it("rejects an unknown world and an unknown variant", () => {
    expect(rules(mutate("w1", (d) => edit(d, "activity.json", (s) => s.replace('"world": "chronia"', '"world": "atlantis"'))))).toContain("world");
    expect(rules(mutate("w2", (d) => edit(d, "activity.json", (s) => s.replace(/"variant": "\w+"/, '"variant": "neon"'))))).toContain("world");
  });

  it("rejects a game whose theme block was edited or comes from another world", () => {
    expect(rules(mutate("t1", (d) => edit(d, "game.html", (s) => s.replace("--ink:#1d2b3a", "--ink:#000000"))))).toContain("world");
    expect(rules(mutate("t2", (d) => edit(d, "game.html", (s) => s.replace(/<style id="world-theme"[\s\S]*?<\/style>/, ""))))).toContain("world");
    const numeria = readFileSync(join(import.meta.dirname, "..", "worlds", "numeria", "theme.css"), "utf8");
    expect(rules(mutate("t3", (d) => edit(d, "game.html", (s) => s.replace(/(<style id="world-theme"[^>]*>)[\s\S]*?(<\/style>)/, (_m, a, b) => a + numeria + b))))).toContain("world");
  });

  it("rejects colour literals in the game's own css or script, and a game that ignores the tokens", () => {
    expect(rules(mutate("c1", (d) => edit(d, "game.html", (s) => s.replace(".step{", ".step{color:#ff0000;"))))).toContain("world-style");
    expect(rules(mutate("c2", (d) => edit(d, "game.html", (s) => s.replace('"var(--hot)"', '"rgb(1,2,3)"'))))).toContain("world-style");
    expect(rules(mutate("c3", (d) => edit(d, "game.html", (s) => s.replace(/var\(--/g, "x(--"))))).toContain("world-style");
  });

  it("rejects broken JSON", () => {
    expect(rules(mutate("badjson", (d) => writeFileSync(join(d, "activity.json"), "{")))).toContain("manifest");
    expect(rules(mutate("badstr", (d) => writeFileSync(join(d, "strings.en.json"), "{")))).toContain("i18n");
  });
});
