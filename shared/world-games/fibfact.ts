import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Fib or Fact (measurement words, Pour & Balance Pier): a parrot says one sentence under each picture and the child
// stamps every sentence FACT or FIB. Judging needs the meaning of the word: full, half full, empty, longer, shorter,
// taller, heavier, lighter, more, less, the same.
// Tier 1: 3 pictures, clear differences. Tier 2: 4 pictures, smaller differences, "the same", nearly-right bottles.
// Tier 3: 4 pictures, "almost full / empty" and "the longest / shortest / most / least" among three things.

export type FibTopic = "fill" | "length" | "height" | "weight" | "amount";
export type FibWord = "full" | "half" | "empty" | "almostFull" | "almostEmpty" | "more" | "less" | "same" | "most" | "least";
export type FibColour = "r" | "b" | "y";
export type FibNoun = "bottle" | "bucket";

export interface FibCard {
  topic: FibTopic;
  /** A strings token: the sentence the parrot says, `§fibfact.s.<topic>.<word>.<subject>`. */
  says: string;
  /** Fill: [eighths of water]. Other pictures: one value per thing, in the order red, blue, yellow. */
  values: number[];
  /** Fill pictures only. */
  noun?: FibNoun;
}

export const FILL_EIGHTHS: Record<"full" | "half" | "empty" | "almostFull" | "almostEmpty", number> = { full: 8, half: 4, empty: 0, almostFull: 7, almostEmpty: 1 };

const COLOURS: readonly FibColour[] = ["r", "b", "y"];
type Compared = Exclude<FibTopic, "fill">;

function fillCard(rng: Rng, tier: number, truth: boolean): FibCard {
  const words: readonly (keyof typeof FILL_EIGHTHS)[] = tier >= 3 ? ["full", "half", "empty", "almostFull", "almostEmpty"] : ["full", "half", "empty"];
  const levels = tier <= 1 ? [0, 4, 8] : tier === 2 ? [0, 2, 4, 6, 8] : [0, 1, 4, 7, 8];
  const word = tier >= 3 && ri(rng, 0, 1) === 0 ? pick(rng, ["almostFull", "almostEmpty"] as const) : pick(rng, words);
  const right = FILL_EIGHTHS[word];
  const level = truth ? right : pick(rng, levels.filter((x) => x !== right));
  const noun = pick(rng, ["bottle", "bucket"] as const);
  return { topic: "fill", noun, says: `§fibfact.s.${noun}.${word}`, values: [level] };
}

/** Two things, red and blue: "the <subject> one is more / less / the same as the other one". */
function pairCard(rng: Rng, tier: number, topic: Compared, truth: boolean): FibCard {
  const word = tier >= 2 && ri(rng, 0, 3) === 0 ? "same" : pick(rng, ["more", "less"] as const);
  const subject = ri(rng, 0, 1);
  const relations: readonly FibWord[] = tier <= 1 ? ["more", "less"] : ["more", "less", "same"];
  const relation = truth ? word : pick(rng, relations.filter((r) => r !== word));
  const water = topic === "amount";
  let mine: number;
  let other: number;
  if (relation === "same") {
    mine = water ? ri(rng, 2, 7) : ri(rng, 4, 9);
    other = mine;
  } else {
    const gap = tier <= 1 ? ri(rng, 4, 5) : ri(rng, 2, 3);
    const small = water ? ri(rng, 1, 8 - gap) : ri(rng, 3, 10 - gap);
    mine = relation === "more" ? small + gap : small;
    other = relation === "more" ? small : small + gap;
  }
  const values = subject === 0 ? [mine, other] : [other, mine];
  return { topic, says: `§fibfact.s.${topic}.${word}.${COLOURS[subject]!}`, values };
}

/** Three things: "the <subject> one has the most / the least". */
function trioCard(rng: Rng, topic: Compared, truth: boolean): FibCard {
  const word = pick(rng, ["most", "least"] as const);
  const subject = ri(rng, 0, 2);
  const gap = ri(rng, 2, 3);
  const low = topic === "amount" ? ri(rng, 1, 8 - 2 * gap) : ri(rng, 2, 10 - 2 * gap);
  const sorted = [low, low + gap, low + 2 * gap];
  const right = word === "most" ? sorted[2]! : sorted[0]!;
  const mine = truth ? right : pick(rng, sorted.filter((v) => v !== right));
  const rest = shuffle(rng, sorted.filter((v) => v !== mine));
  const values = [0, 1, 2].map((i) => (i === subject ? mine : rest.pop()!));
  return { topic, says: `§fibfact.s.${topic}.${word}.${COLOURS[subject]!}`, values };
}

export type FibStamp = "fact" | "fib";

const stampsFrom = (n: number): FibStamp[][] => (n === 0 ? [[]] : stampsFrom(n - 1).flatMap((head) => [[...head, "fact" as const], [...head, "fib" as const]]));

export function fibFact(rng: Rng, l: Level): Ask {
  const count = l.tier <= 1 ? 3 : 4;
  // At least one fact and one fib, so stamping everything the same way is never right.
  const fibs = ri(rng, 1, count - 1);
  const truths = shuffle(rng, Array.from({ length: count }, (_, i) => i >= fibs));

  const makers: ((truth: boolean) => FibCard)[] = [(t) => fillCard(rng, l.tier, t)];
  if (l.tier >= 3) {
    for (const topic of shuffle(rng, ["length", "height", "amount"] as const).slice(0, 2)) makers.push((t) => trioCard(rng, topic, t));
    makers.push((t) => pairCard(rng, l.tier, "weight", t));
  } else {
    for (const topic of shuffle(rng, ["length", "height", "weight", "amount"] as const).slice(0, count - 1)) makers.push((t) => pairCard(rng, l.tier, topic, t));
  }
  const cards = shuffle(rng, makers).map((make, i) => make(truths[i]!));

  const right: FibStamp[] = truths.map((t) => (t ? "fact" : "fib"));
  const correctId = right.join(",");
  const misconception: Record<string, string> = {};
  const all = stampsFrom(count);
  for (const stamps of all) {
    const id = stamps.join(",");
    if (id === correctId) continue;
    const wrongAt = stamps.flatMap((s, i) => (s === right[i] ? [] : [i]));
    if (stamps.every((s) => s === "fact")) misconception[id] = "trusted";
    else if (wrongAt.length === count) misconception[id] = "flipped";
    else misconception[id] = cards[wrongAt[0]!]!.topic;
  }

  return {
    game: "fibfact",
    payload: {
      cards,
      words: {
        how: "§fibfact.how",
        fact: "§fibfact.fact",
        fib: "§fibfact.fib",
        card: "§fibfact.card",
        r: "§fibfact.red",
        b: "§fibfact.blue",
        y: "§fibfact.yellow",
        water: "§fibfact.water",
        down: "§fibfact.down",
        up: "§fibfact.up",
        level: "§fibfact.level",
      },
    },
    correctId,
    options: all.map((stamps) => ({ id: stamps.join(","), label: stamps.map((s, i) => `${String(i + 1)}. §fibfact.${s}`).join(" ") })),
    prompt: "fibfact",
    vars: {},
    title: "mea.fibfact",
    misconception,
  };
}

type Lang = "en" | "fr";

/** Every sentence the parrot can say, in one language, as strings entries. */
export function fibSentences(lang: Lang): Record<string, string> {
  const out: Record<string, string> = {};
  const fill = {
    en: { full: "full", half: "half full", empty: "empty", almostFull: "almost full", almostEmpty: "almost empty" },
    // [bottle (feminine), bucket (masculine)]
    fr: {
      full: ["pleine", "plein"],
      half: ["à moitié pleine", "à moitié plein"],
      empty: ["vide", "vide"],
      almostFull: ["presque pleine", "presque plein"],
      almostEmpty: ["presque vide", "presque vide"],
    },
  } as const;
  for (const word of ["full", "half", "empty", "almostFull", "almostEmpty"] as const) {
    out[`fibfact.s.bottle.${word}`] = lang === "en" ? `The bottle is ${fill.en[word]}.` : `La bouteille est ${fill.fr[word][0]}.`;
    out[`fibfact.s.bucket.${word}`] = lang === "en" ? `The bucket is ${fill.en[word]}.` : `Le seau est ${fill.fr[word][1]}.`;
  }

  const colour = { en: { r: "red", b: "blue", y: "yellow" }, fr: { r: "rouge", b: "bleue", y: "jaune" } }[lang];
  const noun = {
    en: { length: "rope", height: "tower", weight: "crate", amount: "jug" },
    fr: { length: "corde", height: "tour", weight: "caisse", amount: "cruche" },
  }[lang];
  const pair = {
    en: {
      length: { more: "is longer than", less: "is shorter than", same: "is as long as" },
      height: { more: "is taller than", less: "is shorter than", same: "is as tall as" },
      weight: { more: "is heavier than", less: "is lighter than", same: "is as heavy as" },
      amount: { more: "has more water than", less: "has less water than", same: "has as much water as" },
    },
    fr: {
      length: { more: "est plus longue que", less: "est plus courte que", same: "est aussi longue que" },
      height: { more: "est plus haute que", less: "est plus basse que", same: "est aussi haute que" },
      weight: { more: "est plus lourde que", less: "est plus légère que", same: "est aussi lourde que" },
      amount: { more: "a plus d'eau que", less: "a moins d'eau que", same: "a autant d'eau que" },
    },
  }[lang];
  const trio = {
    en: {
      length: { most: "is the longest", least: "is the shortest" },
      height: { most: "is the tallest", least: "is the shortest" },
      amount: { most: "has the most water", least: "has the least water" },
    },
    fr: {
      length: { most: "est la plus longue", least: "est la plus courte" },
      height: { most: "est la plus haute", least: "est la plus basse" },
      amount: { most: "a le plus d'eau", least: "a le moins d'eau" },
    },
  }[lang];
  const thing = (topic: Compared, c: FibColour): string => (lang === "en" ? `the ${colour[c]} ${noun[topic]}` : `la ${noun[topic]} ${colour[c]}`);
  const sentence = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
  for (const topic of ["length", "height", "weight", "amount"] as const) {
    for (const word of ["more", "less", "same"] as const) {
      out[`fibfact.s.${topic}.${word}.r`] = sentence(`${thing(topic, "r")} ${pair[topic][word]} ${thing(topic, "b")}`);
      out[`fibfact.s.${topic}.${word}.b`] = sentence(`${thing(topic, "b")} ${pair[topic][word]} ${thing(topic, "r")}`);
    }
  }
  for (const topic of ["length", "height", "amount"] as const) {
    for (const word of ["most", "least"] as const) {
      for (const c of COLOURS) out[`fibfact.s.${topic}.${word}.${c}`] = sentence(`${thing(topic, c)} ${trio[topic][word]}`);
    }
  }
  return out;
}
