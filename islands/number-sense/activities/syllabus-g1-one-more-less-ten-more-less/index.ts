import { type Rng } from "@learncoreskills/activity-kit";

import { keypadAsk, opts, pick, ri, tagWrong } from "../../../../shared/world-games/common.js";
import { defineScriptedGame, type ScriptedAsk } from "../../../../shared/world-games/defineScripted.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria G1: a frog on a hundred chart. Sideways is 1, a row is 10. Tier 3 hops twice, then types the landing
// number with the chart taken away.

type Op = "more1" | "less1" | "more10" | "less10";
const DELTA: Record<Op, number> = { more1: 1, less1: -1, more10: 10, less10: -10 };
const SIGN: Record<Op, string> = { more1: "+1", less1: "−1", more10: "+10", less10: "−10" };
const WRONG: Record<Op, string> = { more1: "om.more1.wrong", less1: "om.less1.wrong", more10: "om.more10.wrong", less10: "om.less10.wrong" };

/** A start square that keeps every hop on the chart (1-100). `edge` aims at the end or start of a row. */
function startFor(rng: Rng, ops: Op[], edge: boolean): number {
  for (let tries = 0; ; tries++) {
    let n = ri(rng, 11, 98);
    if (edge && tries < 100 && ops.length === 1) {
      // 39 + 1 = 40 and 40 - 1 = 39 cross from one row to the next.
      n = ops[0] === "more1" ? ri(rng, 1, 9) * 10 + 9 : ops[0] === "less1" ? ri(rng, 2, 9) * 10 : n;
    }
    let at = n;
    let ok = true;
    for (const op of ops) {
      at += DELTA[op];
      if (at < 1 || at > 100) ok = false;
    }
    if (ok) return n;
  }
}

const landing = (start: number, ops: Op[]): number => ops.reduce((at, op) => at + DELTA[op], start);

/** The cue after a miss: the 10-hop's rule when there is one, else the 1-hop's. */
function cues(ops: Op[], end: number): Pick<ScriptedAsk, "right" | "wrong" | "cue"> {
  const lead = ops.find((o) => o.endsWith("10")) ?? ops[0]!;
  return { right: "om.right", wrong: WRONG[lead], cue: { end } };
}

const opVars = (ops: Op[]): Record<string, string | number> => ({ $a: `op.${ops[0]!}`, ...(ops[1] !== undefined && { $b: `op.${ops[1]}` }) });
const promptFor = (ops: Op[], typed: boolean): string => `p.${typed ? "type" : "hop"}${String(ops.length)}`;

/** Frog on the hundred chart: slide it with the 1 and 10 buttons, or tap its landing square. */
function onChart(rng: Rng, ops: Op[], edge = false): ScriptedAsk {
  const start = startFor(rng, ops, edge);
  const end = landing(start, ops);
  const near = [end - 1, end + 1, end - 10, end + 10].filter((x) => x >= 1 && x <= 100 && x !== end);
  return {
    scene: { type: "number-chart", from: 1, to: 100, columns: 10, mode: "slide", start, steps: [1, 10], layoutSeed: ri(rng, 1, 999999) },
    correctId: String(end),
    options: opts([String(end), ...near.slice(0, 3).map(String)]),
    prompt: promptFor(ops, false),
    vars: { n: start, ...opVars(ops) },
    ...cues(ops, end),
  };
}

/** The same hops with the chart taken away: type where the frog lands. */
function typed(rng: Rng, ops: Op[]): ScriptedAsk {
  const start = startFor(rng, ops, false);
  const end = landing(start, ops);
  const expr = `${start} ${ops.map((o) => SIGN[o]).join(" ")} = ?`;
  const ask = keypadAsk(rng, end, promptFor(ops, true), { n: start, ...opVars(ops) }, expr, { maxLen: 3, spread: 3 });
  // The row slips: a 10-hop counted as 1 (47 + 10 = 48), or the wrong way round.
  const tens = ops.filter((o) => o.endsWith("10"));
  const slips: [number, string][] = tens.length > 0 ? [[landing(start, ops.map((o) => (o.endsWith("10") ? (o.startsWith("more") ? "more1" : "less1") : o))), "ten-as-one"]] : [];
  const tagged = tagWrong(ask, slips.filter(([v]) => v >= 0 && v <= 100));
  return { ...tagged, heading: "heading.frog", ...cues(ops, end) };
}

const ONE: Op[] = ["more1", "less1"];
const TEN: Op[] = ["more10", "less10"];

export default defineScriptedGame({
  manifest,
  strings: { en, fr },
  world: "ns",
  land: "G1",
  roll(tier, rng) {
    if (tier === 1) return onChart(rng, [pick(rng, ONE)], rng() < 0.4);
    if (tier === 2) return onChart(rng, [pick(rng, TEN)]);
    const twoSteps = (): Op[] => {
      const pair = [pick(rng, TEN), pick(rng, ONE)];
      return rng() < 0.5 ? pair : [pair[1]!, pair[0]!];
    };
    if (rng() < 0.5) return onChart(rng, twoSteps());
    return typed(rng, rng() < 0.5 ? twoSteps() : [pick(rng, [...ONE, ...TEN])]);
  },
});
