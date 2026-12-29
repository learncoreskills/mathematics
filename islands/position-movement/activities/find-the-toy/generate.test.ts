import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Toy {
  id: string;
  name: string;
  at: string;
  rel: "in" | "on" | "under" | "next";
}

const KIND: Record<string, string> = { "🦆": "duck", "⚽": "ball", "🤖": "robot" };
const WORDS = { in: "in", on: "on", under: "under", next: "next to" } as const;
const SEEDS = 120;

/** Reads the clue the child hears and finds every toy each sentence points to. */
function solve(tier: number, seed: number) {
  const q = activity.generateQuestion(tier, seed);
  const { presentation } = activity.toPresentation!(q, "en");
  const scene = presentation.scene as unknown as { toys: (Toy & { emoji: string })[]; stations: { id: string }[]; count: number };
  const prompt = presentation.kind === "choice" ? presentation.prompt : "";
  const clues = [...prompt.matchAll(/The (\w+) is (in|on|under|next to) the (\w+)\./g)];
  const matches = clues.map(([, kind, word, thing]) => scene.toys.filter((t) => KIND[t.emoji] === kind && WORDS[t.rel] === word && t.at === thing));
  return { q, scene, clues, matches };
}

describe("find-the-toy", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "find-the-toy" }).failures).toEqual([]);
  });

  it("has exactly one toy per sentence, and that is the accepted answer", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const { q, scene, clues, matches } = solve(tier, seed);
        expect(clues).toHaveLength(tier === 3 ? 2 : 1);
        for (const found of matches) expect(found).toHaveLength(1);
        const answer = matches.map((m) => m[0]!.id).sort().join(",");
        expect(activity.validateAnswer(q, answer).correct).toBe(true);
        for (const other of q["optionIds"] as string[]) if (other !== answer) expect(activity.validateAnswer(q, other).correct).toBe(false);
        if (tier < 3) expect(scene.toys).toHaveLength([4, 6][tier - 1]!);
        else expect(scene.toys.length).toBeGreaterThanOrEqual(8);
        expect(new Set(scene.toys.map((t) => t.name)).size).toBe(scene.toys.length);
      }
    }
  });

  it("never lets the place word or the furniture alone give the answer", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const { scene, clues } = solve(tier, seed);
        for (const [, , word, thing] of clues) {
          expect(new Set(scene.toys.filter((t) => WORDS[t.rel] === word).map((t) => t.at)).size).toBeGreaterThan(1);
          expect(new Set(scene.toys.filter((t) => t.at === thing).map((t) => t.rel)).size).toBeGreaterThan(1);
        }
      }
    }
  });

  it("asks all four place words about equally and moves the answer around", () => {
    for (const tier of [1, 2, 3]) {
      const words: Record<string, number> = {};
      const slots: Record<string, number> = {};
      for (let seed = 1; seed <= 400; seed++) {
        const { clues, matches } = solve(tier, seed);
        words[clues[0]![2]!] = (words[clues[0]![2]!] ?? 0) + 1;
        const id = matches[0]![0]!.id;
        slots[id] = (slots[id] ?? 0) + 1;
      }
      for (const word of Object.values(WORDS)) expect(words[word]).toBeGreaterThan(60);
      expect(Math.max(...Object.values(slots))).toBeLessThan(160);
    }
  });

  it("shows in and next to in the rooms, and gives two clues two different words", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const { scene, clues } = solve(tier, seed);
        const rels = new Set(scene.toys.map((t) => t.rel));
        expect(rels.size).toBe(tier === 1 ? 3 : 4);
        expect(rels.has("in") || rels.has("next")).toBe(true);
        if (tier === 3) expect(clues[0]![2]).not.toBe(clues[1]![2]);
      }
    }
    // The first rounds a child meets do not all use the same word.
    const early = [1, 2, 3].flatMap((tier) => [1, 2].map((seed) => solve(tier, seed).clues[0]![2]));
    expect(new Set(early).size).toBeGreaterThanOrEqual(3);
  });

  it("speaks French with no missing word", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const shown = JSON.stringify(activity.toPresentation!(activity.generateQuestion(tier, seed), "fr").presentation);
        expect(shown).not.toMatch(/undefined|§/);
      }
    }
  });
});
