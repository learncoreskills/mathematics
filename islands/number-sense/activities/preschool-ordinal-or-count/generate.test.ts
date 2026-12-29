import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeSigns, type DuckPhoto, type Sign, type SignRule } from "../../../../shared/world-games/ducksigns";
import activity from "./index";

type Round = SignRule & { photos: DuckPhoto[] };

/** An independent reading of a photo: walk the line from the flag. */
function read(photo: DuckPhoto, rule: SignRule): Sign {
  const line = Array.from({ length: rule.count }, (_, i) => photo.hats.includes(i + 1));
  if (photo.flag === "right") line.reverse();
  const hats = line.filter(Boolean).length;
  if (hats === 1 && line[rule.place - 1] === true) return "place";
  return hats === rule.many ? "amount" : "none";
}

const rounds = (tier: number): Round[] => Array.from({ length: 150 }, (_, i) => activity.generateQuestion(tier, i + 1)["payload"] as Round);

describe("preschool-ordinal-or-count", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-ordinal-or-count" }).failures).toEqual([]);
  });

  it("is right only when every photo is on its own sign", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const round = q["payload"] as Round;
        const truth = round.photos.map((p) => read(p, round));
        expect(judgeSigns(round.photos, round, truth)).toBe("right");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        for (const [i, sign] of truth.entries()) {
          for (const other of (["place", "amount", "none"] as const).filter((s) => s !== sign)) {
            const verdict = judgeSigns(round.photos, round, truth.map((s, k) => (k === i ? other : s)));
            expect(q["optionIds"]).toContain(verdict);
            expect(activity.validateAnswer(q, verdict).correct).toBe(false);
          }
        }
      }
    }
  });

  it("puts every sign to use, keeps photos distinct and gets harder", () => {
    for (const [tier, count, size] of [[1, 5, 4], [2, 6, 5], [3, 8, 6]] as const) {
      const places = new Set<string>();
      for (const round of rounds(tier) as (Round & { last: boolean })[]) {
        places.add(round.last ? "last" : String(round.place));
        expect(round.count).toBe(count);
        expect(round.photos).toHaveLength(size);
        expect(new Set(round.photos.map((p) => `${p.flag}${p.hats.join("")}`)).size).toBe(size);
        const truth = round.photos.map((p) => read(p, round));
        expect(truth.filter((s) => s === "place")).toHaveLength(1);
        expect(truth.filter((s) => s === "amount")).toHaveLength(1);
        expect(round.many).toBeGreaterThanOrEqual(2);
        expect(round.many).toBeLessThanOrEqual(5);
        for (const p of round.photos) for (const h of p.hats) expect(h >= 1 && h <= count).toBe(true);
        if (tier === 1 && !round.last && round.place >= 2) expect(round.many).toBe(round.place);
        if (tier === 3) {
          expect(round.many).not.toBe(round.place);
          // Never the middle of the line, and ignoring a flag's side changes at least one answer.
          expect(round.place * 2).not.toBe(count + 1);
          expect(round.photos.some((p, i) => read({ ...p, flag: p.flag === "left" ? "right" : "left" }, round) !== truth[i])).toBe(true);
          expect(round.photos.some((p, i) => p.flag === "right" && read({ ...p, flag: "left" }, round) !== truth[i])).toBe(true);
        } else {
          expect(new Set(round.photos.map((p) => p.flag)).size).toBe(1);
        }
      }
      expect([...places].sort()).toEqual(["1", "2", "3", "4", "5", "last"]);
    }
  });

  it("opens on a variety of places", () => {
    const signs = [1, 2, 3].flatMap((tier) => [1, 2].map((seed) => (activity.generateQuestion(tier, seed)["payload"] as { signs: { place: string } }).signs.place));
    expect(new Set(signs).size).toBeGreaterThanOrEqual(3);
  });

  it("writes every round in English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const text = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(text).not.toMatch(/undefined|NaN|§|\{ord\}|\{n\}|ds\.[a-z]/);
        }
      }
    }
  });
});
