import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, type Ask, type Level } from "./common.js";

// Zoom Detective (choose the tool that measures the attribute, Metrovia K). Each job is a harbour thing plus what we
// want to know about it (drawn as a cue under the thing). The child only sees close-ups of the tools' markings through
// magnifiers and taps the tool for each job. From tier 2 one thing is asked about in two ways, so the thing alone never
// decides the tool.
// Tier 1: two jobs (length, weight, capacity), three magnifiers, the child may zoom out to see whole tools.
// Tier 2: three jobs (temperature joins), four magnifiers, close-ups only.
// Tier 3: two things each asked two ways (time joins), one attribute comes back, four magnifiers with one spare.

export type ZoomTool = "ruler" | "scale" | "jug" | "thermometer" | "clock";
export type ZoomAttr = "length" | "weight" | "capacity" | "temperature" | "time";
export type ZoomThing = "fish" | "boat" | "bucket" | "soup" | "crate";

export interface ZoomJob {
  thing: ZoomThing;
  attr: ZoomAttr;
  text: string;
}

export const TOOL_FOR: Record<ZoomAttr, ZoomTool> = { length: "ruler", weight: "scale", capacity: "jug", temperature: "thermometer", time: "clock" };

/** The two things we can want to know about each harbour thing. */
export const ASKS: Record<ZoomThing, [ZoomAttr, ZoomAttr]> = {
  fish: ["length", "weight"],
  boat: ["length", "time"],
  bucket: ["capacity", "weight"],
  soup: ["temperature", "capacity"],
  crate: ["length", "weight"],
};

const THINGS = Object.keys(ASKS) as ZoomThing[];
const CORE: ZoomAttr[] = ["length", "weight", "capacity"];
type Plan = [ZoomThing, ZoomAttr][];

/** Every way to choose `n` of the items, in order, with repeats. */
const sequences = <T>(items: T[], n: number): T[][] => (n === 0 ? [[]] : sequences(items, n - 1).flatMap((head) => items.map((x) => [...head, x])));

function twoJobs(rng: Rng): Plan {
  const [a, b] = shuffle(rng, CORE) as [ZoomAttr, ZoomAttr];
  const first = pick(rng, THINGS.filter((t) => ASKS[t].includes(a)));
  const second = pick(rng, THINGS.filter((t) => t !== first && ASKS[t].includes(b)));
  return [
    [first, a],
    [second, b],
  ];
}

function threeJobs(rng: Rng): Plan {
  const known: ZoomAttr[] = [...CORE, "temperature"];
  const twice = pick<ZoomThing>(rng, ["fish", "bucket", "soup", "crate"]);
  const [a, b] = ASKS[twice];
  const c = pick(rng, known.filter((x) => x !== a && x !== b));
  const other = pick(rng, THINGS.filter((t) => t !== twice && ASKS[t].includes(c)));
  return [
    [twice, a],
    [twice, b],
    [other, c],
  ];
}

function fourJobs(rng: Rng): Plan {
  // Pairs of things that share exactly one attribute: four jobs, three tools.
  const pairs = THINGS.flatMap((a, i) => THINGS.slice(i + 1).map((b) => [a, b] as const)).filter(
    ([a, b]) => new Set([...ASKS[a], ...ASKS[b]]).size === 3,
  );
  return pick(rng, pairs).flatMap((t) => ASKS[t].map((attr): [ZoomThing, ZoomAttr] => [t, attr]));
}

export function zoomTool(rng: Rng, l: Level): Ask {
  const plan = shuffle<[ZoomThing, ZoomAttr]>(rng, byTier(l.tier, twoJobs, threeJobs, fourJobs)(rng));
  const needed = [...new Set(plan.map(([, attr]) => TOOL_FOR[attr]))];
  const spare = (Object.values(TOOL_FOR) as ZoomTool[]).filter((t) => !needed.includes(t));
  const tools = byTier<ZoomTool[]>(
    l.tier,
    CORE.map((a) => TOOL_FOR[a]),
    [...CORE, "temperature" as const].map((a) => TOOL_FOR[a]),
    [...needed, pick(rng, spare)],
  );
  const lenses = shuffle(rng, tools).map((id) => ({ id, look: `§zm.look.${id}`, name: `§zm.tool.${id}` }));
  const jobs = plan.map(([thing, attr]): ZoomJob => ({ thing, attr, text: `§zm.q.${thing}.${attr}` }));

  const truth = jobs.map((j) => TOOL_FOR[j.attr]);
  const correctId = truth.join(",");
  const labelOf = (got: ZoomTool[]): string => got.map((t, i) => `${jobs[i]!.text} §zm.tool.${t}`).join(" + ");
  const options = [{ id: correctId, label: labelOf(truth) }];
  const misconception: Record<string, string> = {};
  for (const got of sequences(lenses.map((x) => x.id), jobs.length)) {
    const id = got.join(",");
    if (id === correctId) continue;
    options.push({ id, label: labelOf(got) });
    const at = got.findIndex((t, i) => t !== truth[i]);
    const job = jobs[at]!;
    // The tool for the other thing we could ask about the same object: the child looked at the object only.
    const mixed = ASKS[job.thing].some((a) => a !== job.attr && TOOL_FOR[a] === got[at]);
    misconception[id] = mixed ? "mixup" : job.attr;
  }

  return {
    game: "zoomtool",
    payload: {
      jobs,
      lenses,
      zoomOut: l.tier === 1,
      words: { next: "§zm.next", zoom: "§zm.zoom", tools: "§zm.tools", job: "§zm.job", picked: "§zm.picked" },
    },
    correctId,
    options,
    prompt: "zoomtool",
    vars: {},
    title: "mea.zoomtool",
    misconception,
  };
}
