import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import { DOOR_CLUES, DOOR_EVENTS, DOORS, type DoorClue } from "../../../../shared/world-games/daydoors";
import activity from "./index";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Card = { id: string; lines: string[] };

/** Which clue a card was built from, read back from its sentence tokens alone. */
function clueOf(card: Card): DoorClue {
  const found = (Object.keys(DOOR_CLUES) as DoorClue[]).filter((key) => {
    const { form, before, after } = DOOR_CLUES[key];
    const lines = [...before.map((k) => `§d3.c.${k}`), `§d3.${form}.${card.id}`, ...after.map((k) => `§d3.c.${k}`)];
    return lines.join("|") === card.lines.join("|");
  });
  expect(found).toHaveLength(1);
  return found[0]!;
}

describe("preschool-yesterday-today-tomorrow", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-yesterday-today-tomorrow" }).failures).toEqual([]);
  });

  it("puts every picture through the door its sentence means, using all three doors", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = activity.generateQuestion(tier, seed);
        const cards = (q["payload"] as { cards: Card[] }).cards;
        expect(cards).toHaveLength(tier === 1 ? 4 : 5);
        expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length);
        const doors = cards.map((c) => DOOR_CLUES[clueOf(c)].door);
        expect(new Set(doors).size).toBe(DOORS.length);
        const right = cards.map((c, i) => `${c.id}=${doors[i]!}`).join(",");
        expect(q.correctId).toBe(right);
        expect(activity.validateAnswer(q, right).correct).toBe(true);
        expect(activity.validateAnswer(q, cards.map((c) => `${c.id}=today`).join(",")).correct).toBe(false);
      }
    }
  });

  it("makes the top tiers need more than the verb", () => {
    for (let seed = 1; seed <= 100; seed++) {
      const clues = (tier: number): DoorClue[] => (activity.generateQuestion(tier, seed)["payload"] as { cards: Card[] }).cards.map(clueOf);
      // a done thing and a coming thing that are both still today
      expect(clues(2)).toEqual(expect.arrayContaining(["morning", "tonight"]));
      expect(clues(3)).toEqual(expect.arrayContaining(["upThen", "thenBed", "thenSlept", "sleepThen"]));
    }
  });

  it("has every sentence in English and French", () => {
    const keys = [
      ...DOOR_EVENTS.flatMap((e) => ["e", "past", "now", "will", "then"].map((f) => `d3.${f}.${e.id}`)),
      ...Object.values(DOOR_CLUES).flatMap((c) => [...c.before, ...c.after].map((k) => `d3.c.${k}`)),
    ];
    for (const key of keys) {
      expect(en, key).toHaveProperty([key]);
      expect(fr, key).toHaveProperty([key]);
    }
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
  });
});
