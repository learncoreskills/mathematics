import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { judgeRun, RUN_SIZE, type RunCard, type Square } from "../../../../shared/world-games/roborun.js";
import activity from "./index";

type Run = { start: Square; heading: number; dots: boolean; cards: RunCard[] };

// A second, independent way to follow the cards: rows count downwards, so "up" is y - 1.
function follow({ start, heading, cards }: Run): { end: Square; onBoard: boolean } {
  const looks = ["up", "right", "down", "left"];
  let [x, y] = start;
  let look = looks[heading]!;
  let onBoard = true;
  for (const card of cards) {
    if (card.kind !== "forward") {
      look = looks[(looks.indexOf(look) + (card.kind === "right" ? 1 : 3)) % 4]!;
      continue;
    }
    for (let i = 0; i < card.n; i++) {
      if (look === "up") y--;
      else if (look === "down") y++;
      else if (look === "left") x--;
      else x++;
      onBoard &&= x >= 0 && y >= 0 && x < RUN_SIZE && y < RUN_SIZE;
    }
  }
  return { end: [x, y], onBoard };
}

const roll = (tier: number, seed: number): Run => activity.generateQuestion(tier, seed)["payload"] as Run;

describe("robot-grid-moves", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "robot-grid-moves" }).failures).toEqual([]);
  });

  it("keeps every route on the board and accepts only the square where it ends", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const run = roll(tier, seed);
        const { end, onBoard } = follow(run);
        expect(onBoard).toBe(true);
        expect(end).not.toEqual(run.start);
        for (let x = 0; x < RUN_SIZE; x++) {
          for (let y = 0; y < RUN_SIZE; y++) {
            const verdict = judgeRun(run.start, run.heading, run.cards, [x, y]);
            expect(verdict === "right").toBe(x === end[0] && y === end[1]);
          }
        }
      }
    }
  });

  it("gets harder by tier and uses left, right and every start direction", () => {
    for (const [tier, turnCount, headings] of [[1, 1, [0]], [2, 1, [1, 2, 3]], [3, 2, [0, 1, 2, 3]]] as const) {
      const sides = new Set<string>();
      const looks = new Set<number>();
      const ends = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const run = roll(tier, seed);
        const turns = run.cards.filter((c) => c.kind !== "forward");
        expect(turns.length).toBe(turnCount);
        expect(run.cards.length).toBe(turnCount * 2 + 1);
        expect(run.dots).toBe(tier === 1);
        for (const t of turns) sides.add(t.kind);
        looks.add(run.heading);
        ends.add(follow(run).end.join(","));
      }
      expect([...sides].sort()).toEqual(["left", "right"]);
      expect([...looks].sort()).toEqual([...headings]);
      expect(ends.size).toBeGreaterThan(10);
    }
  });

  it("names the usual slips", () => {
    // Robot at B5 looking up: forward 2, turn right, forward 1 ends at C3.
    const cards: RunCard[] = [{ kind: "forward", n: 2 }, { kind: "right", n: 0 }, { kind: "forward", n: 1 }];
    const at = (x: number, y: number): string => judgeRun([1, 4], 0, cards, [x, y]);
    expect(at(2, 2)).toBe("right");
    expect(at(0, 2)).toBe("turnway");
    expect(at(1, 1)).toBe("noturn");
    expect(at(1, 2)).toBe("early");
    expect(at(3, 2)).toBe("count");
    expect(at(4, 0)).toBe("other");
  });

  it("speaks English and French", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = activity.generateQuestion(1, seed);
      for (const lang of ["en", "fr"] as const) {
        const shown = JSON.stringify(activity.toPresentation!(q, lang).presentation);
        expect(shown).not.toContain("undefined");
        expect(shown).not.toContain("§");
      }
    }
  });
});
