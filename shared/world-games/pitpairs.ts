import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Pit Stop Pairs (quick + and − within 10, Zoomia K): numbered tyres wait in the pit lane and a row of signs asks for
// numbers. For the sign that is lit the child taps two tyres that make it ("? + ? = 7" or "? − ? = 3"); the pair leaves
// the lane and the next sign lights up. No timer. Tier 1: 6 tyres (1 to 6) with counting dots, 2 plus signs, sums to 7.
// Tier 2: 7 tyres from 1 to 9, two plus signs and one minus sign, numbers only. Tier 3: 8 tyres, at least one minus
// sign more often two, bigger sums. Every tyre number is different, and whichever fitting pair the child takes, every
// later sign can still be made.

export type PitOp = "+" | "−";

export interface PitCall {
  op: PitOp;
  target: number;
}

/** Two tyres, the smaller number first. */
export type PitPair = [number, number];

export const pairFits = ([a, b]: PitPair, call: PitCall): boolean => (call.op === "+" ? a + b : b - a) === call.target;

export function pairsOf(tyres: number[]): PitPair[] {
  const sorted = [...tyres].sort((x, y) => x - y);
  return sorted.flatMap((a, i) => sorted.slice(i + 1).map((b): PitPair => [a, b]));
}

const without = (tyres: number[], [a, b]: PitPair): number[] => tyres.filter((n) => n !== a && n !== b);

/** True when every sign, from `k` on, can be made whatever fitting pairs were taken before; few pairs fit each one. */
export function neverStuck(tyres: number[], calls: PitCall[], k = 0): boolean {
  const call = calls[k];
  if (!call) return true;
  const fits = pairsOf(tyres).filter((p) => pairFits(p, call));
  if (fits.length === 0 || fits.length > (call.op === "+" ? 2 : 3)) return false;
  return fits.every((p) => neverStuck(without(tyres, p), calls, k + 1));
}

function slip([a, b]: PitPair, call: PitCall): string {
  const made = call.op === "+" ? a + b : b - a;
  const other = call.op === "+" ? b - a : a + b;
  if (other === call.target) return call.op === "+" ? "took-away" : "added";
  if (Math.abs(made - call.target) === 1) return "one-off";
  if (call.op === "+") return made > call.target ? "too-big" : "too-small";
  return made > call.target ? "gap-big" : "gap-small";
}

const UP_TO_SIX = [1, 2, 3, 4, 5, 6];
const UP_TO_NINE = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function deal(rng: Rng, tier: number): { tyres: number[]; calls: PitCall[] } {
  for (;;) {
    const tyres = shuffle(rng, byTier(tier, UP_TO_SIX, UP_TO_NINE, UP_TO_NINE)).slice(0, byTier(tier, 6, 7, 8));
    const ops: PitOp[] = shuffle<PitOp>(
      rng,
      byTier<PitOp[]>(tier, ["+", "+"], ["+", "+", "−"], ["+", "−", pick<PitOp>(rng, ["+", "−", "−"])]),
    );
    const calls = ops.map((op): PitCall => ({
      op,
      target: op === "+" ? ri(rng, byTier(tier, 3, 5, 7), byTier(tier, 7, 10, 10)) : ri(rng, 1, byTier(tier, 3, 5, 6)),
    }));
    if (new Set(calls.map((c) => `${c.op}${c.target}`)).size < calls.length) continue;
    if (neverStuck(tyres, calls)) return { tyres, calls };
  }
}

const stepId = ([a, b]: PitPair): string => `${a}+${b}`;
const stepLabel = ([a, b]: PitPair, call: PitCall): string => (call.op === "+" ? `${a} + ${b}` : `${b} − ${a}`);

export function pitPairs(rng: Rng, l: Level): Ask {
  const { tyres, calls } = deal(rng, l.tier);
  const right: { id: string; label: string }[] = [];
  const wrong: { id: string; label: string }[] = [];
  const misconception: Record<string, string> = {};
  // Every way a lap can go: fitting pairs sign by sign, ending either on the last sign or on the first wrong pair.
  const walk = (left: number[], k: number, ids: string[], labels: string[]): void => {
    const call = calls[k]!;
    for (const pair of pairsOf(left)) {
      const nextIds = [...ids, stepId(pair)];
      const nextLabels = [...labels, stepLabel(pair, call)];
      const option = { id: nextIds.join("/"), label: nextLabels.join(" · ") };
      if (!pairFits(pair, call)) {
        wrong.push(option);
        misconception[option.id] = slip(pair, call);
      } else if (k === calls.length - 1) right.push(option);
      else walk(without(left, pair), k + 1, nextIds, nextLabels);
    }
  };
  walk(tyres, 0, [], []);
  const correctId = right[0]!.id;
  return {
    game: "pitpairs",
    payload: {
      tyres,
      calls,
      dots: l.tier <= 1,
      words: {
        tyre: "§pit.tyre",
        used: "§pit.used",
        lane: "§pit.lane",
        signs: "§pit.signs",
        sign: "§pit.sign",
        plus: "§pit.plus",
        minus: "§pit.minus",
        rulePlus: "§pit.rulePlus",
        ruleMinus: "§pit.ruleMinus",
        next: "§pit.next",
        done: "§pit.done",
      },
    },
    correctId,
    // Only one full lap is listed as an option; the rule accepts every other fitting lap too.
    options: [right[0]!, ...wrong],
    rule: { kind: "anyOf", ids: right.map((r) => r.id) },
    // A plus-only lap gets the short instruction; minus is explained only when a minus sign is there.
    prompt: calls.some((c) => c.op === "−") ? "pitPairsMinus" : "pitPairs",
    vars: {},
    title: "fl.pitpairs",
    misconception,
  };
}
