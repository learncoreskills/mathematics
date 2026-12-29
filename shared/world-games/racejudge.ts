import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Creek race (Counting Creek): swimmers race to a finish flag and the child is the judge. Each marked swimmer's box
// takes a card: a place ribbon (1st to 5th, last) or a number (how many swim in front of it or behind it).
// Tier 1: four in one line, flag on the right, one place and how many in front. Tier 2: five in one line, the flag on
// either side, two places and one number. Tier 3: five in separate lanes, so only the distance to the flag gives the
// place; three places and one number. Each box has a spoken question of its own.

export interface RaceSwimmer {
  animal: string;
  /** Distance from the left edge of the water, 0 to 100. */
  x: number;
}

export interface RaceSlot {
  marker: string;
  /** Which swimmer, as an index into the swimmers (left to right, or top lane to bottom lane). */
  at: number;
  ask: "place" | "front" | "behind";
  /** Every card this box takes, stated in the round: the final swimmer's box takes its number ribbon and "last". */
  accepts?: string[];
}

export interface Race {
  finish: "left" | "right";
  lanes: boolean;
  swimmers: RaceSwimmer[];
  slots: RaceSlot[];
}

export const PLACE_CARDS = ["p1", "p2", "p3", "p4", "p5", "last"] as const;
export const NUMBER_CARDS = ["n0", "n1", "n2", "n3", "n4", "n5"] as const;

const ANIMALS = ["🦆", "🐸", "🐢", "🐟", "🦦", "🦀", "🐊", "🦢"] as const;
const MARKERS = ["⭐", "❤️", "⚡"] as const;
const MARKER_NAMES = ["star", "heart", "bolt"] as const;

/** A swimmer's place: 1 for the one closest to the flag. */
export function placeOf(race: Race, at: number): number {
  const x = race.swimmers[at]!.x;
  return 1 + race.swimmers.filter((s) => (race.finish === "right" ? s.x > x : s.x < x)).length;
}

/** Every card that is true for a box: the swimmer at the back takes its number's ribbon or the "last" ribbon. */
export function answersFor(race: Race, slot: RaceSlot): string[] {
  const card = answerFor(race, slot);
  return slot.ask === "place" && card !== "last" && placeOf(race, slot.at) === race.swimmers.length ? [card, "last"] : [card];
}

/** The card that fills a box. */
export function answerFor(race: Race, slot: RaceSlot): string {
  const place = placeOf(race, slot.at);
  if (slot.ask === "front") return `n${String(place - 1)}`;
  if (slot.ask === "behind") return `n${String(race.swimmers.length - place)}`;
  return place <= 5 ? `p${String(place)}` : "last";
}

function slipFor(race: Race, slot: RaceSlot, card: string): string | undefined {
  if ((slot.accepts ?? answersFor(race, slot)).includes(card)) return undefined;
  const place = placeOf(race, slot.at);
  const count = race.swimmers.length;
  if (slot.ask === "place") {
    if (card.startsWith("n")) return "amount-for-place";
    if (card === "last") return place === 1 ? "wrong-end" : "not-last";
    const named = Number(card.slice(1));
    if (named === count + 1 - place) return "wrong-end";
    return race.lanes && named === slot.at + 1 ? "lane" : "wrong-place";
  }
  if (!card.startsWith("n")) return "place-for-amount";
  const said = Number(card.slice(1));
  const truth = Number(answerFor(race, slot).slice(1));
  if (said === truth + 1) return "counted-self";
  return said === count - 1 - truth ? "wrong-side" : "wrong-count";
}

/** `right`, or the name of the first slip, for the card in each box. */
export function judgeRace(race: Race, cards: readonly string[]): string {
  for (const [i, slot] of race.slots.entries()) {
    const slip = slipFor(race, slot, cards[i]!);
    if (slip !== undefined) return slip;
  }
  return "right";
}

const SLIPS = ["amount-for-place", "not-last", "wrong-end", "wrong-place", "place-for-amount", "counted-self", "wrong-side", "wrong-count"];

const spread = (n: number): number[] => Array.from({ length: n }, (_, i) => Math.round((100 * (i + 0.5)) / n));

function rollRace(rng: Rng, tier: number, finish: Race["finish"]): Race {
  const count = tier <= 1 ? 4 : 5; // never past 5th: the skill is 1st to 5th and last
  const lanes = tier >= 3;
  // In lanes the gaps are uneven (five of eight spots), and the lane order says nothing about the place.
  const xs = lanes ? shuffle(rng, spread(8)).slice(0, count) : spread(count);
  const animals = shuffle(rng, ANIMALS).slice(0, count);
  const swimmers = animals.map((animal, i) => ({ animal, x: xs[i]! }));
  const marked = shuffle(rng, Array.from({ length: count }, (_, i) => i)).slice(0, tier <= 1 ? 1 : tier === 2 ? 2 : 3);
  const slots: RaceSlot[] = marked.map((at, i) => ({ marker: MARKERS[i]!, at, ask: "place" }));
  // The number box is about one of the marked swimmers, so its place and "how many" sit side by side.
  const about = slots[ri(rng, 0, slots.length - 1)]!;
  slots.push({ marker: about.marker, at: about.at, ask: tier <= 1 ? "front" : pick(rng, ["front", "behind"] as const) });
  return { finish, lanes, swimmers, slots };
}

export function raceJudge(rng: Rng, l: Level): Ask {
  // The flag side is drawn once, so a re-roll cannot change it. From tier 2 it is either side; the parity of a
  // ten-way draw makes the first two rounds (seeds 1 and 2) one of each, so a left flag is always met early.
  const finish: Race["finish"] = l.tier >= 2 && ri(rng, 0, 9) % 2 === 0 ? "left" : "right";
  let race = rollRace(rng, l.tier, finish);
  // In lanes, counting lanes from the top must give a wrong place for at least two marked swimmers.
  while (race.lanes && race.slots.filter((s) => s.ask === "place" && placeOf(race, s.at) !== s.at + 1).length < 2) race = rollRace(rng, l.tier, finish);
  const slips = race.lanes ? [...SLIPS, "lane"] : SLIPS;
  return {
    game: "racejudge",
    payload: {
      ...race,
      slots: race.slots.map((s) => ({ ...s, accepts: answersFor(race, s), say: `§race.ask.${s.ask}.${MARKER_NAMES[MARKERS.indexOf(s.marker as (typeof MARKERS)[number])]!}` })),
      words: {
        hear: "§race.hear",
        lang: "§race.lang",
        place: "§race.place",
        front: "§race.front",
        behind: "§race.behind",
        empty: "§race.empty",
        ribbon: "§race.ribbon",
        number: "§race.number",
        ribbons: "§race.ribbons",
        numbers: "§race.numbers",
        flag: "§race.flag",
        flagLeft: "§race.flagLeft",
        flagRight: "§race.flagRight",
        water: "§race.water",
        lane: "§race.lane",
        swimmer: "§race.swimmer",
        steps: "§race.steps",
        boxes: "§race.boxes",
      },
      cards: Object.fromEntries([...PLACE_CARDS, ...NUMBER_CARDS].map((id) => [id, id.startsWith("n") ? id.slice(1) : `§race.card.${id}`])),
      names: Object.fromEntries(PLACE_CARDS.map((id) => [id, `§race.name.${id}`])),
    },
    correctId: "right",
    options: [{ id: "right", label: "✔" }, ...slips.map((id, i) => ({ id, label: `✖ ${String(i + 1)}` }))],
    prompt: `race${String(Math.min(3, Math.max(1, l.tier)))}`,
    vars: {},
    title: "ns.racejudge",
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
