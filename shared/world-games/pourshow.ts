import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level } from "./common.js";

// Pour Showdown (compare capacities by pouring, Pour & Balance Pier): three containers that look about the same size.
// The child fills one, pours it into another and reads what happens: water spills (the filled one holds more) or there is
// room left (it holds less). Tier 1: find the one that holds the most, the result is also written. Tier 2: most or least,
// the result is only drawn. Tier 3: put all three in order, most first.

export type PourShape = "jug" | "jar" | "bottle" | "pot" | "vase" | "mug";
export type PourMode = "most" | "least" | "order";

export interface PourContainer {
  id: string;
  shape: PourShape;
  /** A strings token. */
  name: string;
  /** How much it holds. Never shown: only pouring tells. */
  holds: number;
}

const SHAPES: PourShape[] = ["jug", "jar", "bottle", "pot", "vase", "mug"];
const AMOUNTS = [4, 6, 8, 10, 12];
const IDS = ["a", "b", "c"];

export function pourShow(rng: Rng, l: Level): Ask {
  const mode: PourMode = l.tier <= 1 ? "most" : l.tier === 2 ? pick(rng, ["most", "least"] as const) : "order";
  const shapes = shuffle(rng, SHAPES).slice(0, 3);
  const amounts = shuffle(rng, AMOUNTS).slice(0, 3);
  const containers: PourContainer[] = shapes.map((shape, i) => ({ id: IDS[i]!, shape, name: `§pourshow.c.${shape}`, holds: amounts[i]! }));
  const [top, mid, low] = [...containers].sort((x, y) => y.holds - x.holds) as [PourContainer, PourContainer, PourContainer];
  const misconception: Record<string, string> = {};
  let correctId: string;
  let options: { id: string; label: string }[];
  if (mode === "order") {
    const seq = (...xs: PourContainer[]): string => xs.map((x) => x.id).join(",");
    const opt = (...xs: PourContainer[]) => ({ id: seq(...xs), label: xs.map((x) => x.name).join(" + ") });
    correctId = seq(top, mid, low);
    options = [opt(top, mid, low), opt(low, mid, top), opt(top, low, mid), opt(mid, top, low), opt(mid, low, top), opt(low, top, mid)];
    misconception[seq(low, mid, top)] = "backwards";
    misconception[seq(top, low, mid)] = "one-pour";
    misconception[seq(mid, top, low)] = "one-pour";
    misconception[seq(mid, low, top)] = "mixed";
    misconception[seq(low, top, mid)] = "mixed";
  } else {
    const right = mode === "most" ? top : low;
    const opposite = mode === "most" ? low : top;
    correctId = right.id;
    options = containers.map((c) => ({ id: c.id, label: c.name }));
    misconception[opposite.id] = "backwards";
    misconception[mid.id] = "one-pour";
  }
  return {
    game: "pourshow",
    payload: {
      mode,
      containers,
      captions: l.tier <= 1,
      words: {
        pour: "§pourshow.pour",
        choose: mode === "order" ? "§pourshow.line" : mode === "most" ? "§pourshow.most" : "§pourshow.least",
        spill: "§pourshow.spill",
        room: "§pourshow.room",
        first: "§pourshow.first",
        log: "§pourshow.log",
        spot: "§pourshow.spot",
      },
    },
    correctId,
    options: shuffle(rng, options),
    prompt: `pourshow.${mode}`,
    vars: {},
    title: "mea.pourshow",
    misconception,
  };
}
