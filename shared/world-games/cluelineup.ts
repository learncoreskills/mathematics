import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Clue Lineup (order three lengths, Metrovia): clue cards compare two pieces of cargo at a time and the child lines up
// all three. Tier 1: both clues say "longer" and each card shows the pair side by side, ends lined up. Tier 2: words
// only, both clues say "longer" or both say "shorter". Tier 3: words only, one clue of each, so the place of a name in
// the sentence tells nothing. Every tier asks for the longest first or the shortest first. The cargo is a ribbon, a
// rope and a stick in three of five colours: none has a length of its own, so only the clues give the order.

const KINDS = ["ribbon", "rope", "stick"] as const;
const HUES = ["red", "blue", "green", "yellow", "purple"] as const;
/** French grammatical gender of each kind, for the article and the adjective. */
const GENDER = { ribbon: "m", rope: "f", stick: "m" } as const;

export interface ClueCargo {
  id: string;
  kind: (typeof KINDS)[number];
  /** A colour name, not a hex code: scene text is number-formatted, which would break a code's digits. */
  hue: (typeof HUES)[number];
  /** The object's name, a strings token. */
  name: string;
  /** Length as a percentage of the widest bar. */
  size: number;
}

export type ClueWord = "long" | "short";

/** `a` is longer (or shorter) than `b`. */
export interface Clue {
  a: string;
  b: string;
  word: ClueWord;
}

export function clueLineup(rng: Rng, l: Level): Ask {
  // The same seed must not hand every tier the same cargo.
  for (let i = 1; i < l.tier; i++) rng();
  const kinds = shuffle(rng, [...KINDS]);
  const hues = shuffle(rng, [...HUES]);
  const sizes = [ri(rng, 80, 96), ri(rng, 52, 60), ri(rng, 24, 32)];
  const [long, mid, short] = kinds.map((kind, i): ClueCargo => {
    const hue = hues[i]!;
    return { id: `${kind}-${hue}`, kind, hue, name: `§cl.name.${kind}.${hue}`, size: sizes[i]! };
  }) as [ClueCargo, ClueCargo, ClueCargo];
  const longer = (a: ClueCargo, b: ClueCargo): Clue => ({ a: a.id, b: b.id, word: "long" });
  const shorter = (a: ClueCargo, b: ClueCargo): Clue => ({ a: a.id, b: b.id, word: "short" });

  let clues: Clue[];
  if (l.tier <= 1) clues = [longer(long, mid), longer(mid, short)];
  else if (l.tier === 2) clues = pick(rng, [[longer(long, mid), longer(mid, short)], [shorter(mid, long), shorter(short, mid)]]);
  // The middle object leads both sentences, or closes both.
  else clues = pick(rng, [[shorter(mid, long), longer(mid, short)], [longer(long, mid), shorter(short, mid)]]);

  const dir = pick<ClueWord>(rng, ["long", "short"]);
  const line = dir === "long" ? [long, mid, short] : [short, mid, long];
  const items = [long, mid, short];
  const byId = new Map(items.map((c) => [c.id, c]));
  const cards = shuffle(rng, clues).map((c, i) => {
    const a = byId.get(c.a)!;
    const b = byId.get(c.b)!;
    return {
      id: `clue${i}`,
      a: c.a,
      b: c.b,
      word: c.word,
      text: `§cl.The.${GENDER[a.kind]} §cl.noun.${a.kind}.${a.hue} §cl.${c.word}.${GENDER[a.kind]} §cl.the.${GENDER[b.kind]} §cl.noun.${b.kind}.${b.hue}.`,
      pictures: l.tier <= 1 ? shuffle(rng, [a, b]) : [],
    };
  });

  const id = (seq: ClueCargo[]): string => seq.map((c) => c.id).join(",");
  const correctId = id(line);
  const reverse = id([...line].reverse());
  const [x, y, z] = line as [ClueCargo, ClueCargo, ClueCargo];
  const orders = [[x, y, z], [x, z, y], [y, x, z], [y, z, x], [z, x, y], [z, y, x]];
  const options = orders.map((seq) => ({ id: id(seq), label: seq.map((c) => c.name).join(", ") }));
  const misconception: Record<string, string> = {};
  // Any order that is neither right nor backwards still agrees with exactly one of the two clues.
  for (const o of options) if (o.id !== correctId) misconception[o.id] = o.id === reverse ? "reverse" : "one-clue";

  return {
    game: "cluelineup",
    payload: {
      items: shuffle(rng, items),
      cards,
      dir,
      signs: dir === "long" ? ["§cl.longest", "§cl.shortest"] : ["§cl.shortest", "§cl.longest"],
      words: { cards: "§cl.cards", line: "§cl.line", cargo: "§cl.cargo", spot: "§cl.spot" },
    },
    correctId,
    options,
    prompt: `cluelineup.${dir}`,
    vars: {},
    title: "mea.clue",
    misconception,
  };
}
