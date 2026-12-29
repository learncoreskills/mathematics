import { createRng } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { diffSmallFromLarge, rollOperon, sumNoCarry } from "./operon.js";
import { keepPlausible } from "./slips.js";
import { seedsUpTo } from "../testDepth.js";

describe("keepPlausible", () => {
  it("drops sums below an addend", () => {
    // 591 + 93 = 684: 584 is a hundred too low and below 591, so a child rules it out by size alone.
    expect(keepPlausible("+", 591, 93, [584, 694, 674, 784, 590])).toEqual([694, 674, 784]);
  });

  it("drops differences above the minuend or below zero", () => {
    // 700 - 93 = 607
    expect(keepPlausible("−", 700, 93, [597, 617, 707, 701, -3, 0, 700])).toEqual([597, 617, 0, 700]);
  });

  it("returns nothing when no candidate is plausible", () => {
    expect(keepPlausible("+", 500, 400, [100, 499])).toEqual([]);
  });
});

describe("G3 find-the-slip lines (lv3) are real named slips, not obvious by size", () => {
  it("plants only sumNoCarry / diffSmallFromLarge, with no sum below an addend and no difference above the minuend", () => {
    let seen = 0;
    for (let tier = 1; tier <= 3; tier++) {
      for (let seed = 1; seed <= 200; seed++) {
        const ask = rollOperon({ world: "op", family: "column", kind: "error" }, createRng(seed * 104729 + tier), { lv: 3, tier });
        const m = /^(\d+) ([+−]) (\d+) = (-?\d+)$/.exec(ask.correctId);
        const where = `t${tier} seed${seed}: ${ask.correctId}`;
        expect(m, where).not.toBeNull();
        const [a, op, b, r] = [Number(m![1]), m![2] as "+" | "−", Number(m![3]), Number(m![4])];
        const right = op === "+" ? a + b : a - b;
        expect(r, `${where} is a named slip`).toBe(op === "+" ? sumNoCarry(a, b) : diffSmallFromLarge(a, b));
        expect(r, `${where} is not the right answer`).not.toBe(right);
        if (op === "+") expect(r, `${where} sum below an addend`).toBeGreaterThanOrEqual(Math.max(a, b));
        else { expect(r, `${where} difference above the minuend`).toBeLessThanOrEqual(a); expect(r, `${where} negative`).toBeGreaterThanOrEqual(0); }
        expect(String(r).length, `${where} changes the answer's length`).toBe(String(right).length);
        seen++;
      }
    }
    expect(seen).toBe(600);
  });

  it("never leaves 591 + 93 = 584 style items (share still obvious by size is zero)", () => {
    let obvious = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const ask = rollOperon({ world: "op", family: "column", kind: "error" }, createRng(seed), { lv: 3, tier: 2 });
      const m = /^(\d+) ([+−]) (\d+) = (-?\d+)$/.exec(ask.correctId)!;
      if (keepPlausible(m[2] as "+" | "−", Number(m[1]), Number(m[3]), [Number(m[4])]).length === 0) obvious++;
    }
    expect(obvious).toBe(0);
  });
});

describe("column error lines are plausible slips", () => {
  it("never shows a wrong line that breaks size sense", () => {
    for (let lv = 0; lv <= 6; lv++) {
      for (let tier = 1; tier <= 3; tier++) {
        for (let seed = 1; seed <= seedsUpTo(400); seed++) {
          const ask = rollOperon({ world: "op", family: "column", kind: "error" }, createRng(seed * 7919 + lv * 31 + tier), { lv, tier });
          const m = /^(\d+) ([+−]) (\d+) = (-?\d+)$/.exec(ask.correctId);
          const where = `lv${lv} t${tier} seed${seed}: ${ask.correctId}`;
          expect(m, where).not.toBeNull();
          const [a, op, b, r] = [Number(m![1]), m![2] as "+" | "−", Number(m![3]), Number(m![4])];
          expect(keepPlausible(op, a, b, [r]), `${where} is obviously wrong by size`).toEqual([r]);
          expect(r, `${where} is not a slip`).not.toBe(op === "+" ? a + b : a - b);
        }
      }
    }
  });
});
