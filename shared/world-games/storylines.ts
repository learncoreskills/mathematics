import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level, type Opt } from "./common.js";

// Story Match Lines (K): three story pictures on one shore, number sentences on the other, a line from each story to its
// own sentence. Two of the stories are always look-alikes (the same groups with opposite movement, or the same two numbers
// with opposite signs), so no single number settles a round. Tier 1: within 5, the movement is drawn, one sentence each.
// Tier 2: 6 to 10, one sentence too many. Tier 3: only "first" and "then" are drawn, so the child works out the change,
// and every start and every end is on two sentences.
// The answer is the sentence of each story in order, "3+2;5-2;4+1".

export interface LineStory {
  join: boolean;
  /** The number at the start, and how many come or go. */
  a: number;
  b: number;
}

export const lineEnd = ({ join, a, b }: LineStory): number => (join ? a + b : a - b);
export const lineId = ({ join, a, b }: LineStory): string => `${String(a)}${join ? "+" : "-"}${String(b)}`;
export const lineSentence = (s: LineStory): string => `${String(s.a)} ${s.join ? "+" : "−"} ${String(s.b)} = ${String(lineEnd(s))}`;

/** Shore animals only: each can sit on the sand and go into the water. */
const CREATURES = ["🦀", "🐢", "🦆", "🐸"] as const;

/** Every story of a tier: the larger of its start and end is within 5 (tier 1) or 6 to 10, and nobody is left with none. */
export function lineStories(tier: number): LineStory[] {
  const out: LineStory[] = [];
  for (const join of [true, false]) {
    for (let a = 1; a <= 10; a++) {
      for (let b = 1; b <= 10; b++) {
        const end = lineEnd({ join, a, b });
        const top = Math.max(a, end);
        if (end >= 1 && (tier === 1 ? top <= 5 : top >= 6 && top <= 10)) out.push({ join, a, b });
      }
    }
  }
  return out;
}

/** Two stories that are easy to mix up: the same groups moving the other way, or the same numbers with the other sign. */
function lookAlikes(rng: Rng, all: LineStory[]): [LineStory, LineStory] {
  const has = (s: LineStory): boolean => all.some((x) => lineId(x) === lineId(s));
  const pairs: [LineStory, LineStory][] = [];
  const kind = pick(rng, ["groups", "numbers"] as const);
  for (const s of all) {
    if (!s.join) continue;
    // "groups": s.a stay and s.b come, or s.a stay and s.b go.
    const other: LineStory = kind === "groups" ? { join: false, a: s.a + s.b, b: s.b } : { join: false, a: s.a, b: s.b };
    if (s.a !== s.b && has(other)) pairs.push([s, other]);
  }
  return pick(rng, pairs);
}

/** Every way to give each of `count` stories a different sentence out of `ids`. */
function assignments(ids: string[], count: number): string[][] {
  if (count === 0) return [[]];
  return ids.flatMap((id) => assignments(ids.filter((x) => x !== id), count - 1).map((rest) => [id, ...rest]));
}

/** "6 + 4" and "4 + 6" both tell either joining picture, so a round never holds the two. */
const turnaround = (s: LineStory, t: LineStory): boolean => s.join && t.join && s.a !== s.b && s.a === t.b && s.b === t.a;

interface Cards {
  stories: LineStory[];
  /** The extra sentences, which belong to no story. */
  spare: LineStory[];
}

/** Tiers 1 and 2: a look-alike pair and one more story; tier 2 adds a true sentence that shares a number with one. */
function movingCards(rng: Rng, tier: number): Cards {
  const all = lineStories(tier);
  const stories: LineStory[] = lookAlikes(rng, all);
  const fresh = (s: LineStory): boolean => stories.every((t) => lineId(s) !== lineId(t) && !turnaround(s, t));
  stories.push(pick(rng, all.filter(fresh)));
  if (tier === 1) return { stories, spare: [] };
  const near = all.filter((s) => fresh(s) && stories.some((t) => (s.a === t.a && Math.abs(s.b - t.b) <= 1) || (s.b === t.b && Math.abs(s.a - t.a) === 1)));
  return { stories, spare: [pick(rng, near)] };
}

/**
 * Tier 3: two starts and two ends make four sentences, so every start and every end is on two cards. Neither the "first"
 * picture nor the "then" picture settles a story alone.
 */
function crossedCards(rng: Rng): Cards {
  const all = lineStories(3);
  const byEnds = new Map(all.map((s) => [`${String(s.a)}>${String(lineEnd(s))}`, s]));
  const found: LineStory[][] = [];
  for (let x = 1; x <= 10; x++) {
    for (let y = x + 1; y <= 10; y++) {
      for (let r = 1; r <= 10; r++) {
        for (let q = r + 1; q <= 10; q++) {
          const cards = [`${String(x)}>${String(r)}`, `${String(x)}>${String(q)}`, `${String(y)}>${String(r)}`, `${String(y)}>${String(q)}`].flatMap((k) => byEnds.get(k) ?? []);
          const mixed = cards.some((s) => s.join) && cards.some((s) => !s.join);
          if (cards.length === 4 && mixed && !cards.some((s) => cards.some((t) => turnaround(s, t)))) found.push(cards);
        }
      }
    }
  }
  const cards = pick(rng, found);
  // The sentence left over is one whose absence still leaves a joining and a leaving story.
  const extra = pick(
    rng,
    cards.filter((s) => new Set(cards.filter((t) => t !== s).map((t) => t.join)).size === 2),
  );
  return { stories: cards.filter((s) => s !== extra), spare: [extra] };
}

export function storylines(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const cards = tier === 3 ? crossedCards(rng) : movingCards(rng, tier);
  const stories = shuffle(rng, cards.stories);
  const sentences = [...stories, ...cards.spare];
  const shown = shuffle(rng, sentences).map((s) => ({ id: lineId(s), label: lineSentence(s) }));

  const correct = stories.map(lineId);
  const correctId = correct.join(";");
  const label = new Map(shown.map((s) => [s.id, s.label]));
  const options: Opt[] = assignments(
    shown.map((s) => s.id),
    stories.length,
  ).map((ids) => ({ id: ids.join(";"), label: ids.map((id) => label.get(id)!).join(" · ") }));
  const misconception: Record<string, string> = {};
  for (const { id } of options) {
    if (id === correctId) continue;
    const flipped = id.split(";").some((sentence, i) => sentence.includes("+") !== stories[i]!.join);
    misconception[id] = !flipped ? "numbers" : tier === 3 ? "change" : "arrow";
  }

  const creatures = shuffle(rng, CREATURES);
  const mode = tier === 3 ? "after" : "move";
  return {
    game: "storylines",
    payload: {
      mode,
      stories: stories.map((s, i) => ({
        icon: creatures[i]!,
        join: s.join,
        // "move": how many stay put and how many are moving. "after": how many first and then.
        left: mode === "after" ? s.a : s.join ? s.a : lineEnd(s),
        right: mode === "after" ? lineEnd(s) : s.b,
      })),
      sentences: shown,
      words: {
        story: "§sl.story",
        sentence: "§sl.sentence",
        stories: "§sl.stories",
        sentences: "§sl.sentences",
        how: tier === 1 ? "§sl.how.move" : tier === 2 ? "§sl.how.extra" : "§sl.how.after",
        sand: "§sl.sand",
        come: "§sl.come",
        go: "§sl.go",
        first: "§sl.first",
        then: "§sl.then",
        linked: "§sl.linked",
        free: "§sl.free",
      },
    },
    correctId,
    options,
    prompt: `storylines.${mode}`,
    vars: {},
    title: "op.storylines",
    misconception,
  };
}
