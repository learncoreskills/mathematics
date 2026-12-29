import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Payload {
  rows: { id: string; n: number }[];
  mode: "number" | "find";
}

function read(tier: number, seed: number) {
  const q = activity.generateQuestion(tier, seed);
  const { rows, mode } = q["payload"] as Payload;
  const vars = q["vars"] as { $a?: string; $b: string; d: number };
  const at = (key: string): number => rows.findIndex((r) => key === `re.${r.id}` || key === `re.row.${r.id}`);
  const [lifts, said] = q.correctId!.slice(1).split("_") as [string, string];
  return { q, rows, mode, vars, at, lifts: lifts.split("-").map(Number), said, prompt: q["promptKey"] as string };
}

describe("syllabus-g1-reads-simple-pictogram", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-reads-simple-pictogram" }).failures).toEqual([]);
  });

  it("lifts exactly the difference, so the two compared rows end up even", () => {
    for (const tier of [1, 2, 3]) {
      const prompts = new Set<string>();
      const gaps = new Set<number>();
      const places = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const { rows, mode, vars, at, lifts, said, prompt } = read(tier, seed);
        prompts.add(prompt);
        gaps.add(vars.d);
        expect(rows.length).toBe([2, 3, 4][tier - 1]);
        for (const r of rows) expect(r.n >= 1 && r.n <= 9).toBe(true);
        const from = lifts.findIndex((n) => n > 0);
        places.add(from);
        expect(lifts.filter((n) => n > 0)).toEqual([vars.d]);
        const left = rows.map((r, i) => r.n - lifts[i]!);
        const b = at(vars.$b);
        if (mode === "find") {
          expect(said).toBe("x");
          const fewer = prompt.startsWith("reFindFewer");
          expect(prompt.endsWith("One")).toBe(vars.d === 1);
          const want = rows[b]!.n + (fewer ? -vars.d : vars.d);
          const found = rows.flatMap((r, i) => (r.n === want ? [i] : []));
          expect(found.length).toBe(1);
          expect(from).toBe(fewer ? b : found[0]);
          expect(left[found[0]!]).toBe(left[b]);
        } else {
          const a = at(vars.$a!);
          expect(rows[a]!.n - rows[b]!.n).toBe(vars.d);
          expect(from).toBe(a);
          expect(left[a]).toBe(left[b]);
          expect(Number(said)).toBe(vars.d);
        }
      }
      // Tier 3 has a singular wording of both questions for a difference of 1.
      expect(prompts.size).toBe(tier === 3 ? 4 : 2);
      expect([...gaps].sort()).toEqual(tier === 1 ? [1, 2] : [1, 2, 3, 4, 5]);
      // Even a handful of questions in a row does not keep one difference.
      expect(new Set([1, 2, 3, 4, 5, 6].map((seed) => read(tier, seed).vars.d)).size).toBeGreaterThan(1);
      expect(places.size).toBeGreaterThan(1);
    }
  });

  it("accepts the right lift only, in English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const { q } = read(tier, seed);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        for (const id of q.optionIds!.filter((o) => o !== q.correctId)) expect(activity.validateAnswer(q, id).correct).toBe(false);
        for (const lang of ["en", "fr"] as const) expect(JSON.stringify(activity.toPresentation!(q, lang))).not.toMatch(/undefined|[§]|\{[abd]\}/);
      }
    }
  });
});
