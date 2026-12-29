import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { BELT_COINS, BELT_NOTES, type BeltMoney } from "./coinBelt.js";
import { byTier, pick, type Ask, type Level } from "./common.js";

// Name the Coins (G1 name coins and notes, Mintopia): coins and notes lie on a treasure table and the child puts a name
// label on each. A coin and a note with the same number are always there, so the number alone does not name a piece.
// Tier 1: three pieces, three names written with digits. Tier 2: four pieces, names in words, one name too many.
// Tier 3: six of the seven pieces, names in words, the seventh name too many.
// Answer: the label id on each piece, in table order, `.`-joined.

const ALL: BeltMoney[] = [...BELT_COINS, ...BELT_NOTES];
/** The pieces whose number exists only as a coin or only as a note. */
const SINGLES: BeltMoney[] = ALL.filter((m) => ALL.filter((o) => o.value === m.value).length === 1);

const twins = (value: number): BeltMoney[] => ALL.filter((m) => m.value === value);

function rollTable(rng: Rng, tier: number): { pieces: BeltMoney[]; spares: BeltMoney[] } {
  if (tier === 3) {
    const [spare, ...pieces] = shuffle(rng, ALL);
    return { pieces, spares: [spare!] };
  }
  const value = pick(rng, [5, 10]);
  const pair = twins(value);
  if (tier === 1) return { pieces: [...pair, pick(rng, ALL.filter((m) => m.value !== value))], spares: [] };
  // The other shared number lies on the table once; its twin name is the one too many.
  const [on, off] = shuffle(rng, twins(value === 5 ? 10 : 5));
  return { pieces: [...pair, on!, pick(rng, SINGLES)], spares: [off!] };
}

/** Why a name does not fit a piece. */
function slip(named: BeltMoney, piece: BeltMoney): string {
  if (named.value === piece.value) return "kind";
  return named.kind === piece.kind ? "number" : "both";
}

export function nameMoney(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 1, 2, 3);
  const rolled = rollTable(rng, tier);
  const pieces = shuffle(rng, rolled.pieces);
  const names = shuffle(rng, [...rolled.pieces, ...rolled.spares]);
  const right = pieces.map((m) => m.id);
  const correctId = right.join(".");

  // Offer every one-step mistake: another name on one piece (swapped over when that name was in use).
  const options: Ask["options"] = [{ id: correctId, label: correctId }];
  const misconception: Record<string, string> = {};
  pieces.forEach((piece, at) => {
    for (const name of names) {
      if (name.id === piece.id) continue;
      const hand = right.map((id, i) => (i === at ? name.id : id === name.id ? piece.id : id));
      const id = hand.join(".");
      if (misconception[id] !== undefined) continue;
      options.push({ id, label: id });
      misconception[id] = slip(name, piece);
    }
  });

  const words = ["table", "box", "coinPiece", "notePiece", "put", "back", "lang"];
  return {
    game: "namemoney",
    payload: {
      pieces,
      // Tier 1 writes the number as a digit, later tiers as a word.
      names: names.map((m) => ({ id: m.id, text: `§nm.${m.id}${tier === 1 ? "d" : ""}` })),
      words: Object.fromEntries(words.map((w) => [w, `§nm.${w}`])),
    },
    correctId,
    options: shuffle(rng, options),
    prompt: rolled.spares.length === 0 ? "nameMoney" : "nameMoneySpare",
    vars: {},
    title: "mon.nameMoney",
    misconception,
  };
}
