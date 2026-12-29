import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Card {
  a: string;
  b: string;
  word: "long" | "short";
  text: string;
  pictures: { id: string; size: number }[];
}
interface Payload {
  items: { id: string; size: number }[];
  cards: Card[];
  dir: "long" | "short";
}

const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  return { q, p: q["payload"] as Payload };
};

/** Every order of the three items that agrees with all the clue cards. */
function fitting(p: Payload): string[] {
  const ids = p.items.map((i) => i.id);
  const orders = ids.flatMap((x) => ids.flatMap((y) => ids.map((z) => [x, y, z]))).filter((o) => new Set(o).size === 3);
  return orders
    .filter((o) => {
      const longFirst = p.dir === "long" ? o : [...o].reverse();
      return p.cards.every((c) => (longFirst.indexOf(c.a) < longFirst.indexOf(c.b)) === (c.word === "long"));
    })
    .map((o) => o.join(","));
}

const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);

describe("syllabus-g1-orders-and-compares-lengths", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "syllabus-g1-orders-and-compares-lengths" }).failures).toEqual([]);
  });

  it("has exactly one order that fits the clues, and it matches the real lengths", () => {
    for (const tier of [1, 2, 3]) {
      for (const seed of SEEDS) {
        const { q, p } = roll(tier, seed);
        expect(fitting(p)).toEqual([q.correctId]);
        const bySize = [...p.items].sort((a, b) => (p.dir === "long" ? b.size - a.size : a.size - b.size));
        expect(bySize.map((i) => i.id).join(",")).toBe(q.correctId);
        const sizes = bySize.map((i) => i.size).sort((a, b) => a - b);
        expect(sizes[1]! - sizes[0]!).toBeGreaterThanOrEqual(20);
        expect(sizes[2]! - sizes[1]!).toBeGreaterThanOrEqual(20);
      }
    }
  });

  it("gets harder by tier: pictures, then words only, then both comparing words", () => {
    const words = (tier: number) => SEEDS.map((s) => roll(tier, s).p.cards.map((c) => c.word).sort().join("+"));
    for (const tier of [1, 2, 3])
      for (const seed of SEEDS) for (const c of roll(tier, seed).p.cards) expect(c.pictures.length).toBe(tier === 1 ? 2 : 0);
    expect(new Set(words(1))).toEqual(new Set(["long+long"]));
    expect(new Set(words(2))).toEqual(new Set(["long+long", "short+short"]));
    expect(new Set(words(3))).toEqual(new Set(["long+short"]));
  });

  it("varies the direction, and at the top tier the shared object leads or closes both sentences", () => {
    for (const tier of [1, 2, 3]) expect(new Set(SEEDS.map((s) => roll(tier, s).p.dir))).toEqual(new Set(["long", "short"]));
    const shared = SEEDS.map((s) => {
      const [x, y] = roll(3, s).p.cards as [Card, Card];
      return x.a === y.a ? "leads" : x.b === y.b ? "closes" : "other";
    });
    expect(new Set(shared)).toEqual(new Set(["leads", "closes"]));
  });

  it("lets any object and colour be longest, middle or shortest, so memory does not help", () => {
    for (const tier of [1, 2, 3]) {
      const ranked = SEEDS.map((s) => [...roll(tier, s).p.items].sort((a, b) => b.size - a.size).map((i) => i.id.split("-") as [string, string]));
      for (const rank of [0, 1, 2]) {
        expect(new Set(ranked.map((r) => r[rank]![0])).size).toBe(3);
        expect(new Set(ranked.map((r) => r[rank]![1])).size).toBe(5);
      }
      expect(new Set(ranked.map((r) => r.join())).size).toBeGreaterThan(30);
    }
  });

  it("speaks whole sentences in English and French", () => {
    for (const seed of SEEDS) {
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(roll(3, seed).q, lang).presentation);
        expect(shown).not.toMatch(/§|undefined/);
      }
    }
  });
});
