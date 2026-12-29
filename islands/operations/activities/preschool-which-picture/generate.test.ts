import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Card = { id: string; values: number[]; side: string };
type Payload = { mode: string; gate: ("join" | "leave")[]; cards: Card[] };

const MODES = ["fly", "frames", "two"];

const dirsOf = ({ values }: Card): string => values.slice(1).map((v, i) => (v > values[i]! ? "join" : "leave")).join(",");

describe("preschool-which-picture", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-which-picture" }).failures).toEqual([]);
  });

  it("accepts exactly the set of pictures whose change matches the gate", () => {
    for (const tier of [1, 2, 3]) {
      const gates = new Set<string>();
      const answers = new Set<string>();
      const sides = new Set<string>();
      for (let seed = 1; seed <= 600; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { mode, gate, cards } = q["payload"] as Payload;
        expect(mode).toBe(MODES[tier - 1]);
        expect(gate.length).toBe(tier === 3 ? 2 : 1);
        expect(cards.length).toBe(4);
        expect(new Set(cards.map((c) => String(c.values))).size).toBe(4);
        for (const c of cards) {
          expect(c.values.length).toBe(gate.length + 1);
          for (const [i, v] of c.values.entries()) {
            expect(v).toBeGreaterThanOrEqual(1);
            expect(v).toBeLessThanOrEqual(8);
            if (i > 0) expect(Math.abs(v - c.values[i - 1]!)).toBeGreaterThanOrEqual(1);
          }
          sides.add(`${dirsOf(c)}|${c.side}`);
        }
        const right = cards.filter((c) => dirsOf(c) === gate.join(",")).map((c) => c.id).join("");
        expect([2, 3]).toContain(right.length);
        expect(q.correctId).toBe(right);
        for (const id of q["optionIds"] as string[]) expect(activity.validateAnswer(q, id).correct).toBe(id === right);
        gates.add(gate.join(","));
        answers.add(right);
      }
      expect(gates.size).toBe(tier === 3 ? 4 : 2);
      // Every pair and every trio of pictures is the answer sometimes.
      expect(answers.size).toBe(10);
      // The side the birds are on says nothing about the change.
      expect(sides.size).toBe(tier === 3 ? 8 : 4);
      const gateAt = (seed: number) => String((activity.generateQuestion(tier, seed)["payload"] as Payload).gate);
      expect(gateAt(1)).not.toBe(gateAt(2));
    }
  });

  it("deals the fitting pictures into every place and every pair", () => {
    for (const tier of [1, 2, 3]) {
      const count = new Map<string, number>();
      const places = [0, 0, 0, 0];
      for (let seed = 1; seed <= 2000; seed++) {
        const right = activity.generateQuestion(tier, seed).correctId!;
        count.set(right, (count.get(right) ?? 0) + 1);
        [..."abcd"].forEach((id, i) => {
          if (right.includes(id)) places[i]! += 1;
        });
      }
      expect([...count.keys()].sort()).toEqual(["ab", "abc", "abd", "ac", "acd", "ad", "bc", "bcd", "bd", "cd"]);
      // Two or three of four fit, so each place is right about 5 times in 8.
      for (const n of places) {
        expect(n / 2000).toBeGreaterThan(0.55);
        expect(n / 2000).toBeLessThan(0.7);
      }
    }
  });

  it("does not light the first picture in every one of the first samples", () => {
    const samples = [1, 2, 3].flatMap((tier) => [1, 2].map((seed) => activity.generateQuestion(tier, seed).correctId!));
    expect(samples.some((right) => !right.includes("a"))).toBe(true);
    expect(new Set(samples).size).toBeGreaterThanOrEqual(3);
  });

  it("cannot be solved by reading the size of the first or last still picture", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const { cards } = activity.generateQuestion(2, seed)["payload"] as Payload;
      const up = cards.filter((c) => dirsOf(c) === "join");
      const down = cards.filter((c) => dirsOf(c) === "leave");
      expect(Math.max(...up.map((c) => c.values[0]!))).toBeGreaterThanOrEqual(Math.min(...down.map((c) => c.values[0]!)));
      expect(Math.max(...down.map((c) => c.values[1]!))).toBeGreaterThanOrEqual(Math.min(...up.map((c) => c.values[1]!)));
    }
  });

  it("speaks English and French with every word filled in", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§|skg\.|q\.skygate/);
        }
      }
    }
  });
});
