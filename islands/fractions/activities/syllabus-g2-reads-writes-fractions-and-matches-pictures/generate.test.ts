import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { pieceSize, type SignWritePayload } from "../../../../shared/fractopia-games/signWrite.js";
import activity from "./index";

const ask = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const p = q["payload"] as unknown as SignWritePayload;
  const sizes = p.pieces.map(pieceSize);
  const whole = sizes.reduce((a, b) => a + b, 0);
  return { q, p, sizes, whole };
};

describe("syllabus-g2-reads-writes-fractions-and-matches-pictures", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g2-reads-writes-fractions-and-matches-pictures" }).failures).toEqual([]);
  });

  it("answers with the share of the whole that is coloured: 1/2, 1/3 or 1/4", () => {
    for (const tier of [1, 2, 3]) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const { q, p, sizes, whole } = ask(tier, seed);
        const d = whole / sizes[p.on]!;
        expect(d).toBeCloseTo(Math.round(d), 6);
        expect(q.correctId).toBe(`1/${Math.round(d)}`);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        seen.add(q.correctId!);
      }
      expect([...seen].sort()).toEqual(["1/2", "1/3", "1/4"]);
    }
  });

  it("cuts equal parts in tiers 1 and 2, and in tier 3 makes counting the pieces give a wrong number", () => {
    for (let seed = 1; seed <= 200; seed++) {
      for (const tier of [1, 2]) {
        const { p, sizes, whole } = ask(tier, seed);
        for (const size of sizes) expect(size).toBeCloseTo(whole / sizes.length, 6);
        expect(p.captions).toBe(tier === 1);
        expect(p.digits.length).toBe(tier === 1 ? 4 : 6);
      }
      const { q, p, sizes, whole } = ask(3, seed);
      const d = Math.round(whole / sizes[p.on]!);
      expect(sizes.length).not.toBe(d);
      expect((q["misconception"] as Record<string, string>)[`1/${sizes.length}`]).toBe("pieces");
    }
  });

  it("names the slip behind every wrong answer", () => {
    for (let seed = 1; seed <= 60; seed++) {
      const { q } = ask(2, seed);
      const tags = q["misconception"] as Record<string, string>;
      const d = Number(q.correctId!.slice(2));
      expect(tags[`${d}/1`]).toBe("flip");
      expect(tags["bad-words"]).toBe("words");
      expect(tags[q.correctId!]).toBeUndefined();
      expect((q["optionIds"] as string[]).filter((id) => id !== q.correctId).every((id) => tags[id] !== undefined)).toBe(true);
    }
  });
});
