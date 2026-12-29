import { type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level } from "./common.js";

// Sketch in the Sand (K / G1 join and separate stories within 10): the child shows the story as a quick drawing (a dot
// for each one, a cross through each one that leaves) and then says how many there are now. Tier 1: the starting dots
// are already drawn, stories within 5. Tier 2: the child draws the start too, within 10. Tier 3: two changes in a row.
// The answer holds the drawing and the number, "<dots>x<crossed>n<number>", so both have to show the story.

export type SketchShape = "join" | "leave" | "joinLeave" | "leaveJoin";

/** Places in the sand: more than any story needs, so their number hints at nothing. */
export const SKETCH_SPOTS = 12;

const THINGS = [
  ["crab", "🦀"],
  ["shell", "🐚"],
  ["fish", "🐟"],
] as const;

export interface SketchStory {
  shape: SketchShape;
  a: number;
  b: number;
  /** The second change; 0 for a one-change story. */
  c: number;
}

/** Every story of a shape in a tier. All numbers in a sentence are 2 or more, so the words stay plural. */
export function sketchStories(tier: number, shape: SketchShape): SketchStory[] {
  const out: SketchStory[] = [];
  for (let a = 2; a <= 10; a++) {
    for (let b = 2; b <= 10; b++) {
      if (shape === "join") {
        const t = a + b;
        if (tier === 1 ? t <= 5 : t >= 6 && t <= 10) out.push({ shape, a, b, c: 0 });
      } else if (shape === "leave") {
        // Never half: then the number that leaves would be the answer.
        if (b < a && a !== 2 * b && (tier === 1 ? a <= 5 : a >= 6)) out.push({ shape, a, b, c: 0 });
      } else {
        for (let c = 2; c <= 8; c++) {
          if (b === c) continue; // the story would end where it began
          const end = shape === "joinLeave" ? a + b - c : a - b + c;
          const marks = shape === "joinLeave" ? a + b : a + c;
          if (shape === "leaveJoin" && b >= a) continue;
          if (end >= 1 && end <= 10 && marks <= 10) out.push({ shape, a, b, c });
        }
      }
    }
  }
  return out;
}

/** The drawing that shows the story: how many dots in all, and how many of them are crossed out. */
export function sketchDrawing({ shape, a, b, c }: SketchStory): { dots: number; crossed: number } {
  if (shape === "join") return { dots: a + b, crossed: 0 };
  if (shape === "leave") return { dots: a, crossed: b };
  if (shape === "joinLeave") return { dots: a + b, crossed: c };
  return { dots: a + c, crossed: b };
}

export const sketchCode = (dots: number, crossed: number, n: number): string => `${String(dots)}x${String(crossed)}n${String(n)}`;

export function sketch(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const shape = pick<SketchShape>(rng, tier === 3 ? ["joinLeave", "leaveJoin"] : ["join", "leave"]);
  const story = pick(rng, sketchStories(tier, shape));
  const { a, b, c } = story;
  const [thing, icon] = pick(rng, THINGS);
  const { dots, crossed } = sketchDrawing(story);
  const now = dots - crossed;
  const correctId = sketchCode(dots, crossed, now);
  const prefilled = tier === 1 ? a : 0;

  const misconception: Record<string, string> = {};
  const slip = (d: number, x: number, n: number, tag: string): void => {
    // The dots already in the sand cannot be taken away, and there are only so many places.
    if (d < prefilled || d > SKETCH_SPOTS || x < 0 || x > d || n < 0 || n > 10) return;
    const id = sketchCode(d, x, n);
    if (id !== correctId) misconception[id] ??= tag;
  };
  const drawn = (d: number, x: number, tag: string): void => slip(d, x, d - x, tag);

  for (let n = 0; n <= 10; n++) slip(dots, crossed, n, "count");
  if (shape === "join") {
    drawn(a, 0, "nochange");
    drawn(a, b, "crossed");
  } else if (shape === "leave") {
    drawn(a, 0, "nochange");
    drawn(a + b, 0, "added");
    drawn(a - b, 0, "erased");
  } else if (shape === "joinLeave") {
    drawn(a + b, 0, "half");
    drawn(a, c, "half");
    drawn(a + b + c, 0, "added");
  } else {
    drawn(a, b, "half");
    drawn(a + c, 0, "half");
    drawn(a + b + c, 0, "added");
  }
  drawn(dots - 1, crossed, "miscount");
  drawn(dots + 1, crossed, "miscount");
  if (crossed > 0) {
    drawn(dots, crossed - 1, "miscount");
    drawn(dots, crossed + 1, "miscount");
  }

  const options = [correctId, ...Object.keys(misconception)].map((id) => {
    const [d, x, n] = id.split(/[xn]/);
    return { id, label: `● ${d!}  ✕ ${x!}  → ${n!}` };
  });

  return {
    game: "sketch",
    payload: {
      shape,
      // The number sentence without its result, shown once the child has it.
      sum:
        shape === "join" ? `${String(a)} + ${String(b)}`
        : shape === "leave" ? `${String(a)} − ${String(b)}`
        : shape === "joinLeave" ? `${String(a)} + ${String(b)} − ${String(c)}`
        : `${String(a)} − ${String(b)} + ${String(c)}`,
      prefilled,
      spots: SKETCH_SPOTS,
      icon,
      words: {
        slate: "§sk.slate",
        how: "§sk.how",
        first: "§sk.first",
        spot: "§sk.spot",
        empty: "§sk.empty",
        dot: "§sk.dot",
        out: "§sk.out",
        ask: `§sk.ask.${thing}`,
        answer: "§sk.answer",
      },
    },
    correctId,
    options,
    prompt: `sketch.${shape}.${thing}`,
    vars: { a, b, c },
    title: "op.sketch",
    misconception,
  };
}
