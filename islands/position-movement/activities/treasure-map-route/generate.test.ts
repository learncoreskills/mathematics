import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { CARDS, type Card, type MapGap } from "../../../../shared/world-games/mapgap.js";
import activity from "./index";

const roll = (tier: number, seed: number): MapGap & { prints: boolean } =>
  activity.generateQuestion(tier, seed)["payload"] as MapGap & { prints: boolean };

// A second, independent way to follow a route: rows count downwards, so "up" is y - 1.
function arrives(q: MapGap, card: Card): boolean {
  const looks = ["up", "right", "down", "left"];
  let [x, y] = q.start;
  let look = looks[q.heading]!;
  for (const [i, planned] of q.route.entries()) {
    const c = i === q.gap ? card : planned;
    if (c === "left" || c === "right") {
      look = looks[(looks.indexOf(look) + (c === "right" ? 1 : 3)) % 4]!;
      continue;
    }
    for (let n = 0; n < Number(c[1]); n++) {
      if (look === "up") y--;
      else if (look === "down") y++;
      else if (look === "left") x--;
      else x++;
      if (x < 0 || y < 0 || x > 4 || y > 4) return false;
    }
  }
  return x === q.chest[0] && y === q.chest[1];
}

const SEEDS = Array.from({ length: 400 }, (_, i) => i + 1);

describe("treasure-map-route", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "treasure-map-route" }).failures).toEqual([]);
  });

  it("has exactly one card that takes Teddy to the treasure", () => {
    for (const tier of [1, 2, 3]) {
      for (const seed of SEEDS) {
        const q = activity.generateQuestion(tier, seed);
        const round = roll(tier, seed);
        expect(CARDS.filter((c) => arrives(round, c))).toEqual([q.correctId]);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        for (const c of CARDS.filter((x) => x !== q.correctId)) expect(activity.validateAnswer(q, c).correct).toBe(false);
      }
    }
  });

  it("asks for every card and every place in the route, so no constant answer wins", () => {
    for (const tier of [1, 2, 3]) {
      const answers = new Map<string, number>();
      const gaps = new Set<number>();
      const headings = new Set<number>();
      for (const seed of SEEDS) {
        const id = activity.generateQuestion(tier, seed).correctId!;
        answers.set(id, (answers.get(id) ?? 0) + 1);
        gaps.add(roll(tier, seed).gap);
        headings.add(roll(tier, seed).heading);
      }
      expect([...answers.keys()].sort()).toEqual([...CARDS].sort());
      for (const n of answers.values()) expect(n).toBeLessThan(SEEDS.length * 0.4);
      expect([...gaps].sort()).toEqual(tier === 3 ? [0, 1, 2, 3, 4] : [0, 1, 2]);
      expect([...headings].sort()).toEqual(tier === 1 ? [0] : tier === 2 ? [1, 2, 3] : [0, 1, 2, 3]);
    }
  });

  it("spreads distances, turn sides and gap places within each tier", () => {
    for (const tier of [1, 2, 3]) {
      const rounds = SEEDS.map((seed) => {
        const round = roll(tier, seed);
        return { card: activity.generateQuestion(tier, seed).correctId!, gap: round.gap };
      });
      const walks = rounds.filter((r) => r.card.startsWith("f"));
      const turns = rounds.filter((r) => !r.card.startsWith("f"));
      const share = (part: unknown[], whole: unknown[]): number => part.length / whole.length;
      expect(share(walks, rounds)).toBeGreaterThan(0.4);
      expect(share(walks, rounds)).toBeLessThan(0.6);
      for (const card of ["f1", "f2", "f3"]) {
        expect(share(walks.filter((r) => r.card === card), walks)).toBeGreaterThan(0.23);
        expect(share(walks.filter((r) => r.card === card), walks)).toBeLessThan(0.44);
      }
      expect(share(turns.filter((r) => r.card === "left"), turns)).toBeGreaterThan(0.38);
      expect(share(turns.filter((r) => r.card === "left"), turns)).toBeLessThan(0.62);
      for (const gap of tier === 3 ? [0, 2, 4] : [0, 2]) expect(share(walks.filter((r) => r.gap === gap), walks)).toBeGreaterThan(0.2);
      for (const gap of tier === 3 ? [1, 3] : [1]) expect(share(turns.filter((r) => r.gap === gap), turns)).toBeGreaterThan(0.35);
    }
  });

  it("opens every tier with two different cards, and no card stands for its kind across tiers", () => {
    const first = [1, 2, 3].map((tier) => [1, 2].map((seed) => activity.generateQuestion(tier, seed).correctId!));
    for (const [a, b] of first) expect(a).not.toBe(b);
    const all = first.flat();
    expect(new Set(all.filter((c) => c.startsWith("f"))).size).toBeGreaterThan(1);
    expect(new Set(all.filter((c) => !c.startsWith("f"))).size).toBe(2);
  });

  it("gets harder: longer routes at the top, footprints only at the start", () => {
    for (const seed of SEEDS.slice(0, 40)) {
      expect([roll(1, seed).route.length, roll(2, seed).route.length, roll(3, seed).route.length]).toEqual([3, 3, 5]);
      expect([roll(1, seed).prints, roll(2, seed).prints, roll(3, seed).prints]).toEqual([true, false, false]);
    }
  });
});
