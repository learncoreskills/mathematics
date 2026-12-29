import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import type { RopePiece } from "../../../../shared/world-games/shaperopes";
import activity from "./index";

type Payload = { boats: RopePiece[]; posts: RopePiece[] };

const rounds = () =>
  (activity.manifest.tiers as number[]).flatMap((tier) =>
    Array.from({ length: 80 }, (_, i) => {
      const q = activity.generateQuestion(tier, i + 1);
      return { tier, q, ...(q["payload"] as Payload) };
    }),
  );

describe("preschool-match-shapes", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-match-shapes" }).failures).toEqual([]);
  });

  it("gives every boat exactly one post of its shape and leaves a post empty", () => {
    for (const { q, boats, posts } of rounds()) {
      const ids = boats.map((b) => {
        const same = posts.filter((p) => p.kind === b.kind);
        expect(same).toHaveLength(1);
        return same[0]!.id;
      });
      expect(new Set(boats.map((b) => b.kind)).size).toBe(boats.length);
      expect(posts.length).toBeGreaterThan(boats.length);
      expect(activity.validateAnswer(q, ids.join(".")).correct).toBe(true);
      expect(activity.validateAnswer(q, "colour").correct).toBe(false);
    }
  });

  it("never lets colour or size find the partner, and never shows two names for one shape", () => {
    for (const { boats, posts } of rounds()) {
      for (const boat of boats) {
        const partner = posts.find((p) => p.kind === boat.kind)!;
        expect(partner.colour).not.toBe(boat.colour);
        expect(partner.scale).not.toBe(boat.scale);
        expect(posts.some((p) => p.kind !== boat.kind && p.colour === boat.colour)).toBe(true);
      }
      const kinds = posts.map((p) => p.kind);
      expect(kinds.includes("square") && (kinds.includes("rectangle") || kinds.includes("rhombus"))).toBe(false);
    }
  });

  it("gets harder: more boats, then turned shapes, then other proportions", () => {
    const all = rounds();
    const of = (tier: number) => all.filter((r) => r.tier === tier);
    expect([1, 2, 3, 4, 5].map((t) => of(t)[0]!.boats.length)).toEqual([3, 4, 4, 4, 5]);
    for (const tier of [1, 2]) expect(of(tier).every((r) => [...r.boats, ...r.posts].every((p) => p.angle === 0))).toBe(true);
    expect(of(3).some((r) => r.posts.some((p) => p.angle !== 0))).toBe(true);
    for (const { boats, posts } of of(5)) {
      const triangle = boats.find((b) => b.kind === "triangle");
      if (triangle) expect(posts.find((p) => p.kind === "triangle")!.points).not.toEqual(triangle.points);
    }
  });

  it("speaks French with every word filled in", () => {
    for (const { q } of rounds()) {
      expect(JSON.stringify(activity.toPresentation!(q, "fr").presentation)).not.toMatch(/undefined|NaN|§/);
    }
  });
});
