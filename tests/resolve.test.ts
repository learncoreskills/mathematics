/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";

import { catalogueData, type CatalogueData } from "../src/catalogue.js";
import { allCompetencies } from "../src/curriculum.js";
import { cardsOf, type ActivityCard } from "../src/cards.js";
import { discoveredActivities, findActivity } from "../src/discover.js";
import { assertValidActivitySet, catalogueOrder, GAMES_BASE_URL, overridesByActivity, resolveExercises, resolvePlugins } from "../src/resolve.js";

const strings = {
  en: import.meta.glob("../islands/*/activities/*/strings.en.json", { eager: true, import: "default" }),
  fr: import.meta.glob("../islands/*/activities/*/strings.fr.json", { eager: true, import: "default" }),
};
const found = cardsOf(discoveredActivities, strings);
const GAME = "chronia-station-clock-g2";
const order = catalogueOrder(catalogueData);

describe("resolvePlugins", () => {
  it("returns one plugin per activity that asks questions, in catalogue order", () => {
    const out = resolvePlugins(found, order);
    expect(out).toHaveLength(found.filter((c) => c.manifest.format !== "game").length);
    const plugin = out.find((p) => p.id === "mental-addition")!;
    const question = plugin.generateQuestion(1, 3);
    expect(question).toEqual(findActivity("mental-addition")!.activity!.generateQuestion(1, 3));
    expect(plugin.validateAnswer(question, plugin.toPresentation!(question, "en").correctAnswer).correct).toBe(true);
    const rank = new Map(order.map((id, i) => [id, i]));
    const ranks = out.map((p) => rank.get(p.id) ?? Number.MAX_SAFE_INTEGER);
    expect([...ranks].sort((a, b) => a - b)).toEqual(ranks);
  });

  it("ignores invalid activities and keeps unlisted ones last", () => {
    expect(cardsOf([{ folder: "x", id: "x", status: "invalid", problems: ["p"] }], { en: {}, fr: {} })).toEqual([]);
    const two = found.filter((c) => c.manifest.format !== "game").slice(0, 2).map((c) => c.manifest.id);
    const cards = found.filter((c) => two.includes(c.manifest.id));
    expect(resolvePlugins(cards, [two[1]!]).map((p) => p.id)).toEqual([two[1], two[0]]);
  });
});

describe("catalogueOrder", () => {
  it("lists each activity once, following the entry order", () => {
    expect(new Set(order).size).toBe(order.length);
    const data = {
      subject: catalogueData.subject,
      levels: [{ level: "G1", skills: [{ activities: [{ activity: "b", order: 2 }, { activity: "a", order: 1 }] }, { activities: [{ activity: "a", order: 1 }] }] }],
    } as unknown as CatalogueData;
    expect(catalogueOrder(data)).toEqual(["a", "b"]);
  });
});

describe("overridesByActivity", () => {
  it("takes the first entry that declares overrides", () => {
    const data = {
      subject: catalogueData.subject,
      levels: [
        {
          level: "G1",
          skills: [
            {
              activities: [
                { activity: "a", order: 1, role: "primary" },
                { activity: "a", order: 2, role: "reuse", overrides: { questionCount: 5 } },
              ],
            },
            { activities: [{ activity: "a", order: 1, role: "reuse", overrides: { questionCount: 9 } }] },
          ],
        },
      ],
    } as unknown as CatalogueData;
    expect(overridesByActivity(data).get("a")).toEqual({ questionCount: 5 });
  });
});

describe("resolveExercises", () => {
  it("builds an exercise from the manifest and passes overrides to createSession", () => {
    const out = resolveExercises(found, allCompetencies, new Map([["mental-addition", { questionCount: 3 }]]), order);
    expect(out).toHaveLength(found.length);
    const addition = out.find((e) => e.pluginId === "mental-addition")!;
    expect(addition.key).toBe("addition");
    expect(addition.label).toBe("Addition");
    const session = addition.createSession(1, 7);
    expect(session.questions).toHaveLength(3);
    const q = session.questions[0]!;
    expect(addition.createMasterySignal(q.raw, true, 10, 1, q.correctAnswer).correct).toBe(true);
  });

  it("keeps the preschool and grade 6 tab rules and the optional metadata", () => {
    const out = resolveExercises(found, allCompetencies, new Map(), order);
    const pre = out.find((e) => e.pluginId === "preschool-count-in-order-5")!;
    expect(pre.createSession("P", 1).questions.length).toBeGreaterThan(0);
    const g6 = out.find((e) => e.pluginId === "which-digits-count")!;
    expect(g6.createSession(6, 1).grade).toBe(5);
    const multi = out.find((e) => e.pluginId === "baseline-counting-quantities")!;
    expect(multi.competencyLabels).toBeDefined();
    expect(multi.competencies.length).toBe(4);
    expect(out.some((e) => e.weight !== undefined)).toBe(true);
  });

  it("clamps a grade the activity does not offer into its own tiers", () => {
    const out = resolveExercises(found, allCompetencies, new Map(), order);
    const tug = out.find((e) => e.pluginId === "number-sense-odd-even")!;
    expect(tug.createSession(6, 1).questions.length).toBeGreaterThan(0);
  });

  it("skips an activity whose competency is unknown", () => {
    expect(resolveExercises(found, [], new Map())).toEqual([]);
  });

  it("carries the activity's own description, in both languages", () => {
    const out = resolveExercises(found, allCompetencies, new Map(), order);
    expect(out.find((e) => e.pluginId === "preschool-count-in-order-5")!.description).toEqual({
      en: "Say the numbers in order from 1 to 5 and pick the one that comes next.",
      fr: "Dis les nombres dans l'ordre de 1 à 5 et choisis celui qui suit.",
    });
    expect(out.filter((e) => e.description !== undefined).length).toBeGreaterThanOrEqual(709);
  });
});

describe("standalone games", () => {
  const card = found.find((c) => c.manifest.id === GAME)!;
  const only = (over: Partial<ActivityCard> = {}) => resolveExercises([{ ...card, ...over }], allCompetencies, new Map())[0]!;

  it("are exercises with a page, their titles and a tier, at their place in the catalogue", () => {
    const game = only();
    expect(game).toMatchObject({ key: GAME, label: "Station Master", pluginId: GAME, competency: { id: "math.time.five-minutes-quarter-hour" } });
    expect(game.game).toEqual({ src: `${GAMES_BASE_URL}/${GAME}/game.html`, tier: 3, questionCount: 10, estimatedMinutes: 6, labels: { en: "Station Master", fr: "Chef de gare" } });
    const all = resolveExercises(found, allCompetencies, new Map(), order).map((e) => e.pluginId);
    expect(all.indexOf(GAME)).toBe(all.filter((id) => (order.indexOf(id) + 1 || Infinity) < order.indexOf(GAME) + 1).length);
  });

  it("refuse to be played as questions, and are not plugins", () => {
    expect(() => only().createSession(2, 1)).toThrow(/game session/);
    expect(() => only().createMasterySignal({}, true, 1, 1, 1)).toThrow(/game session/);
    expect(() => card.code()).toThrow(/standalone game/);
    expect(resolvePlugins([card])).toEqual([]);
  });

  it("may leave out the number of questions and the time", () => {
    const manifest = { ...card.manifest };
    delete manifest.defaults;
    delete manifest.estimatedMinutes;
    expect(only({ manifest }).game).toEqual({ src: expect.any(String), tier: 3, questionCount: 20, labels: { en: "Station Master", fr: "Chef de gare" } });
  });
});

describe("assertValidActivitySet", () => {
  it("accepts the shipped activities and names the problems of a bad set", () => {
    const plugins = resolvePlugins(found, order);
    expect(() => assertValidActivitySet(plugins, allCompetencies)).not.toThrow();
    expect(() => assertValidActivitySet([plugins[0]!, plugins[0]!], allCompetencies)).toThrow(/Invalid activity set/);
  });
});
