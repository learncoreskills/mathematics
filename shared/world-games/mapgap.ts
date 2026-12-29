import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level, type Opt } from "./common.js";

// Missing Map Step (give a short route, Wayfinder Reach K): a friend's route to the treasure has one gap. The child
// picks the step card that fills it. The same five cards are offered every time, so only the walk tells which fits.
// "Left" and "right" are Teddy's own, seen the way Teddy looks. A turn does not move Teddy.
// Tier 1: three steps; Teddy looks up; Teddy's first leg is drawn as footprints when the gap comes after it.
// Tier 2: three steps; Teddy looks right, down or left; no footprints.
// Tier 3: five steps with two turns; Teddy looks any way; the gap may be any of the five.

export type Card = "f1" | "f2" | "f3" | "left" | "right";
export type Spot = [number, number];
export type MapWalk = { start: Spot; heading: number };

export const MAP_SIZE = 5;
export const CARDS: readonly Card[] = ["f1", "f2", "f3", "left", "right"];
/** 0 up, 1 right, 2 down, 3 left on screen. */
const STEP: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export const isTurn = (card: Card): card is "left" | "right" => card === "left" || card === "right";

/** Where Teddy stands and looks at the start and after every square or turn; he stops for good at the map's edge. */
export function walk(map: MapWalk, cards: readonly Card[]): { frames: { at: Spot; heading: number }[]; off: boolean } {
  let [x, y] = map.start;
  let heading = map.heading;
  const frames: { at: Spot; heading: number }[] = [{ at: [x, y], heading }];
  for (const card of cards) {
    if (isTurn(card)) {
      heading = (heading + (card === "left" ? 3 : 1)) % 4;
      frames.push({ at: [x, y], heading });
      continue;
    }
    for (let n = 0; n < Number(card.slice(1)); n++) {
      const nx = x + STEP[heading]![0];
      const ny = y + STEP[heading]![1];
      if (nx < 0 || ny < 0 || nx >= MAP_SIZE || ny >= MAP_SIZE) return { frames, off: true };
      x = nx;
      y = ny;
      frames.push({ at: [x, y], heading });
    }
  }
  return { frames, off: false };
}

export const fill = (route: readonly Card[], gap: number, card: Card): Card[] => route.map((c, i) => (i === gap ? card : c));

/** Whether the route, followed from the start, ends on the chest without leaving the map. */
export function reaches(map: MapWalk & { chest: Spot }, cards: readonly Card[]): boolean {
  const run = walk(map, cards);
  const end = run.frames.at(-1)!.at;
  return !run.off && end[0] === map.chest[0] && end[1] === map.chest[1];
}

export type MapGap = MapWalk & { chest: Spot; route: Card[]; gap: number };

export function mapRound(rng: Rng, tier: number): MapGap {
  const size = tier >= 3 ? 5 : 3;
  // Half the gaps are turns and half are walks; the answer card is dealt first, then a route is rolled around it.
  // The tier shifts each deal, so the same seed does not ask for the same card on every tier.
  const turnGap = rng() < 0.5 !== (tier % 2 === 0);
  const deal = <T,>(list: readonly T[]): T => list[(ri(rng, 0, list.length - 1) + tier) % list.length]!;
  const answer = deal<Card>(turnGap ? ["left", "right"] : ["f1", "f2", "f3"]);
  // Walks sit at the first, third or fifth place; turns at the second or fourth.
  const gap = deal(Array.from({ length: size }, (_, i) => i).filter((i) => (i % 2 === 1) === turnGap));
  const heading = tier <= 1 ? 0 : tier === 2 ? ri(rng, 1, 3) : ri(rng, 0, 3);
  for (;;) {
    const route = Array.from({ length: size }, (_, i): Card => {
      if (i === gap) return answer;
      if (i % 2 === 1) return rng() < 0.5 ? "left" : "right";
      return `f${String(ri(rng, 1, 3))}` as Card;
    });
    const start: Spot = [ri(rng, 0, MAP_SIZE - 1), ri(rng, 0, MAP_SIZE - 1)];
    const run = walk({ start, heading }, route);
    if (run.off) continue;
    const chest = run.frames.at(-1)!.at;
    // Teddy never crosses the chest early, and never ends where he began.
    const early = run.frames.slice(0, -1).some((f) => f.at[0] === chest[0] && f.at[1] === chest[1]);
    // Some five-step routes can be saved by a second card too: roll those again.
    const fits = CARDS.filter((c) => reaches({ start, heading, chest }, fill(route, gap, c))).length;
    if (!early && fits === 1) return { start, heading, chest, route, gap };
  }
}

export function mapGap(rng: Rng, l: Level): Ask {
  // The first draws of neighbouring small seeds come out alike, so two are thrown away before the case is chosen.
  rng();
  rng();
  const round = mapRound(rng, l.tier);
  const answer = round.route[round.gap]!;
  const options: Opt[] = shuffle(rng, [...CARDS]).map((id) => ({ id, label: `§map.card.${id}` }));
  const slip = (card: Card): string => (isTurn(answer) ? (isTurn(card) ? "side" : "needTurn") : isTurn(card) ? "needWalk" : Number(card.slice(1)) > Number(answer.slice(1)) ? "far" : "near");
  return {
    game: "mapgap",
    payload: {
      ...round,
      // Footprints show the legs before the gap only on the easiest tier.
      prints: l.tier <= 1,
      cards: options.map((o) => ({ id: o.id, name: o.label })),
      words: {
        board: "§map.board",
        teddy: "§map.teddy",
        chest: "§map.chest",
        prints: "§map.prints",
        row: "§map.row",
        column: "§map.column",
        looks: ["§map.look0", "§map.look1", "§map.look2", "§map.look3"],
        route: "§map.route",
        step: "§map.step",
        gap: "§map.gap",
        cards: "§map.cards",
        walk: "§map.walk",
        walked: "§map.walked",
        lang: "§map.lang",
      },
    },
    correctId: answer,
    options,
    prompt: "mapGap",
    vars: {},
    misconception: Object.fromEntries(CARDS.filter((c) => c !== answer).map((c) => [c, slip(c)])),
  };
}
