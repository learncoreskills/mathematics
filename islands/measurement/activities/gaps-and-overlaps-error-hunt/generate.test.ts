import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { CLIP_STEPS, judgeRow, slide } from "../../../../shared/world-games/mindgap.js";
import activity from "./index";

type Payload = { len: number; board: number; clips: number[]; guides: number };

const TIERS = [1, 2, 3];
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

function read(tier: number, seed: number) {
  const q = activity.generateQuestion(tier, seed);
  return { q, p: q["payload"] as Payload };
}

/** How far from touching each join is. */
const flaws = (clips: number[]): number[] => clips.slice(1).map((at, i) => at - clips[i]! - CLIP_STEPS).filter((d) => d !== 0);
const good = (len: number): number[] => Array.from({ length: len }, (_, i) => i * CLIP_STEPS);

describe("gaps-and-overlaps-error-hunt", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "gaps-and-overlaps-error-hunt" }).failures).toEqual([]);
  });

  it("shows a badly laid row that ends near the thing's end", () => {
    for (const tier of TIERS) {
      for (const seed of SEEDS) {
        const { q, p } = read(tier, seed);
        expect(p.clips[0]).toBe(0);
        expect(Math.abs(p.clips[p.clips.length - 1]! + CLIP_STEPS - p.len * CLIP_STEPS)).toBeLessThanOrEqual(2);
        expect(flaws(p.clips).length).toBeGreaterThanOrEqual(1);
        for (let tag = 1; tag <= 10; tag++) {
          expect(activity.validateAnswer(q, judgeRow(p.clips, p.len, tag)).correct).toBe(false);
        }
      }
    }
  });

  it("is right only once the row is mended and tagged with its true length", () => {
    for (const tier of TIERS) {
      for (const seed of SEEDS) {
        const { q, p } = read(tier, seed);
        let row = [...p.clips];
        for (let i = 1; i < row.length; i++) row = slide(row, i, row[i - 1]! + CLIP_STEPS - row[i]!, p.board);
        while (row.length < p.len) row.push(row.length * CLIP_STEPS);
        row = row.slice(0, p.len);
        expect(row).toEqual(good(p.len));
        expect(activity.validateAnswer(q, judgeRow(row, p.len, p.len)).correct).toBe(true);
        expect(activity.validateAnswer(q, judgeRow(row, p.len, p.len + 1)).correct).toBe(false);
        expect(judgeRow(row.slice(0, -1), p.len, p.len)).toBe("short");
        expect(judgeRow([...row, p.len * CLIP_STEPS], p.len, p.len)).toBe("past");
      }
    }
  });

  it("needs a clip added, taken off or only slid, with gaps and overlaps in every tier", () => {
    for (const tier of TIERS) {
      const changes = new Set<number>();
      const signs = new Set<number>();
      for (const seed of SEEDS) {
        const { p } = read(tier, seed);
        changes.add(p.len - p.clips.length);
        for (const d of flaws(p.clips)) signs.add(Math.sign(d));
      }
      expect([...changes].sort()).toEqual([-1, 0, 1]);
      expect([...signs].sort()).toEqual([-1, 1]);
    }
  });

  it("does not let the starting clip count stand in for the answer", () => {
    for (const tier of TIERS) {
      const changes = SEEDS.map((seed) => {
        const { q, p } = read(tier, seed);
        return Number(q.correctId) - p.clips.length;
      });
      const share = (by: number): number => changes.filter((c) => c === by).length / changes.length;
      expect(share(0)).toBeLessThan(0.25);
      expect(share(1)).toBeGreaterThan(0.3);
      expect(share(-1)).toBeGreaterThan(0.3);
    }
  });

  it("gets harder by tier", () => {
    for (const seed of SEEDS) {
      const one = read(1, seed).p;
      expect(flaws(one.clips)).toHaveLength(1);
      expect(one.guides).toBe(2);
      const two = read(2, seed).p;
      expect(flaws(two.clips)).toHaveLength(2);
      expect(new Set(flaws(two.clips).map(Math.sign)).size).toBe(1);
      const three = read(3, seed).p;
      expect(new Set(flaws(three.clips).map(Math.sign)).size).toBe(2);
      expect(three.guides).toBe(0);
    }
  });

  it("speaks English and French and varies the lengths", () => {
    for (const tier of TIERS) {
      const lengths = new Set<string>();
      for (const seed of SEEDS) {
        const q = activity.generateQuestion(tier, seed);
        lengths.add(q.correctId!);
        for (const lang of ["en", "fr"] as const) {
          const text = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(text).not.toContain("undefined");
          expect(text).not.toContain("§");
        }
      }
      expect(lengths.size).toBeGreaterThanOrEqual(3);
    }
  });
});
