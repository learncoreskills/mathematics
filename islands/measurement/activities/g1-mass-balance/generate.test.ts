import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { sentenceSlip, type BalanceThing, type Tilt } from "../../../../shared/world-games/balancesay";
import activity from "./index";

type Question = ReturnType<typeof activity.generateQuestion>;
const read = (q: Question) => q["payload"] as { things: BalanceThing[]; tilt: Tilt; pinned?: string; rows: number };

/** Every sentence a child can build with the two things: one per row, two rows joined by `+`. */
function buildable(q: Question): string[] {
  const { things, pinned, rows } = read(q);
  const [a, b] = things.map((t) => t.id);
  const one = [
    [a!, b!],
    [b!, a!],
  ]
    .filter(([first]) => pinned === undefined || first === pinned)
    .flatMap(([x, y]) => ["h", "l", "e"].map((w) => `${x!}.${w}.${y!}`));
  return rows === 2 ? one.flatMap((x) => one.map((y) => `${x}+${y}`)) : one;
}

/** The sentences the balance makes true, worked out from the pans alone. */
function truths(q: Question): string[] {
  const { things, tilt } = read(q);
  const [a, b] = things.map((t) => t.id);
  if (tilt === "level") return [`${a!}.e.${b!}`, `${b!}.e.${a!}`];
  const [heavy, light] = tilt === "left" ? [a!, b!] : [b!, a!];
  return [`${heavy}.h.${light}`, `${light}.l.${heavy}`];
}

describe("g1-mass-balance", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "g1-mass-balance" }).failures).toEqual([]);
  });

  it("accepts exactly the sentences the balance shows", () => {
    for (const tier of [1, 2, 3]) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 60; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { things, tilt, pinned, rows } = read(q);
        seen.add(tilt);
        const good = truths(q);
        const right = buildable(q).filter((id) => activity.validateAnswer(q, id).correct);
        // Only one of the right answers is listed as an option.
        expect((q["optionIds"] as string[]).filter((id) => right.includes(id))).toEqual([q.correctId]);
        if (tier === 3) {
          expect(rows).toBe(2);
          expect(right.sort()).toEqual([`${good[0]!}+${good[1]!}`, `${good[1]!}+${good[0]!}`].sort());
        } else {
          expect(rows).toBe(1);
          expect(right.sort()).toEqual(good.filter((s) => pinned === undefined || s.startsWith(`${pinned}.`)).sort());
        }
        expect(right.length).toBeGreaterThan(0);
        expect(right).toContain(q.correctId);
        expect(pinned === undefined).toBe(tier === 3);
        // With the first thing given, only one sentence is right.
        if (tier !== 3) expect(right).toHaveLength(1);
        if (tier === 1) expect(things.map((t) => t.size)).toEqual(["mid", "mid"]);
        else expect(things.map((t) => t.size).sort()).toEqual(["big", "small"]);
      }
      expect([...seen].sort()).toEqual(["left", "level", "right"]);
    }
  });

  it("sometimes sends the small drawing down and sometimes the big one", () => {
    for (const tier of [2, 3]) {
      const heavy = new Set<string>();
      for (let seed = 1; seed <= 60; seed++) {
        const { things, tilt } = read(activity.generateQuestion(tier, seed));
        if (tilt !== "level") heavy.add(things[tilt === "left" ? 0 : 1]!.size);
      }
      expect([...heavy].sort()).toEqual(["big", "small"]);
    }
  });

  it("shows French cards and French sentences that start with a capital", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const { presentation } = activity.toPresentation!(q, "fr");
        const { scene, options } = presentation as unknown as {
          scene: { things: BalanceThing[]; phrases: Record<string, string> };
          options: { label: string }[];
        };
        for (const t of scene.things) {
          expect(t.name).toMatch(/^(le |la |l')/);
          expect(t.start).toMatch(/^(Le |La |L')/);
        }
        expect(scene.phrases["e"]).toBe("équilibre");
        for (const { label } of options) expect(label).toMatch(/^(Le |La |L')/);
      }
    }
  });

  it("names what a false sentence gets wrong", () => {
    expect(sentenceSlip("apple.h.pear", "apple", "left")).toBeNull();
    expect(sentenceSlip("apple.l.pear", "apple", "left")).toBe("swap");
    expect(sentenceSlip("pear.h.apple", "apple", "left")).toBe("swap");
    expect(sentenceSlip("apple.e.pear", "apple", "right")).toBe("level");
    expect(sentenceSlip("apple.h.pear", "apple", "level")).toBe("tilt");
  });

  it("speaks French with the right agreement", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const fr = JSON.stringify(activity.toPresentation!(activity.generateQuestion(2, seed), "fr").presentation);
      expect(fr).not.toContain("undefined");
      expect(fr).not.toContain("§");
      if (/la (pomme|poire|cloche|clé|tasse)/.test(fr)) expect(fr).toContain("plus lourde que");
    }
  });
});
