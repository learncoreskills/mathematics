import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Tip the Jug (compare two capacities, Metrovia K). On each bench one container is full and the other empty. The child
// pours: the water spills (the full one held more), leaves room (it held less) or fills the other exactly (the same).
// Containers are drawn true to size (width x height = capacity), and the taller one does not always hold more.
// Tier 1: two benches ("more" and "less"), big differences. Tier 2: three benches, closer sizes, "the same" is possible.
// Tier 3: two such benches, then one where the child works out what pouring the other way would do, without seeing it.

export type TipKind = "jug" | "bucket" | "mug" | "pot" | "jar" | "tin";
export type TipJob = "more" | "less" | "back";
export type TipChoice = "a" | "b" | "same" | "spill" | "room" | "full";
type Relation = "trap" | "honest" | "same";

export interface TipVessel {
  id: TipKind;
  name: string;
  /** Drawn size in board units; `w * h` is what it holds. */
  w: number;
  h: number;
}

export interface TipBench {
  job: TipJob;
  /** The container that is full at the start. */
  from: "a" | "b";
  a: TipVessel;
  b: TipVessel;
}

const KINDS: TipKind[] = ["jug", "bucket", "mug", "pot", "jar", "tin"];

export const tipHolds = (v: TipVessel): number => Math.round(v.w * v.h);

/** The right choice on one bench. */
export function tipTruth(bench: TipBench): TipChoice {
  const { job, from, a, b } = bench;
  const [source, target] = from === "a" ? [a, b] : [b, a];
  if (job === "back") {
    const [s, t] = [tipHolds(source), tipHolds(target)];
    return t > s ? "spill" : t < s ? "room" : "full";
  }
  if (tipHolds(a) === tipHolds(b)) return "same";
  return (tipHolds(a) > tipHolds(b)) === (job === "more") ? "a" : "b";
}

const heights = (cap: number): [number, number] => [Math.max(36, Math.ceil(cap / 110)), Math.min(104, Math.floor(cap / 32))];

function benchFor(rng: Rng, tier: number, job: TipJob, rel: Relation, kinds: [TipKind, TipKind]): TipBench {
  for (;;) {
    const small = rel === "same" ? ri(rng, 2800, 5200) : ri(rng, 2200, 3600);
    const big = rel === "same" ? small : Math.round((small * (tier <= 1 ? ri(rng, 165, 190) : ri(rng, 135, 160))) / 100);
    const hs = ri(rng, ...heights(small));
    const hb = ri(rng, ...heights(big));
    // Heights always differ clearly, so the look of the pair never says who holds more.
    if (rel === "trap" ? hs - hb < 18 : rel === "honest" ? hb - hs < 18 : Math.abs(hb - hs) < 22) continue;
    const aIsBig = rng() < 0.5;
    const from: "a" | "b" = rng() < 0.5 ? "a" : "b";
    const vessel = (i: 0 | 1, cap: number, h: number): TipVessel => ({ id: kinds[i], name: `§tip.${kinds[i]}`, w: cap / h, h });
    const bench: TipBench = {
      job,
      from,
      a: aIsBig ? vessel(0, big, hb) : vessel(0, small, hs),
      b: aIsBig ? vessel(1, small, hs) : vessel(1, big, hb),
    };
    const [source, target] = from === "a" ? [bench.a, bench.b] : [bench.b, bench.a];
    // Room left over must be plain to see.
    if (rel !== "same" && tipHolds(target) > tipHolds(source) && target.h - tipHolds(source) / target.w < 12) continue;
    return bench;
  }
}

/** Relations for the comparing benches: when two or more differ, both a misleading and an honest pair appear. */
function relations(rng: Rng, n: number, sameChance: number): Relation[] {
  const same = rng() < sameChance ? 1 : 0;
  for (;;) {
    const differ = Array.from({ length: n - same }, () => pick<Relation>(rng, ["trap", "honest"]));
    if (differ.length > 1 && new Set(differ).size < 2) continue;
    return shuffle(rng, [...differ, ...(same ? ["same" as const] : [])]);
  }
}

function benchesFor(rng: Rng, tier: number): TipBench[] {
  const n = byTier(tier, 2, 3, 2);
  const jobs = shuffle<TipJob>(rng, ["more", "less", pick<TipJob>(rng, ["more", "less"])].slice(0, n) as TipJob[]);
  if (new Set(jobs).size < 2) return benchesFor(rng, tier);
  const rels =
    tier <= 1 ? jobs.map(() => pick<Relation>(rng, ["trap", "honest"])) : relations(rng, n, tier === 2 ? 0.6 : 0.4);
  const kinds = shuffle(rng, KINDS);
  const pair = (i: number): [TipKind, TipKind] => [kinds[2 * i]!, kinds[2 * i + 1]!];
  const benches = jobs.map((job, i) => benchFor(rng, tier, job, rels[i]!, pair(i)));
  if (tier >= 3) benches.push(benchFor(rng, tier, "back", pick<Relation>(rng, ["trap", "trap", "honest", "honest", "same"]), pair(2)));
  return benches;
}

/** Why one wrong choice on a bench happens. */
function slip(bench: TipBench, got: TipChoice): string {
  if (bench.job === "back") return "back";
  const truth = tipTruth(bench);
  if (truth === "same") return "same-missed";
  if (got === "same") return "not-same";
  const tall = bench.a.h > bench.b.h ? "a" : "b";
  return got === tall ? "tall" : bench.job;
}

export function tipJug(rng: Rng, l: Level): Ask {
  const benches = benchesFor(rng, l.tier);
  const same = l.tier >= 2;
  const choices = (b: TipBench): TipChoice[] => (b.job === "back" ? ["spill", "room", "full"] : same ? ["a", "b", "same"] : ["a", "b"]);
  const label = (got: TipChoice[]): string =>
    got.map((c, i) => (c === "a" || c === "b" ? benches[i]![c].name : `§tip.${c}`)).join(" + ");
  const truth = benches.map(tipTruth);
  const correctId = truth.join(",");
  const options = [{ id: correctId, label: label(truth) }];
  const misconception: Record<string, string> = {};
  const all = benches.reduce<TipChoice[][]>((heads, b) => heads.flatMap((h) => choices(b).map((c) => [...h, c])), [[]]);
  for (const got of all) {
    const id = got.join(",");
    if (id === correctId) continue;
    options.push({ id, label: label(got) });
    const at = got.findIndex((c, i) => c !== truth[i]);
    misconception[id] = slip(benches[at]!, got[at]!);
  }
  const word = (k: string): string => `§tip.${k}`;
  return {
    game: "tipjug",
    payload: {
      benches,
      same,
      words: {
        pour: word("pour"),
        more: word("more"),
        less: word("less"),
        back: word("back"),
        orSame: word("orSame"),
        same: word("same"),
        spill: word("spill"),
        room: word("room"),
        full: word("full"),
        empty: word("empty"),
        spilled: word("spilled"),
        partly: word("partly"),
        brim: word("brim"),
        bench: word("bench"),
      },
    },
    correctId,
    options,
    prompt: "tipjug",
    vars: {},
    title: "mea.tipjug",
    misconception,
  };
}
