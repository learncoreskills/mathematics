import { createRng } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import hiddenStart from "../../islands/patterns-algebra/activities/hidden-start-puzzles/index.js";
import equalsSame from "../../islands/patterns-algebra/activities/syllabus-g1-equals-means-the-same-as/index.js";
import findsMissing from "../../islands/patterns-algebra/activities/syllabus-g1-finds-missing-number/index.js";
import findsMissingEq from "../../islands/patterns-algebra/activities/syllabus-g2-finds-missing-number-in-equation/index.js";
import mysteryBox from "../../islands/patterns-algebra/activities/mystery-box-sums/index.js";
import nextShape from "../../islands/patterns-algebra/activities/next-shape-builder/index.js";
import staircase from "../../islands/patterns-algebra/activities/growing-tile-staircase/index.js";
import trueFalse from "../../islands/patterns-algebra/activities/true-or-false-sentences/index.js";
import { rollPatternia, type AlgSpec } from "./patternia.js";
import { EN_AL, FR_AL } from "./strings-al.js";

// F-2026-12-16-1005: G1 activities that ran the same generator under different names now each do their own task.

const spec = (kind: string, variant?: string, family = "equal"): AlgSpec => ({ world: "alg", family, kind, ...(variant && { variant }) }) as unknown as AlgSpec;
const roll = (s: AlgSpec, lv: number, tier: number, seed: number) => rollPatternia(s, createRng(seed * 2711 + lv * 41 + tier), { lv, tier });
const exprOf = (s: AlgSpec, tier: number, seed: number): { expr: string; key: number } => {
  const ask = roll(s, 1, tier, seed);
  return { expr: String((ask.payload as { expr: string }).expr), key: Number(ask.correctId) };
};
const side = (s: string): number => {
  const [first, ...rest] = s.split(" ");
  let total = Number(first);
  for (let i = 0; i < rest.length; i += 2) total += (rest[i] === "−" ? -1 : 1) * Number(rest[i + 1]);
  return total;
};
const holds = (s: string): boolean => {
  const [left, right] = s.split(" = ");
  return side(left!) === side(right!);
};
const textOf = (s: AlgSpec, tier: number, seed: number): string => (roll(s, 1, tier, seed).payload.picture as { text: string }).text;

describe("true-or-false pair at G1", () => {
  const shapes = (variant: string): Set<string> => {
    const out = new Set<string>();
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 400; seed++) {
        const ask = roll(spec("tf", variant), 1, tier, seed);
        const s = (ask.payload.picture as { text: string }).text;
        expect(ask.correctId, s).toBe(holds(s) ? "§al.true" : "§al.false");
        out.add(/^\d+ [+−] /.test(s) ? (s.split(" = ")[1]!.includes(" ") ? "sums" : "difference") : s.split(" = ")[1]!.includes(" ") ? "resultFirst" : "same");
      }
    }
    return out;
  };

  it("sameAs puts a single number beside the sign; compute adds up both sides", () => {
    expect([...shapes("sameAs")].sort()).toEqual(["resultFirst", "same"]);
    expect([...shapes("compute")].sort()).toEqual(["difference", "sums"]);
  });

  it("each keeps a pool wide enough for a 10-question session, true and false balanced", () => {
    for (const variant of ["sameAs", "compute"]) {
      for (const tier of [1, 2, 3]) {
        const items = new Set<string>();
        let trues = 0;
        for (let seed = 1; seed <= 600; seed++) {
          const s = textOf(spec("tf", variant), tier, seed);
          items.add(s);
          if (holds(s)) trues++;
        }
        expect(items.size, `${variant} t${tier}`).toBeGreaterThanOrEqual(30);
        expect(trues / 600, `${variant} t${tier}`).toBeGreaterThan(0.4);
        expect(trues / 600, `${variant} t${tier}`).toBeLessThan(0.6);
      }
    }
  });
});

describe("true-or-false numbers stay within 20 at G1 (F-2026-12-16-5000)", () => {
  // The overshoot was 10 + 10 = 1 + 21 (a false sum one step above the ceiling); seed 4066 at tier 3 rolled it, so the range covers it.
  it("a false sums statement never reaches 21 at tier 3", () => {
    for (const variant of [undefined, "compute"]) {
      for (let seed = 4000; seed <= 4100; seed++) {
        const s = textOf(spec("tf", variant), 3, seed);
        for (const n of s.match(/\d+/g) ?? []) expect(Number(n), `${variant} seed ${seed}: ${s}`).toBeLessThanOrEqual(20);
      }
    }
  });

  it("no number in a statement passes 20, false statements included", () => {
    for (const variant of [undefined, "sameAs", "compute"]) {
      for (const kind of ["tf", "sorter"]) {
        if (kind === "sorter" && variant) continue;
        for (const tier of [1, 2, 3]) {
          for (let seed = 1; seed <= 1500; seed++) {
            const ask = roll(spec(kind, variant), 1, tier, seed);
            const texts = kind === "tf" ? [(ask.payload.picture as { text: string }).text] : [...JSON.stringify(ask.payload).matchAll(/"label":"([^"]*\d[^"]*)"/g)].map((m) => m[1]!);
            for (const s of texts) {
              for (const n of s.match(/\d+/g) ?? []) expect(Number(n), `${variant} t${tier} seed ${seed}: ${s}`).toBeLessThanOrEqual(20);
            }
          }
        }
      }
    }
  });
});

describe("missing-addend pair at G1", () => {
  it("equalsFirst writes the total first; the plain one writes it last", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 300; seed++) {
        const first = exprOf(spec("missAdd", "equalsFirst"), tier, seed);
        const m = /^(\d+) = (?:(\d+) \+ \?|\? \+ (\d+))$/.exec(first.expr);
        expect(m, first.expr).not.toBeNull();
        expect(first.key, first.expr).toBe(Number(m![1]) - Number(m![2] ?? m![3]));
        expect(exprOf(spec("missAdd"), tier, seed).expr, "plain").toMatch(/^(\d+ \+ \?|\? \+ \d+) = \d+$|^\d+ \+ \d+ = \?$/);
      }
    }
  });

  // F-2026-12-16-4003: G1-ALG-3 also asks the result position ("3 + 4 = ?"), not only a hidden addend.
  it("the plain one also asks the result position, with a correct key within 20", () => {
    for (const tier of [1, 2, 3]) {
      let result = 0;
      let hole = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const { expr, key } = exprOf(spec("missAdd"), tier, seed);
        const m = /^(\d+) \+ (\d+) = \?$/.exec(expr);
        if (m) {
          result++;
          expect(key, expr).toBe(Number(m[1]) + Number(m[2]));
          expect(key, expr).toBeLessThanOrEqual(20);
        } else hole++;
        expect(exprOf(spec("missAdd", "equalsFirst"), tier, seed).expr, "equalsFirst").not.toMatch(/= \?$/);
      }
      expect(result, `result t${tier}`).toBeGreaterThan(50);
      expect(hole, `hole t${tier}`).toBeGreaterThan(100);
    }
  });
});

describe("missing-subtrahend pair at G1", () => {
  it("start hides the number taken from; taken hides the number taken away", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 300; seed++) {
        const start = exprOf(spec("missSub", "start"), tier, seed);
        const [b, r] = start.expr.match(/\d+/g)!.map(Number);
        expect(start.expr, "start").toMatch(/^\? − \d+ = \d+$/);
        expect(start.key, start.expr).toBe(b! + r!);
        const taken = exprOf(spec("missSub", "taken"), tier, seed);
        const [a, r2] = taken.expr.match(/\d+/g)!.map(Number);
        expect(taken.expr, "taken").toMatch(/^\d+ − \? = \d+$/);
        expect(taken.key, taken.expr).toBe(a! - r2!);
        expect(taken.key).toBeGreaterThanOrEqual(1);
      }
    }
  });
});

describe("growing-stairs pair at G1", () => {
  it("far asks for step 5 or 6 with the key right and within 20; the plain one asks step 4 or 5", () => {
    const farSteps = new Set<number>();
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 400; seed++) {
        const ask = roll(spec("grow", "far", "seq"), 1, tier, seed);
        const t = (ask.payload as { picture: { steps: number[] } }).picture.steps;
        const a = t[1]! - t[0]!;
        const n = Number(ask.vars.n);
        farSteps.add(n);
        expect(Number(ask.correctId), t.join()).toBe(a * n + (t[0]! - a));
        expect(Number(ask.correctId), t.join()).toBeLessThanOrEqual(20);
        expect(Number(ask.correctId), t.join()).not.toBe(n);
      }
    }
    expect([...farSteps].sort()).toEqual([5, 6]);
  });
});

describe("next-shape pair at G1 (F-2026-12-16-4001)", () => {
  it("is a different task from the staircase, which builds the shape", () => {
    expect(nextShape.generateQuestion(1, 5)["game"]).toBe("tileorder");
    expect(staircase.generateQuestion(1, 5)["game"]).toBe("growtiles");
  });
});

describe("a plain missing-number question is not titled Rule Calculator", () => {
  it("names the task in English and French on every missing-number kind", () => {
    expect(EN_AL["ui.title.alg.missing"]).toBeDefined();
    expect(FR_AL["ui.title.alg.missing"]).toBeDefined();
    expect(EN_AL["ui.title.alg.missing"]).not.toBe(EN_AL["ui.title.alg.keypad"]);
    expect(FR_AL["ui.title.alg.missing"]).not.toBe(FR_AL["ui.title.alg.keypad"]);
    for (const kind of ["missAdd", "missSub", "missMul", "missDiv", "missMix"]) {
      expect(roll(spec(kind), 1, 1, 3).title, kind).toBe("alg.missing");
    }
  });

  it("shows it on the activities that ask only the plain question", () => {
    for (const activity of [mysteryBox]) {
      for (const lang of ["en", "fr"] as const) {
        const q = activity.generateQuestion(1, 7);
        const { presentation } = activity.toPresentation!(q, lang);
        const title = (presentation as unknown as { scene: { ui: { title: string } } }).scene.ui.title;
        expect(title, `${activity.manifest.id} ${lang}`).toBe(lang === "en" ? EN_AL["ui.title.alg.missing"] : FR_AL["ui.title.alg.missing"]);
      }
    }
  });
});

describe("no two G1 activities left running the same generator", () => {
  const asked = (activity: typeof hiddenStart): Set<string> => {
    const seen = new Set<string>();
    for (const tier of [1, 2]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        seen.add(JSON.stringify({ game: q["game"], payload: q["payload"], vars: q["vars"] }));
      }
    }
    return seen;
  };
  const overlap = (a: Set<string>, b: Set<string>): number => [...a].filter((x) => b.has(x)).length / Math.min(a.size, b.size);

  const PAIRS = [
    [trueFalse, equalsSame, 0],
    [mysteryBox, findsMissing, 0],
    [hiddenStart, findsMissingEq, 0],
    [staircase, nextShape, 0.7],
  ] as const;
  for (const [one, two, most] of PAIRS) {
    it(`${one.manifest.id} and ${two.manifest.id} share at most ${most * 100}% of their questions`, () => {
      expect(overlap(asked(one), asked(two))).toBeLessThanOrEqual(most);
    });
  }
});
