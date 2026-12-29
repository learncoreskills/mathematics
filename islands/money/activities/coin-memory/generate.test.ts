import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import type { Money } from "../../../../shared/world-games/coinShop";
import activity from "./index";

type Payload = { coins: Money[]; tags: Money[]; sketch: boolean };

describe("coin-memory", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "coin-memory" }).failures).toEqual([]);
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

  it("gives every coin and note exactly one matching price picture, with a note in play", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { coins, tags, sketch } = q["payload"] as Payload;
        const look = (m: Money): string => JSON.stringify([m.kind, sketch ? "" : m.colour, m.big, m.kind === "coin" ? m.edge : "", m.emblem]);
        expect(sketch).toBe(tier === 3);
        expect(coins).toHaveLength(tier + 2);
        expect(coins.some((m) => m.kind === "note")).toBe(true);
        for (const money of coins) expect(tags.filter((t) => look(t) === look(money)).map((t) => t.id)).toEqual([money.id]);
        expect(q.correctId).toBe(coins.map((m) => m.id).sort().join("+"));
        for (const money of coins) {
          for (const t of tags) if (t.id !== money.id) expect(activity.validateAnswer(q, `${money.id}~${t.id}`).correct).toBe(false);
        }
      }
    }
  });

  it("speaks English and French and deals new cards for new seeds", () => {
    const shown = new Set<string>();
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const en = activity.toPresentation!(q, "en").presentation;
        shown.add(JSON.stringify(en));
        expect(JSON.stringify(activity.toPresentation!(q, "fr").presentation)).not.toContain("undefined");
      }
    }
    expect(shown.size).toBeGreaterThan(60);
  });
});
