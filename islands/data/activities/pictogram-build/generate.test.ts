import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Fruit = "apple" | "plum" | "lemon";
type Line = { kind: "num" | "more" | "fewer" | "ask" | "total"; fruit?: Fruit; n?: number; than?: Fruit };
type Payload = { rows: { id: Fruit }[]; card: Line[] };

const ORDER: Fruit[] = ["apple", "plum", "lemon"];

/** Solves the order card on its own, the way a child would. */
const roll = (tier: number, seed: number) => {
  const q = activity.generateQuestion(tier, seed);
  const { rows, card } = q["payload"] as Payload;
  const counts: Partial<Record<Fruit, number>> = {};
  for (const line of card) if (line.kind === "num") counts[line.fruit!] = line.n!;
  for (const line of card) {
    if (line.kind === "more") counts[line.fruit!] = counts[line.than!]! + line.n!;
    if (line.kind === "fewer") counts[line.fruit!] = counts[line.than!]! - line.n!;
  }
  const total = card.find((l) => l.kind === "total")?.n;
  const ask = card.find((l) => l.kind === "ask")?.fruit;
  if (ask !== undefined) counts[ask] = total! - rows.reduce((sum, r) => sum + (counts[r.id] ?? 0), 0);
  const answer = rows.map((r) => `${r.id}:${ORDER.map((f) => (f === r.id ? counts[f]! : 0)).join(".")}`).join("-");
  const list = rows.map((r) => counts[r.id]!);
  return { q, rows, card, list, total, answer };
};

describe("pictogram-build", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "pictogram-build" }).failures).toEqual([]);
  });

  it("wants one picture for each fruit the order asks for, in its own row", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const { q, rows, list, answer } = roll(tier, seed);
        expect(q.correctId).toBe(answer);
        expect(activity.validateAnswer(q, answer).correct).toBe(true);
        expect(rows.length).toBe(tier === 1 ? 2 : 3);
        for (const n of list) expect(n >= 1 && n <= 10).toBe(true);
        expect(list.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(20);
      }
    }
  });

  it("gets harder: read numbers, then compare rows, then use the total", () => {
    const baseFirst = new Set<boolean>();
    const thirdWords = new Set<string>();
    const answers = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const one = roll(1, seed);
      expect(one.card.map((l) => l.kind)).toEqual(["num", "num"]);
      expect(one.list[0]).not.toBe(one.list[1]);

      const two = roll(2, seed);
      expect(two.card.map((l) => l.kind).sort()).toEqual(["fewer", "more", "num"]);

      const three = roll(3, seed);
      expect(three.card.map((l) => l.kind).slice(2)).toEqual(["ask", "total"]);
      thirdWords.add(three.card.find((l) => l.kind === "more" || l.kind === "fewer")!.kind);
      baseFirst.add(three.card[0]!.kind === "num");
      answers.add(three.answer);
    }
    expect(thirdWords).toEqual(new Set(["more", "fewer"]));
    expect(baseFirst.size).toBe(2);
    expect(answers.size).toBeGreaterThan(50);
  });

  it("names the typical slips and refuses them", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const { q, rows, total } = roll(3, seed);
      const tags = q["misconception"] as Record<string, string>;
      expect(new Set(Object.values(tags))).toContain("total");
      expect(new Set(Object.values(tags))).toContain("mixed");
      expect(total).toBeGreaterThan(0);
      expect(rows.length).toBe(3);
      for (const id of Object.keys(tags)) expect(activity.validateAnswer(q, id).correct).toBe(false);
    }
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 10; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/undefined|§/);
        }
      }
    }
  });
});
