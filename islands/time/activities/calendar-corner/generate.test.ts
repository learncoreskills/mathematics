import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

type Payload = { ring: number; dates: number[]; stickers: { id: string; cell: number; clue: string }[] };

const WORD: Record<string, string> = { "-2": "other", "-1": "yesterday", "0": "today", "1": "tomorrow", "2": "other" };

describe("calendar-corner", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "calendar-corner" }).failures).toEqual([]);
  });

  it("names every sticker by its distance from today, in every tier", () => {
    for (const tier of [1, 2, 3] as const) {
      const rings = new Set<number>();
      const seen = new Set<string>();
      const clues = new Set<number>();
      const edges = new Set<string>();
      const otherDay = new Set<boolean>();
      let middleWins = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { ring, dates, stickers } = q["payload"] as Payload;
        const parts = q.correctId!.split(",").map((p) => p.split("=") as [string, string]);
        const today = tier === 3 ? Number(parts.shift()![1]) : ring;
        rings.add(today);
        expect(ring).toBe(tier === 3 ? -1 : today);
        expect(dates).toHaveLength(tier === 1 ? 14 : 21);
        expect(new Set(stickers.map((s) => s.cell)).size).toBe(stickers.length);
        expect(stickers).toHaveLength(tier === 1 ? 2 : 3);
        for (const s of stickers) expect(s.cell >= 0 && s.cell < dates.length).toBe(true);
        const clue = stickers.filter((s) => s.clue !== "");
        expect(clue).toHaveLength(tier === 3 ? 1 : 0);
        for (const c of clue) {
          expect(Math.abs(c.cell - today)).toBe(1);
          expect(c.clue.endsWith(`.${WORD[String(c.cell - today)]!}`)).toBe(true);
          clues.add(c.cell - today);
        }
        expect(parts.map(([id]) => id)).toEqual(stickers.filter((s) => s.clue === "").map((s) => s.id));
        for (const [id, word] of parts) {
          expect(word).toBe(WORD[String(stickers.find((s) => s.id === id)!.cell - today)]);
          seen.add(word);
        }
        // Tier 1 keeps yesterday and tomorrow on today's row.
        if (tier === 1) expect(today % 7 >= 1 && today % 7 <= 5).toBe(true);
        if (today % 7 === 0) edges.add("start");
        if (today % 7 === 6) edges.add("end");
        if (tier === 2) otherDay.add(parts.some(([, word]) => word === "other"));
        const sorted = stickers.map((s) => s.cell).sort((a, b) => a - b);
        if (tier === 3 && sorted[1] === today) middleWins++;
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      }
      expect(new Set([...rings].map((r) => r % 7)).size).toBeGreaterThanOrEqual(5);
      expect(new Set([...rings].map((r) => Math.floor(r / 7))).size).toBe(tier === 1 ? 2 : 3);
      expect(edges.size).toBe(tier === 1 ? 0 : 2);
      // Tier 2 has puzzles with and without a sticker on another day.
      expect(otherDay.size).toBe(tier === 2 ? 2 : 0);
      expect([...seen].sort()).toEqual(tier === 1 ? ["today", "tomorrow", "yesterday"] : ["other", "today", "tomorrow", "yesterday"]);
      if (tier === 3) {
        expect([...clues].sort()).toEqual([-1, 1]);
        // "Today is the middle sticker" does not work as a shortcut.
        expect(middleWins).toBeLessThan(160);
      }
    }
  });

  it("moves today around from the very first puzzles", () => {
    for (const tier of [1, 2, 3]) {
      const today = new Set(
        Array.from({ length: 8 }, (_, i) => {
          const q = activity.generateQuestion(tier, i + 1);
          return tier === 3 ? q.correctId!.split(",")[0] : String((q["payload"] as Payload).ring);
        }),
      );
      expect(today.size, `tier ${String(tier)}`).toBeGreaterThanOrEqual(4);
    }
  });

  it("speaks English and French with every word filled in", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/undefined|§|cal\.[uwse]|\{clue\}/);
        }
      }
    }
  });
});
