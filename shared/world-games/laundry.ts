import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { pick, type Ask, type Level } from "./common.js";

// Laundry Line Switch (Chartlands K): washing rides a belt to a FORK with a SWITCH. The switch is one lever that STAYS
// where the child left it: every piece that rolls through goes the way the lever points at that moment. So the child
// looks ahead along the belt, changes the lever only when the next piece must go the other way, and must do it BEFORE
// the piece rolls (a piece cannot be called back). Each basket has a sample that shows ONE look; a sign at the fork
// names the look. Every piece also has other looks (to ignore).
// Tier 1: both baskets show a sample (colour or what it is); 4 pieces. Tier 2: only ONE basket has a sample ("all the red
// ones"), the other is "the rest"; kind, colour or pattern; 6 pieces. Tier 3: the sign CHANGES half way through the
// shift to another look and the baskets change with it (the child must notice and switch rule); 8 pieces.
// No other look may sort the washing by accident: for each look that is not the sorting one, some basket holds pieces
// that differ in it.

export type LaundryTrait = "kind" | "colour" | "pattern";

export const LAUNDRY_VALUES: Record<LaundryTrait, string[]> = {
  kind: ["sock", "shirt", "shorts"],
  colour: ["red", "blue", "yellow", "green"],
  pattern: ["plain", "stripes", "dots"],
};

type Look = Record<LaundryTrait, string>;

export interface LaundryPiece extends Look {
  id: string;
  /** The piece's accessible name: the looks that vary in this round (a strings token text). */
  label: string;
  /** Which sign (rule) is up when this piece reaches the fork. */
  phase: number;
}

interface BinDef {
  id: string;
  trait: LaundryTrait | "rest";
  value: string;
  /** Values of the sorting look that belong in this basket. */
  values: string[];
}

function combos(traits: LaundryTrait[]): Partial<Look>[] {
  let out: Partial<Look>[] = [{}];
  for (const t of traits) out = out.flatMap((c) => LAUNDRY_VALUES[t].map((v) => ({ ...c, [t]: v })));
  return out;
}

/** One sign's worth of washing: two baskets and the pieces that belong in them. */
function buildPhase(rng: Rng, attr: LaundryTrait, varying: LaundryTrait[], counts: number[], rest: boolean, phase: number): { defs: BinDef[]; pieces: LaundryPiece[]; owner: Map<string, string>; others: LaundryTrait[] } {
  const others = varying.filter((t) => t !== attr);
  let defs: BinDef[] = [];
  let pieces: LaundryPiece[] = [];
  let owner = new Map<string, string>();
  for (let attempt = 0; attempt < 80; attempt++) {
    const vals = shuffle(rng, LAUNDRY_VALUES[attr]);
    defs = rest
      ? [
          { id: vals[0]!, trait: attr, value: vals[0]!, values: [vals[0]!] },
          { id: "rest", trait: "rest", value: "rest", values: vals.slice(1) },
        ]
      : vals.slice(0, 2).map((v) => ({ id: v, trait: attr, value: v, values: [v] }));
    const next: LaundryPiece[] = [];
    const own = new Map<string, string>();
    defs.forEach((d, bi) => {
      const mine = shuffle(rng, d.values);
      shuffle(rng, combos(others))
        .slice(0, counts[bi]!)
        .forEach((c, i) => {
          const look = { kind: "sock", colour: "red", pattern: "plain", ...c, [attr]: mine[i % mine.length]! } as Look;
          const parts = [
            `§dt.ll.i.${look.kind}`,
            `§dt.ll.c${look.kind === "sock" ? "f" : "m"}.${look.colour}`,
            ...(varying.includes("pattern") ? [`§dt.ll.p.${look.pattern}`] : []),
          ];
          const id = `${look.kind}-${look.colour}-${look.pattern}`;
          next.push({ id, ...look, label: parts.join(", "), phase });
          own.set(id, d.id);
        });
    });
    pieces = next;
    owner = own;
    const unique = new Set(pieces.map((p) => p.id)).size === pieces.length;
    const sneaky = others.some((t) => defs.every((d) => new Set(pieces.filter((p) => own.get(p.id) === d.id).map((p) => p[t])).size === 1));
    if (unique && !sneaky) break;
  }
  return { defs, pieces, owner, others };
}

export function laundry(rng: Rng, l: Level): Ask {
  const varying: LaundryTrait[] = l.tier <= 1 ? ["kind", "colour"] : ["kind", "colour", "pattern"];
  const restMode = l.tier === 2;
  const attrs: LaundryTrait[] = l.tier >= 3 ? shuffle(rng, varying).slice(0, 2) : [pick(rng, varying)];
  const counts = (): number[] => shuffle(rng, l.tier <= 1 ? [2, 2] : l.tier === 2 ? [2, 4] : [2, 2]);

  let built = attrs.map((a, i) => buildPhase(rng, a, varying, counts(), restMode, i));
  for (let attempt = 0; attempt < 40; attempt++) {
    const ids = built.flatMap((b) => b.pieces.map((p) => p.id));
    if (new Set(ids).size === ids.length) break;
    built = attrs.map((a, i) => buildPhase(rng, a, varying, counts(), restMode, i));
  }

  // The belt: each sign's pieces in a shuffled order, the first sign's pieces first.
  const pieces = built.flatMap((b) => shuffle(rng, b.pieces));
  const owner = new Map<string, string>();
  for (const b of built) for (const [id, bin] of b.owner) owner.set(id, bin);
  const phases = built.map((b, i) => ({
    sign: `§dt.ll.sign.${attrs[i]!}`,
    bins: b.defs.map((d) => ({ id: d.id, label: `§dt.ll.b.${d.value}`, trait: d.trait, value: d.value })),
  }));

  const answerFor = (binFor: (p: LaundryPiece) => string): string => pieces.map((p) => `${p.id}=${binFor(p)}`).join(",");
  const correctId = answerFor((p) => owner.get(p.id)!);
  const otherBin = (p: LaundryPiece): string => built[p.phase]!.defs.find((d) => d.id !== owner.get(p.id))!.id;

  // The slips are also the options (a tagged answer must be one).
  const misconception: Record<string, string> = {};
  const tag = (answer: string, why: string): void => {
    if (answer !== correctId && misconception[answer] === undefined) misconception[answer] = why;
  };
  // The switch was never moved: every piece went to the first basket of its sign.
  tag(answerFor((p) => built[p.phase]!.defs[0]!.id), "leverStuck");
  // The switch was moved one piece too late: the first piece that needed the other way still went the old way.
  let lateDone = false;
  const late = pieces.map((p, i) => {
    const prev = pieces[i - 1];
    if (!lateDone && prev !== undefined && prev.phase === p.phase && owner.get(prev.id) !== owner.get(p.id)) {
      lateDone = true;
      return `${p.id}=${owner.get(prev.id)!}`;
    }
    return `${p.id}=${owner.get(p.id)!}`;
  });
  tag(late.join(","), "lateSwitch");
  // The washing sorted by a look the sign does not name.
  tag(
    answerFor((p) => {
      const other = built[p.phase]!.others[p.id.length % built[p.phase]!.others.length]!;
      return built[p.phase]!.defs[LAUNDRY_VALUES[other].indexOf(p[other]) % 2]!.id;
    }),
    "otherLook",
  );
  // Two answers with one piece sent the wrong way.
  const oneOff = pieces.map((p) => answerFor((q) => (q.id === p.id ? otherBin(p) : owner.get(q.id)!)));
  for (const wrong of shuffle(rng, oneOff).slice(0, 2)) tag(wrong, "oneWrong");
  const options = [correctId, ...Object.keys(misconception)].map((id) => ({ id, label: id }));

  return {
    game: "laundry",
    payload: {
      items: pieces,
      phases,
      words: {
        belt: "§dt.ll.belt",
        fork: "§dt.ll.fork",
        point: "§dt.ll.point",
        roll: "§dt.ll.roll",
        tap: "§dt.ll.tap",
        done: "§dt.ll.done",
        now: "§dt.ll.now",
        sign: "§dt.ll.signNow",
      },
    },
    correctId,
    options,
    prompt: restMode ? "llRest" : l.tier >= 3 ? "llSign" : "llBy",
    vars: { $trait: `dt.ll.t.${attrs[0]!}`, $first: `dt.ll.b.${built[0]!.defs[0]!.value}` },
    title: "dat.laundry",
    misconception,
  };
}
