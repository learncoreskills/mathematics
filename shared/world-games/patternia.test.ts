import { createRng } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { PATTERN_SETS, rollPatternia, type AlgSpec } from "./patternia.js";
import { EN_AL, FR_AL } from "./strings-al.js";
import { describeGenerators } from "./worldSuite.js";

const KINDS: Record<string, string[]> = {
  pattern: ["next", "gap", "fix", "unit", "make", "translate"],
  equal: ["tf", "balance", "sorter", "missAdd", "missSub", "missMul", "missDiv", "missMix", "compare"],
  seq: ["next", "fill", "broken", "rule", "sentence", "feature", "grow", "posRule", "far", "twin", "link"],
  machine: ["out", "rule", "two", "reverse", "build", "table"],
  algebra: ["box1", "box2", "letter", "formula", "negSub", "bracket", "eq1", "eq2", "checkX", "pairs", "like", "collect", "slipCollect", "expand", "slipExpand", "story", "think"],
};
const SPECS = Object.entries(KINDS).flatMap(([family, kinds]) => kinds.map((kind) => ({ world: "alg", family, kind }) as unknown as AlgSpec));

describeGenerators("Patternia", rollPatternia, SPECS);

describe("Patternia pattern 'unit' (F-2026-12-16-1002)", () => {
  const rotations = (u: string[]): string[] => u.map((_, i) => [...u.slice(i), ...u.slice(0, i)].join(""));

  it("never offers a rotation of the real unit as a wrong option", () => {
    const spec = { world: "alg", family: "pattern", kind: "unit" } as unknown as AlgSpec;
    for (let lv = 0; lv <= 6; lv++) {
      for (let tier = 1; tier <= 3; tier++) {
        for (let seed = 1; seed <= 40; seed++) {
          const ask = rollPatternia(spec, createRng(seed * 977 + lv * 13 + tier), { lv, tier });
          const bad = rotations(Array.from(ask.correctId));
          for (const o of ask.options) if (o.id !== ask.correctId) expect(bad, `${ask.correctId} vs ${o.id}`).not.toContain(o.id);
        }
      }
    }
  });

  it("never offers a wrong option that occurs in the shown row, or a rotation of the unit", () => {
    const spec = { world: "alg", family: "pattern", kind: "unit" } as unknown as AlgSpec;
    for (let lv = 0; lv <= 6; lv++) {
      for (let tier = 1; tier <= 3; tier++) {
        for (let seed = 1; seed <= 50; seed++) {
          const ask = rollPatternia(spec, createRng(seed * 1237 + lv * 17 + tier), { lv, tier });
          const items = ((ask.payload.picture as { items: string[] }).items);
          const occurs = (seq: string[]): boolean => items.some((_, s) => s + seq.length <= items.length && seq.every((x, j) => items[s + j] === x));
          const bad = rotations(Array.from(ask.correctId));
          const wrong = ask.options.filter((o) => o.id !== ask.correctId);
          expect(ask.options.length, "4 options").toBe(4);
          expect(new Set(ask.options.map((o) => o.id)).size, "distinct").toBe(4);
          expect(occurs(Array.from(ask.correctId)), "answer is in the row").toBe(true);
          for (const o of wrong) {
            expect(occurs(Array.from(o.id)), `${o.id} occurs in row ${items.join("")}`).toBe(false);
            expect(bad, `${ask.correctId} vs ${o.id}`).not.toContain(o.id);
          }
        }
      }
    }
  });

  it("tells the child the part starts at the first picture, in English and French", () => {
    expect(EN_AL["q.patUnit"]).toMatch(/first picture/);
    expect(FR_AL["q.patUnit"]).toMatch(/première image/);
  });
});

describe("Patternia picture patterns never rely on colour alone (F-2026-12-16-3004)", () => {
  const COLOUR_ONLY_CIRCLES = ["🔵", "🟢", "🟡", "🟠", "🟣", "🟤", "⚪", "⚫"];

  it("draws no pair of identical-shape circles that differ only by hue", () => {
    const seen = new Set<string>();
    for (const kind of KINDS.pattern!) {
      const spec = { world: "alg", family: "pattern", kind } as unknown as AlgSpec;
      for (let lv = 0; lv <= 2; lv++) {
        for (let tier = 1; tier <= 3; tier++) {
          for (let seed = 1; seed <= 150; seed++) {
            const ask = rollPatternia(spec, createRng(seed * 331 + lv * 7 + tier), { lv, tier });
            const pic = ask.payload.picture as { items?: string[] } | undefined;
            for (const e of [...(pic?.items ?? []), ...ask.options.flatMap((o) => Array.from(o.id)), ...Array.from(ask.correctId)]) seen.add(e);
          }
        }
      }
    }
    expect(seen.has("🔴"), "the red-circle set is still in use").toBe(true);
    for (const c of COLOUR_ONLY_CIRCLES) expect(seen.has(c), `${c} is a coloured circle, distinguishable only by hue`).toBe(false);
  });
});

describe("Patternia picture sets differ by base shape (F-2026-12-17-0003)", () => {
  // Base shape of every picture a set may use; a set may never hold two pictures of the same shape (hue-only difference).
  const SHAPE_OF: Record<string, string> = {
    "🔴": "circle", "🔷": "diamond", "🌸": "flower", "🔺": "triangle", "⬛": "square", "⭐": "star",
    "🍎": "apple", "🍌": "banana", "🍇": "grapes", "🐶": "dog", "🐱": "cat", "🐭": "mouse",
    "👏": "hands", "🦶": "foot", "🥁": "drum", "🌞": "sun", "🌙": "moon", "🌈": "rainbow",
  };

  it("gives every picture in every set a known base shape, distinct within the set", () => {
    for (const set of PATTERN_SETS) {
      const shapes = set.map((e) => SHAPE_OF[e]);
      expect(shapes.every((s) => s !== undefined), `${set.join("")} has a picture with no known shape`).toBe(true);
      expect(new Set(shapes).size, `${set.join("")} repeats a base shape`).toBe(set.length);
    }
  });

  it("uses no picture in two different sets", () => {
    const all = PATTERN_SETS.flat();
    expect(all.filter((e, i) => all.indexOf(e) !== i)).toEqual([]);
  });
});

describe("Patternia machine 'out' at G1 (F-2026-12-16-1001)", () => {
  const spec = { world: "alg", family: "machine", kind: "out" } as unknown as AlgSpec;
  const render = (tpl: string, vars: Record<string, string | number>): string => tpl.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k]));

  it("uses only + and - with outputs up to 20, and the key matches the rule", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 300; seed++) {
        const ask = rollPatternia(spec, createRng(seed * 7919 + tier), { lv: 1, tier });
        const rule = String(ask.vars.rule);
        const x = Number(ask.vars.x);
        const m = /^([+−]) (\d+)$/.exec(rule);
        expect(m, `rule ${rule}`).not.toBeNull();
        const k = Number(m![2]);
        expect(k).toBeLessThanOrEqual(5);
        const out = m![1] === "+" ? x + k : x - k;
        expect(Number(ask.correctId), `${rule} on ${x}`).toBe(out);
        expect(out).toBeGreaterThanOrEqual(0);
        expect(out).toBeLessThanOrEqual(20);
      }
    }
  });

  it("is add-only at G1, matching the skill text 'add 2' (F-2026-12-16-4004)", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 300; seed++) {
        const ask = rollPatternia(spec, createRng(seed * 104729 + tier), { lv: 1, tier });
        expect(String(ask.vars.rule), `seed ${seed}`).toMatch(/^\+ \d+$/);
      }
    }
  });

  it("keeps the English prompt to 8 words", () => {
    const ask = rollPatternia(spec, createRng(5), { lv: 1, tier: 1 });
    const words = render(EN_AL[`q.${ask.prompt}`]!, ask.vars).split(/\s+/).filter(Boolean);
    expect(words.length).toBeLessThanOrEqual(8);
    expect(FR_AL[`q.${ask.prompt}`]).toContain("{rule}");
  });
});

describe("Patternia seq 'grow' at G1 (F-2026-12-16-2002)", () => {
  const spec = { world: "alg", family: "seq", kind: "grow" } as unknown as AlgSpec;

  it("grows by 1 or 2 each step, shows 3 terms and asks for step 4 or 5", () => {
    const steps = new Set<number>();
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 300; seed++) {
        const ask = rollPatternia(spec, createRng(seed * 6131 + tier), { lv: 1, tier });
        const t = (ask.payload as { picture: { steps: number[] } }).picture.steps;
        const expr = t.join(", ");
        expect(t.length, expr).toBe(3);
        const a = t[1]! - t[0]!;
        const b = t[0]! - a;
        steps.add(a);
        expect([1, 2], expr).toContain(a);
        expect(b, expr).toBeGreaterThanOrEqual(0);
        expect(b, expr).toBeLessThanOrEqual(8);
        expect(Number(ask.correctId), expr).toBeLessThanOrEqual(20);
        expect(t[2]! - t[1]!, expr).toBe(a);
        const n = Number(ask.vars.n);
        expect([4, 5], expr).toContain(n);
        expect(Number(ask.correctId), expr).toBe(a * n + b);
        // 1, 2, 3 would make the answer the step number printed in the question.
        expect(Number(ask.correctId), expr).not.toBe(n);
      }
    }
    expect([...steps].sort()).toEqual([1, 2]);
  });

  it("labels the shown terms as steps 1 to k in order, naming no object, for every seq/grow user (F-2026-12-16-4000)", () => {
    const fill = (tpl: string, vars: Record<string, string | number>): string => tpl.replace(/\{(\w+)\}/g, (_, v: string) => String(vars[v]));
    // G4 (growing-matchstick-patterns, shape-pattern-predictor) shows 4 terms; G1 draws its steps as tiles (see below).
    for (const [lv, shown] of [[4, 4]] as const) {
      for (let seed = 1; seed <= 20; seed++) {
        const ask = rollPatternia(spec, createRng(seed), { lv, tier: 2 });
        const terms = String((ask.payload as { expr: string }).expr).match(/\d+/g)!;
        expect(terms.length, `lv ${lv}`).toBe(shown);
        expect(ask.vars.k, `lv ${lv}`).toBe(shown);
        for (const [lang, table, steps, object, rendered] of [
          ["en", EN_AL, /steps 1 to \{k\}/i, /tiles|matchsticks|shapes/i, `steps 1 to ${shown},`],
          ["fr", FR_AL, /étapes 1 à \{k\}/i, /carreaux|allumettes|formes/i, `étapes 1 à ${shown},`],
        ] as const) {
          const text = table[`q.${ask.prompt}`]!;
          expect(text, `${lang} lv ${lv}`).toMatch(steps);
          expect(text, `${lang} lv ${lv}`).not.toMatch(object);
          expect(text, `${lang} lv ${lv}`).toContain("{n}");
          expect(fill(text, ask.vars), `${lang} lv ${lv}`).toContain(rendered);
        }
      }
    }
  });

  it("has a pool wide enough for a 10-question session at every tier", () => {
    for (const tier of [1, 2, 3]) {
      const items = new Set<string>();
      for (let seed = 1; seed <= 600; seed++) {
        const ask = rollPatternia(spec, createRng(seed * 6131 + tier), { lv: 1, tier });
        items.add(`${(ask.payload as { picture: { steps: number[] } }).picture.steps.join(",")} @${ask.vars.n}`);
      }
      expect(items.size, `tier ${tier}`).toBeGreaterThanOrEqual(30);
    }
  });

  // F-2026-12-16-1000: G1 had no picture and a 14-word prompt; the child should see tiles and read 8 words or fewer.
  it("draws steps 1 to 3 as tile stairs and asks in 8 words or fewer, in English and French", () => {
    const fill = (tpl: string, vars: Record<string, string | number>): string => tpl.replace(/\{(\w+)\}/g, (_, v: string) => String(vars[v]));
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 40; seed++) {
        const ask = rollPatternia(spec, createRng(seed * 31 + tier), { lv: 1, tier });
        const pic = (ask.payload as { picture?: { kind: string; steps: number[] } }).picture;
        expect(pic?.kind).toBe("stairs");
        expect(pic!.steps.length).toBe(3);
        // Each step gains 1 or 2 tiles, so a child can count the stairs.
        expect([1, 2]).toContain(pic!.steps[1]! - pic!.steps[0]!);
        expect(pic!.steps[2]! - pic!.steps[1]!).toBe(pic!.steps[1]! - pic!.steps[0]!);
        const en = fill(EN_AL[`q.${ask.prompt}`]!, ask.vars).split(/\s+/).filter(Boolean);
        expect(en.length, en.join(" ")).toBeLessThanOrEqual(8);
        expect(en.join(" ")).toMatch(/tiles/i);
        expect(en.join(" ")).toContain(String(ask.vars.n));
        expect(FR_AL[`q.${ask.prompt}`]).toContain("{n}");
        expect(FR_AL[`q.${ask.prompt}`]).toMatch(/carreaux/i);
      }
    }
  });
});

describe("Patternia equals-sign sentence forms (F-2026-12-16-2003)", () => {
  const FORMS = {
    "a + b = c + d": /^\d+ \+ \d+ = \d+ \+ \d+$/,
    "t = a − b": /^\d+ = \d+ − \d+$/,
    "a − b = t": /^\d+ − \d+ = \d+$/,
    "n = n": /^\d+ = \d+$/,
  };
  const formOf = (s: string): string => Object.entries(FORMS).find(([, re]) => re.test(s))?.[0] ?? s;
  // Independent oracle: evaluate both sides of the written sentence.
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
  const roll = (kind: "tf" | "sorter", lv: number, tier: number, seed: number) =>
    rollPatternia({ world: "alg", family: "equal", kind } as unknown as AlgSpec, createRng(seed * 3571 + lv * 61 + tier), { lv, tier });

  it("true-or-false uses every form at G1 and G2, true and false, with a correct key and a balanced wide pool", () => {
    for (const lv of [1, 2]) {
      for (const tier of [1, 2, 3]) {
        const seen = new Set<string>();
        const items = new Set<string>();
        let trues = 0;
        for (let seed = 1; seed <= 800; seed++) {
          const ask = roll("tf", lv, tier, seed);
          const s = (ask.payload.picture as { text: string }).text;
          expect(ask.correctId, s).toBe(holds(s) ? "§al.true" : "§al.false");
          for (const n of s.match(/\d+/g)!.map(Number)) expect(n, s).toBeLessThanOrEqual(lv === 1 ? 20 : 30);
          seen.add(`${formOf(s)} ${holds(s)}`);
          items.add(s);
          if (holds(s)) trues++;
        }
        const expected = Object.keys(FORMS).flatMap((f) => [`${f} false`, `${f} true`]);
        expect([...seen].sort(), `lv${lv} t${tier}`).toEqual(expected.sort());
        expect(items.size, `lv${lv} t${tier}`).toBeGreaterThanOrEqual(40);
        expect(trues / 800, `lv${lv} t${tier}`).toBeGreaterThan(0.4);
        expect(trues / 800, `lv${lv} t${tier}`).toBeLessThan(0.6);
      }
    }
  });

  it("sorter uses every form at G1 and bins each sentence correctly", () => {
    for (const tier of [1, 2, 3]) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const ask = roll("sorter", 1, tier, seed);
        const bins = new Map(ask.correctId.split(",").map((p) => p.split("=") as [string, string]));
        const items = ask.payload.items as { id: string; label: string }[];
        for (const item of items) {
          expect(bins.get(item.id), item.label).toBe(String(holds(item.label)));
          seen.add(formOf(item.label));
        }
        const trues = [...bins.values()].filter((b) => b === "true").length;
        expect(Math.abs(2 * trues - items.length), `seed ${seed}`).toBeLessThanOrEqual(1);
      }
      expect([...seen].sort(), `tier ${tier}`).toEqual(Object.keys(FORMS).sort());
    }
  });

  it("keeps older grades on two-sided sums", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const ask = roll("tf", 3, 2, seed);
      expect((ask.payload.picture as { text: string }).text).toMatch(FORMS["a + b = c + d"]);
    }
  });
});

describe("Patternia balance has no zero answer at G1 (F-2026-12-16-1007)", () => {
  it("never asks for 0 and keeps every key correct, in both the plus and the minus form", () => {
    const forms = new Set<string>();
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 400; seed++) {
        const ask = rollPatternia({ world: "alg", family: "equal", kind: "balance" } as unknown as AlgSpec, createRng(seed * 4513 + tier), { lv: 1, tier });
        const expr = String((ask.payload as { expr: string }).expr);
        const n = expr.match(/\d+/g)!.map(Number);
        const key = Number(ask.correctId);
        if (expr.includes(" − ")) {
          forms.add("minus");
          expect(key, expr).toBe(n[0]! - n[1]! - n[2]!);
        } else {
          forms.add("plus");
          expect(key, expr).toBe(n[0]! + n[1]! - n[2]!);
        }
        expect(key, expr).toBeGreaterThanOrEqual(1);
      }
    }
    expect([...forms].sort()).toEqual(["minus", "plus"]);
  });
});

describe("Patternia equal range per grade (F-2026-12-16-2000)", () => {
  const exprOf = (kind: string, lv: number, tier: number, seed: number): { expr: string; key: number } => {
    const ask = rollPatternia({ world: "alg", family: "equal", kind } as unknown as AlgSpec, createRng(seed * 4099 + lv * 53 + tier), { lv, tier });
    return { expr: String((ask.payload as { expr: string }).expr), key: Number(ask.correctId) };
  };
  const totals = (lv: number, tiers: number[]): number[] => {
    const out: number[] = [];
    for (const tier of tiers) {
      for (let seed = 1; seed <= 300; seed++) {
        const { expr } = exprOf("missAdd", lv, tier, seed);
        const n = expr.match(/\d+/g)!.map(Number);
        out.push(expr.endsWith("?") ? n[0]! + n[1]! : n[1]!); // "a + b = ?" shows both addends; the others show the total last
      }
    }
    return out;
  };

  it("G1 sums reach 11-20 and never pass 20", () => {
    const t = totals(1, [1, 2, 3]);
    expect(Math.max(...t)).toBeLessThanOrEqual(20);
    expect(t.some((n) => n >= 11 && n <= 20)).toBe(true);
    expect(totals(1, [3]).some((n) => n >= 11)).toBe(true);
  });

  it("K sums stay within 10", () => {
    expect(Math.max(...totals(0, [1, 2, 3]))).toBeLessThanOrEqual(10);
  });

  it("G1 missing-add, missing-sub and balance keys are correct and non-negative", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 300; seed++) {
        const add = exprOf("missAdd", 1, tier, seed);
        const [x, total] = add.expr.match(/\d+/g)!.map(Number);
        expect(add.key, add.expr).toBe(add.expr.endsWith("?") ? x! + total! : total! - x!);

        const sub = exprOf("missSub", 1, tier, seed);
        const n = sub.expr.match(/\d+/g)!.map(Number);
        expect(sub.key, sub.expr).toBe(sub.expr.startsWith("?") ? n[0]! + n[1]! : n[0]! - n[1]!);
        expect(sub.key).toBeGreaterThanOrEqual(0);

        const bal = exprOf("balance", 1, tier, seed);
        const [a, b, c] = bal.expr.match(/\d+/g)!.map(Number);
        if (bal.expr.includes("+ ?")) expect(bal.key, bal.expr).toBe(a! + b! - c!);
        expect(bal.key).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
