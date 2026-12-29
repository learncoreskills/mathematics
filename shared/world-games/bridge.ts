import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Bridge Builder (keep trying another way, Puzzleton): a bridge has fallen. The child sees why and builds a new one.
// The river is `width` squares wide. Planks are laid left to right from a tray. Every join needs a post under it, a post
// can only stand on a river spot, and a thin stick sinks in mud where a wide block stays up.
// Cases. Tier 1: the plank was too short / the join had no post. Tier 2: lay the planks the other way round / use the
// wide block. Tier 3: swap two posts between mud and rock / change both the order and the post.
// An answer is `planks/posts`, for example `3-2/3b` (planks of 3 then 2, a block at square 3).

export type Ground = "rock" | "mud";
export type PostKind = "stick" | "block";
export interface Spot {
  at: number;
  ground: Ground;
}
export interface Post {
  at: number;
  kind: PostKind;
}
export interface Build {
  planks: number[];
  posts: Post[];
}
export type BridgeCase = "reach" | "post" | "turn" | "wide" | "swap" | "turnwide";
export type Fall = "short" | "air" | "sink";

export const buildId = ({ planks, posts }: Build): string =>
  `${planks.join("-")}/${[...posts]
    .sort((a, b) => a.at - b.at)
    .map((p) => `${String(p.at)}${p.kind[0]!}`)
    .join("+")}`;

/** Where and why a bridge falls, reading from the left bank; undefined when it holds. */
export function fallOf(width: number, spots: readonly Spot[], build: Build): { why: Fall; at: number; plank: number } | undefined {
  let end = 0;
  for (const [i, length] of build.planks.entries()) {
    end += length;
    if (end >= width) return undefined;
    if (i === build.planks.length - 1) break;
    const post = build.posts.find((p) => p.at === end);
    if (post === undefined) return { why: "air", at: end, plank: i };
    if (post.kind === "stick" && spots.find((s) => s.at === end)?.ground === "mud") return { why: "sink", at: end, plank: i };
  }
  return { why: "short", at: end, plank: build.planks.length - 1 };
}

/** Every bridge the tray and the spots allow. No plank can be laid once the far bank is reached. */
export function allBuilds(width: number, spots: readonly Spot[], tray: readonly number[], sticks: number, blocks: number): Build[] {
  const orders = new Map<string, number[]>();
  const lay = (planks: number[], left: number[], end: number): void => {
    if (planks.length > 0) orders.set(planks.join("-"), planks);
    if (end >= width) return;
    left.forEach((length, i) => lay([...planks, length], left.filter((_, k) => k !== i), end + length));
  };
  lay([], [...tray], 0);
  let postings: { posts: Post[]; sticks: number; blocks: number }[] = [{ posts: [], sticks, blocks }];
  for (const { at } of spots) {
    postings = postings.flatMap((p) => [
      p,
      ...(p.sticks > 0 ? [{ posts: [...p.posts, { at, kind: "stick" as const }], sticks: p.sticks - 1, blocks: p.blocks }] : []),
      ...(p.blocks > 0 ? [{ posts: [...p.posts, { at, kind: "block" as const }], sticks: p.sticks, blocks: p.blocks - 1 }] : []),
    ]);
  }
  return [...orders.values()].flatMap((planks) => postings.map(({ posts }) => ({ planks, posts })));
}

interface Round {
  width: number;
  spots: Spot[];
  tray: number[];
  sticks: number;
  blocks: number;
  fallen: Build;
  fix: Build;
}

const rock = (at: number): Spot => ({ at, ground: "rock" });
const mud = (at: number): Spot => ({ at, ground: "mud" });
const block = (at: number): Post => ({ at, kind: "block" });
const stick = (at: number): Post => ({ at, kind: "stick" });
const others = (width: number, taken: number[]): number[] => Array.from({ length: width - 1 }, (_, i) => i + 1).filter((n) => !taken.includes(n));

const ROUNDS: Record<BridgeCase, (rng: Rng) => Round> = {
  reach(rng) {
    const width = ri(rng, 3, 5);
    const short = ri(rng, 1, width - 1);
    const other = pick(rng, others(width, [short]));
    const long = ri(rng, width, width + 1);
    return { width, spots: [], tray: [short, other, long], sticks: 0, blocks: 0, fallen: { planks: [short], posts: [] }, fix: { planks: [long], posts: [] } };
  },
  post(rng) {
    const half = ri(rng, 2, 3);
    const width = half * 2;
    const decoy = pick(rng, others(width, [half]));
    return {
      width,
      spots: [rock(half), rock(decoy)],
      tray: [half, half, 1],
      sticks: 0,
      blocks: 1,
      fallen: { planks: [half, half], posts: [] },
      fix: { planks: [half, half], posts: [block(half)] },
    };
  },
  turn(rng) {
    const [x, y] = shuffle(rng, pick(rng, [[1, 3], [1, 4], [2, 3], [2, 4]])) as [number, number];
    return {
      width: x + y,
      spots: [rock(x)],
      tray: [x, y],
      sticks: 0,
      blocks: 1,
      fallen: { planks: [y, x], posts: [block(x)] },
      fix: { planks: [x, y], posts: [block(x)] },
    };
  },
  wide(rng) {
    const [a, b] = pick(rng, [[1, 3], [3, 1], [2, 2], [2, 3], [3, 2], [2, 4], [4, 2], [3, 3]]) as [number, number];
    return {
      width: a + b,
      spots: [mud(a)],
      tray: [a, b],
      sticks: 1,
      blocks: 1,
      fallen: { planks: [a, b], posts: [stick(a)] },
      fix: { planks: [a, b], posts: [block(a)] },
    };
  },
  swap(rng) {
    const planks = pick(rng, [[1, 2, 2], [2, 1, 2], [2, 2, 1], [1, 2, 3], [3, 2, 1], [3, 1, 2], [2, 1, 3], [1, 3, 2], [2, 3, 1]]);
    const [p, q, r] = planks as [number, number, number];
    const joins = [p, p + q];
    const soft = ri(rng, 0, 1);
    const wet = joins[soft]!;
    const hard = joins[1 - soft]!;
    return {
      width: p + q + r,
      spots: joins.map((at) => (at === wet ? mud(at) : rock(at))),
      tray: planks,
      sticks: 1,
      blocks: 1,
      fallen: { planks, posts: [stick(wet), block(hard)] },
      fix: { planks, posts: [block(wet), stick(hard)] },
    };
  },
  turnwide(rng) {
    const [x, y] = shuffle(rng, pick(rng, [[1, 3], [1, 4], [2, 3], [2, 4]])) as [number, number];
    const width = x + y;
    const decoy = pick(rng, others(width, [x, y]));
    return {
      width,
      spots: [mud(x), rock(decoy)],
      tray: [x, y],
      sticks: 1,
      blocks: 1,
      fallen: { planks: [y, x], posts: [stick(x)] },
      fix: { planks: [x, y], posts: [block(x)] },
    };
  },
};

export const BRIDGE_CASES: Record<1 | 2 | 3, readonly [BridgeCase, BridgeCase]> = {
  1: ["reach", "post"],
  2: ["turn", "wide"],
  3: ["swap", "turnwide"],
};

export function bridge(rng: Rng, l: Level): Ask {
  const tier = l.tier <= 1 ? 1 : l.tier === 2 ? 2 : 3;
  // Nearby seeds start alike, and each tier reads its own stretch of the stream.
  for (let skip = 0; skip < 11 + (tier - 1) * 53; skip++) rng();
  const kind = pick(rng, BRIDGE_CASES[tier]);
  const round = ROUNDS[kind](rng);
  const { width, sticks, blocks, fallen } = round;
  const spots = [...round.spots].sort((a, b) => a.at - b.at);
  const tray = shuffle(rng, round.tray);

  const builds = allBuilds(width, spots, tray, sticks, blocks);
  const winners = builds.filter((b) => fallOf(width, spots, b) === undefined).map(buildId);
  const correctId = buildId(round.fix);
  const misconception: Record<string, string> = {};
  for (const build of builds) {
    const fall = fallOf(width, spots, build);
    if (fall === undefined) continue;
    const id = buildId(build);
    misconception[id] = id === buildId(fallen) ? "same" : fall.why;
  }

  return {
    game: "bridge",
    payload: {
      case: kind,
      width,
      spots,
      tray,
      sticks,
      blocks,
      fallen,
      words: {
        old: "§br.old",
        mine: "§br.mine",
        tray: "§br.tray",
        plank: "§br.plank",
        spot: "§br.spot",
        rock: "§br.rock",
        mud: "§br.mud",
        none: "§br.none",
        stick: "§br.stick",
        block: "§br.block",
        test: "§br.test",
      },
    },
    correctId,
    // The other bridges that hold are right too (rule), so they are not listed among the wrong ones.
    options: [correctId, ...Object.keys(misconception)].map((id) => ({ id, label: id })),
    rule: { kind: "anyOf", ids: winners },
    prompt: `bridge.${kind === "reach" ? "plank" : sticks === 0 ? "post" : "two"}`,
    vars: {},
    title: "psr.bridge",
    misconception,
  };
}
