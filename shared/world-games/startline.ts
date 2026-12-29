import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Start Line (compare two lengths, Metrovia K): two harbour things lie crooked. The child slides them until their
// ends are lined up, then taps the longer (or shorter) one. Tier 1: two ribbons, a big difference, a tick on the
// start line. Tier 2: two different things (thin and thick), a smaller difference, no tick, sometimes the same
// length. Tier 3: tiny differences and one wavy ribbon or rope that must be pulled straight first.

/** The track is this many steps wide; the start line stands `LINE` steps from its left edge. */
export const TRACK = 20;
export const LINE = 3;

export type ThingKey = "redRibbon" | "blueRibbon" | "yellowRope" | "greenPlank" | "bluePipe";

export interface Strip {
  id: "top" | "bottom";
  thing: ThingKey;
  name: string;
  /** True length in steps. */
  len: number;
  /** Steps from the left edge of the track to the left end, at the start. */
  start: number;
  /** A wavy ribbon or rope covers only this many steps until it is pulled straight. */
  curl?: number;
}

const SOFT: ThingKey[] = ["redRibbon", "yellowRope"];
const ALL: ThingKey[] = ["redRibbon", "yellowRope", "greenPlank", "bluePipe"];

/** Two starting places that are not lined up (neither end) and not on the line; a "trap" lets the shorter one stick out further. */
function starts(rng: Rng, tier: number, longLen: number, shortLen: number): [number, number] {
  const places = (len: number): number[] =>
    Array.from({ length: TRACK - len + 1 }, (_, i) => i).filter((s) => s !== LINE && s <= 10 && (tier > 1 || s > LINE));
  const pairs: [number, number][] = [];
  for (const a of places(longLen)) for (const b of places(shortLen)) if (a !== b && a + longLen !== b + shortLen) pairs.push([a, b]);
  const trap = pairs.filter(([a, b]) => b + shortLen > a + longLen);
  return pick(rng, longLen !== shortLen && ri(rng, 0, 2) > 0 ? trap : pairs);
}

export function startLine(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const same = tier > 1 && ri(rng, 0, 3) === 0;
  const ask = pick(rng, ["long", "short"] as const);
  const shortLen = tier === 1 ? ri(rng, 4, 7) : ri(rng, 5, 9);
  const diff = same ? 0 : tier === 1 ? ri(rng, 3, 4) : tier === 2 ? 2 : 1;
  const longLen = shortLen + diff;

  let things: ThingKey[];
  let curled: ThingKey | undefined;
  if (tier === 1) things = shuffle(rng, ["redRibbon", "blueRibbon"] as ThingKey[]);
  else if (tier === 2) things = shuffle(rng, ALL).slice(0, 2);
  else {
    curled = pick(rng, SOFT);
    things = shuffle(rng, [curled, pick(rng, ALL.filter((t) => t !== curled))]);
  }

  const longAt = ri(rng, 0, 1);
  const [longStart, shortStart] = starts(rng, tier, longLen, shortLen);
  const rows: Strip[] = things.map((thing, i) => {
    const isLong = i === longAt;
    const len = isLong ? longLen : shortLen;
    return {
      id: i === 0 ? "top" : "bottom",
      thing,
      name: `§line.${thing}`,
      len,
      start: isLong ? longStart : shortStart,
      ...(thing === curled && { curl: Math.round(len * 0.6) }),
    };
  });

  const longId = rows[longAt]!.id;
  const shortId = rows[1 - longAt]!.id;
  const correctId = same ? "same" : ask === "long" ? longId : shortId;
  const options = rows.map((r) => ({ id: r.id as string, label: r.name }));
  if (tier > 1) options.push({ id: "same", label: "§line.same" });
  const misconception: Record<string, string> = {};
  for (const o of options) {
    if (o.id === correctId) continue;
    misconception[o.id] = same ? "missed-same" : o.id === "same" ? "said-same" : ask === "long" ? "picked-shorter" : "picked-longer";
  }

  return {
    game: "startline",
    payload: {
      rows,
      track: TRACK,
      line: LINE,
      tick: tier === 1,
      choices: options,
      words: {
        left: "§line.left",
        right: "§line.right",
        pull: "§line.pull",
        first: "§line.first",
        curled: "§line.curled",
        from: "§line.from",
        to: "§line.to",
        answers: "§line.answers",
        flag: "§line.flag",
      },
    },
    correctId,
    options,
    prompt: `line.${curled === undefined ? "" : "curl."}${ask}`,
    vars: {},
    title: "mea.startline",
    misconception,
  };
}
