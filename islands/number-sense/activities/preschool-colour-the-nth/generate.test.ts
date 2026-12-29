import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgePaint, type Mark, type PaintJob } from "../../../../shared/world-games/colournth";
import activity from "./index";

/** Every way to paint `count` boats with blank, red and blue. */
function paintings(count: number): Mark[][] {
  let ways: Mark[][] = [[]];
  for (let i = 0; i < count; i++) ways = ways.flatMap((w) => (["", "red", "blue"] as const).map((m) => [...w, m]));
  return ways;
}

/** An independent reading of the card: is this painting what was asked? */
function asked(jobs: PaintJob[], flag: string, marks: Mark[]): boolean {
  const line = flag === "left" ? marks : [...marks].reverse();
  const painted = line.filter((m) => m !== "").length;
  let wanted = 0;
  for (const job of jobs) {
    const here = line.filter((m) => m === job.paint).length;
    if (job.kind === "amount") {
      if (here !== job.n) return false;
      wanted += job.n;
    } else {
      const at = job.kind === "last" ? line.length - 1 : job.n - 1;
      if (here !== 1 || line[at] !== job.paint) return false;
      wanted += 1;
    }
  }
  return painted === wanted;
}

describe("preschool-colour-the-nth", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-colour-the-nth" }).failures).toEqual([]);
  });

  it("says right for exactly the paintings the card asks for, and names every other one", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 25; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { jobs, flag, count } = q["payload"] as { jobs: PaintJob[]; flag: "left" | "right"; count: number };
        const ids = q["optionIds"] as string[];
        let right = 0;
        for (const marks of paintings(count)) {
          if (marks.every((m) => m === "") || (jobs.length === 1 && marks.includes("blue"))) continue;
          const verdict = judgePaint(jobs, flag, marks);
          expect(verdict === "right").toBe(asked(jobs, flag, marks));
          expect(ids).toContain(verdict);
          if (verdict === "right") right++;
        }
        expect(right).toBeGreaterThan(0);
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        for (const id of ids) if (id !== "right") expect(activity.validateAnswer(q, id).correct).toBe(false);
      }
    }
  });

  it("asks for every place from 1st to 5th, last and amounts, and turns the flag round after tier 1", () => {
    for (const tier of [1, 2, 3]) {
      const seen = new Set<string>();
      const flags = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { jobs, flag } = q["payload"] as { jobs: PaintJob[]; flag: string };
        flags.add(flag);
        for (const j of jobs) seen.add(j.kind === "place" ? `place${String(j.n)}` : j.kind);
        expect(jobs).toHaveLength(tier === 3 ? 2 : 1);
      }
      const all = ["amount", "last", "place1", "place2", "place3", "place4", "place5"];
      expect([...seen].sort()).toEqual(tier === 2 ? ["last", "place2", "place3", "place4", "place5"] : all);
      expect(flags.size).toBe(tier === 1 ? 1 : 2);
    }
  });

  it("asks mostly for the 3rd to 5th boat from tier 2, also where counting from the left misses", () => {
    for (const tier of [2, 3]) {
      let far = 0;
      const fromRight = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { jobs, flag, count } = q["payload"] as { jobs: PaintJob[]; flag: string; count: number };
        const red = jobs[0]!;
        expect(red.kind).not.toBe("amount");
        if (red.kind !== "place" || red.n < 3) continue;
        far++;
        if (flag === "right" && count + 1 - red.n !== red.n) fromRight.add(red.n);
      }
      expect(far).toBeGreaterThan(100);
      expect([...fromRight]).toEqual(expect.arrayContaining([3, 5]));
    }
  });

  it("tells the 3rd boat from 3 boats", () => {
    const blank: Mark[] = ["", "", "", "", ""];
    const third = blank.map((m, i): Mark => (i === 2 ? "red" : m));
    const three = blank.map((m, i): Mark => (i < 3 ? "red" : m));
    const place: PaintJob = { paint: "red", kind: "place", n: 3 };
    const amount: PaintJob = { paint: "red", kind: "amount", n: 3 };
    expect(judgePaint([place], "left", three)).toBe("amount-for-place");
    expect(judgePaint([amount], "left", third)).toBe("place-for-amount");
    expect(judgePaint([amount], "left", three)).toBe("right");
    expect(judgePaint([{ paint: "red", kind: "place", n: 2 }], "right", ["", "", "", "red", ""])).toBe("right");
  });

  it("writes the whole card in English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const text = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(text).not.toMatch(/undefined|NaN|§|\{ord|\{n\}/);
        }
      }
    }
  });
});
