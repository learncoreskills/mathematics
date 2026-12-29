import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { fitsHoop, inHoop, judgeLasso, LASSO_SPOTS, type Spot } from "../../../../shared/world-games/hooplasso";
import activity from "./index";

type Tokens = Parameters<typeof judgeLasso>[0];
type Hoops = Parameters<typeof judgeLasso>[1];
interface Scene {
  tokens: Tokens;
  hoops: Hoops;
}

const roll = (tier: number, seed: number): Scene => {
  const q = activity.generateQuestion(tier, seed);
  return (activity.toPresentation!(q, "en").presentation as unknown as { scene: Scene }).scene;
};

const spotsThatFit = ({ tokens, hoops }: Scene, i: number): Spot[] => LASSO_SPOTS.filter((s) => tokens.every((t) => inHoop(t, s) === fitsHoop(t, hoops[i]!)));

describe("venn-hoops-sort", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "venn-hoops-sort" }).failures).toEqual([]);
  });

  it("has one spot for each hoop, with tokens in the middle, in each hoop alone and outside", () => {
    for (const tier of [1, 2, 3]) {
      const answers = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const scene = roll(tier, seed);
        const { tokens, hoops } = scene;
        const at = [0, 1].map((i) => {
          const fits = spotsThatFit(scene, i);
          expect(fits).toHaveLength(1);
          expect(hoops[i]!.start).not.toEqual(fits[0]);
          return fits[0]!;
        });
        answers.add(JSON.stringify(at));
        const parts = new Set(tokens.map((t) => hoops.map((h) => (fitsHoop(t, h) ? "y" : "n")).join("")));
        expect([...parts].sort()).toEqual(["nn", "ny", "yn", "yy"]);
        expect(new Set(tokens.map((t) => `${t.col},${t.row}`)).size).toBe(tokens.length);
        expect(judgeLasso(tokens, hoops, at)).toBe("right");
        expect(judgeLasso(tokens, hoops, hoops.map((h) => h.start))).not.toBe("right");
        // Swapping the two hoops is not an answer.
        expect(judgeLasso(tokens, hoops, [at[1]!, at[0]!])).not.toBe("right");
      }
      expect(answers.size).toBeGreaterThan(20);
    }
  });

  it("has a smaller, fuller middle with near misses beside it from tier 2", () => {
    for (const tier of [2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const scene = roll(tier, seed);
        const at = [0, 1].map((i) => spotsThatFit(scene, i)[0]!);
        const middle = Array.from({ length: 30 }, (_, n) => ({ col: n % 6, row: Math.floor(n / 6) })).filter((s) => at.every((a) => inHoop(s, a)));
        expect(middle.length).toBeGreaterThanOrEqual(2);
        expect(middle.length).toBeLessThanOrEqual(4);
        const { tokens, hoops } = scene;
        expect(tokens.filter((t) => hoops.every((h) => fitsHoop(t, h))).length).toBeGreaterThanOrEqual(2);
        for (const i of [0, 1]) {
          const near = tokens.filter(
            (t) => fitsHoop(t, hoops[i]!) && !fitsHoop(t, hoops[1 - i]!) && middle.some((m) => Math.abs(m.col - t.col) <= 1 && Math.abs(m.row - t.row) <= 1),
          );
          expect(near.length).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });

  it("lays out each tier on its own, so a remembered position does not carry over", () => {
    const places = (s: Scene) => s.tokens.map((t) => `${t.col},${t.row}`).sort().join(" ");
    const layouts = [1, 2, 3].map((tier) => Array.from({ length: 200 }, (_, n) => roll(tier, n + 1)));
    const seen = layouts.map((scenes) => new Set(scenes.map(places)));
    for (const [a, b] of [[0, 1], [0, 2], [1, 2]] as const) {
      expect([...seen[a]!].filter((p) => seen[b]!.has(p))).toEqual([]);
      const spots = (s: Scene) => JSON.stringify([0, 1].map((i) => spotsThatFit(s, i)[0]));
      expect(layouts[a]!.filter((s, n) => spots(s) === spots(layouts[b]![n]!)).length).toBeLessThan(20);
    }
    for (const tierPlaces of seen) expect(tierPlaces.size).toBeGreaterThan(190);
  });

  it("gets harder: two fixed properties, then distracting ones, then a not sign", () => {
    const traits = [new Set<string>(), new Set<string>(), new Set<string>()];
    for (let seed = 1; seed <= 200; seed++) {
      for (const tier of [1, 2, 3]) {
        const { tokens, hoops } = roll(tier, seed);
        for (const h of hoops) traits[tier - 1]!.add(h.trait);
        expect(new Set(hoops.map((h) => h.trait)).size).toBe(2);
        expect(hoops.filter((h) => h.not)).toHaveLength(tier === 3 ? 1 : 0);
        if (tier === 1) expect(tokens.every((t) => t.stripes === "plain" && t.size === "big")).toBe(true);
      }
    }
    expect([...traits[0]!].sort()).toEqual(["colour", "shape"]);
    expect(traits[1]!.size).toBe(4);
    expect(traits[2]!.size).toBe(4);
  });
});
