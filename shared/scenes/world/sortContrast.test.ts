import { describe, expect, it } from "vitest";

import { LANDS, skinFor, type WorldId } from "../../world-games/skins.js";
import { GAME_CSS } from "../fractopia/games/GameShell.js";
import { CATCH_CSS, ORDER_CSS, SORT_CSS } from "./ChoiceGames.js";

/**
 * WCAG 1.4.3: the white labels of SortGame (placed chips and the selected card), OrderGame cars and the selected
 * CatchGame item must reach 4.5:1 on every accent
 * colour a country can wear. Reads the shipped CSS, so a restyle that breaks contrast fails here.
 */

type Rgb = [number, number, number];

const WORLDS: WorldId[] = ["ns", "tim", "mon", "pv", "nt", "op", "rp", "prb", "fl", "alg", "mea", "geo", "pos", "dat", "psr"];

/** Every --c1 the skins hand out; 64 ids per continent are enough to draw both of its palettes. */
const ACCENTS = [
  ...new Set(WORLDS.flatMap((w) => LANDS.flatMap((l) => Array.from({ length: 64 }, (_, i) => skinFor(w, l, `a${i}`, "").c1)))),
];

const hex = (s: string): Rgb => {
  const full = s.length === 4 ? `#${[...s.slice(1)].map((c) => c + c).join("")}` : s;
  return [1, 3, 5].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb;
};

/** The colour expressions these rules use: hex, var(--c1), and color-mix(in srgb, var(--c1) p%, black). */
function colour(expr: string, c1: string): Rgb {
  if (expr.startsWith("#")) return hex(expr);
  if (expr === "var(--c1)") return hex(c1);
  const m = /^color-mix\(in srgb,var\(--c1\) ([\d.]+)%,black\)$/.exec(expr);
  if (m === null) throw new Error(`unsupported colour: ${expr}`);
  return hex(c1).map((v) => (v * Number(m[1])) / 100) as Rgb;
}

const lin = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const lum = (c: Rgb) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const ratio = (a: Rgb, b: Rgb) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

function declaration(selector: string, property: string, css = SORT_CSS): string {
  const line = css.split("\n").find((l) => l.startsWith(`${selector}{`));
  const body = line?.slice(line.indexOf("{") + 1, line.lastIndexOf("}"));
  const found = body?.split(";").find((d) => d.startsWith(`${property}:`));
  if (found === undefined) throw new Error(`no ${property} in ${selector}`);
  return found.slice(property.length + 1);
}

describe("SortGame labels (WCAG 1.4.3)", () => {
  it("covers the accent colours of every continent", () => {
    expect(ACCENTS).toContain("#2fa84f");
    expect(ACCENTS).toContain("#e0a31a");
  });

  const RULES: [string, string][] = [
    [SORT_CSS, ".fg--w-sort .so-chip"],
    [SORT_CSS, '.fg--w-sort .so-card[aria-pressed="true"]'],
    [ORDER_CSS, ".fg--w-order .od-car"],
    [CATCH_CSS, '.fg--w-catch .ca-item[aria-pressed="true"]'],
  ];
  for (const [css, selector] of RULES) {
    it(`${selector}: contrast >= 4.5 on every accent colour`, () => {
      const low = ACCENTS.filter(
        (c1) =>
          ratio(colour(declaration(selector, "color", css), c1), colour(declaration(selector, "background", css), c1)) < 4.5,
      );
      expect(low).toEqual([]);
    });
  }

  it("every game button shows a focus ring and animations stop for reduced motion (shell rules)", () => {
    expect(GAME_CSS).toMatch(/\.fg button:focus-visible\{outline:4px solid var\(--ink\)/);
    expect(GAME_CSS).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\.fg \*\{animation:none!important/);
  });
});
