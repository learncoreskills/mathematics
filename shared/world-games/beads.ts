import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Bead string (AB patterns): the child threads the next several beads of an A B A B string, one at a time, from a bowl.
// Tier 1: the two beads differ in colour AND shape, thread 2. Tier 2: they differ in one of the two, a third bead
// waits in the bowl, thread 3. Tier 3: they differ only in shape or only in size, thread 4.

export const BEAD_COLORS = ["red", "blue", "yellow", "green", "purple"] as const;
export const BEAD_SHAPES = ["round", "square", "star", "heart"] as const;
export const BEAD_SIZES = ["mid", "big", "small"] as const;

type Color = (typeof BEAD_COLORS)[number];
type Shape = (typeof BEAD_SHAPES)[number];
type Size = (typeof BEAD_SIZES)[number];

export interface Bead {
  id: string;
  color: Color;
  shape: Shape;
  size: Size;
  /** The bead's spoken name, a strings token. */
  name: string;
}

const bead = (color: Color, shape: Shape, size: Size = "mid"): Bead => ({ id: `${color}-${shape}-${size}`, color, shape, size, name: `§bead.${color}.${shape}.${size}` });

const EN_COLOR: Record<Color, string> = { red: "red", blue: "blue", yellow: "yellow", green: "green", purple: "purple" };
const FR_COLOR: Record<Color, string> = { red: "rouge", blue: "bleue", yellow: "jaune", green: "verte", purple: "violette" };
const EN_SHAPE: Record<Shape, string> = { round: "round", square: "square", star: "star", heart: "heart" };
const FR_SHAPE: Record<Shape, string> = { round: "ronde", square: "carrée", star: "étoile", heart: "cœur" };
const EN_SIZE: Record<Size, string> = { mid: "", big: "big ", small: "small " };
const FR_SIZE: Record<Size, string> = { mid: "", big: "grosse ", small: "petite " };

/** Every bead name in one language, as strings entries `bead.<color>.<shape>.<size>`. */
export function beadNames(lang: "en" | "fr"): Record<string, string> {
  const out: Record<string, string> = {};
  for (const c of BEAD_COLORS) {
    for (const s of BEAD_SHAPES) {
      for (const z of BEAD_SIZES) {
        out[`bead.${c}.${s}.${z}`] = lang === "en" ? `${EN_SIZE[z]}${EN_COLOR[c]} ${EN_SHAPE[s]} bead` : `${FR_SIZE[z]}perle ${FR_SHAPE[s]} ${FR_COLOR[c]}`;
      }
    }
  }
  return out;
}

/** The two beads of the pattern, plus (tiers 2 and 3) one that is not in it. */
function beadsFor(rng: Rng, tier: number): Bead[] {
  const colors = shuffle(rng, [...BEAD_COLORS]);
  const shapes = shuffle(rng, [...BEAD_SHAPES]);
  if (tier <= 1) return [bead(colors[0]!, shapes[0]!), bead(colors[1]!, shapes[1]!)];
  if (tier === 2) {
    if (pick(rng, ["color", "shape"]) === "shape") return shapes.slice(0, 3).map((s) => bead(colors[0]!, s));
    // Colour is the only difference: yellow is much lighter than the other, so it does not rest on hue alone.
    const [dark, spare] = shuffle<Color>(rng, ["red", "blue", "purple"]);
    return shuffle(rng, [bead("yellow", shapes[0]!), bead(dark!, shapes[0]!), bead(spare!, shapes[0]!)]);
  }
  if (pick(rng, ["shape", "size"]) === "shape") return shapes.slice(0, 3).map((s) => bead(colors[0]!, s));
  const [first, second] = shuffle<Size>(rng, ["big", "small"]);
  return [bead(colors[0]!, shapes[0]!, first!), bead(colors[0]!, shapes[0]!, second!), bead(colors[0]!, shapes[1]!, first!)];
}

/** Every sequence of `n` beads from the bowl. */
function sequences(bowl: Bead[], n: number): Bead[][] {
  return n === 0 ? [[]] : sequences(bowl, n - 1).flatMap((head) => bowl.map((b) => [...head, b]));
}

export function beadString(rng: Rng, l: Level): Ask {
  const set = beadsFor(rng, l.tier);
  const [a, b] = set as [Bead, Bead];
  // At least two full AB repeats in every tier, so only one unit explains the string. It ends on B (4 beads) or
  // on A (5 beads), so the first bead to thread is not always the same one.
  const shownCount = 4 + ri(rng, 0, 1);
  const slots = byTier(l.tier, 2, 3, 4);
  const at = (i: number): Bead => (i % 2 === 0 ? a : b);
  const shown = Array.from({ length: shownCount }, (_, i) => at(i));
  const answer = Array.from({ length: slots }, (_, i) => at(shownCount + i));
  const bowl = shuffle(rng, set);
  const id = (seq: Bead[]): string => seq.map((x) => x.id).join(",");
  const correctId = id(answer);
  // Every wrong string the child can build is named: a bead that is not in the pattern, the two beads swapped
  // (right turns, wrong first bead), or two twins side by side.
  const other = id(answer.map((x) => (x.id === a.id ? b : a)));
  const misconception: Record<string, string> = {};
  const options = [{ id: correctId, label: answer.map((x) => x.name).join(" + ") }];
  for (const seq of sequences(bowl, slots)) {
    const key = id(seq);
    if (key === correctId) continue;
    options.push({ id: key, label: seq.map((x) => x.name).join(" + ") });
    misconception[key] = seq.some((x) => x.id !== a.id && x.id !== b.id) ? "other-bead" : key === other ? "wrong-start" : "same-twice";
  }
  return {
    game: "beads",
    payload: {
      shown,
      bowl,
      slots,
      words: { string: "§beads.string", bowl: "§beads.bowl", spot: "§beads.spot" },
    },
    correctId,
    options,
    prompt: "beads",
    vars: { n: slots },
    title: "alg.beads",
    misconception,
  };
}
