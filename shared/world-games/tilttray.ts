import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";
import type { Look, SolidName } from "./nametags.js";

// Tilt the Tray (roll or stack): the child loads a beach tray, then tilts it. Things with a round side down roll into
// the basket; things with a flat side down stay and are stacked. The child has to load exactly what the order asks.
// Tier 1: only rollers are wanted. Tier 2: so many must roll and so many must stay. Tier 3: cylinders must be turned
// (stood up or laid down), because the shelf never has enough of the right poses as they are.

/** Standing on a flat end, or lying on the curved side. A cube or a ball has only "any". */
export type TrayPose = "up" | "down" | "any";

export interface TrayThing {
  id: string;
  solid: Exclude<SolidName, "cone">;
  look: Look;
  pose: TrayPose;
  colour: number;
}

export type TrayVerdict = "right" | "box_stays" | "can_stays" | "round_rolls" | "need_roll" | "need_stay";

export const rolls = (t: Pick<TrayThing, "solid" | "pose">): boolean => t.solid === "sphere" || (t.solid === "cylinder" && t.pose === "down");

export const turned = (pose: TrayPose): TrayPose => (pose === "up" ? "down" : pose === "down" ? "up" : "any");

/** `right` when exactly `roll` things roll and `stay` things stay, else what went wrong. */
export function judgeTray(onTray: readonly Pick<TrayThing, "solid" | "pose">[], roll: number, stay: number): TrayVerdict {
  const r = onTray.filter(rolls).length;
  const s = onTray.length - r;
  if (s > stay) return r < roll && onTray.some((t) => t.solid === "cylinder" && t.pose === "up") ? "can_stays" : "box_stays";
  if (r > roll) return "round_rolls";
  if (r < roll) return "need_roll";
  return s < stay ? "need_stay" : "right";
}

/** One way to fill the order: which things to load, and which of them to turn. */
export function solveTray(things: readonly TrayThing[], roll: number, stay: number, canTurn: boolean): { id: string; turn: boolean }[] {
  const load: { id: string; turn: boolean }[] = [];
  let r = roll;
  let s = stay;
  // Balls and cubes first: they cannot change, so the cylinders fill what is left.
  for (const t of [...things].sort((a, b) => Number(a.solid === "cylinder") - Number(b.solid === "cylinder"))) {
    const goes = rolls(t);
    let turn = false;
    if (t.solid === "cylinder" && canTurn) turn = goes ? r === 0 && s > 0 : s === 0 && r > 0;
    const final = turn ? !goes : goes;
    if (final ? r === 0 : s === 0) continue;
    if (final) r--;
    else s--;
    load.push({ id: t.id, turn });
  }
  return load;
}

type Draft = Omit<TrayThing, "id" | "colour">;

const WORDS = ["stage", "tray", "shelf", "basket", "roll", "stay", "add", "off", "turn", "tilt", "up", "down", "of", "rolled", "stayed"] as const;
export type TrayWord = (typeof WORDS)[number];
const NAMES = ["ball", "orange", "sphere", "dice", "toyblock", "cube", "can", "log", "cylinder"];

export function trayThingKey(t: Pick<TrayThing, "solid" | "look">): string {
  if (t.look === "plain") return t.solid;
  return t.look === "block" ? "toyblock" : t.look;
}

function order(rng: Rng, tier: number): { things: Draft[]; roll: number; stay: number } {
  const cycle = (looks: Look[]): (() => Look) => {
    const mixed = shuffle(rng, looks);
    let i = 0;
    return () => mixed[i++ % mixed.length]!;
  };
  const ball = cycle(["ball", "orange", "plain"]);
  const box = cycle(["dice", "block", "plain"]);
  const tube = cycle(["can", "log", "plain"]);
  const sphere = (): Draft => ({ solid: "sphere", look: ball(), pose: "any" });
  const cube = (): Draft => ({ solid: "cube", look: box(), pose: "any" });
  const cylinder = (pose: "up" | "down"): Draft => ({ solid: "cylinder", look: tube(), pose });

  if (tier === 3) {
    const roll = ri(rng, 3, 4);
    const stay = ri(rng, 2, 3);
    const count = roll + stay - 1;
    // How many cylinders lie down at the start: never enough lying and standing ones to skip turning.
    const starts = Array.from({ length: count + 1 }, (_, l) => l).filter((l) => l < roll - 1 || count - l < stay - 1);
    const lying = starts[ri(rng, 0, starts.length - 1)]!;
    const things = [sphere(), cube(), ...Array.from({ length: count }, (_, i) => cylinder(i < lying ? "down" : "up"))];
    return { things, roll, stay };
  }
  const roll = ri(rng, 2, 3);
  const stay = tier === 1 ? 0 : ri(rng, 2, 3);
  let rollers = roll + ri(rng, 0, 1);
  const stayers = tier === 1 ? ri(rng, 2, 3) : stay + ri(rng, 0, 1);
  // Always something left on the shelf, so loading everything never works.
  if (rollers === roll && stayers === stay) rollers++;
  const things = [sphere(), cylinder("down"), cube(), cylinder("up")];
  for (let i = 2; i < rollers; i++) things.push(ri(rng, 0, 1) === 0 ? sphere() : cylinder("down"));
  for (let i = 2; i < stayers; i++) things.push(ri(rng, 0, 1) === 0 ? cube() : cylinder("up"));
  return { things, roll, stay };
}

export function tiltTray(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const { things, roll, stay } = order(rng, tier);
  const items: TrayThing[] = shuffle(rng, things).map((d, i) => ({ ...d, id: `s${i + 1}`, colour: ri(rng, 0, 4) }));
  const slips: TrayVerdict[] = ["box_stays", "can_stays", "round_rolls", "need_roll"];
  if (stay > 0) slips.push("need_stay");

  return {
    game: "tilttray",
    payload: {
      items,
      roll,
      stay,
      canTurn: tier === 3,
      names: Object.fromEntries(NAMES.map((k) => [k, `§tt.name.${k}`])),
      words: Object.fromEntries(WORDS.map((k) => [k, `§tt.${k}`])),
    },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§tt.v.${id}` })),
    prompt: tier === 1 ? "tilttray" : tier === 2 ? "tilttray.both" : "tilttray.turn",
    vars: { n: roll, m: stay },
    title: "geo.tilttray",
    misconception: Object.fromEntries(slips.map((s) => [s, s])),
  };
}
