import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import activity from "./index";

describe("clap-stomp-copy", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "clap-stomp-copy" }).failures).toEqual([]);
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

  it("the answer continues an A B A B beat, and only that answer is right", () => {
    for (const tier of activity.manifest.tiers as number[]) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const scene = activity.toPresentation!(q, "en").presentation.scene as unknown as {
          game: string;
          shown: { id: string }[];
          pads: { id: string }[];
          slots: number;
        };
        expect(scene.game).toBe("echo");
        const { shown, slots } = scene;
        expect(shown.length).toBeGreaterThanOrEqual(4);
        shown.forEach((b, i) => expect(b.id).toBe(shown[i % 2]!.id));
        expect(shown[0]!.id).not.toBe(shown[1]!.id);
        const expected = Array.from({ length: slots }, (_, i) => shown[(shown.length + i) % 2]!.id).join(",");
        expect(activity.validateAnswer(q, expected).correct).toBe(true);
        // Tier 1 has two pads, later tiers a third that is not in the beat; every pad is a different picture.
        expect(scene.pads.length).toBe(tier === 1 ? 2 : 3);
        expect(new Set(scene.pads.map((p) => p.id)).size).toBe(scene.pads.length);
        expect(slots).toBe(tier + 1);
        // The other turn order, or one sound over and over, is wrong.
        const swapped = Array.from({ length: slots }, (_, i) => shown[(shown.length + i + 1) % 2]!.id).join(",");
        expect(activity.validateAnswer(q, swapped).correct).toBe(false);
        expect(activity.validateAnswer(q, Array(slots).fill(shown[0]!.id).join(",")).correct).toBe(false);
      }
    }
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
