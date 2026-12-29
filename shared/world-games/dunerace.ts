import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Dune timer race: how long activities take, measured against a sand timer that lasts as long as another activity.
// Tier 1: pick the friend (of two, far apart) who is done, or still busy, when the sand runs out.
// Tier 2: judge both friends (neighbouring sizes) and flag none, one or both.
// Tier 3: the friends are fixed; pick the sand timer (of three) that makes the race end a given way.

/** size: a bigger size takes clearly longer. Things of the same size are never compared. */
export type RaceSize = 0 | 1 | 2 | 3 | 4 | 5;

export interface RaceThing {
  id: string;
  pic: string;
  size: RaceSize;
}

export const RACE_THINGS: RaceThing[] = [
  { id: "blink", pic: "👁️", size: 0 },
  { id: "clap", pic: "👏", size: 0 },
  { id: "sneeze", pic: "🤧", size: 0 },
  { id: "hands", pic: "🧼", size: 1 },
  { id: "teeth", pic: "🪥", size: 1 },
  { id: "water", pic: "🥛", size: 1 },
  { id: "bath", pic: "🛁", size: 2 },
  { id: "dinner", pic: "🍽️", size: 2 },
  { id: "castle", pic: "🏰", size: 2 },
  { id: "night", pic: "🛌", size: 3 },
  { id: "school", pic: "🏫", size: 3 },
  { id: "flower", pic: "🌻", size: 4 },
  { id: "pumpkin", pic: "🎃", size: 4 },
  { id: "birthday", pic: "🎂", size: 5 },
  { id: "seasons", pic: "🍂", size: 5 },
];

const FRIENDS = ["🐪", "🦊", "🦎", "🦉"];
const WORDS = ["sand", "lasts", "flip", "flag", "done", "busy", "howRacer", "howFlags", "howTimer"];

const ofSize = (size: number): RaceThing[] => RACE_THINGS.filter((t) => t.size === size);
const thing = (t: RaceThing): { id: string; pic: string; name: string; size: number } => ({ id: t.id, pic: t.pic, name: `§dr.a.${t.id}`, size: t.size });
const words = (): Record<string, string> => Object.fromEntries(WORDS.map((k) => [k, `§dr.w.${k}`]));

type Goal = "done" | "going";

/** Two friends far apart, a sand timer strictly between them. */
function pickRacer(rng: Rng): Ask {
  const low = ri(rng, 0, 3);
  const high = ri(rng, low + 2, 5);
  const timer = pick(rng, ofSize(ri(rng, low + 1, high - 1)));
  const quick = pick(rng, ofSize(low));
  const slow = pick(rng, ofSize(high));
  const goal: Goal = rng() < 0.5 ? "done" : "going";
  const pair = shuffle(rng, [quick, slow]);
  const friends = shuffle(rng, FRIENDS);
  const right = goal === "done" ? quick : slow;
  const wrong = goal === "done" ? slow : quick;
  return {
    game: "dunerace",
    payload: { mode: "racer", goal, timers: [thing(timer)], racers: pair.map((t, i) => ({ ...thing(t), friend: friends[i]! })), words: words() },
    correctId: right.id,
    options: pair.map((t) => ({ id: t.id, label: `§dr.a.${t.id}` })),
    prompt: goal === "done" ? "drDone" : "drGoing",
    vars: {},
    misconception: { [wrong.id]: goal === "done" ? "pickedLong" : "pickedShort" },
    title: "tim.dunerace",
  };
}

/** Each friend is one size under or over the sand, so none, either one, or both may need a flag. */
function flagRacers(rng: Rng): Ask {
  const size = ri(rng, 1, 4);
  const timer = pick(rng, ofSize(size));
  const goal: Goal = rng() < 0.5 ? "done" : "going";
  const first = pick(rng, ofSize(size + (rng() < 0.5 ? -1 : 1)));
  const secondSize = size + (rng() < 0.5 ? -1 : 1);
  const second = pick(rng, ofSize(secondSize).filter((t) => t.id !== first.id));
  const pair = [first, second];
  const friends = shuffle(rng, FRIENDS);
  const wants = pair.map((t) => (goal === "done" ? t.size < size : t.size > size));
  const encode = (flags: boolean[]): string => pair.filter((_, i) => flags[i]).map((t) => t.id).join("+") || "none";
  const correct = encode(wants);
  const all = [
    [false, false],
    [true, false],
    [false, true],
    [true, true],
  ];
  const misconception: Record<string, string> = {};
  for (const flags of all) {
    const id = encode(flags);
    if (id === correct) continue;
    const extra = flags.some((f, i) => f && !wants[i]);
    misconception[id] = `${goal}${extra ? "Extra" : "Missed"}`;
  }
  return {
    game: "dunerace",
    payload: { mode: "flags", goal, timers: [thing(timer)], racers: pair.map((t, i) => ({ ...thing(t), friend: friends[i]! })), words: words() },
    correctId: correct,
    options: all.map((flags) => {
      const id = encode(flags);
      const label = pair.filter((_, i) => flags[i]).map((t) => `§dr.a.${t.id}`).join(" + ") || "§dr.w.nobody";
      return { id, label };
    }),
    prompt: goal === "done" ? "drFlagDone" : "drFlagGoing",
    vars: {},
    misconception,
    title: "tim.dunerace",
  };
}

type TimerGoal = "one" | "both" | "neither";

/** How many friends finish before a timer of this size runs out. */
const finishers = (timer: number, racers: RaceThing[]): number => racers.filter((r) => r.size < timer).length;

/** Two friends and three timers: exactly one timer ends the race the asked way. */
function pickTimer(rng: Rng): Ask {
  const low = ri(rng, 1, 2);
  const high = ri(rng, low + 2, 4);
  const racers = shuffle(rng, [pick(rng, ofSize(low)), pick(rng, ofSize(high))]);
  const goal = pick<TimerGoal>(rng, ["one", "one", "both", "neither"]);
  const want = goal === "neither" ? 0 : goal === "one" ? 1 : 2;
  const sizes = [0, 1, 2, 3, 4, 5].filter((s) => s !== low && s !== high);
  const answerSize = pick(rng, sizes.filter((s) => finishers(s, racers) === want));
  const others = shuffle(rng, sizes.filter((s) => finishers(s, racers) !== want)).slice(0, 2);
  const timers = shuffle(rng, [answerSize, ...others]).map((s) => pick(rng, ofSize(s)));
  const friends = shuffle(rng, FRIENDS);
  const right = timers.find((t) => t.size === answerSize)!;
  const tags = ["gotNone", "gotOne", "gotBoth"];
  const misconception: Record<string, string> = {};
  for (const t of timers) if (t !== right) misconception[t.id] = tags[finishers(t.size, racers)]!;
  return {
    game: "dunerace",
    payload: { mode: "timer", goal, timers: timers.map(thing), racers: racers.map((t, i) => ({ ...thing(t), friend: friends[i]! })), words: words() },
    correctId: right.id,
    options: timers.map((t) => ({ id: t.id, label: `§dr.a.${t.id}` })),
    prompt: goal === "one" ? "drOne" : goal === "both" ? "drBoth" : "drNeither",
    vars: {},
    misconception,
    title: "tim.dunerace",
  };
}

export function duneRace(rng: Rng, l: Level): Ask {
  return byTier(l.tier, pickRacer, flagRacers, pickTimer)(rng);
}
