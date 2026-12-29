import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, type Ask, type Level } from "./common.js";

// Sign Painter (Sorting Square, Chartlands K): a pen of survey animals, and the child hangs up the picture sign that says
// what they ALL have in common. Every wrong sign is true of at least one animal but not all of them, so the only way to
// answer is to check a sign against every animal.
// Tier 1: 3 animals, 3 signs. Tier 2: 4 animals, 4 signs, near misses (true of all but one). Tier 3: 5 animals, 5 signs,
// two things are shared and both signs must be hung; every wrong sign is a near miss. The animal that breaks a near miss
// is a different one for each sign.

export type SignGroup = "colour" | "ears" | "coat" | "hat" | "scarf";

/** The looks a sign can name, by group. An animal has one colour, one kind of ears, at most one coat, maybe a hat or scarf. */
export const SIGN_VALUES: Record<SignGroup, string[]> = {
  colour: ["brown", "grey", "pink", "yellow"],
  ears: ["long", "round"],
  coat: ["spots", "stripes"],
  hat: ["hat"],
  scarf: ["scarf"],
};

export interface PenAnimal {
  id: string;
  colour: string;
  ears: string;
  /** "spots", "stripes" or "" (plain). */
  coat: string;
  hat: boolean;
  scarf: boolean;
  /** The animal's accessible name: its place in the pen and its looks (strings token text). */
  name: string;
}

/** Whether an animal has the look a sign names. */
export const hasSign = (a: PenAnimal, sign: string): boolean =>
  sign === "hat" ? a.hat : sign === "scarf" ? a.scarf : a.colour === sign || a.ears === sign || a.coat === sign;

/** A group no sign names: its looks vary, so nothing outside the signs is shared by the whole pen (bare heads aside). */
function noise(rng: Rng, group: SignGroup, n: number): string[] {
  const values = group === "colour" || group === "ears" ? SIGN_VALUES[group] : ["", ...SIGN_VALUES[group]];
  for (let k = 0; k < 80; k++) {
    const col = Array.from({ length: n }, () => pick(rng, values));
    if (new Set(col).size > 1) return col;
  }
  return Array.from({ length: n }, (_, i) => values[i % 2]!);
}

export function signs(rng: Rng, l: Level): Ask {
  const n = byTier(l.tier, 3, 4, 5);
  const need = l.tier >= 3 ? 2 : 1;
  const groups: SignGroup[] = l.tier <= 1 ? ["colour", "coat", "hat"] : ["colour", "ears", "coat", "hat", "scarf"];
  const order = shuffle(rng, groups);
  const targets = order.slice(0, need);
  const wrongGroups = order.slice(need, need + byTier(l.tier, 2, 3, 3));
  // How many animals have each wrong sign's look.
  const counts = shuffle(rng, byTier(l.tier, [2, 1], [3, 3, pick(rng, [1, 2])], [4, 4, 4]));
  // Each wrong sign is broken by its own animal, so looking at one animal is never enough.
  const breakers = shuffle(rng, Array.from({ length: n }, (_, i) => i));

  const cols = {} as Record<SignGroup, string[]>;
  for (const g of Object.keys(SIGN_VALUES) as SignGroup[]) cols[g] = noise(rng, g, n);
  const right: string[] = [];
  const wrong: string[] = [];
  for (const g of targets) {
    const v = pick(rng, SIGN_VALUES[g]);
    cols[g] = Array.from({ length: n }, () => v);
    right.push(v);
  }
  wrongGroups.forEach((g, w) => {
    const v = pick(rng, SIGN_VALUES[g]);
    const others = (g === "colour" || g === "ears" ? SIGN_VALUES[g] : ["", ...SIGN_VALUES[g]]).filter((x) => x !== v);
    const breaker = breakers[w]!;
    const rest = shuffle(rng, Array.from({ length: n }, (_, i) => i).filter((i) => i !== breaker));
    const having = new Set(rest.slice(0, counts[w]!));
    cols[g] = Array.from({ length: n }, (_, i) => (having.has(i) ? v : pick(rng, others)));
    wrong.push(v);
  });

  const animals: PenAnimal[] = Array.from({ length: n }, (_, i) => {
    const a = { colour: cols.colour[i]!, ears: cols.ears[i]!, coat: cols.coat[i]!, hat: cols.hat[i] === "hat", scarf: cols.scarf[i] === "scarf" };
    const looks = [a.colour, a.ears, a.coat, a.hat ? "hat" : "", a.scarf ? "scarf" : ""].filter((x) => x !== "");
    return { id: `a${i}`, ...a, name: `§sg.animal ${i + 1} (${looks.map((x) => `§sg.d.${x}`).join(", ")})` };
  });

  const offered = shuffle(rng, [...right, ...wrong]);
  // An answer is the hung signs' ids in alphabetical order.
  const answers = need === 1 ? offered.map((s) => [s]) : offered.flatMap((s, i) => offered.slice(i + 1).map((t) => [s, t]));
  const idOf = (set: string[]): string => [...set].sort().join(",");
  const correctId = idOf(right);
  const misconception: Record<string, string> = {};
  for (const set of answers) if (idOf(set) !== correctId) misconception[idOf(set)] = `some-${set.find((s) => wrong.includes(s))!}`;

  return {
    game: "signs",
    payload: {
      animals,
      signs: offered.map((s) => ({ id: s, label: `§sg.s.${s}` })),
      need,
      words: { pen: "§sg.pen", shelf: "§sg.shelf", hooks: "§sg.hooks", empty: "§sg.empty", down: "§sg.down" },
    },
    correctId,
    options: answers.map((set) => ({ id: idOf(set), label: set.map((s) => `§sg.s.${s}`).join(" + ") })),
    prompt: need === 1 ? "signOne" : "signTwo",
    vars: {},
    title: "dat.signs",
    misconception,
  };
}
