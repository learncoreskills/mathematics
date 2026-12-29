import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level } from "./common.js";

// Ball Drop (K-POS-1): the child hears "Put the ball under the table" and puts the ball there. Every piece of
// furniture has three empty places, so the child makes the position instead of choosing a finished picture. Table and
// shelf have on, under and next to; crate and basket have in, under and next to. Tier 1 shows one of each sort, tier 2
// three pieces, tier 3 all four with a red and a blue ball, each with its own place word and piece of furniture.

export type DropRel = "in" | "on" | "under" | "next";
export type DropThing = "table" | "shelf" | "crate" | "basket";

const RELS: DropRel[] = ["in", "on", "under", "next"];
const TOPS: DropThing[] = ["table", "shelf"];
const HOLDERS: DropThing[] = ["crate", "basket"];
const SPOTS: Record<DropThing, DropRel[]> = {
  table: ["on", "under", "next"],
  shelf: ["on", "under", "next"],
  crate: ["in", "under", "next"],
  basket: ["in", "under", "next"],
};
const PART: Record<DropRel, string> = { on: "top", under: "low", next: "side", in: "middle" };

interface Spot {
  id: string;
  thing: DropThing;
  rel: DropRel;
  name: string;
}

const spotsOf = (thing: DropThing): Spot[] =>
  SPOTS[thing].map((rel) => ({ id: `${thing}-${rel}`, thing, rel, name: `§bd.thing.${thing}, §bd.spot.${PART[rel]}` }));

export function ballDrop(rng: Rng, l: Level): Ask {
  // The first draws of neighbouring small seeds are close together, so the word comes from finer digits of the draw.
  const rel = RELS[(Math.floor(rng() * 4096) + l.tier) % RELS.length]!;
  const two = l.tier >= 3;
  const all = [...TOPS, ...HOLDERS];
  // Any three of the four pieces include both sorts, so every place word has somewhere to go.
  const things =
    l.tier === 1
      ? shuffle(rng, [pick(rng, TOPS), pick(rng, HOLDERS)])
      : shuffle(rng, all).slice(0, two ? 4 : 3);
  // A word that needs one sort of furniture ("on", "in") always finds it in the room.
  const spots = things.flatMap(spotsOf);
  const goalA = pick(rng, spots.filter((s) => s.rel === rel));
  const goals = [goalA];
  if (two) goals.push(pick(rng, spots.filter((s) => s.rel !== goalA.rel && s.thing !== goalA.thing)));
  const correctId = goals.map((g) => g.id).join("+");

  const options: { id: string; label: string }[] = [];
  const misconception: Record<string, string> = {};
  const goalB = goals[1];
  if (!goalB) {
    for (const s of spots) {
      options.push({ id: s.id, label: s.name });
      if (s.id === correctId) continue;
      misconception[s.id] = s.thing === goalA.thing ? `mean-${goalA.rel}` : s.rel === goalA.rel ? "other-thing" : "both-differ";
    }
  } else {
    for (const red of spots) {
      for (const blue of spots) {
        if (red.id === blue.id) continue;
        const id = `${red.id}+${blue.id}`;
        options.push({ id, label: `${red.name} + ${blue.name}` });
        if (id === correctId) continue;
        misconception[id] =
          red.id === goalB.id && blue.id === goalA.id ? "swapped" : red.id === goalA.id || blue.id === goalB.id ? "one-of-two" : "two-off";
      }
    }
  }

  const at = (s: Spot): string => `bd.at.${s.rel}.${s.thing}`;
  return {
    game: "balldrop",
    payload: {
      stations: things.map((id) => ({ id, spots: spotsOf(id).map((s) => ({ id: s.id, rel: s.rel, name: s.name })) })),
      balls: two ? ["§bd.ball.red", "§bd.ball.blue"] : ["§bd.ball.one"],
      words: { room: "§bd.room", tray: "§bd.tray", hear: "§bd.hear", lang: "§bd.lang" },
    },
    correctId,
    options,
    prompt: two ? "dropTwo" : "dropOne",
    vars: { $a: at(goalA), ...(goalB && { $b: at(goalB) }) },
    title: "pos.balldrop",
    misconception,
  };
}
