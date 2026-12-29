import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { explainTape, rewindTag } from "../../../../shared/world-games/rewind";
import activity from "./index";

describe("abb-clap-stomp", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "abb-clap-stomp" }).failures).toEqual([]);
  });

  it("accepts its own correct answer and refuses a wrong one", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { correctAnswer } = activity.toPresentation!(q, "en");
        expect(activity.validateAnswer(q, correctAnswer).correct).toBe(true);
        expect(activity.validateAnswer(q, "not-an-answer").correct).toBe(false);
      }
    }
  });

  it("the answer mends the tape both ways with a round of three, and only that answer is right", () => {
    const seen = new Set<string>();
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const scene = activity.toPresentation!(q, "en").presentation.scene as unknown as {
          game: string;
          row: string[];
          pads: { id: string }[];
          bars: number[];
          captions: boolean;
        };
        expect(scene.game).toBe("rewind");
        const { row } = scene;
        const before = row.findIndex((id) => id !== "");
        const kept = row.filter((id) => id !== "");
        const after = row.length - before - kept.length;
        // The piece is whole (no torn beat inside it) and the torn beats grow with the tier.
        expect(row.slice(before, before + kept.length).every((id) => id !== "")).toBe(true);
        expect(before).toBe(tier);
        expect(after).toBeGreaterThanOrEqual(2);
        expect(kept.length).toBeGreaterThanOrEqual(7);
        expect(scene.pads.length).toBe(tier + 1);
        expect(scene.captions).toBe(tier === 1);
        expect(scene.bars.length > 0).toBe(tier === 1);

        const { correctAnswer } = activity.toPresentation!(q, "en");
        const answer = (correctAnswer as string).split(",");
        expect(answer.length).toBe(before + after);
        const tape = [...answer.slice(0, before), ...kept, ...answer.slice(before)];
        // Every beat is the beat three places before it: a round of three, found by the piece and carried both ways.
        tape.forEach((id, i) => {
          if (i >= 3) expect(id).toBe(tape[i - 3]);
        });
        const round = new Set(tape.slice(0, 3)).size;
        expect(round === 2 || round === 3).toBe(true);
        if (tier === 1) expect(round).toBe(2);
        seen.add(`${tier}:${round}`);
        // Only that round explains the piece, so the torn beats are never a guess.
        const ways = explainTape(kept, before, tape.length);
        expect(ways.length).toBeGreaterThan(0);
        for (const w of ways) expect(w).toEqual(tape);

        expect(activity.validateAnswer(q, answer.join(",")).correct).toBe(true);
        // Copying the first beat backwards, or the last beat forwards, is wrong.
        const slipLeft = [...Array<string>(before).fill(kept[0]!), ...answer.slice(before)];
        const slipRight = [...answer.slice(0, before), ...Array<string>(after).fill(kept[kept.length - 1]!)];
        for (const wrong of [slipLeft, slipRight]) {
          if (wrong.join(",") !== answer.join(",")) expect(activity.validateAnswer(q, wrong.join(",")).correct).toBe(false);
        }
        // Right going forward but wrong going back is wrong too.
        const flipped = [...answer];
        const other = scene.pads.map((p) => p.id).find((id) => id !== answer[before - 1]);
        flipped[before - 1] = other!;
        expect(activity.validateAnswer(q, flipped.join(",")).correct).toBe(false);
        expect(rewindTag(kept, before, answer, flipped)).toBeDefined();
      }
    }
    // Both kinds of round show up from tier 2.
    expect(seen.has("2:2") && seen.has("2:3") && seen.has("3:2") && seen.has("3:3")).toBe(true);
  });

  it("tells the two sides of a wrong answer apart", () => {
    const shown = ["a", "b", "b", "a", "b", "b", "a"];
    const correct = ["b", "b", "a", "b"];
    expect(rewindTag(shown, 2, correct, correct)).toBeUndefined();
    expect(rewindTag(shown, 2, correct, ["a", "b", "a", "b"])).toBe("left");
    expect(rewindTag(shown, 2, correct, ["b", "b", "b", "a"])).toBe("right");
    expect(rewindTag(shown, 2, correct, ["b", "b", "a", "a"])).toBe("repeat");
    expect(rewindTag(shown, 2, correct, ["a", "a", "b", "b"])).toBe("both");
    expect(rewindTag(shown, 2, correct, ["z", "b", "a", "b"])).toBe("other");
  });

  it("speaks English and French and rolls new numbers for new seeds", () => {
    const shown = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = activity.generateQuestion(1, seed);
      const { presentation } = activity.toPresentation!(q, "en");
      shown.add(JSON.stringify(presentation));
      const fr = activity.toPresentation!(q, "fr").presentation;
      expect(JSON.stringify(fr)).not.toContain("undefined");
    }
    expect(shown.size).toBeGreaterThan(1);
  });
});
