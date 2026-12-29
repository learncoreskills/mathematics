import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";
import { PARADE_TIERS, SOLID_NAMES, type Exhibit, type SolidName } from "./nametags.js";

// Letterbox or Toy Chest (flat or solid): things arrive one at a time. Flat ones are posted through the thin slot of a
// letterbox, solid ones go in the toy chest.
// Tier 1: four things, plain shapes and plain solids. Tier 2: six everyday things. Tier 3: seven things, with flat and
// solid twins of the same outline and colour, turned views, and cards with a picture of a solid (the card is flat).

export type FlatArt = "circle" | "square" | "triangle" | "rectangle" | "coin" | "ticket" | "leaf" | "star";

export interface PostItem {
  id: string;
  sort: "flat" | "solid";
  /** What the thing is called; never says flat or solid. */
  name: string;
  /** A flat thing, or (with `thing`) a solid; a card is a flat thing that carries a picture of `thing`. */
  art?: FlatArt;
  thing?: Exhibit;
  card?: boolean;
  colour: number;
  /** How far a flat thing or a card is turned, in degrees. */
  angle: number;
}

export type PostBox = "slot" | "chest";

/** `right`, or the slip: a solid pushed at the slot, a flat thing or a picture card put with the solids. */
export function judgePost(item: Pick<PostItem, "sort" | "card">, box: PostBox): string {
  if ((item.sort === "flat") === (box === "slot")) return "right";
  if (item.sort === "solid") return "solid_in_slot";
  return item.card === true ? "card_in_chest" : "flat_in_chest";
}

type Draft = Omit<PostItem, "id">;
type Form = Pick<Exhibit, "look" | "w" | "h" | "angle">;

/** The flat shape that has the same outline as each solid. */
export const TWIN: Record<SolidName, FlatArt> = { sphere: "circle", cube: "square", cone: "triangle", cylinder: "rectangle" };
const CARD_PICTURES: [SolidName, Exhibit["look"]][] = [["sphere", "ball"], ["cube", "dice"], ["cylinder", "can"], ["cone", "hat"]];

const flat = (art: FlatArt, colour: number, angle = 0): Draft => ({ sort: "flat", art, name: `§fp.${art}`, colour, angle });
const solid = (name: SolidName, form: Form, colour: number): Draft => ({
  sort: "solid",
  name: form.look === "plain" ? `§fp.plain_${name}` : `§fp.${form.look}`,
  thing: { id: "", solid: name, ...form, colour },
  colour,
  angle: 0,
});

function card(rng: Rng): Draft {
  const [name, look] = shuffle(rng, CARD_PICTURES)[0]!;
  const form = PARADE_TIERS[2]!.forms(name).find((f) => f.look === look)!;
  const colour = ri(rng, 0, 4);
  return { sort: "flat", card: true, name: `§fp.card_${look}`, thing: { id: "", solid: name, ...form, colour }, colour, angle: ri(rng, -8, 8) };
}

function drafts(rng: Rng, tier: number): Draft[] {
  const paint = (): number => ri(rng, 0, 4);
  if (tier === 1) {
    const flats = ri(rng, 1, 3);
    return [
      ...shuffle(rng, SOLID_NAMES.map((s) => TWIN[s])).slice(0, flats).map((a) => flat(a, paint())),
      ...shuffle(rng, SOLID_NAMES).slice(0, 4 - flats).map((s) => solid(s, PARADE_TIERS[1]!.forms(s)[0]!, paint())),
    ];
  }
  if (tier === 2) {
    const flats = ri(rng, 2, 4);
    const things = SOLID_NAMES.flatMap((s) => PARADE_TIERS[2]!.forms(s).map((f) => [s, f] as const));
    return [
      ...shuffle(rng, ["coin", "ticket", "leaf", "star"] as const).slice(0, flats).map((a) => flat(a, paint(), a === "coin" ? 0 : ri(rng, -30, 30))),
      ...shuffle(rng, things).slice(0, 6 - flats).map(([s, f]) => solid(s, f, paint())),
    ];
  }
  // Two twin pairs share outline and colour, so only the depth tells them apart.
  const names = shuffle(rng, SOLID_NAMES);
  const view = (s: SolidName): Form => shuffle(rng, PARADE_TIERS[3]!.forms(s))[0]!;
  const out: Draft[] = [];
  for (const s of names.slice(0, 2)) {
    const colour = paint();
    const plain = PARADE_TIERS[1]!.forms(s)[0]!;
    out.push(flat(TWIN[s], colour, ri(rng, -40, 40)), solid(s, plain, colour));
  }
  out.push(card(rng), solid(names[2]!, view(names[2]!), paint()));
  out.push(ri(rng, 0, 1) === 0 ? flat(TWIN[names[3]!], paint(), ri(rng, 20, 70)) : solid(names[3]!, view(names[3]!), paint()));
  return out;
}

const WORDS = ["letterbox", "chest", "item", "of", "miss", "stage"];

export function flatPost(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const items: PostItem[] = shuffle(rng, drafts(rng, tier)).map((d, i) => {
    const id = `i${i + 1}`;
    return { ...d, id, ...(d.thing && { thing: { ...d.thing, id } }) };
  });
  const slips = [...new Set(items.map((i) => judgePost(i, i.sort === "flat" ? "chest" : "slot")))].sort();

  return {
    game: "flatpost",
    payload: { items, words: Object.fromEntries(WORDS.map((k) => [k, `§fp.${k}`])) },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§fp.v.${id}` })),
    prompt: "flatpost",
    vars: {},
    title: "geo.flatpost",
    misconception: Object.fromEntries(slips.map((s) => [s, s])),
  };
}
