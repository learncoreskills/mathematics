import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask, Level } from "./common.js";

// Tool Pairs (choose the tool): question cards show a harbour thing with a sign for the attribute asked about (arrow:
// how long, hand: how heavy, pouring water: how much inside, flame and snowflake: hot or cold). Cards lie face down.
// Tier 1: tools face up, turn a question and tap its tool. Tier 2: both rows face down, the child judges every turn
// (yes or no), so luck cannot win. Tier 3: four questions about only two things, so the sign matters, and one extra tool.

export type ToolAttr = "length" | "weight" | "holds" | "heat";
export type ToolId = "ruler" | "scale" | "jug" | "thermometer" | "clock";
export type ToolThing = "fish" | "rope" | "oar" | "crate" | "anchor" | "bucket" | "bottle" | "pot";

export interface ToolJob {
  attr: ToolAttr;
  thing: ToolThing;
}

export const TOOL_ATTRS: readonly ToolAttr[] = ["length", "weight", "holds", "heat"];
export const TOOL_FOR: Record<ToolAttr, ToolId> = { length: "ruler", weight: "scale", holds: "jug", heat: "thermometer" };
/** The things each question can be asked about, so that every card reads true. */
export const THINGS_FOR: Record<ToolAttr, readonly ToolThing[]> = {
  length: ["fish", "rope", "oar"],
  weight: ["fish", "oar", "crate", "anchor"],
  holds: ["bucket", "bottle", "pot"],
  heat: ["bucket", "bottle", "pot"],
};

/** `right`, `miss_<attr>` (a true pair turned down) or `mix_<attr>_<tool>` (a tool that cannot answer the question). */
export function judgeToolPair(attr: ToolAttr, tool: ToolId, saidYes: boolean): string {
  if ((TOOL_FOR[attr] === tool) === saidYes) return "right";
  return saidYes ? `mix_${attr}_${tool}` : `miss_${attr}`;
}

const WORDS = [
  "lang", "jobs", "tools", "job", "tool", "yes", "no", "ask", "judge", "first", "firstOpen", "needJob", "needTool",
  "pair", "different", "found", "miss",
];
const THINGS: ToolThing[] = ["fish", "rope", "oar", "crate", "anchor", "bucket", "bottle", "pot"];
const TOOLS: ToolId[] = ["ruler", "scale", "jug", "thermometer", "clock"];

function dealJobs(rng: Rng, tier: number): ToolJob[] {
  if (tier === 3) {
    // Two things, two questions each: the thing alone never tells which tool.
    const solid = shuffle(rng, ["fish", "oar"] as const)[0]!;
    const hollow = shuffle(rng, THINGS_FOR.holds)[0]!;
    return shuffle<ToolJob>(rng, [
      { attr: "length", thing: solid },
      { attr: "weight", thing: solid },
      { attr: "holds", thing: hollow },
      { attr: "heat", thing: hollow },
    ]);
  }
  const attrs: ToolAttr[] =
    tier === 1 ? ["length", "weight", shuffle(rng, ["holds", "heat"] as const)[0]!] : shuffle(rng, TOOL_ATTRS).slice(0, 3);
  const used = new Set<ToolThing>();
  const jobs = attrs.map((attr) => {
    const thing = shuffle(rng, THINGS_FOR[attr].filter((t) => !used.has(t)))[0]!;
    used.add(thing);
    return { attr, thing };
  });
  return shuffle(rng, jobs);
}

export function toolPairs(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const open = tier === 1;
  const jobs = dealJobs(rng, tier);
  const tools = shuffle(rng, [...jobs.map((j) => TOOL_FOR[j.attr]), ...(tier === 3 ? (["clock"] as const) : [])]);

  // Every slip these cards allow. With the tools face up a tap always means "yes", so nothing can be turned down.
  const slips = jobs.flatMap(({ attr }) => [
    ...(open ? [] : [{ id: `miss_${attr}`, tag: `miss_${attr}`, label: `§me.t.${TOOL_FOR[attr]} ≠ §tp.q.${attr}` }]),
    ...tools
      .filter((t) => t !== TOOL_FOR[attr])
      .map((t) => ({ id: `mix_${attr}_${t}`, tag: `mix_${attr}`, label: `§me.t.${t} = §tp.q.${attr}` })),
  ]);

  return {
    game: "toolpairs",
    payload: {
      jobs,
      tools,
      open,
      words: Object.fromEntries(WORDS.map((k) => [k, `§tp.${k}`])),
      captions: Object.fromEntries(TOOL_ATTRS.map((a) => [a, `§tp.q.${a}`])),
      things: Object.fromEntries(THINGS.map((t) => [t, `§tp.thing.${t}`])),
      names: Object.fromEntries(TOOLS.map((t) => [t, `§me.t.${t}`])),
    },
    correctId: "right",
    options: [{ id: "right", label: "§tp.v.right" }, ...slips.map(({ id, label }) => ({ id, label }))],
    prompt: `toolpairs${tier}`,
    vars: {},
    title: "mea.toolpairs",
    misconception: Object.fromEntries(slips.map((s) => [s.id, s.tag])),
  };
}
