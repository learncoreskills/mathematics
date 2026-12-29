import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level } from "./common.js";

// Make Your Own Rule (sort by one property and name the rule, G1): the child sorts six kites into two hoops by a
// rule of their own, then hangs a sign on each hoop. Tier 1: four kites in two colours and two shapes, so two plain
// signs ("red", "blue") always work and there is no "not" yet. Tier 2: six kites, three colours and shapes, big and
// small, "not" signs, and Pip has used one property, so another one is needed. Tier 3: two flag kites must share a
// hoop (they differ in everything, so a "not" sign is needed) or must be split (they differ in one thing only: the
// colour, the shape or the size).

export type RuleTrait = "colour" | "shape" | "size";

export interface RuleKite {
  id: string;
  colour: string;
  shape: string;
  size: string;
  flag: boolean;
  name: string;
}

export interface RuleGoal {
  kind: "free" | "ban" | "together" | "apart";
  /** `ban`: the property already used. */
  trait?: RuleTrait;
  /** `together` and `apart`: the two flag kites. */
  pins?: string[];
}

/** A sign on a hoop: a card such as `colour:red`, with or without "not" in front. */
export interface HungSign {
  card: string;
  not: boolean;
}

export const RULE_SLIPS = ["empty", "mixed", "old", "split", "joined", "sign"] as const;
export type RuleVerdict = "right" | (typeof RULE_SLIPS)[number];

const COLOURS = ["red", "blue", "yellow"];
const SHAPES = ["round", "square", "star"];
const TRAITS: RuleTrait[] = ["colour", "shape", "size"];

export function fitsCard(kite: Pick<RuleKite, RuleTrait>, card: string): boolean {
  const [trait, value] = card.split(":") as [RuleTrait, string];
  return kite[trait] === value;
}

/** Judges a sorted shelf: the split must follow one property, meet the goal, and the two signs must say it. */
export function judgeRule(
  kites: readonly RuleKite[],
  cards: readonly string[],
  goal: RuleGoal,
  placed: Readonly<Record<string, number>>,
  signs: readonly [HungSign, HungSign],
): RuleVerdict {
  const hoops = [0, 1].map((h) => kites.filter((k) => placed[k.id] === h));
  if (hoops.some((h) => h.length === 0)) return "empty";
  // The cards whose kites are exactly one hoop: the property the child really sorted by.
  const used = cards.filter((c) => hoops.some((h) => kites.every((k) => fitsCard(k, c) === h.includes(k))));
  if (used.length === 0) return "mixed";
  if (goal.kind === "ban" && used.some((c) => c.startsWith(`${goal.trait}:`))) return "old";
  if (goal.kind === "together" && placed[goal.pins![0]!] !== placed[goal.pins![1]!]) return "split";
  if (goal.kind === "apart" && placed[goal.pins![0]!] === placed[goal.pins![1]!]) return "joined";
  const says = (k: RuleKite, s: HungSign): boolean => fitsCard(k, s.card) !== s.not;
  const named = kites.every((k) => says(k, signs[placed[k.id]!]!) && !says(k, signs[1 - placed[k.id]!]!));
  return named ? "right" : "sign";
}

/** One right way to finish a round: the hoop of every kite and the two signs. */
export function solveRule(kites: readonly RuleKite[], cards: readonly string[], goal: RuleGoal): { placed: Record<string, number>; signs: [HungSign, HungSign] } {
  for (const card of cards) {
    const placed = Object.fromEntries(kites.map((k) => [k.id, fitsCard(k, card) ? 0 : 1]));
    // A plain card for the second hoop when one says exactly "the rest"; otherwise "not" and the same card.
    const rest = cards.find((o) => kites.every((k) => fitsCard(k, o) !== fitsCard(k, card)));
    const signs: [HungSign, HungSign] = [{ card, not: false }, rest === undefined ? { card, not: true } : { card: rest, not: false }];
    if (judgeRule(kites, cards, goal, placed, signs) === "right") return { placed, signs };
  }
  throw new Error("ownrule: no rule meets the goal");
}

const differences = (a: RuleKite, b: RuleKite): number => TRAITS.filter((t) => a[t] !== b[t]).length;

export function ownRule(rng: Rng, l: Level): Ask {
  const sized = l.tier >= 2;
  const goal: RuleGoal =
    l.tier <= 1 ? { kind: "free" } : l.tier === 2 ? { kind: "ban", trait: pick(rng, TRAITS) } : { kind: pick(rng, ["together", "apart"] as const) };
  // The one property that splits the two flag kites of an `apart` round.
  const splitter = goal.kind === "apart" ? pick(rng, TRAITS) : undefined;
  for (let attempt = 0; attempt < 100; attempt++) {
    const colours = sized ? COLOURS : shuffle(rng, COLOURS).slice(0, 2);
    const shapes = sized ? SHAPES : shuffle(rng, SHAPES).slice(0, 2);
    let looks: { colour: string; shape: string; size: string }[];
    if (!sized) {
      looks = colours.flatMap((colour) => shapes.map((shape) => ({ colour, shape, size: "big" })));
    } else if (splitter === "size") {
      // Two kites alike but for their size; every colour and every shape is still on two kites.
      const [c1, c2, c3] = shuffle(rng, COLOURS) as [string, string, string];
      const [s1, s2, s3] = shuffle(rng, SHAPES) as [string, string, string];
      const sizes = shuffle(rng, ["big", "big", "small", "small"]);
      looks = [
        { colour: c1, shape: s1, size: "big" },
        { colour: c1, shape: s1, size: "small" },
        ...[c2, c3].flatMap((colour) => [s2, s3].map((shape) => ({ colour, shape }))).map((look, i) => ({ ...look, size: sizes[i]! })),
      ];
    } else {
      // Each colour comes in two of the three shapes, so every colour and every shape is on two kites and no two
      // properties make the same split.
      const missing = shuffle(rng, SHAPES);
      const sizes = shuffle(rng, ["big", "big", "big", "small", "small", "small"]);
      looks = COLOURS.flatMap((colour, i) => SHAPES.filter((s) => s !== missing[i]).map((shape) => ({ colour, shape }))).map((look, i) => ({ ...look, size: sizes[i]! }));
    }
    const kites: RuleKite[] = shuffle(rng, looks).map((look, i) => ({ ...look, id: `k${i}`, flag: false, name: "" }));
    if (goal.kind === "together" || goal.kind === "apart") {
      const wanted = (a: RuleKite, b: RuleKite): boolean =>
        splitter === undefined ? differences(a, b) === 3 : differences(a, b) === 1 && a[splitter] !== b[splitter];
      const pairs = kites.flatMap((a, i) => kites.slice(i + 1).filter((b) => wanted(a, b)).map((b) => [a, b] as const));
      if (pairs.length === 0) continue;
      const pair = pick(rng, [...pairs]);
      for (const k of pair) k.flag = true;
      goal.pins = pair.map((k) => k.id);
    }
    for (const k of kites) {
      k.name = `§or.kite: §or.${k.colour}, §or.${k.shape}${sized ? `, §or.${k.size}` : ""}${k.flag ? ", §or.flag" : ""}`;
    }
    const cards = [
      ...COLOURS.filter((c) => colours.includes(c)).map((c) => `colour:${c}`),
      ...SHAPES.filter((s) => shapes.includes(s)).map((s) => `shape:${s}`),
      ...(sized ? ["size:big", "size:small"] : []),
    ];
    const extra = goal.kind === "ban" ? ["old"] : goal.kind === "together" ? ["split"] : goal.kind === "apart" ? ["joined"] : [];
    const slips = ["empty", "mixed", ...extra, "sign"];
    return {
      game: "ownrule",
      payload: {
        kites,
        cards: cards.map((id) => ({ id, text: `§or.${id.split(":")[1]!}` })),
        goal,
        negation: sized,
        words: {
          shelf: "§or.shelf",
          cards: "§or.cards",
          hoop1: "§or.hoop1",
          hoop2: "§or.hoop2",
          put: "§or.put",
          hang: "§or.hang",
          back: "§or.back",
          not: "§or.not",
          notName: "§or.notName",
        },
      },
      correctId: "right",
      options: ["right", ...slips].map((id) => ({ id, label: `§or.o.${id}` })),
      prompt: goal.kind === "ban" ? `ownrule.ban.${goal.trait}` : `ownrule.${goal.kind}`,
      vars: {},
      misconception: Object.fromEntries(slips.map((s) => [s, s])),
    };
  }
  throw new Error("ownrule: no kites fit");
}
