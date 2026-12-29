import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { opts, pick, ri, sortRound } from "../../../../shared/world-games/common.js";
import { defineScriptedGame, type ScriptedAsk } from "../../../../shared/world-games/defineScripted.js";

import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

// Numeria G1: word cards onto stepping stones (tiers 1-2), then missing words and teen/ty look-alikes (tier 3).
// A word is written `⟦w:14⟧`; the shared text step turns it into "fourteen" or "quatorze".

const word = (n: number): string => `⟦w:${n}⟧`;
/** The "ty" word that sounds like a teen: 13 -> thirty, 14 -> forty ... 19 -> ninety. */
const tyOf = (n: number): number => (n - 10) * 10;

/** `k` distinct numbers from lo..hi. */
function distinct(rng: Rng, lo: number, hi: number, k: number): number[] {
  const all: number[] = [];
  for (let n = lo; n <= hi; n++) all.push(n);
  return shuffle(rng, all).slice(0, k);
}

function stones(rng: Rng, lo: number, hi: number, wrong: string): ScriptedAsk {
  const ns = distinct(rng, lo, hi, 3);
  const items = shuffle(rng, ns.map((n) => ({ id: `w${n}`, label: word(n) })));
  const bins = [...ns].sort((a, b) => a - b).map((n) => ({ id: `n${n}`, label: String(n), icon: "🪨" }));
  return {
    ...sortRound(items, bins, (id) => `n${id.slice(1)}`, "p.stones", {}),
    heading: "heading.stones",
    right: "nw.stones.right",
    wrong,
    cue: {},
  };
}

/** What to say after a miss: teens end in "teen", other numbers are counted up to. */
function nudge(n: number): Pick<ScriptedAsk, "right" | "wrong" | "cue"> {
  if (n >= 13 && n <= 19) return { right: "nw.right", wrong: "nw.teen.wrong", cue: { $stem: `nw.stem.${n}`, n, w: word(n) } };
  const [a, b, c] = n === 20 ? [18, 19, 20] : [n - 1, n, n + 1];
  return { right: "nw.right", wrong: "nw.count.wrong", cue: { a: word(a), b: word(b), c: word(c), n, w: word(n) } };
}

/** Right word plus two look-alikes, shuffled; the "ty" word comes first when there is one. */
function wordOptions(rng: Rng, n: number): string[] {
  const pool = [n - 2, n + 2, n - 3, n + 3].filter((x) => x >= 0 && x <= 20);
  const wrong = [...(n >= 13 && n <= 19 ? [tyOf(n)] : n === 20 ? [2] : []), ...shuffle(rng, pool)];
  return shuffle(rng, [n, ...wrong.slice(0, 2)]).map(word);
}

/** "twelve, ___, fourteen": the missing word of a counting row. */
function missing(rng: Rng, n: number): ScriptedAsk {
  const labels = wordOptions(rng, n);
  return {
    game: "pick",
    payload: { options: opts(labels), picture: { kind: "text", text: `${word(n - 1)}, ?, ${word(n + 1)}` } },
    correctId: word(n),
    options: opts(labels),
    prompt: "p.missing",
    vars: {},
    heading: "heading.words",
    ...nudge(n),
  };
}

/** A numeral on screen; which word says it? The teen and the ty look alike. */
function say(rng: Rng, n: number): ScriptedAsk {
  const labels = wordOptions(rng, n);
  return {
    game: "pick",
    payload: { options: opts(labels), picture: { kind: "text", text: String(n) } },
    correctId: word(n),
    options: opts(labels),
    prompt: "p.say",
    vars: {},
    heading: "heading.words",
    ...nudge(n),
  };
}

export default defineScriptedGame({
  manifest,
  strings: { en, fr },
  world: "ns",
  land: "G1",
  roll(tier, rng) {
    if (tier >= 3) return pick(rng, [(r: Rng) => missing(r, ri(r, 11, 19)), (r: Rng) => say(r, ri(r, 11, 20))])(rng);
    return tier === 2 ? stones(rng, 11, 20, "nw.stones2.wrong") : stones(rng, 0, 10, "nw.stones1.wrong");
  },
});
