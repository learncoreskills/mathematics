import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";
import type { Look, SolidName } from "./nametags.js";

// Ramp Predictor (roll or stack): the child guesses what a solid will do, then lets go and watches.
// Two tests: the rough wooden ramp ("rolls or stays?") and a block lowered on top ("stays on or falls off?").
// Tier 1: five tests on things as they usually sit. Tier 2: the same cylinder and cone both standing and lying.
// Tier 3: most solids are tipped over or stood up first, so the child has to picture the new pose.

/** Standing on a flat end, or lying on the curved side. A cube or a ball has only "any". */
export type Pose = "up" | "down" | "any";
export type Test = "ramp" | "block";
export type Guess = "roll" | "stay" | "on" | "off";
export type RampMove = "tip" | "stand";

export interface RampTurn {
  id: string;
  solid: SolidName;
  look: Look;
  /** How it sits when the child guesses. */
  pose: Pose;
  test: Test;
  /** Tier 3: what happens to it before the test. */
  move?: RampMove;
  colour: number;
}

export type RampVerdict = "right" | "flat_stays" | "curve_rolls" | "flat_holds" | "curve_top" | "point_top" | "forgot_turn";

/** The pose it has when it is tested. */
export const testedPose = (t: Pick<RampTurn, "pose" | "move">): Pose => (t.move === "tip" && t.pose !== "any" ? "down" : t.move === "stand" ? "up" : t.pose);

/** What a solid really does in a pose. */
export function happens(solid: SolidName, pose: Pose, test: Test): Guess {
  if (test === "ramp") return solid === "sphere" || (solid !== "cube" && pose === "down") ? "roll" : "stay";
  return solid === "cube" || (solid === "cylinder" && pose === "up") ? "on" : "off";
}

export const truthOf = (t: RampTurn): Guess => happens(t.solid, testedPose(t), t.test);

/** `right`, or why the guess does not fit. */
export function judgeRamp(t: RampTurn, guess: Guess): RampVerdict {
  const truth = truthOf(t);
  if (guess === truth) return "right";
  if (t.move !== undefined && guess === happens(t.solid, t.pose, t.test)) return "forgot_turn";
  if (truth === "stay") return "flat_stays";
  if (truth === "roll") return "curve_rolls";
  if (truth === "on") return "flat_holds";
  return t.solid === "cone" && testedPose(t) === "up" ? "point_top" : "curve_top";
}

type Draft = Omit<RampTurn, "id" | "colour">;

const LOOKS: Record<SolidName, Look[]> = {
  sphere: ["ball", "orange", "plain"],
  cube: ["dice", "block", "plain"],
  cylinder: ["can", "log", "plain"],
  cone: ["hat", "plain"],
};

const other = (test: Test): Test => (test === "ramp" ? "block" : "ramp");

function drafts(rng: Rng, tier: number): Draft[] {
  const one = <T,>(list: T[]): T => list[ri(rng, 0, list.length - 1)]!;
  const look = (s: SolidName): Look => one(LOOKS[s]);
  const t: Test = one<Test>(["ramp", "block"]);
  const u = other(t);
  if (tier === 1) {
    const things: Omit<Draft, "test">[] = [
      { solid: "sphere", look: one<Look>(["ball", "orange"]), pose: "any" },
      { solid: "cube", look: one<Look>(["dice", "block"]), pose: "any" },
      { solid: "cylinder", look: one<Look>(["can", "drum"]), pose: "up" },
      { solid: "cylinder", look: "log", pose: "down" },
      { solid: "cone", look: "hat", pose: "up" },
    ];
    // Three ramp tests and two block tests, and the ramp always has something that rolls and something that stays.
    for (;;) {
      const tests = shuffle(rng, ["ramp", "ramp", "ramp", "block", "block"] as Test[]);
      const out = things.map((d, i) => ({ ...d, test: tests[i]! }));
      if (new Set(out.filter((d) => d.test === "ramp").map((d) => happens(d.solid, d.pose, "ramp"))).size === 2) return out;
    }
  }
  const cyl = look("cylinder");
  const cone = look("cone");
  if (tier === 2) {
    return [
      { solid: "cylinder", look: cyl, pose: "up", test: t },
      { solid: "cylinder", look: cyl, pose: "down", test: t },
      { solid: "cone", look: cone, pose: "up", test: u },
      { solid: "cone", look: cone, pose: "down", test: u },
      { solid: "cube", look: look("cube"), pose: "any", test: "ramp" },
      { solid: "sphere", look: look("sphere"), pose: "any", test: "block" },
    ];
  }
  // One cone is turned, the other is not, and they end up in different poses.
  const from = one<"up" | "down">(["up", "down"]);
  const cubeTest = one<Test>(["ramp", "block"]);
  return [
    { solid: "cylinder", look: cyl, pose: "up", move: "tip", test: t },
    { solid: "cylinder", look: cyl, pose: "down", move: "stand", test: t },
    { solid: "cone", look: cone, pose: from, move: from === "up" ? "tip" : "stand", test: u },
    { solid: "cone", look: cone, pose: from, test: u },
    { solid: "cube", look: look("cube"), pose: "any", move: "tip", test: cubeTest },
    { solid: "sphere", look: look("sphere"), pose: "any", test: other(cubeTest) },
  ];
}

const WORDS = [
  "stage", "turn", "of", "roll", "stay", "on", "off", "go", "next", "ramp", "block", "tip", "stand", "up", "down",
  "did_roll", "did_stay", "did_on", "did_off",
] as const;
export type RampWord = (typeof WORDS)[number];
const NAMES = ["ball", "orange", "sphere", "dice", "toyblock", "cube", "can", "drum", "log", "cylinder", "hat", "cone"];

/** The word for a turn's thing. */
export function thingKey(t: Pick<RampTurn, "solid" | "look">): string {
  if (t.look === "plain") return t.solid;
  return t.look === "block" ? "toyblock" : t.look;
}

export function slideRamp(rng: Rng, l: Level): Ask {
  const tier = Math.min(Math.max(l.tier, 1), 3);
  const turns: RampTurn[] = shuffle(rng, drafts(rng, tier)).map((d, i) => ({ ...d, id: `r${i + 1}`, colour: ri(rng, 0, 4) }));
  const slips = [...new Set(turns.map((t) => judgeRamp(t, t.test === "ramp" ? (truthOf(t) === "roll" ? "stay" : "roll") : truthOf(t) === "on" ? "off" : "on")))].sort();

  return {
    game: "slideramp",
    payload: {
      turns,
      names: Object.fromEntries(NAMES.map((k) => [k, `§sl.name.${k}`])),
      words: Object.fromEntries(WORDS.map((k) => [k, `§sl.${k}`])),
    },
    correctId: "right",
    options: ["right", ...slips].map((id) => ({ id, label: `§sl.v.${id}` })),
    prompt: tier === 3 ? "slideramp.turned" : "slideramp",
    vars: {},
    title: "geo.slideramp",
    misconception: Object.fromEntries(slips.map((s) => [s, s])),
  };
}
