import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level } from "./common.js";
import { lineEnd, lineSentence, lineStories, type LineStory } from "./storylines.js";

// Pier Signboard (K): a picture story on the shore, and empty boxes on a signboard. The child writes the story's number
// sentence with number and sign tiles. Tier 1: within 5, a "first" and a "next" picture, "=" already painted.
// Tier 2: 6 to 10, and the child places "=" too. Tier 3: one picture only, so the start of a leaving story is everyone on
// the sand and in the water together. The answer is the sentence, "3 + 2 = 5".

const CREATURES = ["🦀", "🐢", "🦆", "🐸"] as const;

type Five = [string, string, string, string, string];

/**
 * The sentence built from five boxes, in the one form it is judged in: joined groups may come in either order, and
 * "5 = 3 + 2" says the same as "3 + 2 = 5".
 */
export function signSentence(tokens: string[], story: LineStory): string {
  const ordered = (t: Five): Five => (story.join && t[1] === "+" && t[3] === "=" && t[0] === String(story.b) && t[2] === String(story.a) ? [t[2], t[1], t[0], t[3], t[4]] : t);
  const built = ordered(tokens as Five);
  if (built[1] === "=") {
    const turned = ordered([built[2], built[3], built[4], "=", built[0]]).join(" ");
    if (turned === lineSentence(story)) return turned;
  }
  return built.join(" ");
}

/** The wrong sentences a child is likely to build, each with the slip it shows. The first tag of a sentence wins. */
function slips(story: LineStory): Map<string, string> {
  const { join, a, b } = story;
  const e = lineEnd(story);
  const op = join ? "+" : "−";
  const right = lineSentence(story);
  const out = new Map<string, string>();
  const add = (tag: string, ...tokens: (string | number)[]): void => {
    const id = signSentence(tokens.map(String), story);
    if (id !== right && !out.has(id)) out.set(id, tag);
  };
  add("sign", a, join ? "−" : "+", b, "=", e);
  if (join && a > b) add("sign", a, "−", b, "=", a - b);
  if (!join && a + b <= 10) add("sign", a, "+", b, "=", a + b);
  if (join) {
    add("sign", e, "−", b, "=", a);
    add("order", e, "+", b, "=", a);
    add("order", a, "+", e, "=", b);
  } else {
    add("order", a, "−", e, "=", b);
    add("order", b, "−", a, "=", e);
    add("order", e, "−", b, "=", a);
  }
  add("equals", a, "=", b, op, e);
  add("equals", a, op, "=", b, e);
  for (let n = 1; n <= 10; n++) {
    if (n !== e) add("end", a, op, b, "=", n);
    if (n !== a) add("start", n, op, b, "=", e);
    if (n !== b) add("change", a, op, n, "=", e);
  }
  return out;
}

export function signboard(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  // How many come or go, then which way, then the start, each drawn on its own, so no one of them settles another.
  // The draws are cut into slices (not halves) so that neighbouring seeds, such as 1 and 2, roll different stories.
  const most = tier === 1 ? 4 : 6;
  const moving = 1 + (Math.floor(rng() * 12) % most);
  const join = Math.floor(rng() * 4) % 2 === 0;
  const story = pick(
    rng,
    lineStories(tier).filter((s) => s.join === join && s.b === moving),
  );
  const top = tier === 1 ? 5 : 10;
  const equals = tier > 1;
  const mode = tier === 3 ? "one" : "frames";
  const correctId = lineSentence(story);
  const wrong = slips(story);
  const options = shuffle(rng, [correctId, ...wrong.keys()]).map((id) => ({ id, label: id }));
  return {
    game: "signboard",
    payload: {
      mode,
      equals,
      join: story.join,
      a: story.a,
      b: story.b,
      icon: pick(rng, CREATURES),
      tiles: [...Array.from({ length: top }, (_, i) => String(i + 1)), "+", "−", ...(equals ? ["="] : [])],
      words: {
        story: "§sb.story",
        first: "§sb.first",
        next: "§sb.next",
        sand: "§sb.sand",
        come: "§sb.come",
        go: "§sb.go",
        sign: "§sb.sign",
        box: "§sb.box",
        empty: "§sb.empty",
        tile: "§sb.tile",
        how: "§sb.how",
      },
    },
    correctId,
    options,
    prompt: `signboard.${mode}`,
    vars: {},
    title: "op.signboard",
    misconception: Object.fromEntries(wrong),
  };
}
