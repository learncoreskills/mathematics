import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Payload {
  friends: { id: string; cells: number[] }[];
  bubbles: { who: string; text: string }[];
}

/** What one bubble claims about a bag of `m` keys, read from its text token. */
function holds(bubble: Payload["bubbles"][number], friends: Payload["friends"], m: number): boolean {
  const [, voice, word, named] = bubble.text.replace("§", "").split(".") as [string, string, string, string?];
  const id = voice === "i" ? named : bubble.who === "me" ? named : bubble.who;
  const n = friends.find((f) => f.id === id)!.cells.length;
  if (word === "same" || word === "equal") return m === n;
  // "I have more" said by a friend is about the friend; "I" / "you" said to or by the child is about the bag.
  const bagMore = voice === "they" ? word === "fewer" : word === "more";
  return bagMore ? m > n : m < n;
}

describe("preschool-quantity-words", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-quantity-words" }).failures).toEqual([]);
  });

  it("accepts exactly the bag sizes that make every bubble true", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { friends, bubbles } = q["payload"] as Payload;
        for (let m = 1; m <= 10; m++) {
          const truth = bubbles.every((b) => holds(b, friends, m));
          expect(activity.validateAnswer(q, String(m)).correct, `${String(tier)}/${String(seed)}: ${String(m)}`).toBe(truth);
        }
      }
    }
  });

  it("needs both clues at the top tier", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = activity.generateQuestion(3, seed);
      const { friends, bubbles } = q["payload"] as Payload;
      const sizes = Array.from({ length: 10 }, (_, i) => i + 1);
      const both = sizes.filter((m) => bubbles.every((b) => holds(b, friends, m)));
      expect(bubbles).toHaveLength(2);
      for (const b of bubbles) expect(sizes.filter((m) => holds(b, friends, m)).length).toBeGreaterThan(both.length);
    }
  });

  it("records the answer as every bag size that is accepted", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const sizes = Array.from({ length: 10 }, (_, i) => i + 1).filter((m) => activity.validateAnswer(q, String(m)).correct);
        const low = sizes[0]!;
        const high = sizes[sizes.length - 1]!;
        expect(sizes).toHaveLength(high - low + 1);
        expect(q.correctId).toBe(low === high ? String(low) : `${String(low)}-${String(high)}`);
        expect(activity.validateAnswer(q, "0").correct).toBe(false);
      }
    }
  });

  it("changes the word between the first two rounds of each tier", () => {
    const wordsOf = (tier: number, seed: number) =>
      (activity.generateQuestion(tier, seed)["payload"] as Payload).bubbles.map((b) => b.text.split(".")[2]!).join("+");
    expect([wordsOf(1, 1), wordsOf(1, 2)]).toEqual([expect.stringContaining("same"), expect.stringContaining("more")]);
    expect([wordsOf(2, 1), wordsOf(2, 2)]).toEqual(["more", "fewer"]);
    expect(wordsOf(3, 1)).not.toBe(wordsOf(3, 2));
  });

  it("uses every word at every tier, and no fixed bag size usually wins", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const words = new Set<string>();
      const wins = Array.from({ length: 10 }, () => 0);
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const b of (q["payload"] as Payload).bubbles) words.add(b.text.split(".")[2]!);
        for (let m = 1; m <= 10; m++) if (activity.validateAnswer(q, String(m)).correct) wins[m - 1]!++;
      }
      // Tier 1 says "equal" inside its "the same" sentence; tier 3 pairs "more" with "fewer".
      const expected = { 1: ["fewer", "more", "same"], 2: ["equal", "fewer", "more", "same"], 3: ["fewer", "more"] };
      expect([...words].sort()).toEqual(expected[tier as 1 | 2 | 3]);
      expect(Math.max(...wins)).toBeLessThan(120);
    }
  });

  it("speaks English and French", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§|\{who\}|\{low\}|\{high\}/);
        }
      }
    }
  });
});
