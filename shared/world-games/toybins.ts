import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, sortRound, type Ask, type Level } from "./common.js";

// Toy Bins (Sorting Square, Chartlands K): a heap of toys that differ in colour, shape and (late) size, and bins that each
// show ONE look as a picture. The child must ignore every other look and put each toy where its own look matches.
// Tier 1: two colour bins; the toys also differ in shape (to ignore). Tier 2: two bins by colour or by shape, and the
// prompt names the look. Tier 3: two or three bins by colour, shape or size, and the prompt does NOT say which look:
// the child reads it off the bin pictures.
// No look may sort the heap by accident: for each look that is not the sorting one, at least one bin holds toys that
// differ in it, so only the bins' own look gives the right answer.

export type ToyTrait = "colour" | "shape" | "size";

const VALUES: Record<ToyTrait, string[]> = {
  colour: ["red", "blue", "yellow", "green"],
  shape: ["circle", "square", "triangle"],
  size: ["big", "small"],
};

export interface ToyPiece {
  id: string;
  colour: string;
  shape: string;
  size: string;
  /** The toy's accessible name: the looks that vary in this round (a strings token text). */
  label: string;
}

function combos(traits: ToyTrait[]): Record<string, string>[] {
  let out: Record<string, string>[] = [{}];
  for (const t of traits) out = out.flatMap((c) => VALUES[t].map((v) => ({ ...c, [t]: v })));
  return out;
}

export function toyBins(rng: Rng, l: Level): Ask {
  const traits: ToyTrait[] = l.tier <= 1 ? ["colour"] : l.tier === 2 ? ["colour", "shape"] : ["colour", "shape", "size"];
  const attr = pick(rng, traits);
  const varying: ToyTrait[] = l.tier <= 2 ? ["colour", "shape"] : ["colour", "shape", "size"];
  const others = varying.filter((t) => t !== attr);
  const nBins = attr === "size" ? 2 : l.tier >= 3 ? 3 : 2;
  const counts = shuffle(rng, l.tier <= 1 ? [2, 2] : l.tier === 2 ? [2, 3] : attr === "size" ? [3, 3] : [2, 2, 3]);

  let pieces: ToyPiece[] = [];
  let binVals: string[] = [];
  for (let attempt = 0; attempt < 60; attempt++) {
    binVals = shuffle(rng, VALUES[attr]).slice(0, nBins);
    const next: ToyPiece[] = [];
    binVals.forEach((val, bi) => {
      for (const c of shuffle(rng, combos(others)).slice(0, counts[bi]!)) {
        const look: Record<ToyTrait, string> = { colour: "red", shape: "circle", size: "big", ...c, [attr]: val } as Record<ToyTrait, string>;
        const id = `${look.colour}-${look.shape}-${look.size}`;
        next.push({ id, ...look, label: varying.map((t) => `§dt.tb.v.${look[t]}`).join(", ") });
      }
    });
    pieces = next;
    // Each other look must differ inside at least one bin, so it cannot sort the heap by itself.
    const sneaky = others.some((t) => binVals.every((val) => new Set(pieces.filter((p) => p[attr] === val).map((p) => p[t])).size === 1));
    if (!sneaky) break;
  }
  pieces = shuffle(rng, pieces);

  const bins = binVals.map((v) => ({ id: v, label: `§dt.tb.v.${v}`, trait: attr, value: v }));
  const ask = sortRound(pieces.map((p) => ({ id: p.id, label: p.label })), bins, (id) => pieces.find((p) => p.id === id)![attr], l.tier <= 1 ? "toyColour" : l.tier === 2 ? "toyBy" : "toyFind");

  // The slips are also the options (a tagged answer must be one): everything in the first or last bin, and two answers
  // with one toy in a wrong bin (the child looked at another look).
  const misconception: Record<string, string> = {};
  const binOf = new Map(pieces.map((p) => [p.id, p[attr]]));
  const oneOff: string[] = [];
  for (const p of pieces) {
    for (const b of binVals) {
      if (b === binOf.get(p.id)) continue;
      oneOff.push(pieces.map((q) => `${q.id}=${q.id === p.id ? b : binOf.get(q.id)}`).join(","));
    }
  }
  for (const wrong of shuffle(rng, oneOff).slice(0, 2)) misconception[wrong] = "oneWrong";
  for (const o of ask.options) if (o.id !== ask.correctId) misconception[o.id] = "allOne";
  const ids = [ask.correctId, ...Object.keys(misconception).filter((k) => k !== ask.correctId)];
  const options = [...new Set(ids)].map((id) => ({ id, label: id }));

  return {
    ...ask,
    options,
    game: "toybins",
    payload: {
      items: pieces,
      bins,
      words: { pile: "§dt.tb.pile", pickToy: "§dt.tb.pickToy", pickBin: "§dt.tb.pickBin", bin: "§dt.tb.bin" },
    },
    vars: { $trait: `dt.tb.t.${attr}`, $first: `dt.tb.v.${binVals[0]!}` },
    title: "dat.toybins",
    misconception,
  };
}
