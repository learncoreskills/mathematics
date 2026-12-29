import { describe, expect, it } from "vitest";

import { catalogueSlice, sliceActivities, type CatalogueSkill, type PlayableActivity } from "./headlessCatalogue.js";

const activity = (tiers: number[], extra: object = {}): PlayableActivity => ({
  manifest: { tiers },
  generateQuestion: (tier: number, seed: number) => ({ correctId: `${tier}`, optionIds: ["a", `${tier}`, "a"], promptKey: "q", vars: { seed }, ...extra }),
});
const built = (id: string, order: number) => ({ activity: id, order, status: "built" });
const skills: CatalogueSkill[] = [
  { id: "G2-DAT-1", topic: "DAT", prerequisites: ["G1-DAT-9"], activities: [built("b", 2), built("a", 1), { activity: "later", status: "planned" }] },
  { id: "G2-DAT-2", topic: "DAT", prerequisites: ["G2-DAT-1"], activities: [built("five", 1)] },
  { id: "G2-DAT-3", topic: "DAT", activities: [{ activity: "later", status: "planned" }] },
  { id: "G2-GEO-1", topic: "GEO", activities: [built("geo", 1)] },
];
const loaded = new Map([["a", activity([1, 2])], ["b", activity([1, 2])], ["five", activity([1, 2, 3, 4, 5])]]);

describe("catalogue slices (093)", () => {
  it("lists only the built activities of the topic", () => {
    expect(sliceActivities(skills, "dat")).toEqual(["a", "b", "five"]);
  });

  it("makes one simulator skill per built catalogue skill, keeping prerequisites inside the slice", () => {
    const slice = catalogueSlice("dat", "G2", skills, loaded);
    expect(slice).toMatchObject({ id: "dat:G2", competencyId: "dat", grade: 2 });
    expect(slice.skills.map((s) => [s.id, s.prereqs, s.tiers])).toEqual([["G2-DAT-1", [], 2], ["G2-DAT-2", ["G2-DAT-1"], 3]]);
  });

  it("takes turns between a skill's activities and offers each choice once", () => {
    const [first] = catalogueSlice("dat", "G2", skills, loaded).skills;
    expect(first!.generate(1, 2).key).toMatch(/^a\|/);
    expect(first!.generate(1, 3).key).toMatch(/^b\|/);
    expect(first!.generate(1, 3)).toEqual(first!.generate(1, 3));
    expect(first!.generate(1, 3).options).toEqual(["a", "1"]);
  });

  it("spreads more than three tiers over easiest, middle and hardest", () => {
    const five = catalogueSlice("dat", "G2", skills, loaded).skills[1]!;
    expect([1, 2, 3].map((t) => five.generate(t, 1).correctId)).toEqual(["1", "3", "5"]);
  });

  it("lists a typed answer as a choice, but leaves a missing picked answer to be reported", () => {
    const typed = new Map([...loaded, ["five", activity([1], { correctId: "12", optionIds: ["9"], rule: { kind: "num" } })]]);
    const picked = new Map([...loaded, ["five", activity([1], { correctId: "12", optionIds: ["9"] })]]);
    expect(catalogueSlice("dat", "G2", skills, typed).skills[1]!.generate(1, 1).options).toEqual(["9", "12"]);
    expect(catalogueSlice("dat", "G2", skills, picked).skills[1]!.generate(1, 1).options).toEqual(["9"]);
  });

  it("lets a child shade every slice of a two-slice pizza", () => {
    const pizza = new Map([...loaded, ["five", activity([1], { game: "pizza-chef", correctId: "1", optionIds: ["1"], payload: { d: 2 } })]]);
    expect(catalogueSlice("dat", "G2", skills, pizza).skills[1]!.generate(1, 1).options).toEqual(["1", "2"]);
  });

  it("says what is wrong when a slice cannot be built", () => {
    expect(() => catalogueSlice("dat", "G9", skills, loaded)).toThrow(/unknown grade/);
    expect(() => catalogueSlice("nope", "G2", skills, loaded)).toThrow(/unknown slice world/);
    expect(() => catalogueSlice("geo", "G2", skills, loaded)).toThrow(/"geo" was not loaded/);
  });
});
