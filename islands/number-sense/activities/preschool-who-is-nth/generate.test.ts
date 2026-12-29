import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { answerFor, judgeRace, type Race, type RaceSlot } from "../../../../shared/world-games/racejudge";
import activity from "./index";

const roll = (tier: number, seed: number) => activity.generateQuestion(tier, seed);
const raceOf = (tier: number, seed: number): Race => roll(tier, seed)["payload"] as Race;

/** An independent reading: walk the swimmers starting at the flag. */
function read(race: Race, slot: RaceSlot): string {
  const fromFlag = race.swimmers.map((s, at) => ({ at, x: s.x })).sort((a, b) => (race.finish === "right" ? b.x - a.x : a.x - b.x));
  const place = fromFlag.findIndex((s) => s.at === slot.at) + 1;
  if (slot.ask === "front") return `n${String(fromFlag.slice(0, place - 1).length)}`;
  if (slot.ask === "behind") return `n${String(fromFlag.slice(place).length)}`;
  return place <= 5 ? `p${String(place)}` : "last";
}

const CARDS = ["p1", "p2", "p3", "p4", "p5", "last", "n0", "n1", "n2", "n3", "n4", "n5"];

describe("preschool-who-is-nth", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-who-is-nth" }).failures).toEqual([]);
  });

  it("judges every card in every box, and takes 'last' for the swimmer at the back", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 150; seed++) {
        const q = roll(tier, seed);
        const race = raceOf(tier, seed);
        const truth = race.slots.map((s) => read(race, s));
        expect(race.slots.map((s) => answerFor(race, s))).toEqual(truth);
        expect(judgeRace(race, truth)).toBe("right");
        expect(activity.validateAnswer(q, "right").correct).toBe(true);
        for (const [i, slot] of race.slots.entries()) {
          const atBack = slot.ask === "place" && read(race, { ...slot, ask: "behind" }) === "n0";
          for (const card of CARDS) {
            const verdict = judgeRace(race, truth.map((c, k) => (k === i ? card : c)));
            if (card === truth[i] || (atBack && card === "last")) {
              expect(verdict).toBe("right");
              continue;
            }
            expect(q["optionIds"]).toContain(verdict);
            expect(activity.validateAnswer(q, verdict).correct).toBe(false);
          }
        }
      }
    }
  });

  it("accepts both the number ribbon and 'last' for the final swimmer", () => {
    for (const [tier, final] of [[1, "p4"], [2, "p5"], [3, "p5"]] as const) {
      let met = 0;
      for (let seed = 1; seed <= 150; seed++) {
        const q = roll(tier, seed);
        const race = raceOf(tier, seed);
        const truth = race.slots.map((s) => read(race, s));
        for (const [i, slot] of race.slots.entries()) {
          if (slot.ask !== "place" || truth[i] !== final) continue;
          met++;
          expect(slot.accepts).toEqual([final, "last"]);
          for (const card of [final, "last"]) {
            const verdict = judgeRace(race, truth.map((c, k) => (k === i ? card : c)));
            expect(activity.validateAnswer(q, verdict).correct).toBe(true);
          }
        }
      }
      expect(met).toBeGreaterThan(0);
    }
  });

  it("puts the flag on either side from tier 2, a left flag among the first rounds", () => {
    for (const tier of [2, 3]) {
      expect(new Set([1, 2].map((seed) => raceOf(tier, seed).finish))).toEqual(new Set(["left", "right"]));
      const left = Array.from({ length: 200 }, (_, i) => raceOf(tier, i + 1).finish).filter((f) => f === "left").length;
      expect(left).toBeGreaterThan(60);
      expect(left).toBeLessThan(140);
    }
  });

  it("gets harder and asks both a place and an amount", () => {
    for (const [tier, count, places] of [[1, 4, 1], [2, 5, 2], [3, 5, 3]] as const) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const race = raceOf(tier, seed);
        expect(race.swimmers).toHaveLength(count);
        expect(new Set(race.swimmers.map((s) => s.x)).size).toBe(count);
        expect(race.lanes).toBe(tier === 3);
        if (tier === 1) expect(race.finish).toBe("right");
        const asked = race.slots.filter((s) => s.ask === "place");
        expect(asked).toHaveLength(places);
        expect(race.slots).toHaveLength(places + 1);
        for (const s of asked) seen.add(read(race, s));
        if (tier === 3) expect(asked.filter((s) => read(race, s) !== `p${String(s.at + 1)}`).length).toBeGreaterThanOrEqual(2);
      }
      expect(seen.size).toBe(count);
      expect(seen.has("last")).toBe(false); // no swimmer is ever past 5th
    }
  });

  it("gives every box its own spoken question, place or amount", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        for (const [lang, place, amount] of [["en", /^What place/, /^How many/], ["fr", /^À quelle place/, /^Combien/]] as const) {
          const { presentation } = activity.toPresentation!(roll(tier, seed), lang);
          const { slots } = (presentation as unknown as { scene: { slots: { ask: string; say: string }[] } }).scene;
          for (const slot of slots) expect(slot.say).toMatch(slot.ask === "place" ? place : amount);
        }
      }
    }
  });

  it("writes every round in English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 30; seed++) {
        for (const lang of ["en", "fr"] as const) {
          const text = JSON.stringify(activity.toPresentation!(roll(tier, seed), lang).presentation);
          expect(text).not.toMatch(/undefined|NaN|§|race\.[a-z]/);
        }
      }
    }
  });
});
