import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Say It with Words (math words in play, Puzzleton): a detective friend's keys are on show and a speech bubble uses
// "more", "fewer", "the same" or "equal". The child puts keys in their own bag until the words are true.
// Tier 1: the child says the words; the friend's keys line up like the bag. Tier 2: the friend says them ("I have more
// than you", so the child needs fewer); the keys are spread out. Tier 3: two friends speak ("You have more than me"),
// with big and little keys; "more" and "fewer" come together, so the bag must land between the two groups.

export type SayWord = "more" | "fewer" | "same" | "equal";
export type SayFriend = "fox" | "owl";

/** The most keys the bag holds. */
export const SAY_MAX = 10;
/** The spread-out board is 4 by 3. */
export const SAY_CELLS = 12;

/**
 * The case is dealt from six slots per tier. The first two slots of each tier differ, so neighbouring rounds do not
 * repeat a word. In tier 1 the "same" sentence also says the groups are equal, so "equal" is met beside "the same".
 */
const CASES: Record<1 | 2 | 3, SayWord[]> = {
  1: ["same", "more", "fewer", "same", "more", "fewer"],
  2: ["more", "fewer", "same", "equal", "more", "fewer"],
  3: ["more", "fewer", "more", "fewer", "more", "fewer"],
};
const FACES: Record<SayFriend, string> = { fox: "🦊", owl: "🦉" };
const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
const amounts = upTo(SAY_MAX).map((i) => i + 1);

export function sayTray(rng: Rng, l: Level): Ask {
  const level = l.tier <= 1 ? 1 : l.tier === 2 ? 2 : 3;
  // The case comes from the second draw: the first one barely differs between neighbouring seeds.
  const big = rng() < 0.5;
  const word = CASES[level][ri(rng, 0, 5)]!;
  const alike = word === "same" || word === "equal";
  const [first, second] = shuffle(rng, ["fox", "owl"] as SayFriend[]) as [SayFriend, SayFriend];

  const friend = (id: SayFriend, count: number, size: "big" | "mid" | "small") => ({
    id,
    name: `§st.${id}`,
    face: FACES[id],
    size,
    cells: level === 1 ? upTo(count) : shuffle(rng, upTo(SAY_CELLS)).slice(0, count),
  });
  const bubble = (who: "me" | SayFriend, text: string) => ({
    who,
    name: who === "me" ? "§st.me" : `§st.${who}`,
    face: who === "me" ? "🙂" : FACES[who],
    text,
  });

  let friends: ReturnType<typeof friend>[];
  let bubbles: ReturnType<typeof bubble>[];
  let valid: number[];
  let tagOf: (m: number) => string;
  const vars: Ask["vars"] = {};

  if (level < 3) {
    const n = level === 1 ? ri(rng, 2, 5) : ri(rng, 3, 7);
    friends = [friend(first, n, "mid")];
    bubbles = [level === 1 ? bubble("me", `§st.i.${word}.${first}`) : bubble(first, `§st.they.${word}`)];
    vars["$who"] = `st.${first}`;
    if (alike) {
      valid = [n];
      tagOf = (m) => (m < n ? "addSome" : "takeSome");
    } else {
      // In the child's own sentence the word is about the bag; in the friend's it is about the friend, so it flips.
      const bagMore = level === 1 ? word === "more" : word === "fewer";
      valid = amounts.filter((m) => (bagMore ? m > n : m < n));
      const tag = level === 1 ? (bagMore ? "needMore" : "needFewer") : bagMore ? "friendFewer" : "friendMore";
      tagOf = () => tag;
    }
  } else {
    const sizes = big ? (["big", "small"] as const) : (["small", "big"] as const);
    // A "same" or "equal" clue would fix the answer by itself, so the two clues are always "more" and "fewer":
    // one gives the bottom of the range and the other the top.
    const low = ri(rng, 2, 5);
    const high = low + ri(rng, 2, 3);
    friends = shuffle(rng, [friend(first, low, sizes[0]), friend(second, high, sizes[1])]);
    const above = bubble(first, "§st.you.more");
    const below = bubble(second, "§st.you.fewer");
    // The word of the case is the one said first.
    bubbles = word === "more" ? [above, below] : [below, above];
    vars["$low"] = `st.${first}`;
    vars["$high"] = `st.${second}`;
    valid = amounts.filter((m) => m > low && m < high);
    tagOf = (m) => (m <= low ? "underBoth" : "overBoth");
  }

  // The answer is every bag size that makes the words true, written as one number or as a range such as "1-6".
  const low = valid[0]!;
  const high = valid[valid.length - 1]!;
  const correctId = low === high ? String(low) : `${String(low)}-${String(high)}`;
  const wrong = amounts.filter((m) => !valid.includes(m));
  const misconception: Record<string, string> = Object.fromEntries(wrong.map((m) => [String(m), tagOf(m)]));
  const options = shuffle(rng, [correctId, ...wrong.map(String)]).map((id) => ({ id, label: id }));

  return {
    game: "saytray",
    payload: {
      friends,
      bubbles,
      spread: level > 1,
      words: { talk: "§st.talk", bag: "§st.bag", out: "§st.out", key: "§st.key", add: "§st.add", done: "§st.done", lang: "§st.lang" },
    },
    correctId,
    options,
    rule: { kind: "anyOf", ids: [correctId, ...valid.map(String)] },
    prompt: level === 1 ? "sayTrayMe" : level === 2 ? "sayTrayFriend" : "sayTrayTwo",
    vars,
    title: "psr.sayTray",
    misconception,
  };
}
