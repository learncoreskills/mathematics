import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level, type Opt } from "./common.js";

// Dance Maker (movement words, Wayfinder Reach): a ghost robot dances and the child lines up word cards to make their
// own robot dance the same. Up and down are read from the stage, forwards and backwards from the robot's nose, towards
// and away from Teddy, so a sideways step cannot be named from the screen direction alone. Every box says which words
// it takes (up/down, nose or Teddy) and Teddy is on stage only for Teddy steps, level with the robot, so each step has
// exactly one true word.
// Tier 1: two steps, one kind of sideways word, a footprint shows where the step started. Tier 2: three steps, no
// footprint. Tier 3: four steps, and one dance mixes nose steps and Teddy steps.

export type DanceSay = "updown" | "nose" | "teddy";
type SideSay = Exclude<DanceSay, "updown">;
export type DanceWord = "up" | "down" | "forwards" | "backwards" | "towards" | "away";
export type Side = "left" | "right";

/** The two words one box takes. */
export const BOX_WORDS: Record<DanceSay, readonly [DanceWord, DanceWord]> = { updown: ["up", "down"], nose: ["forwards", "backwards"], teddy: ["towards", "away"] };
const ORDER: readonly DanceWord[] = ["up", "down", "forwards", "backwards", "towards", "away"];

/** The word for one step from `from` to `to` (x 0..6 left to right, y 0..4 top to bottom). */
export function danceWord(say: DanceSay, from: [number, number], to: [number, number], facing: Side, teddy: Side): DanceWord {
  if (to[1] !== from[1]) return to[1] < from[1] ? "up" : "down";
  const right = to[0] > from[0];
  if (say === "nose") return right === (facing === "right") ? "forwards" : "backwards";
  return right === (teddy === "right") ? "towards" : "away";
}

function slip(given: DanceWord[], answer: DanceWord[]): string {
  if ([...given].sort().join() === [...answer].sort().join()) return "order";
  const i = answer.findIndex((w, k) => given[k] !== w);
  const want = answer[i]!;
  if (want === "up" || want === "down") return "updown";
  return want === "forwards" || want === "backwards" ? "nose" : "teddy";
}

export function danceMaker(rng: Rng, l: Level): Ask {
  // The first draws of neighbouring small seeds come out alike, so two are thrown away before the case is chosen.
  rng();
  rng();
  const coin = (): boolean => rng() < 0.5;
  const anySide = (): SideSay => (coin() ? "nose" : "teddy");
  let boxes: DanceSay[];
  if (l.tier >= 3) {
    boxes = ["updown", "nose", "teddy", coin() ? "updown" : anySide()];
  } else {
    const side = anySide();
    boxes = l.tier <= 1 ? ["updown", side] : ["updown", side, coin() ? "updown" : side];
  }
  const says = shuffle(rng, boxes);
  const facing: Side = coin() ? "left" : "right";
  const teddy: Side = coin() ? "left" : "right";
  const path: [number, number][] = [[3, 2]];
  for (const say of says) {
    const [x, y] = path[path.length - 1]!;
    let d = pick(rng, [-1, 1]);
    if (say !== "updown") {
      if (x + d < 1 || x + d > 5) d = -d;
      path.push([x + d, y]);
    } else {
      if (y + d < 0 || y + d > 4) d = -d;
      path.push([x, y + d]);
    }
  }
  const answer = says.map((say, i) => danceWord(say, path[i]!, path[i + 1]!, facing, teddy));
  const correctId = answer.join(",");
  const all = says.reduce<DanceWord[][]>((seqs, say) => seqs.flatMap((s) => BOX_WORDS[say].map((w) => [...s, w])), [[]]);
  const options: Opt[] = shuffle(rng, all).map((s) => ({ id: s.join(","), label: s.map((w) => `§dance.w.${w}`).join(" → ") }));
  const misconception = Object.fromEntries(all.filter((s) => s.join(",") !== correctId).map((s) => [s.join(","), slip(s, answer)]));
  const used = new Set<DanceWord>(says.flatMap((say) => BOX_WORDS[say]));
  return {
    game: "dancemaker",
    payload: {
      path,
      says,
      facing,
      ...(says.includes("teddy") ? { teddy } : {}),
      footprint: l.tier <= 1,
      cards: ORDER.filter((w) => used.has(w)).map((w) => ({ id: w, name: `§dance.w.${w}` })),
      words: {
        stage: "§dance.stage",
        ghost: "§dance.ghost",
        mine: "§dance.mine",
        watch: "§dance.watch",
        step: "§dance.step",
        boxes: "§dance.boxes",
        updownBox: "§dance.updownBox",
        updownRule: "§dance.updownRule",
        noseBox: "§dance.noseBox",
        teddyBox: "§dance.teddyBox",
        noseRule: "§dance.noseRule",
        teddyRule: "§dance.teddyRule",
        hear: "§dance.hear",
        lang: "§dance.lang",
      },
    },
    correctId,
    options,
    prompt: l.tier >= 3 ? "danceMix" : "dance",
    vars: {},
    misconception,
  };
}
