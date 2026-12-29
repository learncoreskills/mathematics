import { type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level } from "./common.js";

// Finger Hands (K join and separate stories within 10): the story arrives one part at a time and the child acts it out
// on two hands (more come: fingers go up; some go: fingers go down), then says how many there are. Tier 1: within 5,
// each group is pictured and then hides. Tier 2: within 10, the numbers only. Tier 3: two changes in a row.
// The answer holds the fingers after each part and the number, "<f1>-<f2>[-<f3>]n<number>".

export type HandsShape = "join" | "leave" | "joinLeave" | "leaveJoin";

const THINGS = [
  ["crab", "🦀"],
  ["shell", "🐚"],
  ["fish", "🐟"],
] as const;

export interface HandsStory {
  shape: HandsShape;
  a: number;
  b: number;
  /** The second change; 0 for a one-change story. */
  c: number;
}

export interface HandsBeat {
  kind: "start" | "come" | "go";
  n: number;
}

export function handsBeats({ shape, a, b, c }: HandsStory): HandsBeat[] {
  const start: HandsBeat = { kind: "start", n: a };
  if (shape === "join") return [start, { kind: "come", n: b }];
  if (shape === "leave") return [start, { kind: "go", n: b }];
  if (shape === "joinLeave") return [start, { kind: "come", n: b }, { kind: "go", n: c }];
  return [start, { kind: "go", n: b }, { kind: "come", n: c }];
}

/** How many there are after each part of the story. */
export function handsTotals(story: HandsStory): number[] {
  let now = 0;
  return handsBeats(story).map(({ kind, n }) => (now += kind === "go" ? -n : n));
}

/** Every story of a shape in a tier. Every number in a sentence is 2 or more, so the words stay plural. */
export function handsStories(tier: number, shape: HandsShape): HandsStory[] {
  const out: HandsStory[] = [];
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
          if (shape === "leaveJoin" && b >= a) continue;
          const story = { shape, a, b, c };
          const totals = handsTotals(story);
          const end = totals[2] ?? 0;
          // The last number said is never the answer.
          if (end !== c && totals.every((t) => t >= 1 && t <= 10)) out.push(story);
        }
      }
    }
  }
  return out;
}

export const handsCode = (fingers: number[], n: number): string => `${fingers.join("-")}n${String(n)}`;

export function fingerHands(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const shape = pick<HandsShape>(rng, tier === 3 ? ["joinLeave", "leaveJoin"] : ["join", "leave"]);
  // Pick the ending first, so that no answer comes up much more often than the others.
  const stories = handsStories(tier, shape);
  const end = pick(rng, [...new Set(stories.map((s) => handsTotals(s).at(-1)!))]);
  const story = pick(rng, stories.filter((s) => handsTotals(s).at(-1) === end));
  const { a, b, c } = story;
  const [thing, icon] = pick(rng, THINGS);
  const totals = handsTotals(story);
  const correctId = handsCode(totals, end);

  const misconception: Record<string, string> = {};
  const slip = (fingers: number[], tag: string, n: number = fingers.at(-1)!): void => {
    if (n < 0 || n > 10 || fingers.some((f) => f < 0 || f > 10)) return;
    const id = handsCode(fingers, n);
    if (id !== correctId) misconception[id] ??= tag;
  };

  // The hands are right but the number is not.
  for (let n = 0; n <= 10; n++) slip(totals, "count", n);
  const beats = handsBeats(story);
  for (let i = 1; i < beats.length; i++) {
    const { kind, n } = beats[i]!;
    const before = totals[i - 1]!;
    const upTo = (f: number): number[] => {
      // The same slip carried through the parts that follow.
      const shift = f - totals[i]!;
      return totals.map((t, j) => (j < i ? t : t + shift));
    };
    slip(upTo(before), "nochange");
    slip(upTo(kind === "go" ? before + n : before - n), "wrongway");
    if (kind === "come") slip(upTo(n), "onlynew");
  }
  for (let i = 0; i < totals.length; i++) {
    for (const d of [-1, 1]) slip(totals.map((t, j) => (j >= i ? t + d : t)), i === 0 ? "start" : "miscount");
  }

  const options = [correctId, ...Object.keys(misconception)].map((id) => ({ id, label: `✋ ${id.replace(/-/g, " → ").replace("n", " · ")}` }));

  return {
    game: "hands",
    payload: {
      beats: beats.map((beat) => ({ ...beat })),
      pictures: tier === 1,
      icon,
      // The number sentence without its result, shown once the child has it.
      sum: beats.map(({ kind, n }) => (kind === "start" ? String(n) : `${kind === "go" ? "−" : "+"} ${String(n)}`)).join(" "),
      words: {
        how: "§fh.how",
        hands: "§fh.hands",
        finger: "§fh.finger",
        up: "§fh.up",
        down: "§fh.down",
        next: "§fh.next",
        answer: "§fh.answer",
        rock: "§fh.rock",
        start: `§fh.start.${thing}`,
        come: `§fh.come.${thing}`,
        go: `§fh.go.${thing}`,
        ask: `§fh.ask.${thing}`,
        things: `§fh.things.${thing}`,
      },
    },
    correctId,
    options,
    prompt: `hands.${shape}.${thing}`,
    vars: { a, b, c },
    title: "op.hands",
    misconception,
  };
}
