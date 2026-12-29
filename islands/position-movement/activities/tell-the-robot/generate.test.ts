import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeNote, solveNote, turnsIn, type Garden, type Move } from "../../../../shared/world-games/notedrive.js";
import activity from "./index";

type Roll = Garden & { live: boolean };

const roll = (tier: number, seed: number): Roll => activity.generateQuestion(tier, seed)["payload"] as Roll;
const moves = (text: string): Move[] => [...text] as Move[];

// A second, independent way to follow a note: rows count downwards, so "up" is y - 1.
function arrives(g: Garden, note: readonly Move[]): boolean {
  const looks = ["up", "right", "down", "left"];
  let [x, y] = g.start;
  let look = looks[g.heading]!;
  for (const m of note) {
    if (m !== "F") {
      look = looks[(looks.indexOf(look) + (m === "R" ? 1 : 3)) % 4]!;
      continue;
    }
    if (look === "up") y--;
    else if (look === "down") y++;
    else if (look === "left") x--;
    else x++;
    if (x < 0 || y < 0 || x > 4 || y > 4 || g.rocks.some((r) => r[0] === x && r[1] === y)) return false;
  }
  return x === g.goal[0] && y === g.goal[1];
}

describe("tell-the-robot", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "tell-the-robot" }).failures).toEqual([]);
  });

  it("every garden can be solved, with the tier's turns, left and right, and its start directions", () => {
    for (const [tier, turnCount, headings] of [[1, 1, [0]], [2, 1, [1, 2, 3]], [3, 2, [0, 1, 2, 3]]] as const) {
      const sides = new Set<string>();
      const looks = new Set<number>();
      for (let seed = 1; seed <= 150; seed++) {
        const g = roll(tier, seed);
        const best = solveNote(g)!;
        expect(arrives(g, best)).toBe(true);
        expect(judgeNote(g, best)).toBe("right");
        expect(turnsIn(best)).toBe(turnCount);
        expect(g.live).toBe(tier === 1);
        expect(g.rocks.length).toBe(tier === 3 ? 3 : 0);
        looks.add(g.heading);
        for (const m of best) if (m !== "F") sides.add(m);
        // Walking straight on never gets there.
        for (let n = 0; n <= 5; n++) expect(judgeNote(g, Array<Move>(n).fill("F"))).not.toBe("right");
      }
      expect([...sides].sort()).toEqual(["L", "R"]);
      expect([...looks].sort()).toEqual([...headings]);
    }
  });

  it("accepts any note that ends on Teddy and names the usual slips", () => {
    // Robot at the bottom left looking up; Teddy two squares up and one to the right.
    const g: Garden = { start: [0, 4], heading: 0, goal: [1, 2], rocks: [] };
    expect(judgeNote(g, moves("FFRF"))).toBe("right");
    expect(judgeNote(g, moves("RFLFF"))).toBe("right");
    expect(judgeNote(g, moves("FFLF"))).toBe("bump");
    expect(judgeNote(g, moves("FF"))).toBe("noturn");
    expect(judgeNote({ ...g, start: [2, 4], goal: [3, 2] }, moves("FFLF"))).toBe("turnway");
    expect(judgeNote(g, moves("FFRFF"))).toBe("passed");
    expect(judgeNote(g, moves("FFR"))).toBe("short");
    expect(judgeNote(g, moves("FRF"))).toBe("other");
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 10; seed++) {
        const q = activity.generateQuestion(tier, seed);
        for (const lang of ["en", "fr"] as const) {
          const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
          expect(shown).not.toContain("undefined");
          expect(shown).not.toContain("§");
        }
      }
    }
  });
});
