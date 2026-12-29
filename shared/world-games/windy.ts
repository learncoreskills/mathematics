import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Windy Rooftop (compare two weights, Metrovia K): the same wind pushes two closed things on a roof. The lighter one
// slides further. The child starts the wind, then taps the lighter or the heavier one, as the roof's job asks.
// Both things on a roof start on the same line, and no thing appears on two roofs, so it never changes weight in a
// round. Tier 1: two roofs, same sizes, the heavy thing hardly moves. Tier 2: three roofs, sizes differ and sometimes
// mislead, both things move. Tier 3: both move a long way and their slides are closer, so the two trails must be
// compared; each roof has its own start line.

export type WindKind = "box" | "case" | "bag" | "drum" | "chest" | "bin";
export type WindJob = "lighter" | "heavier";

export interface WindThing {
  id: WindKind;
  name: string;
  size: 1 | 2 | 3;
  /** The roof's start line, and how far the wind pushes the thing from it (board units). */
  start: number;
  slide: number;
}

export interface WindRoof {
  job: WindJob;
  /** Top lane first. */
  things: [WindThing, WindThing];
}

const KINDS: WindKind[] = ["box", "case", "bag", "drum", "chest", "bin"];

/** The thing a roof's job asks for: the lighter one is the one the wind pushed further. */
export function windPick(roof: WindRoof): WindThing {
  const [a, b] = roof.things;
  const light = a.slide > b.slide ? a : b;
  return roof.job === "lighter" ? light : light === a ? b : a;
}

function roofFor(rng: Rng, tier: number, job: WindJob, kinds: [WindKind, WindKind]): WindRoof {
  const sizes: [1 | 2 | 3, 1 | 2 | 3] = tier <= 1 ? [2, 2] : pick<[1 | 2 | 3, 1 | 2 | 3]>(rng, [[1, 3], [3, 1]]);
  const start = tier >= 3 ? ri(rng, 40, 90) : 50;
  const light = tier <= 1 ? ri(rng, 210, 250) : tier === 2 ? ri(rng, 180, 240) : ri(rng, 180, 210);
  const heavy = tier <= 1 ? ri(rng, 0, 12) : tier === 2 ? ri(rng, 40, 70) : ri(rng, 110, 130);
  const thing = (i: 0 | 1, slide: number): WindThing => ({ id: kinds[i], name: `§wind.${kinds[i]}`, size: sizes[i], start, slide });
  const things: [WindThing, WindThing] = [thing(0, light), thing(1, heavy)];
  return { job, things: rng() < 0.5 ? things : [things[1], things[0]] };
}

const heavierOf = (r: WindRoof): WindThing => windPick({ ...r, job: "heavier" });

function roofsFor(rng: Rng, tier: number): WindRoof[] {
  const n = byTier(tier, 2, 3, 3);
  for (;;) {
    const jobs = Array.from({ length: n }, () => pick<WindJob>(rng, ["lighter", "heavier"]));
    // Both jobs in every round, so "tap the one that moved" never wins a round.
    if (new Set(jobs).size < 2) continue;
    const kinds = shuffle(rng, KINDS);
    const roofs = jobs.map((job, i) => roofFor(rng, tier, job, [kinds[2 * i]!, kinds[2 * i + 1]!]));
    if (tier >= 2) {
      // Size must neither give the answer nor always lie.
      const bigIsHeavy = roofs.map((r) => heavierOf(r).size === 3);
      if (new Set(bigIsHeavy).size < 2) continue;
    }
    return roofs;
  }
}

/** Every way of tapping one thing on each roof. */
function taps(roofs: WindRoof[]): WindThing[][] {
  return roofs.reduce<WindThing[][]>((all, r) => all.flatMap((head) => r.things.map((t) => [...head, t])), [[]]);
}

export function windyRoof(rng: Rng, l: Level): Ask {
  const roofs = roofsFor(rng, l.tier);
  const id = (got: WindThing[]): string => got.map((t) => t.id).join(",");
  const correctId = id(roofs.map(windPick));
  const bySize = id(roofs.map((r) => (r.job === "heavier" ? (r.things[0].size > r.things[1].size ? r.things[0] : r.things[1]) : r.things[0].size < r.things[1].size ? r.things[0] : r.things[1])));
  const options = [{ id: correctId, label: roofs.map((r) => windPick(r).name).join(" + ") }];
  const misconception: Record<string, string> = {};
  for (const got of taps(roofs)) {
    const key = id(got);
    if (key === correctId) continue;
    options.push({ id: key, label: got.map((t) => t.name).join(" + ") });
    const missed = new Set(roofs.filter((r, i) => got[i]!.id !== windPick(r).id).map((r) => r.job));
    const allMissed = roofs.every((r, i) => got[i]!.id !== windPick(r).id);
    misconception[key] = allMissed
      ? "swapped"
      : l.tier >= 2 && key === bySize
        ? "by-size"
        : missed.size === 2
          ? "both-jobs"
          : missed.has("lighter")
            ? "light-job"
            : "heavy-job";
  }
  return {
    game: "windy",
    payload: {
      roofs,
      words: {
        wind: "§wind.start",
        lighter: "§wind.lighter",
        heavier: "§wind.heavier",
        roof: "§wind.roof",
        far: "§wind.far",
        little: "§wind.little",
      },
    },
    correctId,
    options,
    prompt: "windy",
    vars: {},
    title: "mea.windy",
    misconception,
  };
}
