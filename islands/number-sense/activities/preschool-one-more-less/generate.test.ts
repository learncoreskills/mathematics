import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

interface Payload {
  task: "more" | "less" | "match" | "undoMore" | "undoLess";
  now: number;
  sign: number;
  plates: number[];
  wrapped: boolean;
}

const tiers = activity.manifest.tiers as number[];

describe("preschool-one-more-less", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-one-more-less" }).failures).toEqual([]);
  });

  it("asks for one stone more or less and the number that then fits", () => {
    for (const tier of tiers) {
      const tasks = new Set<string>();
      const moves = new Set<string>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as Payload;
        const [move, text] = q.correctId!.split(">");
        const target = Number(text);
        tasks.add(p.task);
        moves.add(move!);
        const step = move === "add" ? 1 : move === "take" ? -1 : 0;
        expect(target).toBe(p.now + step);
        expect(target >= 0 && target <= (tier === 1 ? 10 : 20)).toBe(true);
        if (p.task === "more" || p.task === "undoLess") expect(step).toBe(1);
        if (p.task === "less" || p.task === "undoMore") expect(step).toBe(-1);
        expect(p.wrapped).toBe(tier > 1);
        if (p.task === "match") {
          expect(p.sign).toBe(target);
          expect(p.plates).toEqual([]);
        } else {
          expect(p.sign).toBe(p.now);
          expect(new Set(p.plates).size).toBe(4);
          expect(p.plates).toContain(target);
          expect(p.plates).toContain(p.now);
          for (const n of p.plates) expect(n >= 0 && n <= 20).toBe(true);
        }
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        for (const id of Object.keys(q["misconception"] as Record<string, string>)) expect(activity.validateAnswer(q, id).correct).toBe(false);
      }
      const expected = tier === 1 ? ["less", "more"] : tier === 2 ? ["less", "match", "more"] : ["less", "match", "more", "undoLess", "undoMore"];
      expect([...tasks].sort()).toEqual(expected);
      expect([...moves].sort()).toEqual(tier === 1 ? ["add", "take"] : ["add", "leave", "take"]);
    }
  });

  it("does not let the smallest or biggest plate give the answer away", () => {
    for (const tier of tiers) {
      const less = new Set<number>();
      const more = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const p = q["payload"] as Payload;
        if (p.task === "match") continue;
        const target = Number(q.correctId!.split(">")[1]);
        const way = target < p.now ? -1 : 1;
        const sorted = [...p.plates].sort((a, b) => a - b);
        // 0 and 20 have no plate past them.
        if (target === 0 || target === 20) continue;
        expect(p.plates.some((n) => (n - target) * way > 0)).toBe(true);
        (way < 0 ? less : more).add(sorted.indexOf(target));
      }
      expect([...less].sort()).toEqual([1, 2]);
      expect([...more].sort()).toEqual([1, 2]);
    }
  });

  it("has no missing words in English and French", () => {
    for (const tier of tiers) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toMatch(/undefined|§|\{[nm]\}|q\.tower|"tower\./);
        }
      }
    }
  });
});
