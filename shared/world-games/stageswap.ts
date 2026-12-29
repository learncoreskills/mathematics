import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level } from "./common.js";

// Stage Swap (in front of / behind / between, Teddy Trail): a little stage seen from the audience. The scenery stands
// still; the child sends each toy nearer or farther back until the stage matches a small photo, which the clues put
// into words. Tier 1: one toy, one scenery piece (in front or behind). Tier 2: one toy, two scenery pieces (between
// joins). Tier 3: two toys, two scenery pieces; toys sharing a place also need their own front/behind clue.

export type StageRel = "front" | "behind" | "between";

/** `a rel b`, or `a` between `b` and `c`, in a line that counts from the front of the stage. */
export interface StageClue {
  rel: StageRel;
  a: string;
  b: string;
  c?: string;
}

const EMOJI: Record<string, string> = { teddy: "🧸", cat: "🐱", duck: "🦆", car: "🚗", ball: "⚽", tree: "🌳", house: "🏠", box: "📦" };
export const STAGE_TOYS = ["teddy", "cat", "duck", "car", "ball"];
export const STAGE_SCENERY = ["tree", "house", "box"];

export function clueHolds(clue: StageClue, line: readonly string[]): boolean {
  const a = line.indexOf(clue.a);
  const b = line.indexOf(clue.b);
  if (clue.rel === "front") return a < b;
  if (clue.rel === "behind") return a > b;
  const c = line.indexOf(clue.c!);
  return (a - b) * (a - c) < 0;
}

/** Every front-to-back line the child can build: the toys go anywhere, the scenery keeps its own order. */
export function stageLines(scenery: readonly string[], toys: readonly string[]): string[][] {
  return toys.reduce<string[][]>(
    (lines, toy) => lines.flatMap((line) => Array.from({ length: line.length + 1 }, (_, i) => [...line.slice(0, i), toy, ...line.slice(i)])),
    [[...scenery]],
  );
}

/** The clue that names a toy's place among the scenery; `gap` counts the scenery pieces in front of it. */
function gapClue(rng: Rng, toy: string, gap: number, scenery: readonly string[]): StageClue {
  if (gap === 0) return { rel: "front", a: toy, b: scenery[0]! };
  if (gap === scenery.length) return { rel: "behind", a: toy, b: scenery[gap - 1]! };
  const [b, c] = shuffle(rng, [scenery[gap - 1]!, scenery[gap]!]) as [string, string];
  return { rel: "between", a: toy, b, c };
}

/** A clue as one sentence of strings tokens. */
function sentence(c: StageClue): string {
  const tail = c.rel === "between" ? ` §ss.and §ss.obj.${c.c!}` : "";
  return `§ss.sub.${c.a} §ss.rel.${c.rel} §ss.obj.${c.b}${tail}.`;
}

export function stageSwap(rng: Rng, l: Level): Ask {
  const scenery = shuffle(rng, [...STAGE_SCENERY]).slice(0, l.tier <= 1 ? 1 : 2);
  const toys = shuffle(rng, [...STAGE_TOYS]).slice(0, l.tier >= 3 ? 2 : 1);
  const gaps = Array.from({ length: scenery.length + 1 }, (_, i) => i);
  const first = pick(rng, gaps);
  // At the top tier the two toys share a place about half the time, so they must be ordered against each other.
  const places = toys.map((_, i) => (i === 0 ? first : pick(rng, [first, pick(rng, gaps.filter((g) => g !== first))])));
  const together = toys.length === 2 && places[0] === places[1];
  const secondInFront = together && pick(rng, [true, false]);
  const ordered = secondInFront ? [...toys].reverse() : toys;
  const target: string[] = [];
  for (const gap of gaps) {
    target.push(...ordered.filter((toy) => places[toys.indexOf(toy)] === gap));
    if (gap < scenery.length) target.push(scenery[gap]!);
  }
  const clues = toys.map((toy, i) => gapClue(rng, toy, places[i]!, scenery));
  if (together) clues.push({ rel: secondInFront ? "front" : "behind", a: toys[1]!, b: toys[0]! });

  const lines = stageLines(scenery, toys);
  const correctId = target.join(",");
  const misconception: Record<string, string> = {};
  for (const line of lines) {
    const broken = clues.find((c) => !clueHolds(c, line));
    if (broken !== undefined) misconception[line.join(",")] = broken.rel;
  }
  const piece = (id: string) => ({ id, emoji: EMOJI[id]!, name: `§ss.name.${id}` });
  return {
    game: "stage",
    payload: {
      scenery: scenery.map(piece),
      toys: toys.map(piece),
      goal: target,
      clues: clues.map((c) => sentence(c)),
      words: {
        stage: "§ss.stage",
        photo: "§ss.photo",
        wings: "§ss.wings",
        nearer: "§ss.nearer",
        farther: "§ss.farther",
        front: "§ss.front",
        back: "§ss.back",
        clues: "§ss.clues",
        hear: "§ss.hear",
        lang: "§ss.lang",
      },
    },
    correctId,
    options: lines.map((line) => ({ id: line.join(","), label: line.map((id) => `§ss.name.${id}`).join(", ") })),
    prompt: "stageswap",
    vars: {},
    title: "pos.stageswap",
    misconception,
  };
}
