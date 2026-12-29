import type { Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Paint the boats (Counting Creek): identical boats wait in a line beside a flag. The child paints them as the card
// says: one PLACE counted from the flag ("the 3rd boat", "the last boat") or an AMOUNT ("3 boats", any three). Tier 1:
// five boats, flag on the left, one job (a place or an amount). Tier 2: six boats (so last is not 5th), the flag on
// either side, always a place, mostly 3rd to 5th. Tier 3: seven boats and two paints: a red place, then a blue place or
// a blue amount (often the same number as the red place).

export type Paint = "red" | "blue";
export type Mark = Paint | "";

/** One painting job. `n` is the place counted from the flag (`place`, `last`) or how many boats (`amount`). */
export interface PaintJob {
  paint: Paint;
  kind: "place" | "last" | "amount";
  n: number;
}

/** Why one boat painted for a place is the wrong one; `spot` and the job's place count from the flag, from 1. */
function placeSlip(job: PaintJob, spot: number, count: number): string {
  if (job.kind === "last") return spot === 1 ? "last-mixup" : spot === count - 1 ? "near-last" : "short-of-last";
  if (spot === count + 1 - job.n) return "wrong-end";
  return Math.abs(spot - job.n) === 1 ? "next-door" : "miscount";
}

/** `right`, or the name of the slip, for the boats as they are painted (`marks` in screen order, left to right). */
export function judgePaint(jobs: readonly PaintJob[], flag: "left" | "right", marks: readonly Mark[]): string {
  const count = marks.length;
  const line = flag === "left" ? [...marks] : [...marks].reverse();
  const spotsOf = (paint: Paint): number[] => line.flatMap((m, i) => (m === paint ? [i + 1] : []));
  const onPlace = (job: PaintJob, spots: number[]): boolean => spots.length === 1 && spots[0] === job.n;
  const red = spotsOf("red");
  const blue = spotsOf("blue");
  const [first, second] = jobs as [PaintJob, PaintJob?];

  if (second === undefined) {
    if (first.kind === "amount") {
      if (red.length === first.n) return "right";
      if (red.length === 1 && red[0] === first.n) return "place-for-amount";
      return red.length < first.n ? "too-few" : "too-many";
    }
    if (onPlace(first, red)) return "right";
    if (red.length === 0) return "miscount";
    if (red.length === 1) return placeSlip(first, red[0]!, count);
    const firstFew = first.kind === "place" && red.length === first.n && red.every((s, i) => s === i + 1);
    return firstFew ? "amount-for-place" : "many";
  }

  const blueRight = second.kind === "amount" ? blue.length === second.n : onPlace(second, blue);
  if (onPlace(first, red) && blueRight) return "right";
  const swapped = onPlace(first, blue) && (second.kind === "amount" ? red.length === second.n : onPlace(second, red));
  if (swapped) return "swap";
  if (!onPlace(first, red)) {
    if (red.length !== 1) return "red-one";
    const slip = placeSlip(first, red[0]!, count);
    return slip === "wrong-end" || slip === "last-mixup" ? "red-end" : "red-place";
  }
  if (second.kind === "amount") return blue.length < second.n ? "blue-few" : "blue-many";
  if (blue.length !== 1) return "blue-one";
  const slip = placeSlip(second, blue[0]!, count);
  return slip === "wrong-end" || slip === "last-mixup" ? "blue-end" : "blue-place";
}

/** Every slip a question can produce, found by judging every way to paint the line. */
function slipsOf(jobs: readonly PaintJob[], flag: "left" | "right", count: number): string[] {
  const paints: Mark[] = ["", ...jobs.map((j, i): Mark => (i === 0 ? "red" : j.paint))];
  let ways: Mark[][] = [[]];
  for (let i = 0; i < count; i++) ways = ways.flatMap((w) => paints.map((p) => [...w, p]));
  const found = new Set(ways.filter((w) => w.some((m) => m !== "")).map((w) => judgePaint(jobs, flag, w)));
  found.delete("right");
  return [...found].sort();
}

const ordKey = (job: PaintJob): string => `cn.ord.${job.kind === "last" ? "last" : String(job.n)}`;

/** Places a job can ask for; 0 stands for last. */
const ANY_PLACE = [1, 2, 3, 4, 5, 0] as const;
/** From tier 2 on, mostly 3rd to 5th: the places that take real counting from the flag. */
const FAR_PLACES = [2, 3, 3, 4, 4, 5, 5, 0] as const;

function placeJob(rng: Rng, paint: Paint, count: number, places: readonly number[]): PaintJob {
  const n = pick(rng, places);
  return n === 0 ? { paint, kind: "last", n: count } : { paint, kind: "place", n };
}

export function paintBoats(rng: Rng, l: Level): Ask {
  const count = byTier(l.tier, 5, 6, 7);
  const flag: "left" | "right" = l.tier <= 1 ? "left" : pick(rng, ["left", "right"] as const);
  let jobs: PaintJob[];
  if (l.tier <= 1) {
    jobs = [ri(rng, 1, 3) === 1 ? { paint: "red", kind: "amount", n: ri(rng, 2, 4) } : placeJob(rng, "red", count, ANY_PLACE)];
  } else if (l.tier === 2) {
    jobs = [placeJob(rng, "red", count, FAR_PLACES)];
  } else {
    const red = placeJob(rng, "red", count, FAR_PLACES);
    let blue: PaintJob;
    if (ri(rng, 0, 1) === 0) {
      // The same number both ways when it fits ("the 3rd boat" and "3 other boats").
      blue = { paint: "blue", kind: "amount", n: red.kind === "place" && red.n <= 4 ? red.n : ri(rng, 2, 3) };
    } else {
      do blue = placeJob(rng, "blue", count, ANY_PLACE);
      while (blue.n === red.n);
    }
    jobs = [red, blue];
  }
  const [red, blue] = jobs as [PaintJob, PaintJob?];

  const vars: Record<string, string | number> = {};
  let prompt: string;
  if (red.kind === "amount") {
    prompt = "paintMany";
    vars["n"] = red.n;
  } else {
    vars["$ord"] = ordKey(red);
    if (blue === undefined) prompt = "paintPlace";
    else if (blue.kind === "amount") {
      prompt = "paintPlaceMany";
      vars["n"] = blue.n;
    } else {
      prompt = "paintTwo";
      vars["$ord2"] = ordKey(blue);
    }
  }

  const slips = slipsOf(jobs, flag, count);
  return {
    game: "paintboats",
    payload: {
      count,
      flag,
      jobs,
      cards: jobs.map((j) => (j.kind === "amount" ? `${String(j.n)} §cn.boats` : `§${ordKey(j)} §cn.boat`)),
      words: {
        boat: "§cn.name",
        red: "§cn.red",
        blue: "§cn.blue",
        redPot: "§cn.redPot",
        bluePot: "§cn.bluePot",
        flag: flag === "left" ? "§cn.flagLeft" : "§cn.flagRight",
        line: "§cn.line",
      },
    },
    correctId: "right",
    options: [{ id: "right", label: "✔" }, ...slips.map((id, i) => ({ id, label: `✖ ${String(i + 1)}` }))],
    prompt,
    vars,
    title: "ns.paintboats",
    misconception: Object.fromEntries(slips.map((id) => [id, id])),
  };
}
