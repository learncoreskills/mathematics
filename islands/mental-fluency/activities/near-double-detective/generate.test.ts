import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeNear, nearSlips, type NearFix, type NearNote } from "../../../../shared/world-games/neardetective";
import activity from "./index";

const roll = (tier: number, seed: number) => activity.generateQuestion(tier, seed);
const notesOf = (tier: number, seed: number) => (roll(tier, seed)["payload"] as unknown as { notes: NearNote[] }).notes;
const TIERS = [1, 2, 3];
const wrongAt = (notes: NearNote[]) => notes.findIndex((n) => n.shown !== n.a + n.b);

describe("near-double-detective", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "near-double-detective" }).failures).toEqual([]);
  });

  it("writes near doubles within 20 with exactly one wrong total that looks plausible", () => {
    for (const tier of TIERS) {
      const places = new Set<number>();
      const offsets = new Set<number>();
      const steps = new Set<boolean>();
      const sums = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const notes = notesOf(tier, seed);
        expect(notes.length).toBe(tier === 3 ? 4 : 3);
        expect(notes.filter((n) => n.shown !== n.a + n.b).length).toBe(1);
        expect(new Set(notes.map((n) => n.shown)).size).toBe(notes.length);
        for (const n of notes) {
          expect(Math.abs(n.a - n.b)).toBe(1);
          expect(n.a + n.b).toBeLessThanOrEqual(20);
          expect(n.shown >= 1 && n.shown <= 20 && n.shown % 2 === 1).toBe(true);
          sums.add(n.a + n.b);
          if (tier === 3) expect(n.double).toBeUndefined();
          else {
            expect([n.a, n.b]).toContain(n.double);
            expect(2 * n.double! + (n.more ? 1 : -1)).toBe(n.a + n.b);
          }
        }
        if (tier < 3) {
          expect(new Set(notes.map((n) => n.more)).size).toBe(2);
          for (const n of notes) steps.add(n.more!);
        }
        const i = wrongAt(notes);
        places.add(i);
        offsets.add(notes[i]!.shown - notes[i]!.a - notes[i]!.b);
      }
      expect(places.size).toBe(tier === 3 ? 4 : 3);
      expect([...offsets].sort()).toEqual([-2, 2]);
      expect(steps.size).toBe(tier === 3 ? 0 : 2);
      expect(sums.size).toBeGreaterThanOrEqual(5);
    }
  });

  it("accepts the fixed note and names each slip", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = roll(tier, seed);
        const notes = notesOf(tier, seed);
        const i = wrongAt(notes);
        const { a, b, shown } = notes[i]!;
        const low = Math.min(a, b);
        const fix: NearFix = { note: i, total: a + b, ...(tier === 3 && { double: low, more: true }) };
        expect(judgeNear(notes, fix)).toBe("right");
        if (tier === 3) {
          expect(judgeNear(notes, { ...fix, double: low + 1, more: false })).toBe("right");
          expect(judgeNear(notes, { ...fix, more: false })).toBe("clue");
        }
        expect(judgeNear(notes, { ...fix, note: (i + 1) % notes.length })).toBe("note");
        expect(judgeNear(notes, { ...fix, total: shown })).toBe("kept");
        expect(judgeNear(notes, { ...fix, total: a + b + 1 })).toBe("total");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        for (const slip of nearSlips(tier < 3)) expect(activity.validateAnswer(q, slip).correct).toBe(false);
      }
    }
  });

  it("speaks English and French", () => {
    for (const tier of TIERS) {
      for (let seed = 1; seed <= 30; seed++) {
        for (const lang of ["en", "fr"] as const) {
          expect(JSON.stringify(activity.toPresentation!(roll(tier, seed), lang).presentation)).not.toMatch(/undefined|§/);
        }
      }
    }
  });
});
