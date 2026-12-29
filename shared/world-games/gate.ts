import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, type Ask, type Level } from "./common.js";

// Guess the Gate (Sorting Square, Chartlands K): a magic gate lets one kind of thing through and bounces the rest back.
// The child chooses which things to test at the gate, watches which go through and which bounce, then names the gate's
// rule by picking the rule card that fits every thing that went through.
// Tier 1: 6 things that differ in colour and shape, one thing already went through, and one of the three cards names its
// other look (a red round thing went through: is the rule "red" or "round"?). Tier 2: 8 things, four cards that mix looks,
// nothing is shown first. Tier 3: 9 things that also differ in size, or whole kinds of things (fruit, animals...).
// The cards wake up only when the child's tests leave one card possible (gateRules.ts). Only the right card fits every
// thing: each wrong card is broken by a thing on the shelf, and in look rounds the things that go through always differ
// in every other look.

export type GateTrait = "colour" | "shape" | "size";

const VALUES: Record<GateTrait, string[]> = {
  colour: ["red", "blue", "yellow", "green"],
  shape: ["circle", "square", "triangle"],
  size: ["big", "small"],
};

/** The kinds of things of a category round: emoji, and a different emblem for the rule card (so it is read, not matched). */
const KINDS: Record<string, { things: string[]; emblem: string }> = {
  fruit: { things: ["🍎", "🍌", "🍇", "🍓", "🍊"], emblem: "🧺" },
  animals: { things: ["🐶", "🐱", "🐰", "🐹", "🐟"], emblem: "🐾" },
  vehicles: { things: ["🚗", "🚲", "🚌", "🚂", "🛴"], emblem: "🛣️" },
  sports: { things: ["⚽", "🏀", "🎾", "🏐", "🏈"], emblem: "🏟️" },
};

export interface GateThing {
  id: string;
  /** A look round: its three looks (the ones that do not vary are fixed). */
  colour?: string;
  shape?: string;
  size?: string;
  /** A kind round: the thing is this emoji. */
  emoji?: string;
  kind?: string;
  /** The thing's accessible name (a strings token text, or the emoji). */
  label: string;
  /** Whether the gate lets it through. */
  passes: boolean;
}

export interface GateCard {
  id: string;
  label: string;
  trait: GateTrait | "kind";
  value: string;
  /** A kind card's emblem picture. */
  icon?: string;
}

type Look = Record<GateTrait, string>;

function looks(traits: GateTrait[]): Look[] {
  let out: Partial<Look>[] = [{}];
  for (const t of traits) out = out.flatMap((c) => VALUES[t].map((v) => ({ ...c, [t]: v })));
  return out.map((c) => ({ colour: "red", shape: "circle", size: "big", ...c }) as Look);
}

const cardOf = (trait: GateTrait | "kind", value: string): GateCard => ({
  id: `${trait}:${value}`,
  label: `§dt.gg.c.${value}`,
  trait,
  value,
  ...(trait === "kind" && { icon: KINDS[value]!.emblem }),
});

export function gate(rng: Rng, l: Level): Ask {
  const kindRound = l.tier >= 3 && rng() < 0.4;
  let things: GateThing[];
  let cards: GateCard[];
  let truth: GateCard;
  let given: string[] = [];

  if (kindRound) {
    const names = shuffle(rng, Object.keys(KINDS));
    const [rule, a, b] = names as [string, string, string];
    const make = (kind: string, n: number, passes: boolean): GateThing[] => shuffle(rng, KINDS[kind]!.things).slice(0, n).map((e) => ({ id: e, emoji: e, kind, label: e, passes }));
    things = shuffle(rng, [...make(rule, 4, true), ...make(a, 2, false), ...make(b, 2, false)]);
    cards = names.map((n) => cardOf("kind", n));
    truth = cardOf("kind", rule);
  } else {
    const traits: GateTrait[] = l.tier <= 2 ? ["colour", "shape"] : ["colour", "shape", "size"];
    // Every rule is as likely as any other. Several draws are mixed (the first draws of neighbouring seeds are alike),
    // and the tier shifts the choice, so one seed does not ask the same rule at every tier.
    const rules = traits.flatMap((t) => VALUES[t].map((x): [GateTrait, string] => [t, x]));
    const mix = (rng() + rng() * 7 + rng() * 31) % 1;
    const [a, v] = rules[(Math.floor(mix * rules.length) + l.tier * 3) % rules.length]!;
    const others = traits.filter((t) => t !== a);
    const passCount = byTier(l.tier, 3, 3, 4);
    const bounceCount = byTier(l.tier, 3, 5, 5);
    const rest = shuffle(rng, VALUES[a].filter((x) => x !== v));

    const all = looks(traits);
    let passers: Look[] = [];
    let bouncers: Look[] = [];
    for (let attempt = 0; attempt < 300; attempt++) {
      passers = shuffle(rng, all.filter((x) => x[a] === v)).slice(0, passCount);
      bouncers = shuffle(rng, all.filter((x) => x[a] !== v)).slice(0, bounceCount);
      // The things that went through must differ in every other look: no other card can fit them all.
      const spread = Math.min(2, VALUES[a].length - 1);
      if (others.every((t) => new Set(passers.map((x) => x[t])).size >= 2) && new Set(bouncers.map((x) => x[a])).size >= spread) break;
    }

    const toThing = (x: Look, passes: boolean): GateThing => ({
      id: `${x.colour}-${x.shape}-${x.size}`,
      colour: x.colour,
      shape: x.shape,
      size: x.size,
      label: traits.map((t) => `§dt.gg.v.${x[t]}`).join(", "),
      passes,
    });
    const made = [...passers.map((x) => toThing(x, true)), ...bouncers.map((x) => toThing(x, false))];
    things = shuffle(rng, made);
    // The cards. Tier 1: the answer, another value of its look, and the other look of the thing that already went
    // through (so that thing fits two cards). Later tiers: four cards that mix the looks.
    const b = others[0]!;
    let cardValues: [GateTrait, string][];
    if (l.tier <= 1) cardValues = [[a, v], [a, rest[0]!], [b, passers[0]![b]]];
    else if (others.length === 1) cardValues = [[a, v], [a, rest[0]!], ...shuffle(rng, VALUES[b]).slice(0, 2).map((x): [GateTrait, string] => [b, x])];
    else cardValues = [[a, v], [a, rest[0]!], ...others.map((t): [GateTrait, string] => [t, pick(rng, VALUES[t])])];
    cards = cardValues.map(([t, x]) => cardOf(t, x));
    truth = cardOf(a, v);
    if (l.tier <= 1) given = [made[0]!.id];
  }

  const shuffled = shuffle(rng, cards);
  const misconception: Record<string, string> = {};
  for (const c of cards) if (c.id !== truth.id) misconception[c.id] = c.trait === truth.trait ? "sameLook" : "otherLook";

  return {
    game: "gate",
    payload: {
      things,
      cards: shuffled,
      given,
      words: {
        shelf: "§dt.gg.shelf",
        test: "§dt.gg.test",
        pickThing: "§dt.gg.pickThing",
        pickGate: "§dt.gg.pickGate",
        through: "§dt.gg.through",
        bounced: "§dt.gg.bounced",
        cards: "§dt.gg.cards",
        more: "§dt.gg.more",
        ready: "§dt.gg.ready",
        tested: "§dt.gg.tested",
        yes: "§dt.gg.yes",
        no: "§dt.gg.no",
      },
    },
    correctId: truth.id,
    options: shuffled.map((c) => ({ id: c.id, label: c.label })),
    prompt: "gateFind",
    vars: { $trait: `dt.gg.t.${truth.trait}` },
    title: "dat.gate",
    misconception,
  };
}
