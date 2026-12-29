import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Harbour Bridges (the equals sign means "the same as", Balance Bay): boats carry a number, a sum or a take-away.
// The child joins two boats that are worth the same with an "=" bridge; some boats have no partner.
// Tier 1: totals 4 to 10, dots to count, 3 bridges and 1 lone boat (number = sum once, sum = sum twice).
// Tier 2: totals 7 to 18, numbers only, 3 bridges and 2 lone boats (one repeats a number, one is one off).
// Tier 3: totals 8 to 18, take-aways and three-number sums on the boats.
// Every bridge total appears on exactly two boats and every lone total on one, so only one set of bridges is right.

/** A boat's cargo as signed numbers: [7], [3, 4], [12, -5]. */
export interface BridgeBoat {
  id: string;
  terms: number[];
}

/** One bridge: the ids of the two boats it joins. */
export type Bridge = readonly [string, string];

export const BRIDGE_SLIPS = ["copied-number", "same-number", "one-off", "unequal", "missed"] as const;
export type BridgeSlip = (typeof BRIDGE_SLIPS)[number];

export const boatTotal = (terms: readonly number[]): number => terms.reduce((a, b) => a + b, 0);

export const boatText = (terms: readonly number[]): string => terms.map((n, i) => (i === 0 ? String(n) : n < 0 ? ` − ${-n}` : ` + ${n}`)).join("");

/** The same bridges always give the same string, whatever order they were built in. */
export const bridgeKey = (bridges: readonly Bridge[]): string =>
  bridges
    .map((b) => [...b].sort().join("~"))
    .sort()
    .join(",");

/** How many bridges a harbour has room for: the totals carried by two boats. */
const pairsIn = (boats: readonly BridgeBoat[]): number => boats.length - new Set(boats.map((b) => boatTotal(b.terms))).size;

/** What the child's bridges amount to: their key when every pair is joined rightly, else the name of the slip. */
export function judgeBridges(boats: readonly BridgeBoat[], bridges: readonly Bridge[]): string {
  const terms = new Map(boats.map((b) => [b.id, b.terms]));
  const wrong = bridges.map(([a, b]) => [terms.get(a)!, terms.get(b)!] as const).filter(([a, b]) => boatTotal(a) !== boatTotal(b));
  if (wrong.length === 0) return bridges.length === pairsIn(boats) ? bridgeKey(bridges) : "missed";
  const copied = (one: number[], other: number[]): boolean => one.length === 1 && other.map(Math.abs).includes(one[0]!);
  if (wrong.some(([a, b]) => copied(a, b) || copied(b, a))) return "copied-number";
  if (wrong.some(([a, b]) => a.some((n) => b.map(Math.abs).includes(Math.abs(n))))) return "same-number";
  if (wrong.some(([a, b]) => Math.abs(boatTotal(a) - boatTotal(b)) === 1)) return "one-off";
  return "unequal";
}

type Form = "num" | "add" | "three" | "sub";

interface TierPlan {
  lo: number;
  hi: number;
  pairs: [Form, Form][];
  lones: number;
}

const PLANS: TierPlan[] = [
  { lo: 4, hi: 10, pairs: [["num", "add"], ["add", "add"], ["add", "add"]], lones: 1 },
  { lo: 7, hi: 18, pairs: [["num", "add"], ["add", "add"], ["add", "add"]], lones: 2 },
  { lo: 8, hi: 18, pairs: [["num", "sub"], ["add", "sub"], ["add", "three"]], lones: 2 },
];

function cargo(rng: Rng, form: Form, total: number): number[] {
  if (form === "num") return [total];
  if (form === "sub") {
    const from = total + ri(rng, 1, Math.min(8, 20 - total));
    return [from, total - from];
  }
  if (form === "add") {
    const a = ri(rng, Math.max(1, total - 10), Math.min(10, total - 1));
    return [a, total - a];
  }
  const a = ri(rng, 1, Math.min(9, total - 2));
  const b = ri(rng, 1, Math.min(9, total - a - 1));
  return [a, b, total - a - b];
}

/** One try at a harbour; undefined when a rule is broken and it has to be dealt again. */
function deal(rng: Rng, plan: TierPlan, tier: number): number[][] | undefined {
  const totals = shuffle(
    rng,
    Array.from({ length: plan.hi - plan.lo + 1 }, (_, i) => plan.lo + i),
  ).slice(0, plan.pairs.length);
  const boats: number[][] = [];
  for (const [i, forms] of plan.pairs.entries()) {
    const [one, two] = [cargo(rng, forms[0], totals[i]!), cargo(rng, forms[1], totals[i]!)];
    // Partners share no number, so a bridge is never found by spotting the same figure on both boats.
    if (one.some((n) => two.map(Math.abs).includes(Math.abs(n)))) return undefined;
    boats.push(one, two);
  }

  // The "copied number" lone boat shows the number boat's figure inside a sum worth something else.
  const copy = (): number[] => {
    const n = totals[0]!;
    const k = ri(rng, 1, 3);
    // Take-aways are kept for the top tier; lower down a sum that is too big is dealt again.
    if (n + k > plan.hi && tier === 3) return [n, -k];
    return pick(rng, [[n, k], [k, n]]);
  };
  const oneOff = (): number[] => {
    const total = pick(rng, totals.slice(1)) + pick(rng, [-1, 1]);
    const form: Form = tier < 3 ? "add" : pick(rng, ["sub", "three"] as const);
    return cargo(rng, form, total);
  };
  const lones = plan.lones === 1 ? [pick(rng, [copy, oneOff])()] : [copy(), oneOff()];

  const used = new Set(totals);
  for (const lone of lones) {
    const total = boatTotal(lone);
    if (total < plan.lo - 1 || total > plan.hi || used.has(total)) return undefined;
    used.add(total);
  }
  boats.push(...lones);
  return new Set(boats.map(boatText)).size === boats.length ? boats : undefined;
}

export function harbourBridges(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const plan = PLANS[tier - 1]!;
  let dealt = deal(rng, plan, tier);
  while (dealt === undefined) dealt = deal(rng, plan, tier);
  const boats: BridgeBoat[] = shuffle(rng, dealt).map((terms, i) => ({ id: `b${i}`, terms }));
  const partners: Bridge[] = boats.flatMap((a, i) =>
    boats
      .slice(i + 1)
      .filter((b) => boatTotal(b.terms) === boatTotal(a.terms))
      .map((b) => [a.id, b.id] as const),
  );
  const correctId = bridgeKey(partners);
  const textOf = (id: string): string => boatText(boats.find((b) => b.id === id)!.terms);
  const word = (k: string): string => `§eqb.${k}`;
  return {
    game: "bridges",
    payload: {
      boats,
      dots: tier === 1,
      words: { boats: word("boats"), boat: word("boat"), bridges: word("bridges"), none: word("none"), remove: word("remove"), check: word("check"), picked: word("picked") },
    },
    correctId,
    options: [
      { id: correctId, label: partners.map(([a, b]) => `${textOf(a)} = ${textOf(b)}`).join(" · ") },
      // A § token stops at a hyphen, so the label keys use underscores.
      ...BRIDGE_SLIPS.map((s) => ({ id: s, label: word(`o.${s.replace(/-/g, "_")}`) })),
    ],
    prompt: "eqBridge",
    vars: {},
    title: "alg.bridges",
    misconception: Object.fromEntries(BRIDGE_SLIPS.map((s) => [s, s])),
  };
}
