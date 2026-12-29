import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, opts, pick, type Ask, type Level } from "./common.js";

// Three Day Doors: the child hears a short sentence about each picture and puts it through Yesterday, Today or Tomorrow.
// The sleeps decide, not the verb: something already done can still be today, something still to come can be today too.
// Tier 1: done-and-slept, happening now, sleep-first. Tier 2: past and future that are still today. Tier 3: two-step
// stories with meals and waking, where the child works out whether a sleep comes between the event and now.

export type DayDoor = "yesterday" | "today" | "tomorrow";

export const DOORS: DayDoor[] = ["yesterday", "today", "tomorrow"];

/** How a sentence places its event: the door it means, the sentence form of the event, and the line around it. */
export type DoorClue = "slept" | "woke" | "now" | "morning" | "tonight" | "sleepFirst" | "nextWake" | "upThen" | "thenBed" | "thenSlept" | "sleepThen";

export const DOOR_CLUES: Record<DoorClue, { door: DayDoor; form: "past" | "now" | "will" | "then"; before: readonly string[]; after: readonly string[] }> = {
  slept: { door: "yesterday", form: "past", before: [], after: ["slept"] },
  woke: { door: "yesterday", form: "past", before: [], after: ["woke"] },
  now: { door: "today", form: "now", before: ["now"], after: [] },
  morning: { door: "today", form: "past", before: ["morning"], after: [] },
  tonight: { door: "today", form: "will", before: ["tonight"], after: [] },
  sleepFirst: { door: "tomorrow", form: "then", before: ["sleepFirst"], after: [] },
  nextWake: { door: "tomorrow", form: "will", before: ["nextWake"], after: [] },
  upThen: { door: "today", form: "past", before: ["upThen"], after: ["notBed"] },
  thenBed: { door: "today", form: "will", before: ["soon"], after: ["thenBed"] },
  thenSlept: { door: "yesterday", form: "past", before: [], after: ["thenSlept"] },
  sleepThen: { door: "tomorrow", form: "will", before: ["sleepThen"], after: [] },
};

export const DOOR_EVENTS: { id: string; pic: string }[] = [
  { id: "camel", pic: "🐪" },
  { id: "castle", pic: "🏰" },
  { id: "paint", pic: "🎨" },
  { id: "bread", pic: "🍞" },
  { id: "book", pic: "📖" },
  { id: "drum", pic: "🥁" },
  { id: "ball", pic: "⚽" },
  { id: "song", pic: "🎤" },
  { id: "puzzle", pic: "🧩" },
  { id: "palm", pic: "🌴" },
  { id: "tent", pic: "⛺" },
  { id: "soup", pic: "🍲" },
];

/** The clues of one round: a fixed core that uses every door, plus one more so the last door cannot be counted out. */
function cluesFor(rng: Rng, tier: number): DoorClue[] {
  if (tier <= 1) return ["slept", "now", "sleepFirst", pick(rng, ["slept", "now", "sleepFirst"] as const)];
  if (tier === 2) return [pick(rng, ["slept", "woke"] as const), "morning", "tonight", pick(rng, ["sleepFirst", "nextWake"] as const), pick(rng, ["woke", "nextWake", "now"] as const)];
  return ["upThen", "thenBed", "thenSlept", "sleepThen", pick(rng, ["upThen", "thenBed", "thenSlept", "sleepThen"] as const)];
}

export function dayDoors(rng: Rng, l: Level): Ask {
  const clues = shuffle(rng, cluesFor(rng, l.tier));
  const events = shuffle(rng, DOOR_EVENTS).slice(0, clues.length);
  const cards = clues.map((clue, i) => ({ ...events[i]!, clue }));
  const right: DayDoor[] = cards.map((c) => DOOR_CLUES[c.clue].door);
  const encode = (where: DayDoor[]): string => cards.map((c, i) => `${c.id}=${where[i]!}`).join(",");
  const correct = encode(right);

  // Every filling of the doors is an option; a wrong one is named after the first picture out of place.
  let fillings: DayDoor[][] = [[]];
  for (let i = 0; i < cards.length; i++) fillings = fillings.flatMap((f) => DOORS.map((d) => [...f, d]));
  const misconception: Record<string, string> = {};
  for (const where of fillings) {
    const first = where.findIndex((d, i) => d !== right[i]);
    if (first < 0) continue;
    misconception[encode(where)] = right[first]!;
  }

  return {
    game: "daydoors",
    payload: {
      cards: cards.map((c) => {
        const { form, before, after } = DOOR_CLUES[c.clue];
        return {
          id: c.id,
          pic: c.pic,
          name: `§d3.e.${c.id}`,
          lines: [...before.map((k) => `§d3.c.${k}`), `§d3.${form}.${c.id}`, ...after.map((k) => `§d3.c.${k}`)],
        };
      }),
      doors: DOORS.map((d) => ({ id: d, name: `§d3.${d}` })),
      words: Object.fromEntries(["lang", "how", "then", "door", "moved", "hear", "tray"].map((k) => [k, `§d3.w.${k}`])),
    },
    correctId: correct,
    options: opts([correct, ...Object.keys(misconception)]),
    prompt: byTier(l.tier, "dayDoorsSleep", "dayDoorsSame", "dayDoorsSteps"),
    vars: {},
    misconception,
    title: "tim.daydoors",
  };
}
