import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Zero Gate (zero is a number, Counting Creek): a beaver's gate lets only numbers through. The child sorts cards
// (0 always among them) into the gate or the reeds, then taps the card that tells how many frogs or ducks sit on the
// lily pads. About half the time there are none, so the card is 0. There are always three number cards or more.
// Tier 1: 5 cards, numbers 0-3, pictures are the other cards. Tier 2: 6 cards, numbers 0-5, letters join in.
// Tier 3: 7 cards, numbers 0-10, letters and signs, and frogs and ducks share the pond: count only one kind.

export type Animal = "frog" | "duck";
export interface GateCard {
  id: string;
  /** What the card shows: a numeral, a letter, a sign or one picture. */
  face: string;
  /** The key of the card's spoken name, for pictures and signs. */
  name?: string;
}

const PICTURES = [
  { face: "🍃", name: "leaf" },
  { face: "⭐", name: "star" },
  { face: "🌸", name: "flower" },
  { face: "🎈", name: "balloon" },
  { face: "🐚", name: "shell" },
] as const;
const LETTERS = ["A", "B", "E", "K", "M", "R", "T"];
const SIGNS = [
  { face: "?", name: "question" },
  { face: "+", name: "plus" },
  { face: "=", name: "equals" },
] as const;

export const isNumberCard = (face: string): boolean => /^\d+$/.test(face);

export function zeroGate(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  // Each tier reads its own stretch of the seeded stream, and nearby seeds can start alike.
  for (let skip = 0; skip < 31 + (tier - 1) * 197; skip++) ri(rng, 0, 1);

  const animal: Animal = pick(rng, ["frog", "duck"] as const);
  // Half the ponds have none and half have some, so the child has to look before tapping.
  const none = ri(rng, 0, 9) < 5;
  const many = none ? 0 : ri(rng, 1, tier === 1 ? 3 : 4);
  // Tier 3: the other animal is on the pond too, so "none" can sit among others.
  const others = tier === 3 ? pick(rng, [1, 2, 3, 4].filter((n) => n !== many)) : 0;

  const total = tier + 4;
  const most = tier === 1 ? 3 : tier === 2 ? 5 : 10;
  const numbers = new Set<number>([0, many]);
  if (others > 0) numbers.add(others);
  const wanted = tier < 3 ? 3 : ri(rng, 3, 4);
  while (numbers.size < wanted) numbers.add(ri(rng, 1, most));

  const rest = total - numbers.size;
  const pictures = shuffle(rng, [...PICTURES]);
  const letters = shuffle(rng, [...LETTERS]).map((face) => ({ face }));
  const signs = shuffle(rng, [...SIGNS]);
  const pool: { face: string; name?: string }[] =
    tier === 1
      ? pictures
      : tier === 2
        ? [letters[0]!, pictures[0]!, letters[1]!]
        : [letters[0]!, signs[0]!, letters[1]!, signs[1]!];
  const faces = shuffle(rng, [...[...numbers].map((n) => ({ face: String(n) })), ...pool.slice(0, rest)] as { face: string; name?: string }[]);
  const cards: GateCard[] = faces.map((c, i) => ({ id: `c${String(i)}`, face: c.face, ...(c.name !== undefined && { name: `§zerogate.${c.name}` }) }));

  const goes = (c: GateCard): "in" | "out" => (isNumberCard(c.face) ? "in" : "out");
  const answer = (where: (c: GateCard) => "in" | "out", picked: string): string => `${cards.map((c) => `${c.id}=${where(c)}`).join(",")};${picked}`;
  const right = cards.find((c) => c.face === String(many))!.id;
  const correctId = answer(goes, right);

  // Every near miss names its slip: a sorting slip first, else what went wrong at the pond.
  const tags: Record<string, string> = {};
  const add = (value: string, tag: string): void => {
    if (value !== correctId) tags[value] ??= tag;
  };
  const flip = (id: string) => (c: GateCard): "in" | "out" => (c.id !== id ? goes(c) : goes(c) === "in" ? "out" : "in");
  for (const c of cards) {
    const tag = c.face === "0" ? "zeroOut" : isNumberCard(c.face) ? "numberOut" : "otherIn";
    for (const p of cards) add(answer(flip(c.id), p.id), tag);
  }
  add(answer(() => "in", right), "allIn");
  add(answer(() => "out", right), "allOut");
  for (const p of cards) {
    if (p.id === right) continue;
    const tag = !isNumberCard(p.face) ? "tapOther" : others > 0 && p.face === String(others) ? "otherKind" : none ? "nothing" : "count";
    add(answer(goes, p.id), `${tag}.${animal}`);
  }

  const pads = tier === 3 ? 8 : 5;
  const sitting: (Animal | "")[] = shuffle(rng, [
    ...Array.from({ length: many }, () => animal),
    ...Array.from({ length: others }, () => (animal === "frog" ? "duck" : "frog") as Animal),
    ...Array.from({ length: pads - many - others }, () => "" as const),
  ]);

  return {
    game: "zerogate",
    payload: {
      cards,
      animal,
      pads: sitting,
      words: {
        card: "§zerogate.card",
        tag: "§zerogate.tag",
        gate: "§zerogate.gate",
        reeds: "§zerogate.reeds",
        gateShort: "§zerogate.gateShort",
        reedsShort: "§zerogate.reedsShort",
        beaver: "§zerogate.beaver",
        pond: "§zerogate.pond",
        frog: "§zerogate.frog",
        duck: "§zerogate.duck",
        pad: "§zerogate.pad",
        cardsLeft: "§zerogate.cardsLeft",
        howMany: `§zerogate.howMany.${animal}`,
        step1: "§zerogate.step1",
        step2: "§zerogate.step2",
      },
    },
    correctId,
    options: [correctId, ...Object.keys(tags)].map((id) => ({ id, label: id })),
    prompt: `zerogate.${animal}`,
    vars: {},
    title: "ns.zerogate",
    misconception: tags,
  };
}
