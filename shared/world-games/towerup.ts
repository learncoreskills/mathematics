import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";
import type { Look, SolidName } from "./nametags.js";

// Stack the Tower (roll or stack): the child builds a beach tower one solid on another. A piece stays only with a flat
// side under it and a flat top to sit on. Tier 1: choose which things stay. Tier 2: cans lying down must be stood up
// first. Tier 3: a cone must be stood on its flat end and saved for last, because nothing can sit on its point.

/** Standing on a flat end, lying on the curved side, or a cone balanced on its point. A cube or a ball has only "any". */
export type TowerPose = "up" | "down" | "tip" | "any";

export interface TowerThing {
  id: string;
  solid: SolidName;
  look: Look;
  pose: TowerPose;
  colour: number;
}

export type TowerVerdict = "holds" | "ball" | "lying" | "tip_down" | "on_point";

/** What happens when `next` is put on `below` (undefined: on the sand). */
export function judgeDrop(below: Pick<TowerThing, "solid"> | undefined, next: Pick<TowerThing, "solid" | "pose">): TowerVerdict {
  if (next.solid === "sphere") return "ball";
  if (next.pose === "down") return "lying";
  if (next.pose === "tip") return "tip_down";
  // Only a cone standing point up can be in the tower and have no flat top.
  return below?.solid === "cone" ? "on_point" : "holds";
}

/** The pose after one press of the turn button. */
export function turnedPose(solid: SolidName, pose: TowerPose): TowerPose {
  if (solid === "cylinder") return pose === "up" ? "down" : "up";
  if (solid === "cone") return pose === "up" ? "down" : pose === "down" ? "tip" : "up";
  return pose;
}

const turnsToStand = (t: Pick<TowerThing, "solid" | "pose">): number => {
  let pose = t.pose;
  let turns = 0;
  while (pose === "down" || pose === "tip") {
    pose = turnedPose(t.solid, pose);
    turns++;
  }
  return turns;
};

/** One way to build the tower: the pieces bottom first, with how often to turn each. */
export function solveTower(things: readonly TowerThing[], floors: number, canTurn: boolean): { id: string; turns: number }[] {
  const usable = things.filter((t) => t.solid !== "sphere" && (canTurn || turnsToStand(t) === 0));
  // Cones last: nothing can go on them.
  return [...usable]
    .sort((a, b) => Number(a.solid === "cone") - Number(b.solid === "cone"))
    .slice(0, floors)
    .map((t) => ({ id: t.id, turns: turnsToStand(t) }));
}

const WORDS = ["stage", "shelf", "tower", "add", "turn", "fell", "of", "up", "down", "tip"] as const;
export type TowerWord = (typeof WORDS)[number];
const NAMES = ["ball", "orange", "sphere", "dice", "toyblock", "cube", "can", "drum", "log", "cylinder", "hat", "cone"];

export function towerThingKey(t: Pick<TowerThing, "solid" | "look">): string {
  if (t.look === "plain") return t.solid;
  return t.look === "block" ? "toyblock" : t.look;
}

type Draft = Omit<TowerThing, "id" | "colour">;

function shelf(rng: Rng, tier: number): { things: Draft[]; floors: number } {
  const cycle = (looks: Look[]): (() => Look) => {
    const mixed = shuffle(rng, looks);
    let i = 0;
    return () => mixed[i++ % mixed.length]!;
  };
  const ball = cycle(["ball", "orange", "plain"]);
  const box = cycle(["dice", "block", "plain"]);
  const tube = cycle(["can", "drum", "log", "plain"]);
  const sphere = (): Draft => ({ solid: "sphere", look: ball(), pose: "any" });
  const cube = (): Draft => ({ solid: "cube", look: box(), pose: "any" });
  const cylinder = (pose: "up" | "down"): Draft => ({ solid: "cylinder", look: tube(), pose });
  const many = (n: number, make: () => Draft): Draft[] => Array.from({ length: n }, make);

  if (tier === 1) {
    const floors = 3;
    const cubes = ri(rng, 1, 3);
    const spare = ri(rng, 0, 1) === 0 ? sphere() : cylinder("down");
    const things = [...many(cubes, cube), ...many(floors + 1 - cubes, () => cylinder("up")), sphere(), cylinder("down"), spare];
    return { things, floors };
  }
  if (tier === 2) {
    const floors = 4;
    const cubes = ri(rng, 1, 2);
    const cylinders = floors - cubes;
    // Never enough standing things to finish without turning a lying one.
    const lying = ri(rng, 1, cylinders);
    const things = [...many(cubes, cube), ...Array.from({ length: cylinders }, (_, i) => cylinder(i < lying ? "down" : "up")), sphere(), sphere()];
    return { things, floors };
  }
  const floors = 5;
  const cubes = ri(rng, 1, 2);
  const cylinders = floors - 1 - cubes;
  const lying = ri(rng, 1, cylinders);
  const cone: Draft = { solid: "cone", look: ri(rng, 0, 1) === 0 ? "hat" : "plain", pose: (["up", "down", "tip"] as const)[ri(rng, 0, 2)]! };
  const things = [cone, ...many(cubes, cube), ...Array.from({ length: cylinders }, (_, i) => cylinder(i < lying ? "down" : "up")), ...many(ri(rng, 1, 2), sphere)];
  return { things, floors };
}

export function towerUp(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const { things, floors } = shelf(rng, tier);
  const items: TowerThing[] = shuffle(rng, things).map((d, i) => ({ ...d, id: `s${i + 1}`, colour: ri(rng, 0, 4) }));
  const slips: TowerVerdict[] = tier === 3 ? ["ball", "lying", "tip_down", "on_point"] : ["ball", "lying"];

  return {
    game: "towerup",
    payload: {
      items,
      floors,
      canTurn: tier > 1,
      names: Object.fromEntries(NAMES.map((k) => [k, `§tu.name.${k}`])),
      words: Object.fromEntries(WORDS.map((k) => [k, `§tu.${k}`])),
    },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§tu.v.${id}` })),
    prompt: tier === 1 ? "towerup" : tier === 2 ? "towerup.turn" : "towerup.cone",
    vars: { n: floors },
    title: "geo.towerup",
    misconception: Object.fromEntries(slips.map((s) => [s, s])),
  };
}
