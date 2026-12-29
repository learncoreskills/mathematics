import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// ABC Parade (ABB and ABC patterns, Drumbeat Dell): a few lines of animals march by, each with its own repeating round.
// The child does two linked jobs for EVERY line: (1) sends in the next marchers, (2) gives the line its dance, a round of
// body moves with the same shape (frog cat cat -> clap stomp stomp). The animals never match the moves, so only the shape
// of the round (same or different, and in which order) tells the dance. Every line starts at the flag, at the start of a round.
// Tier 1: 2 lines, 1 marcher to add, 3 dances, round bars, the moves show under the marchers once a dance is chosen.
// Tier 2: 3 lines, 2 marchers to add, 3 dances, no bars, no preview. Tier 3: 3 lines, 3 marchers to add, 4 dances.
// Every line has three marchers waiting (an ABB line gets a stray one), so the number of buttons gives nothing away.

export type ParadeShape = "ABB" | "ABC" | "AAB" | "ABA";

/** The moves of each dance: clap, stomp, wave. */
const DANCES: Record<ParadeShape, string[]> = {
  ABB: ["clap", "stomp", "stomp"],
  ABC: ["clap", "stomp", "wave"],
  AAB: ["clap", "clap", "stomp"],
  ABA: ["clap", "stomp", "clap"],
};
const MOVE_EMOJI: Record<string, string> = { clap: "👏", stomp: "🦶", wave: "👋" };

const ANIMALS: [id: string, emoji: string][] = [
  ["frog", "🐸"], ["cat", "🐱"], ["lion", "🦁"], ["panda", "🐼"], ["duck", "🦆"], ["pig", "🐷"],
  ["fox", "🦊"], ["cow", "🐮"], ["monkey", "🐵"], ["bear", "🐻"], ["rabbit", "🐰"], ["tiger", "🐯"],
];

/** One line's answer: the marchers added, then the dance. */
export const paradeLineId = (added: string[], dance: string): string => `${added.join(".")}:${dance}`;

/** Every run of `n` of the ids. */
function runs(ids: string[], n: number): string[][] {
  return n === 0 ? [[]] : runs(ids, n - 1).flatMap((head) => ids.map((id) => [...head, id]));
}

export function paradeMarch(rng: Rng, l: Level): Ask {
  const lineCount = byTier(l.tier, 2, 3, 3);
  const add = byTier(l.tier, 1, 2, 3);
  const dances = byTier<ParadeShape[]>(l.tier, ["ABB", "ABC", "AAB"], ["ABB", "ABC", "AAB"], ["ABB", "ABC", "AAB", "ABA"]);
  const zoo = shuffle(rng, ANIMALS);

  // The lines practise ABB and ABC; from three lines on, both are always there.
  const shapes: ParadeShape[] = shuffle(rng, ["ABB", "ABC", pick(rng, ["ABB", "ABC"] as const)] as ParadeShape[]).slice(0, lineCount);
  const lines = shapes.map((shape, i) => {
    const cast = zoo.slice(i * 3, i * 3 + 3);
    const [a, b, c] = cast.map(([id]) => id) as [string, string, string];
    const unit = shape === "ABB" ? [a, b, b] : [a, b, c];
    // At least two whole rounds are on show.
    const length = 6 + ri(rng, 0, byTier(l.tier, 1, 2, 2));
    const at = (k: number): string => unit[k % 3]!;
    const shown = Array.from({ length }, (_, k) => at(k));
    const next = Array.from({ length: add }, (_, k) => at(length + k));
    return { shape, unit, shown, next, pads: shuffle(rng, [a, b, c]) };
  });

  const emoji = new Map(ANIMALS);
  const lineLabel = (added: string[], dance: ParadeShape): string =>
    `${added.map((id) => emoji.get(id)!).join("")} ${DANCES[dance].map((m) => MOVE_EMOJI[m]!).join("")}`;
  const right = lines.map((x) => paradeLineId(x.next, x.shape));
  const rightLabels = lines.map((x) => lineLabel(x.next, x.shape));
  const correctId = right.join("|");
  const options = [{ id: correctId, label: rightLabels.join(" / ") }];
  const misconception: Record<string, string> = {};
  const wrong = (i: number, added: string[], dance: ParadeShape, tag: string): void => {
    const id = right.map((r, j) => (j === i ? paradeLineId(added, dance) : r)).join("|");
    if (id === correctId || misconception[id] !== undefined) return;
    options.push({ id, label: rightLabels.map((r, j) => (j === i ? lineLabel(added, dance) : r)).join(" / ") });
    misconception[id] = tag;
  };
  lines.forEach((line, i) => {
    const last = line.shown[line.shown.length - 1]!;
    for (const dance of dances) wrong(i, line.next, dance, "dance");
    wrong(i, Array<string>(add).fill(last), line.shape, "repeat");
    wrong(i, Array.from({ length: add }, (_, k) => line.unit[k % 3]!), line.shape, "restart");
    for (const added of runs(line.pads, add)) wrong(i, added, line.shape, "next");
  });

  return {
    game: "parade",
    payload: {
      lines: lines.map((x) => ({ shown: x.shown, pads: x.pads })),
      animals: ANIMALS.filter(([id]) => lines.some((x) => x.pads.includes(id))).map(([id, e]) => ({ id, emoji: e, name: `§parade.${id}` })),
      dances: shuffle(rng, dances).map((id) => ({ id, moves: DANCES[id].map((m) => ({ emoji: MOVE_EMOJI[m]!, name: `§parade.${m}` })) })),
      add,
      bars: l.tier <= 1,
      preview: l.tier <= 1,
      words: {
        line: "§parade.line",
        flag: "§parade.flag",
        waiting: "§parade.waiting",
        dance: "§parade.dance",
        empty: "§parade.empty",
      },
    },
    correctId,
    options,
    prompt: "parade",
    vars: {},
    title: "alg.parade",
    misconception,
  };
}
