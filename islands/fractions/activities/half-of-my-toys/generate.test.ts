import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { HEAP_PLACES, SAY_MAX, dealAnswer, type ToyDealPayload } from "../../../../shared/fractopia-games/toyDeal.js";
import activity from "./index";

const RANGES: Record<number, number[]> = { 1: [2, 4, 6], 2: [4, 6, 8, 10], 3: [6, 8, 10] };
const LOOKS: Record<number, string> = { 1: "spots", 2: "heap", 3: "shut" };

describe("half-of-my-toys", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "half-of-my-toys" }).failures).toEqual([]);
  });

  it("accepts only two equal boxes and the number in one of them", () => {
    for (const tier of [1, 2, 3]) {
      const totals = new Set<number>();
      for (let seed = 1; seed <= 100; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as ToyDealPayload;
        totals.add(p.total);
        expect(p.look).toBe(LOOKS[tier]);
        const half = p.total / 2;
        expect(q.correctId).toBe(dealAnswer(half, half, half));
        const tags = q["misconception"] as Record<string, string>;
        for (let star = 0; star <= p.total; star++) {
          for (let said = 1; said <= SAY_MAX; said++) {
            const id = dealAnswer(star, p.total - star, said);
            const right = star === half && said === half;
            expect(activity.validateAnswer(q, id).correct).toBe(right);
            if (!right) expect(tags[id]).toBe(star !== half ? "uneven" : said === p.total ? "all" : "count");
          }
        }
        for (const places of p.places) expect([...places].sort((a, b) => a - b)).toEqual(Array.from({ length: HEAP_PLACES }, (_, i) => i));
      }
      expect([...totals].sort((a, b) => a - b)).toEqual(RANGES[tier]);
    }
  });
});
