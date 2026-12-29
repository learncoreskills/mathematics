import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, type Ask, type Level } from "./common.js";

// Harbour jobs (choose the attribute, Big & Small Bay): each job card asks about a thing, and the child taps the tool
// that job needs: ruler (length), scale (weight) or water cup (capacity). The same thing turns up with different tools,
// so only the question decides, never the picture.
// Tier 1: 2 jobs on different things, asked with the size words (long or short, heavy or light, full or empty).
// Tier 2: 3 jobs about ONE thing, one for each tool, asked without the word pairs (how tall, hard to lift, how much fits).
// Tier 3: 4 real harbour jobs that name no measure at all.

export type Attr = "length" | "weight" | "capacity";
export const ATTRS: readonly Attr[] = ["length", "weight", "capacity"];
export const TOOL_EMOJI: Record<Attr, string> = { length: "📏", weight: "⚖️", capacity: "🥤" };

/** A job picture with no emoji: the scene draws a fishing net full of fish. */
export const NET_PICTURE = "fishing-net";

export interface Job {
  attr: Attr;
  /** Picture of the thing the job is about. */
  emoji: string;
  /** Strings key of the question (without the § sign). */
  key: string;
}

interface Text {
  en: string;
  fr: string;
}

// Tier 1: things with the size-word pairs that make sense for them.
interface Thing {
  id: string;
  emoji: string;
  asks: Partial<Record<Attr, Text>>;
}

const SIZED: Thing[] = [
  { id: "rope", emoji: "🪢", asks: { length: { en: "Is the rope long or short?", fr: "La corde est-elle longue ou courte ?" }, weight: { en: "Is the rope heavy or light?", fr: "La corde est-elle lourde ou légère ?" } } },
  { id: "rod", emoji: "🎣", asks: { length: { en: "Is the fishing rod long or short?", fr: "La canne à pêche est-elle longue ou courte ?" }, weight: { en: "Is the fishing rod heavy or light?", fr: "La canne à pêche est-elle lourde ou légère ?" } } },
  { id: "bucket", emoji: "🪣", asks: { weight: { en: "Is the bucket heavy or light?", fr: "Le seau est-il lourd ou léger ?" }, capacity: { en: "Is the bucket full or empty?", fr: "Le seau est-il plein ou vide ?" } } },
  { id: "barrel", emoji: "🛢️", asks: { length: { en: "Is the barrel tall or short?", fr: "Le tonneau est-il haut ou bas ?" }, weight: { en: "Is the barrel heavy or light?", fr: "Le tonneau est-il lourd ou léger ?" }, capacity: { en: "Is the barrel full or empty?", fr: "Le tonneau est-il plein ou vide ?" } } },
  { id: "teapot", emoji: "🫖", asks: { capacity: { en: "Is the teapot full or empty?", fr: "La théière est-elle pleine ou vide ?" } } },
  { id: "tub", emoji: "🛁", asks: { length: { en: "Is the bathtub long or short?", fr: "La baignoire est-elle longue ou courte ?" }, capacity: { en: "Is the bathtub full or empty?", fr: "La baignoire est-elle pleine ou vide ?" } } },
  { id: "fish", emoji: "🐟", asks: { length: { en: "Is the fish long or short?", fr: "Le poisson est-il long ou court ?" }, weight: { en: "Is the fish heavy or light?", fr: "Le poisson est-il lourd ou léger ?" } } },
  { id: "anchor", emoji: "⚓", asks: { weight: { en: "Is the anchor heavy or light?", fr: "L'ancre est-elle lourde ou légère ?" } } },
];

// Tier 2: one thing, three kinds of question each.
interface Vessel {
  id: string;
  emoji: string;
  en: string;
  /** French "le seau" / "la boîte". */
  fr: string;
  fem: boolean;
  stuffEn: string;
  /** French with "de" alone: "d'eau", "de sable". */
  stuffFr: string;
  /** French with its partitive article: "de l'eau", "du sable". */
  someFr: string;
}

const VESSELS: Vessel[] = [
  { id: "bucket", emoji: "🪣", en: "bucket", fr: "le seau", fem: false, stuffEn: "water", stuffFr: "d'eau", someFr: "de l'eau" },
  { id: "barrel", emoji: "🛢️", en: "barrel", fr: "le tonneau", fem: false, stuffEn: "water", stuffFr: "d'eau", someFr: "de l'eau" },
  { id: "box", emoji: "📦", en: "box", fr: "la boîte", fem: true, stuffEn: "sand", stuffFr: "de sable", someFr: "du sable" },
  { id: "pot", emoji: "🍲", en: "pot", fr: "la marmite", fem: true, stuffEn: "soup", stuffFr: "de soupe", someFr: "de la soupe" },
  { id: "teapot", emoji: "🫖", en: "teapot", fr: "la théière", fem: true, stuffEn: "tea", stuffFr: "de thé", someFr: "du thé" },
];

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** The questions about one vessel, per attribute. */
export function vesselAsks(v: Vessel): Record<Attr, Text[]> {
  const it = v.fem ? "elle" : "il";
  const of = v.fem ? `de ${v.fr}` : v.fr.replace(/^le /, "du ");
  return {
    length: [
      { en: `How tall is the ${v.en}?`, fr: `Quelle est la hauteur ${of} ?` },
      { en: `How wide is the ${v.en}?`, fr: `Quelle est la largeur ${of} ?` },
      { en: `Will the ${v.en} fit under the bench?`, fr: `Est-ce que ${v.fr} passe sous le banc ?` },
    ],
    weight: [
      { en: `How heavy is the ${v.en}?`, fr: `Combien pèse ${v.fr} ?` },
      { en: `Is the ${v.en} hard to lift?`, fr: `${cap(v.fr)} est-${it} difficile à soulever ?` },
      { en: `Will the thin shelf break under the ${v.en}?`, fr: `La petite étagère va-t-elle casser sous ${v.fr} ?` },
    ],
    capacity: [
      { en: `How much ${v.stuffEn} fits in the ${v.en}?`, fr: `Combien ${v.stuffFr} peut-on mettre dans ${v.fr} ?` },
      { en: `How much ${v.stuffEn} must you pour to fill the ${v.en}?`, fr: `Combien ${v.stuffFr} faut-il verser pour remplir ${v.fr} ?` },
      { en: `Is there room for more ${v.stuffEn} in the ${v.en}?`, fr: `Peut-on encore ajouter ${v.someFr} dans ${v.fr} ?` },
    ],
  };
}

// Tier 3: real jobs. No measuring word, and no word pair: the child works out what matters.
const REAL: Record<Attr, (Text & { id: string; emoji: string })[]> = {
  length: [
    { id: "reach", emoji: "🪢", en: "Will the rope reach from the boat to the post?", fr: "La corde va-t-elle du bateau jusqu'au poteau ?" },
    { id: "gap", emoji: "🪵", en: "Will the plank go all the way across the gap?", fr: "La planche peut-elle couvrir tout le trou ?" },
    { id: "oar", emoji: "🛶", en: "Will the oar fit inside the little boat?", fr: "La rame rentre-t-elle dans le petit bateau ?" },
    { id: "bridge", emoji: "⛵", en: "Can the mast pass under the bridge?", fr: "Le mât passe-t-il sous le pont ?" },
    { id: "door", emoji: "📦", en: "Will the crate go through the door?", fr: "La caisse passe-t-elle par la porte ?" },
  ],
  weight: [
    { id: "sink", emoji: "📦", en: "Will the crate make the little boat sink?", fr: "La caisse va-t-elle faire couler le petit bateau ?" },
    { id: "lift", emoji: "⚓", en: "Can you lift the anchor by yourself?", fr: "Peux-tu soulever l'ancre sans aide ?" },
    { id: "gull", emoji: "🐟", en: "Can the little gull lift the fish off the dock?", fr: "La petite mouette peut-elle soulever le poisson du quai ?" },
    { id: "shelf", emoji: "🛢️", en: "Will the thin shelf break under the barrel?", fr: "La petite étagère va-t-elle casser sous le tonneau ?" },
    { id: "net", emoji: NET_PICTURE, en: "Will the full net be too hard to pull up?", fr: "Le filet sera-t-il trop dur à remonter ?" },
  ],
  capacity: [
    { id: "juice", emoji: "🧃", en: "Will all the juice go in this bottle?", fr: "Tout le jus peut-il entrer dans cette bouteille ?" },
    { id: "rain", emoji: "🛢️", en: "Does the barrel have room for more rain?", fr: "Reste-t-il de la place dans le tonneau pour la pluie ?" },
    { id: "bowls", emoji: "🍲", en: "Is there enough soup in the pot for ten bowls?", fr: "Y a-t-il assez de soupe dans la marmite pour dix bols ?" },
    { id: "tank", emoji: "🪣", en: "Will one bucket of water fill the fish tank?", fr: "Un seau d'eau suffit-il à remplir l'aquarium ?" },
    { id: "milk", emoji: "🐄", en: "Can all the milk be poured into one glass?", fr: "Peut-on verser tout le lait dans un seul verre ?" },
  ],
};

const sizedKey = (thing: string, attr: Attr): string => `jd.s.${thing}.${attr}`;
const vesselKey = (vessel: string, attr: Attr, i: number): string => `jd.v.${vessel}.${attr}.${i}`;
const realKey = (id: string): string => `jd.r.${id}`;

/** Every job question of one language, as strings entries. */
export function jobStrings(lang: "en" | "fr"): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of SIZED) for (const a of ATTRS) if (t.asks[a]) out[sizedKey(t.id, a)] = t.asks[a]![lang];
  for (const v of VESSELS) {
    const asks = vesselAsks(v);
    for (const a of ATTRS) asks[a].forEach((q, i) => (out[vesselKey(v.id, a, i)] = q[lang]));
  }
  for (const a of ATTRS) for (const r of REAL[a]) out[realKey(r.id)] = r[lang];
  return out;
}

/** The jobs of a tier. Tier 2 needs each tool once, in any order; on tiers 1 and 3 each job's tool is drawn on its own. */
function jobsFor(rng: Rng, tier: number): Job[] {
  const n = byTier(tier, 2, 3, 4);
  const attrs = tier === 2 ? shuffle(rng, [...ATTRS]) : Array.from({ length: n }, () => pick(rng, ATTRS));
  const used = new Set<string>();
  const take = <T>(items: T[], idOf: (x: T) => string): T => {
    const item = pick(rng, items.filter((x) => !used.has(idOf(x))));
    used.add(idOf(item));
    return item;
  };
  if (tier <= 1) {
    return attrs.map((attr) => {
      const t = take(SIZED.filter((x) => x.asks[attr]), (x) => x.id);
      return { attr, emoji: t.emoji, key: sizedKey(t.id, attr) };
    });
  }
  if (tier === 2) {
    const v = pick(rng, VESSELS);
    const asks = vesselAsks(v);
    return attrs.map((attr) => ({ attr, emoji: v.emoji, key: vesselKey(v.id, attr, pick(rng, [...asks[attr].keys()])) }));
  }
  return attrs.map((attr) => {
    const r = take(REAL[attr], (x) => x.id);
    return { attr, emoji: r.emoji, key: realKey(r.id) };
  });
}

/** Every run of `n` tools. */
function runs(n: number): Attr[][] {
  return n === 0 ? [[]] : runs(n - 1).flatMap((head) => ATTRS.map((a) => [...head, a]));
}

export function jobDocks(rng: Rng, l: Level): Ask {
  const jobs = jobsFor(rng, l.tier);
  const right = jobs.map((j) => j.attr);
  const correctId = right.join(",");
  const name = (a: Attr): string => `§jd.tool.${a}`;
  const options = [{ id: correctId, label: right.map(name).join(" + ") }];
  const misconception: Record<string, string> = {};
  for (const run of runs(jobs.length)) {
    const id = run.join(",");
    if (id === correctId) continue;
    options.push({ id, label: run.map(name).join(" + ") });
    // The slip is named after what the first mistaken job really asks.
    misconception[id] = `need-${right[run.findIndex((a, i) => a !== right[i])]!}`;
  }
  return {
    game: "jobdocks",
    payload: {
      jobs: jobs.map((j) => ({ emoji: j.emoji, text: `§${j.key}` })),
      tools: ATTRS.map((a) => ({ id: a, emoji: TOOL_EMOJI[a], name: name(a) })),
      words: { tools: "§jd.tools", done: "§jd.done", read: "§jd.read", job: "§jd.job", lang: "§jd.lang" },
    },
    correctId,
    options,
    prompt: "jobdocks",
    vars: {},
    title: "mea.jobdocks",
    misconception,
  };
}
