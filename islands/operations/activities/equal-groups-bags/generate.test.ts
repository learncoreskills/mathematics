import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { checkOutcome } from "../../../../shared/world-games/defineGame.js";
import { judgeBags, type BagMode } from "../../../../shared/world-games/partybags.js";
import activity from "./index";

type Lang = "en" | "fr";
const SEEDS = 200;
const TIERS = [1, 2, 3];

interface Payload {
  mode: BagMode;
  groups: number;
  size: number;
  bags: number;
  box: number;
}

function roll(tier: number, seed: number) {
  const q = activity.generateQuestion(tier, seed);
  return { q, p: q["payload"] as Payload };
}

/** `used` bags of `each`, padded with empty bags. */
const packed = (p: Payload, used: number, each: number): number[] => Array.from({ length: Math.max(p.bags, used) }, (_, i) => (i < used ? each : 0));

describe("equal-groups-bags", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "equal-groups-bags" }).failures).toEqual([]);
  });

  it.each(TIERS)("tier %i: only equal groups of the asked size win, in any bags", (tier) => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const { q, p } = roll(tier, seed);
      const judge = (bags: number[]) => checkOutcome(q, judgeBags(bags, p.groups, p.size, p.mode));
      expect(p.bags).toBeGreaterThanOrEqual(p.groups);
      expect(p.box).toBeGreaterThanOrEqual(p.groups * p.size);
      expect(judge(packed(p, p.groups, p.size)).correct).toBe(true);
      expect(judge([...packed(p, p.groups, p.size)].reverse()).correct).toBe(true);
      expect(judge(packed(p, p.groups - 1, p.size))).toEqual({ correct: false, misconception: p.mode === "all" ? "left" : "count" });
      expect(judge(packed(p, p.groups, p.size - 1))).toEqual({ correct: false, misconception: "size" });
      const uneven = packed(p, p.groups, p.size);
      uneven[0] = p.size - 1;
      expect(judge(uneven)).toEqual({ correct: false, misconception: "unequal" });
      if (p.groups !== p.size) expect(judge(packed(p, p.size, p.groups))).toEqual({ correct: false, misconception: "swap" });
    }
  });

  it("cannot be won by emptying the box or filling every bag in the first two tiers", () => {
    for (const tier of [1, 2]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const { p } = roll(tier, seed);
        expect(p.box).toBeGreaterThan(p.groups * p.size);
      }
    }
  });

  it("gives no number of bags in the top tier, and every toy belongs in a bag", () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const { q, p } = roll(3, seed);
      expect(p.mode).toBe("all");
      expect(p.box).toBe(p.groups * p.size);
      const { presentation } = activity.toPresentation!(q, "en");
      const prompt = presentation.kind === "choice" ? presentation.prompt : "";
      expect(prompt).toContain(String(p.box));
      expect(prompt).toContain(String(p.size));
    }
  });

  it.each(TIERS)("tier %i: varies both numbers and reads cleanly in both languages", (tier) => {
    const groups = new Set<number>();
    const sizes = new Set<number>();
    for (let seed = 1; seed <= SEEDS; seed++) {
      const { q, p } = roll(tier, seed);
      groups.add(p.groups);
      sizes.add(p.size);
      for (const lang of ["en", "fr"] as Lang[]) {
        const text = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(text).not.toMatch(/§|undefined|NaN|×/);
      }
    }
    expect(groups.size).toBeGreaterThan(1);
    expect(sizes.size).toBeGreaterThan(1);
  });
});
