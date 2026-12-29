import type { Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Harbour Scale (the equals sign means "the same as", Balance Bay): a locked scale holds number crates on both pans.
// The child loads the starred pan until both sides weigh the same, then lets the scale go.
// Tier 1: two crates against one crate and a gap, totals to 10, cubes to count, small crates without limit.
// Tier 2: totals 11 to 18, numbers only, one crate of each weight, so bigger gaps need two or more crates.
// Tier 3: three crates on a side, or a balloon (take away) on either side.
// The answer is the weight the child adds: any set of crates with that total balances the scale.

export interface Load {
  crates: number[];
  /** A balloon tied to the pan takes this much away. */
  balloon?: number;
}

export type HarbourCase = "pair" | "three" | "awayThere" | "awayHere";

export const weigh = (l: Load): number => l.crates.reduce((a, b) => a + b, 0) - (l.balloon ?? 0);

/** The most weight a child can put on the pan is at most this (the options cover every weight up to it). */
export const MOST = 24;

interface Deal {
  other: Load;
  mine: Load;
}

function draw(rng: Rng, kind: HarbourCase, tier: number): Deal {
  if (kind === "three") {
    const [a, b, c] = [ri(rng, 2, 7), ri(rng, 2, 7), ri(rng, 2, 7)];
    return { other: { crates: [a, b, c] }, mine: { crates: [ri(rng, 2, 9)] } };
  }
  if (kind === "awayThere") return { other: { crates: [ri(rng, 10, 18)], balloon: ri(rng, 2, 7) }, mine: { crates: [ri(rng, 2, 12)] } };
  if (kind === "awayHere") return { other: { crates: [ri(rng, 2, 9), ri(rng, 2, 9)] }, mine: { crates: [ri(rng, 7, 12)], balloon: ri(rng, 2, 6) } };
  if (tier <= 1) return { other: { crates: [ri(rng, 1, 8), ri(rng, 1, 8)] }, mine: { crates: [ri(rng, 1, 8)] } };
  return { other: { crates: [ri(rng, 2, 9), ri(rng, 2, 9)] }, mine: { crates: [ri(rng, 2, 9)] } };
}

/** A round is good when the totals fit the tier and no visible crate can simply be copied across. */
function fits(d: Deal, kind: HarbourCase, tier: number): boolean {
  const total = weigh(d.other);
  const gap = total - weigh(d.mine);
  if (d.mine.crates.some((c) => d.other.crates.includes(c))) return false;
  if (weigh(d.mine) < 1) return false;
  if (tier <= 1) return total >= 5 && total <= 10 && gap >= 1 && gap <= 6;
  if (kind === "pair") return total >= 11 && total <= 18 && gap >= 3 && gap <= 12;
  if (kind === "three") return total >= 9 && total <= 18 && gap >= 3 && gap <= 12;
  if (kind === "awayThere") return total >= 5 && total <= 15 && gap >= 2 && gap <= 12 && d.mine.crates[0] !== d.other.balloon;
  return total >= 8 && total <= 15 && gap >= 2 && gap <= 12;
}

/** Why a weight `v` that does not balance might have been built. */
function slip(v: number, d: Deal, gap: number): string {
  const total = weigh(d.other);
  const balloon = d.other.balloon ?? d.mine.balloon;
  const shown = [d.other, d.mine].reduce((n, l) => n + l.crates.reduce((a, b) => a + b, 0) + (l.balloon ?? 0), 0);
  if (v === total) return "copied-total";
  if (balloon !== undefined && v === d.other.crates.reduce((a, b) => a + b, 0) - d.mine.crates.reduce((a, b) => a + b, 0)) return "balloon-ignored";
  if (v === shown) return "added-all";
  return v < gap ? "too-light" : "too-heavy";
}

export function harbourScale(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const kind: HarbourCase = tier < 3 ? "pair" : pick(rng, ["three", "awayThere", "awayHere"] as const);
  let d = draw(rng, kind, tier);
  for (let i = 0; i < 500 && !fits(d, kind, tier); i++) d = draw(rng, kind, tier);
  const gap = weigh(d.other) - weigh(d.mine);
  const starred = pick(rng, ["left", "right"] as const);
  const options = Array.from({ length: MOST }, (_, i) => ({ id: String(i + 1), label: String(i + 1) }));
  const misconception: Record<string, string> = {};
  for (const o of options) if (Number(o.id) !== gap) misconception[o.id] = slip(Number(o.id), d, gap);
  const word = (k: string): string => `§hs.${k}`;
  return {
    game: "harbourscale",
    payload: {
      left: starred === "left" ? d.mine : d.other,
      right: starred === "left" ? d.other : d.mine,
      starred,
      stock: tier === 1 ? [1, 2, 3] : [1, 2, 3, 4, 5, 6],
      once: tier > 1,
      most: 6,
      cubes: tier === 1,
      words: {
        left: word("left"),
        right: word("right"),
        star: word("star"),
        rule: word(tier === 1 ? "rule" : "ruleOnce"),
        rack: word("rack"),
        add: word("add"),
        off: word("off"),
        crate: word("crate"),
        balloon: word("balloon"),
        gap: word("gap"),
        locked: word("locked"),
        level: word("level"),
        tipped: word("tipped"),
        release: word("release"),
      },
    },
    correctId: String(gap),
    options,
    prompt: d.mine.balloon !== undefined || d.other.balloon !== undefined ? "harbourBalloon" : "harbourLoad",
    vars: {},
    title: "alg.harbour",
    misconception,
  };
}
