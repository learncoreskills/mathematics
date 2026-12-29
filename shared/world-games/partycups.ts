import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, ri, type Ask, type Level } from "./common.js";

// Party Table (enough for everyone?, Puzzleton): the child gives one cup to each detective child at the table, then
// says if there is just enough, enough with some left over, or not enough. Tier 1: 3-4 children side by side, one cup
// off at most. Tier 2: 5-6 round a table, up to two off, and how many. Tier 3: 7-8 round a table, some already hold a
// cup (they need no other), up to three off, and how many.
// The answer is `same`, `left[:N]`, `short[:N]`, or the matching slip: `unmatched` (a child still waits while cups
// remain) or `double` (two cups for one child).

export interface PartyGuest {
  /** Percent of the table area. */
  x: number;
  y: number;
  face: string;
  /** This child came to the table already holding a cup. */
  has: boolean;
}

const FACES = ["🧒", "👧", "👦", "🧒🏽", "👧🏾", "👦🏻", "👧🏼", "👦🏿"];

export function partyCups(rng: Rng, l: Level): Ask {
  const tier = l.tier <= 1 ? 1 : l.tier === 2 ? 2 : 3;
  // Nearby seeds start alike, and each tier reads its own stretch of the stream.
  for (let skip = 0; skip < 5 + (tier - 1) * 97; skip++) rng();
  const kind = pick(rng, ["same", "left", "short"] as const);
  const n = tier === 1 ? ri(rng, 3, 4) : tier === 2 ? ri(rng, 5, 6) : ri(rng, 7, 8);
  const off = kind === "same" ? 0 : ri(rng, 1, tier);
  const holding = tier === 3 ? ri(rng, 2, 3) : 0;
  /** Cups on the tray: one for each child still waiting, more or fewer by `off`. */
  const cups = n - holding + (kind === "left" ? off : kind === "short" ? -off : 0);

  const faces = shuffle(rng, FACES).slice(0, n);
  const has = shuffle(rng, Array.from({ length: n }, (_, i) => i < holding));
  const guests: PartyGuest[] = faces.map((face, i) => {
    if (tier === 1) return { x: 50 + (i - (n - 1) / 2) * 24, y: 50, face, has: false };
    const angle = (2 * Math.PI * i) / n - Math.PI / 2;
    return { x: Math.round(50 + 38 * Math.cos(angle)), y: Math.round(50 + 38 * Math.sin(angle)), face, has: has[i]! };
  });

  const amounts = tier === 1 ? [] : Array.from({ length: tier }, (_, i) => i + 1);
  const say = (k: "left" | "short", m: number): string => (tier === 1 ? k : `${k}:${String(m)}`);
  const correctId = kind === "same" ? "same" : say(kind, off);
  const answers = [
    { id: "same", label: "§pt.same" },
    ...(["left", "short"] as const).flatMap((k) => (tier === 1 ? [{ id: k, label: `§pt.${k}` }] : amounts.map((m) => ({ id: say(k, m), label: `§pt.${k}.${String(m)}` })))),
  ];
  const misconception: Record<string, string> = { unmatched: "unmatched", double: "double" };
  for (const { id } of answers) {
    if (id === correctId) continue;
    const said = id.split(":")[0]!;
    if (said === kind) misconception[id] = kind === "left" ? "numberLeft" : "numberShort";
    else misconception[id] = kind === "same" ? "wasSame" : kind === "left" ? "wasLeft" : "wasShort";
  }

  return {
    game: "partycups",
    payload: {
      guests,
      cups,
      round: tier > 1,
      amounts,
      words: {
        table: "§pt.table",
        tray: "§pt.tray",
        cup: "§pt.cup",
        child: "§pt.child",
        noCup: "§pt.noCup",
        oneCup: "§pt.oneCup",
        twoCups: "§pt.twoCups",
        empty: "§pt.empty",
        ask: "§pt.ask",
        same: "§pt.same",
        left: "§pt.left",
        short: "§pt.short",
        howLeft: "§pt.howLeft",
        howShort: "§pt.howShort",
      },
    },
    correctId,
    options: [...answers, { id: "unmatched", label: "§pt.opt.unmatched" }, { id: "double", label: "§pt.opt.double" }],
    prompt: holding > 0 ? "partyCups.some" : "partyCups.all",
    vars: {},
    title: "psr.partyCups",
    misconception,
  };
}
