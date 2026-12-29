import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level } from "./common.js";

// Fair or Not Fair? (fair shares between 2 or 3, Operon Isles K): the island friends have already shared things out, and
// the child is the inspector. Each round shows 3 or 4 finished shares: fruit on plates, a cake cut into pieces (one piece
// each), a round cake whose slices were handed out, or a cake cut in a slanting line. The child stamps every share
// "fair" or "not fair" and then presses Check. Answer: every share with its stamp, "a=fair,b=unfair,c=fair".
// Each round has exactly one share of fruit; the others are cakes.
// Fair means every friend gets the same amount (the same number of pieces, or pieces of the same total size).
// Unfair shares keep what a fair one has (the same friends, the same kind of picture, often the same total), so only
// comparing what each friend gets can tell them apart.
// Tier 1: 3 shares, 2 friends, fruit with the number on each plate, cakes cut in two (across or from the middle) with
//         a clear gap; 1 or 2 fair.
// Tier 2: 4 shares, 2 or 3 friends, fruit without numbers (a friend may be just 1 short), up to 6 slices handed out,
//         cakes cut in 2 or 3 pieces with a smaller gap; 1 to 3 fair.
// Tier 3: 4 shares, bigger plates scattered about, slanting cuts (a fair cut can make pieces that look different),
//         2 or 3 sectors of different angles, sometimes up to 6 slices; 1 to 3 fair.

export type SplitType = "plates" | "slices" | "bar" | "sector" | "slant";

export interface SplitPart {
  /** Corners of a flat piece as x, y, x, y ... (empty for a sector). */
  pts: number[];
  /** A sector of the round cake: start and end angle in degrees, clockwise from the top (empty for a flat piece). */
  arc: number[];
  /** Which friend gets this piece. */
  who: number;
  /** Where the friend's face sits on the piece. */
  at: [number, number];
}

export interface SplitFriend {
  icon: string;
  name: string;
}

export interface SplitCard {
  id: string;
  type: SplitType;
  friends: SplitFriend[];
  /** The fruit on the plates. */
  icon: string;
  /** Pieces of fruit on each friend's plate (plates only). */
  counts: number[];
  /** Height of the cake picture (its width is 120). */
  vh: number;
  round: boolean;
  parts: SplitPart[];
}

export const CAKE_R = 56;

const SQUARE = 120;
const BAR_H = 60;

/** Area of a flat piece. */
export function polyArea(pts: number[]): number {
  let s = 0;
  for (let i = 0; i < pts.length; i += 2) {
    const j = (i + 2) % pts.length;
    s += pts[i]! * pts[j + 1]! - pts[j]! * pts[i + 1]!;
  }
  return Math.abs(s) / 2;
}

function polyCentre(pts: number[]): [number, number] {
  let a2 = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < pts.length; i += 2) {
    const j = (i + 2) % pts.length;
    const cross = pts[i]! * pts[j + 1]! - pts[j]! * pts[i + 1]!;
    a2 += cross;
    cx += (pts[i]! + pts[j]!) * cross;
    cy += (pts[i + 1]! + pts[j + 1]!) * cross;
  }
  if (Math.abs(a2) < 1e-9) {
    const n = pts.length / 2;
    return [pts.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0) / n, pts.filter((_, i) => i % 2 === 1).reduce((a, b) => a + b, 0) / n];
  }
  return [cx / (3 * a2), cy / (3 * a2)];
}

/** What each friend gets: the pieces of fruit, or the cake they are given (area, or degrees of a round cake). */
export function friendShares(card: SplitCard): number[] {
  const out = card.friends.map(() => 0);
  if (card.type === "plates") {
    card.counts.forEach((c, i) => {
      out[i] = c;
    });
    return out;
  }
  for (const part of card.parts) out[part.who] = (out[part.who] ?? 0) + (part.arc.length === 2 ? (part.arc[1] ?? 0) - (part.arc[0] ?? 0) : polyArea(part.pts));
  return out;
}

/** True when every friend gets the same amount. */
export function cardIsFair(card: SplitCard): boolean {
  const shares = friendShares(card);
  return shares.every((v) => Math.abs(v - shares[0]!) < 1e-6 * Math.max(1, Math.abs(shares[0]!)));
}

// Cut into slices so that neighbouring seeds, such as 1 and 2, roll different things.
const slice = (rng: Rng, lo: number, hi: number): number => lo + (Math.floor(rng() * (hi - lo + 1) * 7) % (hi - lo + 1));

const FRIENDS = [
  { icon: "🦀", id: "crab" },
  { icon: "🐢", id: "turtle" },
  { icon: "🦜", id: "parrot" },
] as const;
const FOODS = ["🥥", "🍍", "🍌", "🐟"] as const;

function friendsFor(rng: Rng, p: number): SplitFriend[] {
  return shuffle(rng, [...FRIENDS])
    .slice(0, p)
    .map((f) => ({ icon: f.icon, name: `§fs.n.${f.id}` }));
}

/** Pieces for each of `p` friends: all `each` when fair; else one friend short or over by 1, or a piece moved from one friend to another. */
function sharesFor(rng: Rng, p: number, each: number, fair: boolean, shortOdds: number): number[] {
  const counts: number[] = Array.from({ length: p }, () => each);
  if (fair) return counts;
  if (slice(rng, 0, 4) < shortOdds) {
    const i = slice(rng, 0, p - 1);
    counts[i] = counts[i]! + (slice(rng, 0, 1) === 0 ? -1 : 1);
    return counts;
  }
  const i = slice(rng, 0, p - 1);
  const j = (i + 1 + slice(rng, 0, p - 2)) % p;
  const m = slice(rng, 1, Math.min(2, each - 1));
  counts[i] = counts[i]! - m;
  counts[j] = counts[j]! + m;
  return counts;
}

const SHORT_ODDS = [0, 0, 2, 3] as const;

function platesCard(rng: Rng, tier: number, id: string, fair: boolean): SplitCard {
  const p = tier === 1 ? 2 : slice(rng, 2, 3);
  const [lo, hi] = tier === 1 ? [2, 5] : tier === 2 ? (p === 2 ? [2, 5] : [2, 4]) : p === 2 ? [3, 6] : [3, 5];
  const each = slice(rng, lo!, hi!);
  return { id, type: "plates", friends: friendsFor(rng, p), icon: pick(rng, FOODS), counts: sharesFor(rng, p, each, fair, SHORT_ODDS[tier]!), vh: 0, round: false, parts: [] };
}

/** A cake cut across into pieces of the given widths, one piece for each friend. */
function barCard(rng: Rng, tier: number, id: string, fair: boolean): SplitCard {
  const p = tier === 1 ? 2 : slice(rng, 2, 3);
  const total = tier === 1 ? 8 : p === 2 ? 10 : 12;
  const evenly = Array.from({ length: p }, () => total / p);
  const gaps: number[][] =
    tier === 1
      ? [
          [2, 6],
          [1, 7],
        ]
      : p === 2
        ? [
            [3, 7],
            [4, 6],
          ]
        : [
            [2, 4, 6],
            [3, 3, 6],
            [2, 5, 5],
            [2, 3, 7],
          ];
  const widths = shuffle(rng, fair ? evenly : pick(rng, gaps));
  const unit = SQUARE / total;
  let x = 0;
  const parts: SplitPart[] = widths.map((w, who) => {
    const x0 = x * unit;
    x += w;
    const x1 = x * unit;
    return { pts: [x0, 0, x1, 0, x1, BAR_H, x0, BAR_H], arc: [], who, at: [(x0 + x1) / 2, BAR_H / 2] };
  });
  return { id, type: "bar", friends: friendsFor(rng, p), icon: "", counts: [], vh: BAR_H, round: false, parts };
}

/** More slices than this is too much counting for the youngest children. */
const MAX_SLICES = 6;

/** A round cake cut into equal slices, handed out in colours. */
function slicesCard(rng: Rng, tier: number, id: string, fair: boolean): SplitCard {
  const sizes: [number, number][] = [[2, 2], [2, 3], [3, 2]];
  const [p, k] = pick(rng, sizes);
  let counts = sharesFor(rng, p, k, fair, SHORT_ODDS[tier]!);
  // a friend "over by 1" would make a seventh slice: that friend is 1 short instead
  if (counts.reduce((a, b) => a + b, 0) > MAX_SLICES) counts = counts.map((c) => (c > k ? k - 1 : c));
  const whos = shuffle(
    rng,
    counts.flatMap((c, who) => Array.from({ length: c }, () => who)),
  );
  const step = 360 / whos.length;
  const off = slice(rng, 0, 359);
  const parts = whos.map((who, i) => sector(off + i * step, off + (i + 1) * step, who, 38));
  return { id, type: "slices", friends: friendsFor(rng, p), icon: "", counts: [], vh: SQUARE, round: true, parts };
}

function sector(a0: number, a1: number, who: number, radius: number): SplitPart {
  const mid = ((a0 + a1) / 2) * (Math.PI / 180);
  return { pts: [], arc: [a0, a1], who, at: [SQUARE / 2 + radius * Math.sin(mid), SQUARE / 2 - radius * Math.cos(mid)] };
}

const SECTOR_FAIR: Record<number, number[]> = { 2: [180, 180], 3: [120, 120, 120] };
const SECTOR_UNFAIR: Record<number, number[][]> = {
  2: [
    [90, 270],
    [120, 240],
    [150, 210],
  ],
  3: [
    [90, 90, 180],
    [60, 150, 150],
    [90, 120, 150],
  ],
};

/** A round cake cut by lines from the middle: one sector for each friend (2 friends and a clear gap in tier 1). */
function sectorCard(rng: Rng, tier: number, id: string, fair: boolean): SplitCard {
  const p = tier === 1 ? 2 : slice(rng, 2, 3);
  const unfair = tier === 1 ? SECTOR_UNFAIR[2]!.slice(0, 2) : SECTOR_UNFAIR[p]!;
  const angles = shuffle(rng, fair ? SECTOR_FAIR[p]! : pick(rng, unfair));
  const off = slice(rng, 0, 359);
  let at = off;
  const parts = angles.map((a, who) => {
    const part = sector(at, at + a, who, p === 2 ? 30 : 34);
    at += a;
    return part;
  });
  return { id, type: "sector", friends: friendsFor(rng, p), icon: "", counts: [], vh: SQUARE, round: true, parts };
}

/** A square cake cut by one straight line from the top edge to the bottom edge (or turned on its side). */
function slantCard(rng: Rng, id: string, fair: boolean): SplitCard {
  let a: number;
  let b: number;
  if (fair) {
    a = slice(rng, 1, 9);
    b = 10 - a;
  } else {
    const s = pick(rng, [6, 7, 8, 12, 13, 14]);
    a = slice(rng, Math.max(0, s - 10), Math.min(10, s));
    b = s - a;
  }
  const u = SQUARE / 10;
  const flip = slice(rng, 0, 1) === 1;
  const turn = (pts: number[]): number[] => (flip ? pts.map((_, i) => pts[i % 2 === 0 ? i + 1 : i - 1]!) : pts);
  const shapes = [
    [0, 0, a * u, 0, b * u, SQUARE, 0, SQUARE],
    [a * u, 0, SQUARE, 0, SQUARE, SQUARE, b * u, SQUARE],
  ].map(turn);
  const parts: SplitPart[] = shapes.map((pts, who) => ({ pts, arc: [], who, at: polyCentre(pts) }));
  return { id, type: "slant", friends: friendsFor(rng, 2), icon: "", counts: [], vh: SQUARE, round: false, parts };
}

function makeCard(rng: Rng, tier: number, type: SplitType, id: string, fair: boolean): SplitCard {
  switch (type) {
    case "plates":
      return platesCard(rng, tier, id, fair);
    case "bar":
      return barCard(rng, tier, id, fair);
    case "slices":
      return slicesCard(rng, tier, id, fair);
    case "sector":
      return sectorCard(rng, tier, id, fair);
    case "slant":
      return slantCard(rng, id, fair);
  }
}

/** The cakes every round of a tier has, and the kinds that fill the places left. */
const CAKES: Record<number, { always: SplitType[]; fill: SplitType[] }> = {
  1: { always: [], fill: ["bar", "sector"] },
  2: { always: ["slices", "bar"], fill: ["slices", "bar"] },
  3: { always: ["slant", "sector"], fill: ["slant", "sector", "slices"] },
};

/** The kinds of the shares in a round: one of fruit, all the others cakes, in any order. */
function kindsFor(rng: Rng, tier: number, n: number): SplitType[] {
  const { always, fill } = CAKES[tier]!;
  const kinds: SplitType[] = ["plates", ...always];
  while (kinds.length < n) kinds.push(pick(rng, fill));
  return shuffle(rng, kinds);
}

/**
 * A fresh generator made from several draws of the given one, scrambled. The first draws of neighbouring seeds are
 * alike, which would put "fair" and "not fair" in the same places round after round.
 */
function stir(rng: Rng): Rng {
  let h = 0x9e3779b9;
  for (let i = 0; i < 8; i++) {
    h = Math.imul(h ^ Math.floor(rng() * 4294967296), 0x85ebca6b);
    h ^= h >>> 13;
  }
  return (() => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), h | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }) as Rng;
}

/**
 * What a share looks like, leaving out which animals are in it and which side or way round a piece is: two shares with
 * the same value would be one question asked twice, and the child could copy the first stamp.
 */
export function cardShape(card: SplitCard): string {
  const sorted = (values: number[]): string => values.map((v) => v.toFixed(3)).sort().join(" ");
  const pieces = card.parts.map((p) => (p.arc.length === 2 ? (p.arc[1] ?? 0) - (p.arc[0] ?? 0) : polyArea(p.pts)));
  // fair slanting cuts all halve the cake, so how far the cut leans tells them apart
  const cut = card.type === "slant" ? card.parts[0]!.pts : [];
  const lean = cut.length > 0 ? Math.abs(cut[2]! - cut[4]!) + Math.abs(cut[3]! - cut[5]!) : 0;
  return `${card.type}|${sorted(pieces)}|${sorted(friendShares(card))}|${lean.toFixed(3)}`;
}

/** The cards of a round, each rolled again until it looks like none before it (tier 1 may also change the kind of cake). */
function cardsFor(rng: Rng, tier: number, kinds: SplitType[], truth: boolean[]): SplitCard[] {
  const cards: SplitCard[] = [];
  const seen = new Set<string>();
  kinds.forEach((kind, i) => {
    let type = kind;
    let card = makeCard(rng, tier, type, "abcd"[i]!, truth[i]!);
    while (seen.has(cardShape(card))) {
      // tier 1 has only one even cut across, so a second fair cake has to be cut from the middle
      if (tier === 1) type = pick(rng, CAKES[1]!.fill);
      card = makeCard(rng, tier, type, "abcd"[i]!, truth[i]!);
    }
    seen.add(cardShape(card));
    cards.push(card);
  });
  return cards;
}

/** Which group a card's slip belongs to (for the reason shown). */
const GROUP: Record<SplitType, string> = { plates: "plates", slices: "slices", bar: "pieces", sector: "pieces", slant: "slant" };

export const stampId = (cards: readonly { id: string }[], fair: readonly boolean[]): string => cards.map((c, i) => `${c.id}=${fair[i] ? "fair" : "unfair"}`).join(",");

export function fairStamp(seeded: Rng, l: Level): Ask {
  const rng = stir(seeded);
  const tier = Math.min(3, Math.max(1, l.tier));
  const n = tier === 1 ? 3 : 4;
  const fairCount = tier === 1 ? slice(rng, 1, 2) : slice(rng, 1, 3);
  const truth = shuffle(rng, Array.from({ length: n }, (_, i) => i < fairCount));
  const kinds = kindsFor(rng, tier, n);
  const cards = cardsFor(rng, tier, kinds, truth);

  const correctId = stampId(cards, truth);
  const options: { id: string; label: string }[] = [];
  const misconception: Record<string, string> = {};
  for (let mask = 0; mask < 1 << n; mask++) {
    const said = cards.map((_, i) => (mask & (1 << i)) !== 0);
    const id = stampId(cards, said);
    options.push({ id, label: said.map((s, i) => `${String(i + 1)}${s ? "✓" : "✗"}`).join(" ") });
    if (id === correctId) continue;
    const slips = said.map((s, i) => (s !== truth[i] ? i : -1)).filter((i) => i >= 0);
    const only = slips.length === 1 ? slips[0]! : -1;
    misconception[id] = only < 0 ? "several" : `${GROUP[cards[only]!.type]}${truth[only]! ? "Doubt" : "Miss"}`;
  }

  return {
    game: "fairstamp",
    payload: {
      cards,
      numbers: tier === 1,
      scatter: tier === 3,
      words: {
        how: "§fs.how",
        fair: "§fs.fair",
        notFair: "§fs.notFair",
        check: "§fs.check",
        card: "§fs.card",
        cake: "§fs.cake",
        plates: "§fs.plates",
        look: "§fs.look",
      },
    },
    correctId,
    options: shuffle(rng, options),
    prompt: `fairstamp.t${String(tier)}`,
    vars: {},
    title: "op.fairstamp",
    misconception,
  };
}
