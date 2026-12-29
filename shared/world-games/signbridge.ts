import type { Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Plus or Minus Bridge (K, choose the operation for a story): friends come to a group or leave it, and the child lays a
// plus or a minus plank in the bridge. No total is ever asked. Tier 1: one change, the whole group shows. Tier 2: one
// change, a big leaf hides the group. Tier 3: two changes in a row behind the leaf, one plank each, in story order.

export type BridgeDir = "join" | "leave";

const THEMES = [
  ["crab", "🦀"],
  ["parrot", "🦜"],
  ["turtle", "🐢"],
  ["coconut", "🥥"],
] as const;

const PAIRS: readonly (readonly BridgeDir[])[] = [
  ["join", "join"],
  ["join", "leave"],
  ["leave", "join"],
  ["leave", "leave"],
];

const SIGN: Record<BridgeDir, string> = { join: "p", leave: "m" };
const LABEL: Record<string, string> = { p: "+", m: "−" };

export function signBridge(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const count = byTier(tier, 1, 1, 2);
  // The case is drawn first, so that neighbouring seeds (the samples) differ in it.
  const draw = ri(rng, 0, 99);
  const dirs: readonly BridgeDir[] = count === 1 ? [draw % 2 === 0 ? "join" : "leave"] : PAIRS[draw % PAIRS.length]!;
  const [theme, icon] = pick(rng, THEMES);
  const moved = dirs.map(() => ri(rng, 2, 3));
  // Every group along the way holds from 1 to 10.
  const starts = [3, 4, 5, 6, 7, 8].filter((s) => {
    let now = s;
    return dirs.every((d, i) => {
      now += d === "join" ? moved[i]! : -moved[i]!;
      return now >= 1 && now <= 10;
    }) && (count === 2 || s <= 6);
  });
  const start = starts[ri(rng, 0, starts.length - 1)]!;
  const hidden = tier > 1;
  const events = dirs.map((dir, i) => ({
    dir,
    moved: moved[i]!,
    side: rng() < 0.5 ? "left" : "right",
    text: `§sbg.${theme}.${dir}`,
  }));

  const correct = dirs.map((d) => SIGN[d]).join("");
  const ids = count === 1 ? ["p", "m"] : ["pp", "pm", "mp", "mm"];
  const misconception: Record<string, string> = {};
  for (const id of ids) {
    if (id === correct) continue;
    if (count === 1) misconception[id] = correct === "p" ? "minusForJoin" : "plusForLeave";
    else if (id[1] === correct[1]) misconception[id] = "first";
    else if (id[0] === correct[0]) misconception[id] = "second";
    else misconception[id] = id[0] === correct[1] && id[1] === correct[0] ? "order" : "both";
  }

  return {
    game: "signbridge",
    payload: {
      hidden,
      icon,
      start,
      opening: `§sbg.${theme}.${hidden ? "hidden" : "seen"}`,
      events,
      words: {
        story: "§sbg.story",
        leaf: "§sbg.leaf",
        plus: "§sbg.plus",
        minus: "§sbg.minus",
        gap: "§sbg.gap",
        empty: "§sbg.empty",
        remove: "§sbg.remove",
        replay: "§sbg.replay",
        hear: "§sbg.hear",
        how: "§sbg.how",
        lang: "§sbg.lang",
      },
    },
    correctId: correct,
    options: ids.map((id) => ({ id, label: [...id].map((c) => LABEL[c]).join(" ") })),
    prompt: `signbridge.${count === 2 ? "two" : hidden ? "hidden" : "seen"}`,
    vars: {},
    title: "op.signbridge",
    misconception,
  };
}
