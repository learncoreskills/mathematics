import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import type { TrackLabelsPayload } from "../../../../shared/fractopia-games/trackLabels";
import activity from "./index";

const SEEDS = 200;

describe("syllabus-g2-counts-in-halves-and-quarters", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g2-counts-in-halves-and-quarters" }).failures).toEqual([]);
  });

  it("asks for the signs that keep the count going, in halves and in quarters, on every tier", () => {
    for (const tier of [1, 2, 3]) {
      const steps = new Set<number>();
      for (let seed = 1; seed <= SEEDS; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { posts, cards } = q["payload"] as TrackLabelsPayload;
        const right = q.correctId!.split("-").map(Number);
        const gaps = posts.flatMap((v, i) => (v === null ? [i] : []));
        expect(gaps.length).toBe(tier === 1 ? 2 : tier === 2 ? 3 : 4);
        expect(cards.length).toBe(gaps.length + 2);
        expect(new Set(cards).size).toBe(cards.length);
        const filled = posts.map((v, i) => v ?? right[gaps.indexOf(i)]!);
        const step = filled[1]! - filled[0]!;
        steps.add(step);
        filled.forEach((v, i) => expect(v).toBe(filled[0]! + i * step));
        expect(filled[0]).toBeGreaterThanOrEqual(0);
        // No extra card fills a gap, so only one way of filling the track is right.
        const extras = cards.filter((c) => !right.includes(c));
        expect(extras.length).toBe(2);
        // The last post is empty and one extra card is the count that runs one step past it.
        expect(posts[posts.length - 1]).toBeNull();
        expect(extras).toContain(filled[filled.length - 1]! + step);
        // No card lies beyond an end sign that is still up.
        if (posts[0] !== null) for (const c of cards) expect(c).toBeGreaterThanOrEqual(filled[0]!);
        if (tier === 2) expect(step).toBe(1);
        if (tier === 3) {
          expect(extras).toContain(filled[0]! - step);
          expect(right.some((v) => v % 2 === 1)).toBe(true);
          expect(posts[0]).toBeNull();
          expect(posts.some((v, i) => v !== null && posts[i + 1] != null)).toBe(true);
        }
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        expect(activity.validateAnswer(q, [...right].reverse().join("-")).correct).toBe(false);
      }
      expect([...steps].sort()).toEqual(tier === 2 ? [1] : [1, 2]);
    }
  });

  it("shows quarter steps in the first rounds of tiers 2 and 3", () => {
    for (const tier of [2, 3]) {
      for (const seed of [1, 2]) {
        const q = activity.generateQuestion(tier, seed);
        const { posts } = q["payload"] as TrackLabelsPayload;
        const right = q.correctId!.split("-").map(Number);
        const filled = posts.map((v) => v ?? right.shift()!);
        expect(filled[1]! - filled[0]!).toBe(1);
      }
    }
  });
});
