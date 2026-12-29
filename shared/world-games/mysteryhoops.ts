import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { HoopBalloon } from "../scenes/world/types.js";
import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Mystery Hoops (Chartlands, sort by one criterion and name the rule): hoop A holds balloons that follow a secret rule,
// hoop B holds balloons that do not. The child sorts the new balloons and hangs the sign that says the rule.
// Tier 1: colour and shape, no false clue. Tier 2: adds size, and hoop A also shares one other trait that hoop B shows
// too. Tier 3: adds spots, two such false clues, and more balloons.

export type HoopTrait = "colour" | "shape" | "size" | "dots";

export const HOOP_VALUES: Record<HoopTrait, readonly string[]> = {
  colour: ["red", "blue", "yellow", "purple"],
  shape: ["round", "square", "star", "heart"],
  size: ["big", "small"],
  dots: ["dots", "plain"],
};

export const traitsOfTier = (tier: number): HoopTrait[] => byTier<HoopTrait[]>(tier, ["colour", "shape"], ["colour", "shape", "size"], ["colour", "shape", "size", "dots"]);

/** A sign is written `trait:value`, such as `colour:red`. */
export const fitsSign = (b: HoopBalloon, sign: string): boolean => {
  const [trait, value] = sign.split(":") as [HoopTrait, string];
  return b[trait] === value;
};

export type HoopVerdict = "right" | "halfway" | "sign" | "place" | "both";
export const HOOP_SLIPS: HoopVerdict[] = ["halfway", "sign", "place", "both"];

/** `placed` says which hoop (`a` or `b`) each new balloon was put in. */
export function judgeHoops(rule: string, shownA: HoopBalloon[], fresh: HoopBalloon[], placed: Record<string, "a" | "b">, sign: string): HoopVerdict {
  const placesRight = fresh.every((b) => placed[b.id] === (fitsSign(b, rule) ? "a" : "b"));
  if (sign === rule) return placesRight ? "right" : "place";
  // The sign is true of all the examples in hoop A, but it is a false clue.
  if (shownA.every((b) => fitsSign(b, sign))) return "halfway";
  return placesRight ? "sign" : "both";
}

type Look = Record<HoopTrait, string>;
const keyOf = (b: Look): string => `${b.colour}|${b.shape}|${b.size}|${b.dots}`;

export function mysteryHoops(rng: Rng, l: Level): Ask {
  const traits = traitsOfTier(l.tier);
  const trait = pick(rng, traits);
  const value = pick(rng, HOOP_VALUES[trait]);
  const rule = `${trait}:${value}`;
  const sizes = { a: 2, b: byTier(l.tier, 3, 3, 4), fresh: byTier(l.tier, 3, 4, 5) };
  const inside = byTier(l.tier, ri(rng, 1, 2), ri(rng, 1, 3), ri(rng, 2, 3));
  const signsOf = traits.flatMap((t) => HOOP_VALUES[t].map((v) => `${t}:${v}`));
  // With two values only (big / small), the other value is the same split said backwards, not a second rule.
  const others = signsOf.filter((s) => s !== rule && !(HOOP_VALUES[trait].length === 2 && s.startsWith(`${trait}:`)));
  const other = (t: HoopTrait, not: string): string => pick(rng, HOOP_VALUES[t].filter((v) => v !== not));
  const look = (fixed: Partial<Look>): Look => {
    const free = (t: HoopTrait): string => (traits.includes(t) ? pick(rng, HOOP_VALUES[t]) : HOOP_VALUES[t][t === "dots" ? 1 : 0]!);
    return { colour: free("colour"), shape: free("shape"), size: free("size"), dots: free("dots"), ...fixed };
  };

  for (let attempt = 0; attempt < 5000; attempt++) {
    const decoys = shuffle(rng, traits.filter((t) => t !== trait))
      .slice(0, l.tier - 1)
      .map((t) => [t, pick(rng, HOOP_VALUES[t])] as const);
    const clue = Object.fromEntries(decoys) as Partial<Look>;
    const left = Array.from({ length: sizes.a }, () => look({ ...clue, [trait]: value }));
    const right = Array.from({ length: sizes.b }, () => look({ [trait]: other(trait, value) }));

    // The new balloons include a trap on each side: one that looks like hoop A but breaks the rule, and one that
    // follows the rule but looks different from hoop A.
    const lure: Look = { ...pick(rng, left), [trait]: other(trait, value) };
    const lureTrait = decoys[0]?.[0] ?? traits.find((t) => t !== trait)!;
    const unlike = HOOP_VALUES[lureTrait].filter((v) => left.every((b) => b[lureTrait] !== v));
    const odd = look({ [trait]: value, [lureTrait]: pick(rng, unlike) });
    const fresh = [
      odd,
      ...Array.from({ length: inside - 1 }, () => look({ [trait]: value })),
      lure,
      ...Array.from({ length: sizes.fresh - inside - 1 }, () => look({ [trait]: other(trait, value) })),
    ];

    const every = [...left, ...right, ...fresh];
    if (new Set(every.map(keyOf)).size !== every.length) continue;
    const has = (b: Look, sign: string): boolean => fitsSign({ ...b, id: "", name: "" }, sign);
    const decoySigns = decoys.map(([t, v]) => `${t}:${v}`);
    const oneRuleOnly = others.every((s) => {
      const inA = left.filter((b) => has(b, s)).length;
      const inB = right.filter((b) => has(b, s)).length;
      if ((inA === left.length && inB === 0) || (inA === 0 && inB === right.length)) return false;
      // Only the planned false clues are shared by all of hoop A.
      return (inA === left.length) === decoySigns.includes(s);
    });
    if (!oneRuleOnly) continue;

    const name = (b: Look): string =>
      `§mh.balloon: ${traits.map((t) => `§mh.${b[t]}`).join(", ")}`;
    const made = (b: Look, id: string): HoopBalloon => ({ ...b, id, name: name(b) });
    const shownA = left.map((b, i) => made(b, `a${i}`));
    const shownB = right.map((b, i) => made(b, `b${i}`));
    const newOnes = shuffle(rng, fresh).map((b, i) => made(b, `n${i}`));

    const inHoopA = shuffle(rng, others.filter((s) => left.some((b) => has(b, s))));
    const rest = shuffle(rng, others.filter((s) => !inHoopA.includes(s)));
    const ordered = [...new Set([rule, ...decoySigns, ...inHoopA, ...rest])];
    const signs = shuffle(rng, ordered.slice(0, byTier(l.tier, 4, 5, 6))).map((id) => ({ id, text: `§mh.${id.split(":")[1]!}` }));

    const options = ["right", ...HOOP_SLIPS].map((id) => ({ id, label: `§mh.o.${id}` }));
    return {
      game: "mysteryhoops",
      payload: {
        shownA,
        shownB,
        fresh: newOnes,
        signs,
        rule,
        words: {
          headA: "§mh.headA",
          headB: "§mh.headB",
          hoopA: "§mh.hoopA",
          hoopB: "§mh.hoopB",
          put: "§mh.put",
          back: "§mh.back",
          tray: "§mh.tray",
          signs: "§mh.signs",
          not: "§mh.not",
        },
      },
      correctId: "right",
      options,
      prompt: "mysteryhoops",
      vars: {},
      misconception: Object.fromEntries(HOOP_SLIPS.map((s) => [s, s])),
    };
  }
  throw new Error("mysteryhoops: no balloons fit");
}
