import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { linesOf } from "../../../../shared/world-games/shapebingo";
import activity from "./index";

interface Payload {
  size: number;
  cells: { kind: string }[];
  free: number;
  line: number[];
  calls: string[];
}

describe("shape-bingo", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "shape-bingo" }).failures).toEqual([]);
  });

  it("stamps exactly the called shapes, finishing exactly one line on the last call", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      const named = new Set<string>();
      const freeKinds = new Set<string>();
      const counts = new Set<number>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { size, cells, free, line, calls } = q["payload"] as Payload;
        expect(cells).toHaveLength(size * size);
        expect(calls).toHaveLength(tier);
        const [stampText, nameText] = q.correctId!.split("|") as [string, string];
        const stamps = stampText.split("/").map((s) => s.split(".").map(Number));
        const stamped = new Set([free]);
        const full = (): number[][] => linesOf(size).filter((l) => l.every((i) => stamped.has(i)));
        calls.forEach((call, k) => {
          expect(full()).toEqual([]);
          expect(stamps[k]).toEqual(cells.flatMap((c, i) => (c.kind === call && i !== free ? [i] : [])));
          stamps[k]!.forEach((i) => stamped.add(i));
        });
        expect(full().map((l) => [...l].sort((a, b) => a - b))).toEqual([line]);
        expect(nameText.split(".")).toEqual(line.map((i) => cells[i]!.kind));
        nameText.split(".").forEach((n) => named.add(n));
        freeKinds.add(cells[free]!.kind);
        counts.add(stamps.flat().length);
        expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);
        expect(activity.validateAnswer(q, "missed").correct).toBe(false);
      }
      expect([...named].sort()).toEqual(["circle", "square", "triangle"]);
      expect(freeKinds.size).toBe(3);
      expect(counts.size).toBeGreaterThan(1);
    }
  });

  it("speaks French with nothing missing", () => {
    for (let tier = 1; tier <= 3; tier++) {
      const fr = activity.toPresentation!(activity.generateQuestion(tier, 7), "fr").presentation;
      expect(JSON.stringify(fr)).not.toMatch(/undefined|§/);
    }
  });
});
