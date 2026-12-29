import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

const value = (a: number, sign: string, b: number): number => (sign === "+" ? a + b : sign === "−" ? a - b : a * b);

/** True when `n` in place of `?` makes the sentence on the lock true. */
function fits(tokens: string[], n: number): boolean {
  const t = tokens.map((x) => (x === "?" ? String(n) : x));
  const eq = t.indexOf("=");
  const [side, result] = eq === 1 ? [t.slice(2), t[0]!] : [t.slice(0, eq), t[eq + 1]!];
  return value(Number(side[0]), side[1]!, Number(side[2])) === Number(result);
}

const payload = (q: ReturnType<typeof activity.generateQuestion>) => q["payload"] as { tokens: string[]; knowns: number[]; bars: string };

describe("syllabus-g2-finds-missing-number-in-equation", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g2-finds-missing-number-in-equation" }).failures).toEqual([]);
  });

  it("hides the number in all six places at every tier, and the right sum finds it", () => {
    for (const tier of [1, 2, 3]) {
      const places = new Set<string>();
      for (let seed = 1; seed <= 600; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { tokens, knowns, bars } = payload(q);
        const m = /^(\d+)([+\-*/])(\d+)=(\d+)$/.exec(q.correctId!)!;
        const [a, op, b, n] = [Number(m[1]), m[2]!, Number(m[3]), Number(m[4])];
        expect(fits(tokens, n), `${tokens.join(" ")} with ${n}`).toBe(true);
        expect(n).toBe(op === "+" ? a + b : op === "-" ? a - b : a / b);
        expect([a, b].sort()).toEqual([...knowns].sort());
        expect(knowns[0]).not.toBe(knowns[1]);
        expect(knowns).not.toContain(n);
        for (const x of [...knowns, n]) expect(x).toBeLessThanOrEqual([20, 60, 100][tier - 1]!);
        expect(bars).toBe(["show", "peek", "none"][tier - 1]);
        const side = tokens.indexOf("=") === 1 ? tokens.slice(2) : tokens.slice(0, 3);
        places.add(`${side[1]}${side.indexOf("?")}`);
      }
      expect([...places].sort(), `tier ${tier}`).toEqual(["+0", "+2", "×0", "×2", "−0", "−2"]);
    }
  });

  it("shows a hidden start, addend, taken-away number and factor in the first two rounds of the tiers", () => {
    const shape = (tier: number, seed: number): string => {
      const { tokens } = payload(activity.generateQuestion(tier, seed));
      const side = tokens.indexOf("=") === 1 ? tokens.slice(2) : tokens.slice(0, 3);
      return side.map((t) => (/^\d+$/.test(t) ? "n" : t)).join(" ");
    };
    expect([1, 2, 3].map((tier) => [shape(tier, 1), shape(tier, 2)])).toEqual([
      ["? − n", "n + ?"],
      ["n − ?", "? − n"],
      ["? + n", "? × n"],
    ]);
  });

  it("accepts both orders only for plus, and names every offered slip", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const [a, b] = q.correctId!.split(/[+\-*/=]/);
        const op = q.correctId!.replace(/\d/g, "")[0]!;
        const n = q.correctId!.split("=")[1]!;
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        expect(activity.validateAnswer(q, `${b}${op}${a}=${n}`).correct).toBe(op === "+");
        const tags = q["misconception"] as Record<string, string>;
        for (const id of Object.keys(tags)) expect(activity.validateAnswer(q, id).correct, id).toBe(false);
      }
    }
  });

  it("speaks French without gaps", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const fr = activity.toPresentation!(activity.generateQuestion(1, seed), "fr").presentation;
      expect(JSON.stringify(fr)).not.toMatch(/undefined|§/);
    }
  });
});
