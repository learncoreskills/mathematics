import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level } from "./common.js";

// Toy Spotter (K-POS-1): look-alike toys sit in, on, under and next to furniture; a clue names one place and the
// child taps the toy that is there. The clue's place word and furniture each appear at least twice, so neither half
// of the clue is enough on its own. A room shows three place words (tier 1) or all four (tiers 2 and 3). The top
// tier gives two clues, about two kinds of toy, with two different place words.

export type ToyRel = "in" | "on" | "under" | "next";
export type ToyThing = "box" | "basket" | "wagon" | "table" | "chair" | "bed";
export type ToyKind = "duck" | "ball" | "robot";

const RELS: ToyRel[] = ["in", "on", "under", "next"];
/** Where a toy can sensibly be for each piece of furniture. */
const SUPPORTS: Record<ToyThing, ToyRel[]> = {
  box: ["in", "next"],
  basket: ["in", "next"],
  wagon: ["in", "under", "next"],
  table: ["on", "under", "next"],
  chair: ["on", "under", "next"],
  bed: ["on", "under", "next"],
};
const EMOJI: Record<ToyKind, string> = { duck: "🦆", ball: "⚽", robot: "🤖" };
const SPOT: Record<ToyRel, string> = { on: "top", under: "low", next: "side", in: "middle" };

interface Toy {
  kind: ToyKind;
  thing: ToyThing;
  rel: ToyRel;
}

const nameOf = (t: Toy): string => `§ft.toy.${t.kind}, §ft.thing.${t.thing}, §ft.spot.${SPOT[t.rel]}`;

type Spot = { thing: ToyThing; rel: ToyRel };

/** Every room of `size` pieces of furniture, each with two of its places. */
function rooms(size: number, from = 0): Spot[][] {
  if (size === 0) return [[]];
  const things = Object.keys(SUPPORTS) as ToyThing[];
  return things.flatMap((thing, i) => {
    if (i < from) return [];
    const pairs = SUPPORTS[thing].flatMap((a, j) => SUPPORTS[thing].slice(j + 1).map((b) => [{ thing, rel: a }, { thing, rel: b }]));
    const rest = rooms(size - 1, i + 1);
    return pairs.flatMap((pair) => rest.map((r) => [...pair, ...r]));
  });
}

const count = (spots: Spot[], rel: ToyRel): number => spots.filter((s) => s.rel === rel).length;
const words = (spots: Spot[]): number => new Set(spots.map((s) => s.rel)).size;

export function toyRoom(rng: Rng, l: Level): Ask {
  // The first draws of neighbouring small seeds are close together, so the word comes from finer digits of the draw.
  const rel = RELS[(Math.floor(rng() * 4096) + l.tier) % RELS.length]!;
  const two = l.tier >= 3;
  const fits = rooms(l.tier === 1 ? 2 : 3).filter(
    (r) => count(r, rel) >= 2 && words(r) === (l.tier === 1 ? 3 : 4) && (!two || RELS.some((other) => other !== rel && count(r, other) >= 2)),
  );
  const spots = pick(rng, fits);
  const things = [...new Set(spots.map((s) => s.thing))];
  const [first, second] = shuffle(rng, ["duck", "ball", "robot"] as ToyKind[]) as [ToyKind, ToyKind, ToyKind];

  const goalA: Toy = { kind: first, ...pick(rng, spots.filter((s) => s.rel === rel)) };
  const goals: Toy[] = [goalA];
  if (two) goals.push({ kind: second, ...pick(rng, spots.filter((s) => s.rel !== rel && count(spots, s.rel) >= 2)) });

  let placed: Toy[] = spots.map((s) => ({ kind: first, ...s }));
  if (two) {
    // Each kind sits at its own goal, at another toy's spot with the same word, and on the same furniture with
    // another word. Spots still empty, then random ones, bring each kind to at least four toys.
    const sets = goals.map((g) => new Set<Spot>([
      spots.find((s) => s.thing === g.thing && s.rel === g.rel)!,
      pick(rng, spots.filter((s) => s.rel === g.rel && s.thing !== g.thing)),
      spots.find((s) => s.thing === g.thing && s.rel !== g.rel)!,
    ]));
    for (const spot of shuffle(rng, spots.filter((s) => !sets.some((set) => set.has(s))))) [...sets].sort((a, b) => a.size - b.size)[0]!.add(spot);
    for (const set of sets) while (set.size < 4) set.add(pick(rng, spots.filter((s) => !set.has(s))));
    placed = sets.flatMap((set, i) => [...set].map((s) => ({ kind: goals[i]!.kind, ...s })));
  }
  const toys = shuffle(rng, placed).map((t, i) => ({ ...t, id: `t${i}` }));
  const same = (a: Toy, b: Toy): boolean => a.kind === b.kind && a.thing === b.thing && a.rel === b.rel;
  const goalIds = goals.map((g) => toys.find((t) => same(t, g))!.id);
  const correctId = [...goalIds].sort().join(",");

  const options: { id: string; label: string }[] = [];
  const misconception: Record<string, string> = {};
  if (!two) {
    for (const t of toys) {
      options.push({ id: t.id, label: nameOf(t) });
      if (t.id === correctId) continue;
      misconception[t.id] = t.thing === goalA.thing ? "other-word" : t.rel === goalA.rel ? "other-thing" : "both-differ";
    }
  } else {
    toys.forEach((a, i) => {
      for (const b of toys.slice(i + 1)) {
        const id = [a.id, b.id].sort().join(",");
        options.push({ id, label: `${nameOf(a)} + ${nameOf(b)}` });
        if (id === correctId) continue;
        const hits = [a, b].filter((t) => goalIds.includes(t.id)).length;
        misconception[id] = a.kind === b.kind ? "same-kind" : hits === 1 ? "one-of-two" : "two-off";
      }
    });
  }

  const at = (g: Toy): string => `ft.at.${g.rel}.${g.thing}`;
  const goalB = goals[1];
  return {
    game: "toyroom",
    payload: {
      count: goals.length,
      stations: shuffle(rng, things).map((id) => ({ id, name: `§ft.thing.${id}` })),
      toys: toys.map((t) => ({ id: t.id, emoji: EMOJI[t.kind], name: nameOf(t), at: t.thing, rel: t.rel })),
      words: { room: "§ft.room", hear: "§ft.hear", lang: "§ft.lang" },
    },
    correctId,
    options,
    prompt: two ? "toyTwo" : "toyOne",
    vars: { $t: `ft.toy.${goalA.kind}`, $a: at(goalA), ...(goalB && { $u: `ft.toy.${goalB.kind}`, $b: at(goalB) }) },
    title: "pos.toyroom",
    misconception,
  };
}
