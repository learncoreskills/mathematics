import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, ri, type Ask, type Level } from "./common.js";

// Sky Gate (K, plus or minus for a picture): the gate shows a sign and the child lights every picture that fits it.
// Tier 1: parrots fly to or away from a branch. Tier 2: two still frames, before and after. Tier 3: two signs in order,
// three frames per picture. No total is ever asked.

export type GateDir = "join" | "leave";
export type GateMode = "fly" | "frames" | "two";

export interface GateCard {
  id: string;
  /** The birds in all at each moment: a rise is joining, a fall is taking away. */
  values: number[];
  /** Flying pictures: the side of the picture the flying birds are on. */
  side: "left" | "right";
}

const IDS = ["a", "b", "c", "d"] as const;
const PAIRS: readonly (readonly GateDir[])[] = [
  ["join", "join"],
  ["join", "leave"],
  ["leave", "join"],
  ["leave", "leave"],
];

/** Every non-empty set of the four pictures, as the answer ids. */
const SETS: string[] = Array.from({ length: 15 }, (_, n) => IDS.filter((_id, i) => ((n + 1) >> i) & 1).join("")).sort(
  (x, y) => x.length - y.length || x.localeCompare(y),
);

const key = (dirs: readonly GateDir[]): string => dirs.join(",");

function roll(rng: Rng, mode: GateMode, dirs: readonly GateDir[]): number[] {
  if (mode === "fly") {
    const stay = ri(rng, 1, 4);
    const all = stay + ri(rng, 1, 3);
    return dirs[0] === "join" ? [stay, all] : [all, stay];
  }
  if (mode === "frames") {
    const low = ri(rng, 2, 5);
    const high = low + ri(rng, 1, 3);
    return dirs[0] === "join" ? [low, high] : [high, low];
  }
  for (;;) {
    const values = [ri(rng, 1, 8)];
    for (const d of dirs) values.push(values[values.length - 1]! + (d === "join" ? 1 : -1) * ri(rng, 1, 3));
    if (values.every((v) => v >= 1 && v <= 8)) return values;
  }
}

/** Still frames: "a small first (or last) group means plus" must fail on at least one pair of pictures. */
function overlaps(values: readonly number[][]): boolean {
  const up = values.filter((v) => v[1]! > v[0]!);
  const down = values.filter((v) => v[1]! < v[0]!);
  return [0, 1].every((at) => {
    const a = up.map((v) => v[at]!);
    const b = down.map((v) => v[at]!);
    return at === 0 ? Math.max(...a) >= Math.min(...b) : Math.max(...b) >= Math.min(...a);
  });
}

export function skyGate(rng: Rng, l: Level): Ask {
  const mode = byTier<GateMode>(Math.min(3, Math.max(1, l.tier)), "fly", "frames", "two");
  // The case is drawn first, so that neighbouring seeds (the samples) differ in it.
  const draw = ri(rng, 0, 99);
  const gate: readonly GateDir[] = mode === "two" ? PAIRS[draw % PAIRS.length]! : [draw % 2 === 0 ? "join" : "leave"];
  const fits = ri(rng, 2, 3);

  let others: (readonly GateDir[])[];
  if (mode === "two") {
    const reversed = [gate[1]!, gate[0]!];
    const rest = shuffle(rng, PAIRS.filter((p) => key(p) !== key(gate) && key(p) !== key(reversed)));
    others = key(reversed) === key(gate) ? rest : [reversed, ...rest];
  } else {
    const opposite: readonly GateDir[] = [gate[0] === "join" ? "leave" : "join"];
    others = [opposite, opposite];
  }
  const patterns = [...Array.from({ length: fits }, () => gate), ...others.slice(0, IDS.length - fits)];

  let values: number[][];
  do values = patterns.map((p) => roll(rng, mode, p));
  while (new Set(values.map(String)).size < values.length || (mode === "frames" && !overlaps(values)));

  // The pictures are dealt into their places last. Tiers skip differently, so one seed does not deal them all alike.
  for (let skip = 1; skip < l.tier; skip++) rng();
  const dealt = shuffle(
    rng,
    values.map((v, i) => ({ values: v, fitsGate: i < fits })),
  );
  const cards: GateCard[] = dealt.map((c, i) => ({ id: IDS[i]!, values: c.values, side: rng() < 0.5 ? "left" : "right" }));
  const correct = IDS.filter((_id, i) => dealt[i]!.fitsGate).join("");

  const slipCase = mode === "two" ? "two" : `${mode}.${gate[0]!}`;
  const misconception: Record<string, string> = {};
  for (const set of SETS) {
    if (set === correct) continue;
    const chosen = [...set];
    const opposite = chosen.length === IDS.length - correct.length && chosen.every((c) => !correct.includes(c));
    const slip = opposite ? "swapped" : chosen.every((c) => correct.includes(c)) ? "missed" : "extra";
    misconception[set] = `${slip}.${slipCase}`;
  }

  return {
    game: "skygate",
    payload: {
      mode,
      gate,
      cards,
      words: {
        gate: "§skg.gate",
        plus: "§skg.plus",
        minus: "§skg.minus",
        then: "§skg.then",
        picture: "§skg.picture",
        sit: "§skg.sit",
        in: "§skg.in",
        out: "§skg.out",
        first: "§skg.first",
        next: "§skg.next",
        last: "§skg.last",
        replay: "§skg.replay",
        how: "§skg.how",
      },
    },
    correctId: correct,
    options: SETS.map((id) => ({ id, label: [...id].map((c) => String(IDS.indexOf(c as (typeof IDS)[number]) + 1)).join(" ") })),
    prompt: `skygate.${mode}`,
    vars: {},
    title: "op.skygate",
    misconception,
  };
}
