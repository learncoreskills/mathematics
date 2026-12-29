import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Will It Fit? (compare lengths with a third object, Metrovia): the child copies one length with a string, carries the
// string to other places (never seen side by side) and says what goes through. Tier 1: measure one piece of furniture,
// try two doors with clear differences. Tier 2: three doors, closer differences. Tier 3: the other way round: measure one
// door, try three pieces of furniture. Sizes and places are percentages of the picture's width; nothing is ever equal.

// No emoji shows a table or a large storage chest, so those two carry `art` and the scene draws them.
const THINGS: readonly { key: string; icon: string; art?: "table" | "chest" }[] = [
  { key: "table", icon: "", art: "table" },
  { key: "bed", icon: "🛏️" },
  { key: "sofa", icon: "🛋️" },
  { key: "piano", icon: "🎹" },
  { key: "chest", icon: "", art: "chest" },
];

const DOORS = ["red", "blue", "green"] as const;

export interface FitPlace {
  id: string;
  kind: "door" | "thing";
  name: string;
  icon: string;
  /** Drawn by the scene in place of the icon. */
  art?: "table" | "chest";
  /** A colour name, not a hex code: scene text is number-formatted, which would break a code's digits. */
  color: (typeof DOORS)[number] | "wood" | "purple";
  /** Width of the furniture, or of the door's opening. */
  size: number;
  /** Where its left end is drawn, so its position says nothing about its size. */
  left: number;
}

/** The longest string the child can pull; no size is longer than what fits in the picture. */
export const FIT_STRING_MAX = 80;

const even = (rng: Rng, lo: number, hi: number): number => 2 * ri(rng, lo / 2, hi / 2);

export function willItFit(rng: Rng, l: Level): Ask {
  const things = shuffle(rng, [...THINGS]);
  const doors = shuffle(rng, [...DOORS]);
  const fromDoor = l.tier >= 3;
  const count = l.tier <= 1 ? 2 : 3;
  const size = fromDoor ? even(rng, 44, 60) : even(rng, 40, 60);
  const gaps = shuffle(rng, l.tier <= 1 ? [16, 18, 20, 22] : [6, 8, 10]);
  // One bit per place, never all zeros or all ones: each round has something that fits and something that does not.
  const pattern = ri(rng, 1, 2 ** count - 2);
  const fits = Array.from({ length: count }, (_, i) => ((pattern >> i) & 1) === 1);

  const door = (i: number, width: number, left: number): FitPlace => {
    const d = doors[i]!;
    return { id: `door-${d}`, kind: "door", name: `§fd.door.${d}`, icon: "🚪", color: d, size: width, left };
  };
  const thing = (i: number, width: number, left: number): FitPlace => {
    const t = things[i]!;
    return { id: `thing-${t.key}`, kind: "thing", name: `§fd.thing.${t.key}`, icon: t.icon, color: "wood", size: width, left, ...(t.art ? { art: t.art } : {}) };
  };

  const sourceLeft = even(rng, 2, 18);
  const source: FitPlace = fromDoor
    ? { id: "door", kind: "door", name: "§fd.door", icon: "🚪", color: "purple", size, left: sourceLeft }
    : thing(0, size, sourceLeft);
  const places = fits.map((yes, i): FitPlace => {
    // Through the door means: the furniture is shorter than the door is wide.
    const width = size + (yes === fromDoor ? -gaps[i]! : gaps[i]!);
    const left = even(rng, 2, 2 * Math.floor((98 - Math.max(width, size)) / 2));
    return fromDoor ? thing(i, width, left) : door(i, width, left);
  });

  const correctId = fits.map((yes) => (yes ? "y" : "n")).join("");
  const ids = Array.from({ length: 2 ** count }, (_, n) =>
    Array.from({ length: count }, (__, i) => ((n >> i) & 1 ? "y" : "n")).join(""),
  );
  const options = ids.map((id) => ({
    id,
    label: places.map((p, i) => `${p.name}: ${id[i] === "y" ? "§fd.fits" : "§fd.big"}`).join(", "),
  }));
  const misconception: Record<string, string> = {};
  for (const id of ids) {
    if (id === correctId) continue;
    const off = [...id].filter((c, i) => c !== correctId[i]).length;
    misconception[id] = off === count ? "flipped" : off === 1 ? "one-off" : "some-off";
  }

  const vars: Record<string, string> = fromDoor ? {} : { $thing: `fd.the.${things[0]!.key}` };
  return {
    game: "willitfit",
    payload: {
      source,
      places,
      max: FIT_STRING_MAX,
      words: {
        string: "§fd.string",
        hold: "§fd.hold",
        short: "§fd.short",
        long: "§fd.long",
        held: "§fd.held",
        fits: "§fd.fits",
        big: "§fd.big",
        walk: "§fd.walk",
        past: "§fd.past",
        before: "§fd.before",
      },
    },
    correctId,
    options,
    prompt: fromDoor ? "fitdoor.things" : "fitdoor.doors",
    vars,
    title: "mea.fitdoor",
    misconception,
  };
}
